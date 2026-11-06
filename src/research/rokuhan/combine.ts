/**
 * The Rokuhan search, step 2: combine connections that don't conflict into tiles, merge rotations, and pair mirror images.
 */
import { deg, rotatePoint, type Point } from '../../geometry/pose';
import { portKey, type Port } from '../../geometry/ports';
import { addPieces, type Pieces } from '../shared/pieces';
import { PointGrid } from '../shared/pointGrid';
import { rotPort, tileKey as sharedTileKey, topologyKey } from '../shared/tileKey';
import { score, trackPoints, type Connection, type Family } from './connections';
import type { Rules } from './search';

interface Variant {
  conn: Connection;
  /** Sixths of a turn the connection is turned by to sit on the placement's ports. */
  rotation: number;
  points: Point[];
}

/** A connection topology turned to one of the six rotations, with its best few variants. */
export interface Placement {
  kind: string;
  family: Family;
  ports: Port[];
  key: string;
  variants: Variant[];
}

export interface Tile {
  key: string;
  mirrorKey: string;
  placements: Placement[];
  /** Chosen variant per placement (same order), and the sixths of a turn it is turned by. */
  chosen: Connection[];
  rotations: number[];
  pieces: Pieces;
  error: number;
  minRadius: number;
  printed: number;
  families: Family[];
  /** Sum of the chosen connections' scores (lower is better). */
  score: number;
}

/** Rokuhan's hands: turnout L ↔ turnout R. The crossings and the double crossover are their own mirror images. */
const mirrorKind = (k: string) => (k.endsWith(' L') ? k.replace(/ L$/, ' R') : k.replace(/ R$/, ' L'));

/** A tile's key and its mirror image's key. */
export function tileKey(items: { kind: string; ports: Port[] }[]): { key: string; mirrorKey: string } {
  return sharedTileKey(items, mirrorKind);
}

/**
 * Every connection topology in all six rotations. Rotations that give the same ports are merged, with the variants of
 * each: a track searched from each of its ends gives two topologies that turn into each other, and their variants
 * differ (a padding straight at one end or the other), so keeping only one end's would lose mirror images.
 */
export function placements(conns: Connection[], variantsPerTopology = 3): Placement[] {
  const byTopo = new Map<string, Connection[]>();
  for (const c of conns) {
    const k = topologyKey(c.kind, c.ports);
    byTopo.set(k, [...(byTopo.get(k) ?? []), c]);
  }
  const out = new Map<string, Placement>();
  for (const group of byTopo.values()) {
    const best = [...group].sort((a, b) => score(a) - score(b)).slice(0, variantsPerTopology);
    const base = best.map((c) => trackPoints(c.tracks));
    for (let r = 0; r < 6; r++) {
      const ports = best[0].ports.map((p) => rotPort(p, r));
      const key = topologyKey(best[0].kind, ports);
      const variants = best.map((conn, i) => ({ conn, rotation: r, points: base[i].map((p) => rotatePoint(p, deg(60 * r))) }));
      const existing = out.get(key);
      if (existing) {
        // Another group already reached these ports at an earlier rotation; this rotation of this group adds its variants.
        if (!existing.variants.some((v) => best.includes(v.conn))) existing.variants.push(...variants);
        continue;
      }
      out.set(key, { kind: best[0].kind, family: best[0].family, ports, key, variants });
    }
  }
  return [...out.values()];
}

/**
 * All tiles made of up to `maxConnections` placements with distinct ports whose tracks stay `rules.clearance` apart,
 * one per rotation class, each with its best compatible choice of variants.
 */
export function combine(all: Placement[], rules: Rules, maxConnections: number): Tile[] {
  const n = all.length;
  const grids = all.map((p) => p.variants.map((v) => new PointGrid(v.points, rules.clearance)));
  const portSets = all.map((p) => new Set(p.ports.map(portKey)));
  // ok[i].get(j): the variant pairs (a, b) of placements i < j that keep clear of each other; absent if none do.
  const ok: Map<number, [number, number][]>[] = all.map(() => new Map());
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if ([...portSets[i]].some((k) => portSets[j].has(k))) continue;
      const pairs: [number, number][] = [];
      all[i].variants.forEach((_, a) =>
        all[j].variants.forEach((vj, b) => {
          if (!grids[i][a].anyCloser(vj.points, rules.clearance)) pairs.push([a, b]);
        }),
      );
      if (pairs.length) ok[i].set(j, pairs);
    }
  }

  const tiles = new Map<string, Tile>();
  /** Adds the tile made of these placements, if some choice of variants keeps clear; false if none does. */
  const consider = (members: number[]): boolean => {
    let bestChoice: number[] | null = null;
    let bestScore = Infinity;
    const pick = (k: number, choice: number[], total: number) => {
      if (total >= bestScore) return;
      if (k === members.length) {
        bestChoice = [...choice];
        bestScore = total;
        return;
      }
      const m = members[k];
      all[m].variants.forEach((v, vi) => {
        for (let x = 0; x < k; x++) {
          if (!ok[members[x]].get(m)!.some(([a, b]) => a === choice[x] && b === vi)) return;
        }
        pick(k + 1, [...choice, vi], total + score(v.conn));
      });
    };
    pick(0, [], 0);
    if (!bestChoice) return false;
    const choice: number[] = bestChoice;
    const items = members.map((m) => all[m]);
    const { key, mirrorKey } = tileKey(items);
    const existing = tiles.get(key);
    if (existing && existing.score <= bestScore) return true;
    const chosen = members.map((m, i) => all[m].variants[choice[i]].conn);
    const rotations = members.map((m, i) => all[m].variants[choice[i]].rotation);
    tiles.set(key, {
      key,
      mirrorKey,
      placements: items,
      chosen,
      rotations,
      pieces: addPieces(...chosen.map((c) => c.pieces)),
      error: Math.max(...chosen.map((c) => c.error)),
      minRadius: Math.min(...chosen.map((c) => c.minRadius)),
      printed: chosen.reduce((s, c) => s + c.printed, 0),
      families: [...new Set(items.map((p) => p.family))],
      score: bestScore,
    });
    return true;
  };

  const grow = (members: number[], candidates: number[]) => {
    if (members.length === maxConnections) return;
    for (let c = 0; c < candidates.length; c++) {
      const j = candidates[c];
      const next = [...members, j];
      if (!consider(next)) continue;
      grow(next, candidates.slice(c + 1).filter((k) => ok[j].has(k)));
    }
  };
  for (let i = 0; i < n; i++) {
    consider([i]);
    grow([i], [...ok[i].keys()]);
  }
  return [...tiles.values()];
}
