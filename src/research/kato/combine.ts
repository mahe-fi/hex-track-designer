/**
 * The KATO search, step 2: combine connections that don't conflict into tiles, merge rotations, and pair mirror images.
 */
import { deg, rotatePoint, type Point } from '../../geometry/pose';
import { portKey, type Port } from '../../geometry/ports';
import { score, trackPoints, type Connection, type Family } from './connections';
import type { Rules } from './search';
import { addPieces, type Pieces } from '../shared/pieces';
import { PointGrid } from '../shared/pointGrid';
import { rotPort, tileKey as sharedTileKey, topologyKey } from '../shared/tileKey';

interface Variant {
  conn: Connection;
  points: Point[];
}

/** A connection topology turned to one of the six rotations. */
export interface Placement {
  kind: string;
  family: Family;
  ports: Port[];
  rotation: number;
  key: string;
  variants: Variant[];
}

export interface Tile {
  key: string;
  mirrorKey: string;
  placements: Placement[];
  /** Chosen variant per placement (same order). */
  chosen: Connection[];
  pieces: Pieces;
  error: number;
  minRadius: number;
  curveRadius: number;
  expansion: boolean;
  families: Family[];
  /** Sum of the chosen connections' scores (lower is better). */
  score: number;
}

const mirrorKind = (k: string) => k.replace(/ L$/, ' R_').replace(/ R$/, ' L').replace(/ R_$/, ' R').replace(/^X15L$/, 'X15R_').replace(/^X15R$/, 'X15L').replace(/^X15R_$/, 'X15R');

/** A tile's key and its mirror image's key, with KATO's hands: L ↔ R, and X15L ↔ X15R. */
export function tileKey(items: { kind: string; ports: Port[] }[]): { key: string; mirrorKey: string } {
  return sharedTileKey(items, mirrorKind);
}

export function placements(conns: Connection[], variantsPerTopology = 3): Placement[] {
  const byTopo = new Map<string, Connection[]>();
  for (const c of conns) {
    const k = topologyKey(c.kind, c.ports);
    byTopo.set(k, [...(byTopo.get(k) ?? []), c]);
  }
  const out = new Map<string, Placement>();
  for (const group of byTopo.values()) {
    group.sort((a, b) => score(a) - score(b));
    const best = group.slice(0, variantsPerTopology);
    const base = best.map((c) => trackPoints(c.tracks));
    for (let r = 0; r < 6; r++) {
      const ports = best[0].ports.map((p) => rotPort(p, r));
      const key = topologyKey(best[0].kind, ports);
      if (out.has(key)) continue;
      out.set(key, {
        kind: best[0].kind,
        family: best[0].family,
        ports,
        rotation: r,
        key,
        variants: best.map((conn, i) => ({ conn, points: base[i].map((p) => rotatePoint(p, deg(60 * r))) })),
      });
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
  // ok[i][j]: variant pairs (vi, vj) that keep clear of each other; empty if the placements clash.
  const ok: Map<number, [number, number][]>[] = all.map(() => new Map());
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if ([...portSets[i]].some((k) => portSets[j].has(k))) continue;
      const pairs: [number, number][] = [];
      all[i].variants.forEach((_vi, a) =>
        all[j].variants.forEach((vj, b) => {
          if (!grids[i][a].anyCloser(vj.points, rules.clearance)) pairs.push([a, b]);
        }),
      );
      if (pairs.length) ok[i].set(j, pairs);
    }
  }

  const tiles = new Map<string, Tile>();
  const consider = (members: number[]) => {
    // Pick one variant per member so every pair is compatible, minimising the total score.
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
          const pairs = ok[members[x]].get(m)!;
          if (!pairs.some(([a, b]) => a === choice[x] && b === vi)) return;
        }
        pick(k + 1, [...choice, vi], total + score(v.conn));
      });
    };
    pick(0, [], 0);
    if (!bestChoice) return false;
    const chosenIdx: number[] = bestChoice;
    const items = members.map((m) => all[m]);
    const { key, mirrorKey } = tileKey(items);
    const existing = tiles.get(key);
    if (existing && existing.score <= bestScore) return true;
    const chosen = members.map((m, i) => all[m].variants[chosenIdx[i]].conn);
    tiles.set(key, {
      key,
      mirrorKey,
      placements: items,
      chosen,
      ...summary(chosen),
      families: [...new Set(items.map((p) => p.family))],
      score: bestScore,
    });
    return true;
  };

  const grow = (members: number[], candidates: number[]) => {
    for (let c = 0; c < candidates.length; c++) {
      const j = candidates[c];
      const next = [...members, j];
      if (!consider(next)) continue;
      if (next.length < maxConnections) grow(next, candidates.slice(c + 1).filter((k) => ok[j].has(k)));
    }
  };
  for (let i = 0; i < n; i++) {
    consider([i]);
    grow([i], [...ok[i].keys()]);
  }
  return [...tiles.values()];
}

function summary(chosen: Connection[]) {
  return {
    pieces: addPieces(...chosen.map((c) => c.pieces)),
    error: Math.max(...chosen.map((c) => c.error)),
    minRadius: Math.min(...chosen.map((c) => c.minRadius)),
    curveRadius: Math.min(...chosen.map((c) => c.curveRadius)),
    expansion: chosen.some((c) => c.expansion),
  };
}
