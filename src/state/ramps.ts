import { tilePorts, tileTracks, tileType, type TileTrack } from '../catalog/tiles';
import { EDGES, hexKey, neighbor, oppositeEdge, type Edge } from '../geometry/hex';
import { matingPort, portKey } from '../geometry/ports';
import { LEVEL_SPACING, LEVELS, newTileId, overlappingIds, type PlacedTile } from './layout';

// Ramps climb from one level to the next over a chain of tiles (docs/multi-level.md §2). A ramp is stored as its tile
// ids, low end first; everything else (edges, heights, grades) is worked out from the tiles, so it follows any change.
// Grades here are fractions (0.05 = 5%); the grade limit setting is in percent, as the user sees it.

/** A ramp: the ids of its tiles in chain order, low end first. */
export interface Ramp {
  id: string;
  tileIds: string[];
}

/** The layout parts ramps work on. */
export interface RampLayout {
  tiles: PlacedTile[];
  ramps: Ramp[];
  /** Steepest effective grade allowed before a ramp tile is marked steep, in percent. */
  gradeLimit: number;
}

/** The default grade limit, in percent (decided 2026-10-23). */
export const DEFAULT_GRADE_LIMIT = 5;
/** Fewest tiles in a ramp. One tile would climb a whole level at 24%, and its direction couldn't be told. */
export const MIN_RAMP_TILES = 2;
/** Heights closer than this (mm) count as the same, where track meets track. */
export const HEIGHT_TOLERANCE = 0.5;

/**
 * How much a curve of `radius` mm pulls, as extra grade (a fraction): 17.5 ÷ radius in inches, in percent, a rule of
 * thumb from N scale modellers (docs/background/clearances.md). R249 adds 1.8%, R216 2.1%; straight track nothing.
 */
export function curveDrag(radius: number): number {
  return Number.isFinite(radius) ? 0.175 / (radius / 25.4) : 0;
}

/** One tile of a working ramp. Heights are mm above the top of a level 0 tile. */
export interface RampTile {
  tileId: string;
  /** Position in the ramp, 0 at the low end. */
  index: number;
  /** The edge the track comes in through from below, and the one it leaves through upwards. */
  entryEdge: Edge;
  exitEdge: Edge;
  entryHeight: number;
  exitHeight: number;
  /** Height of the spacer under the tile's wedge, in mm; 0 for the first tile, which has none (§2.6). */
  spacer: number;
  /** Grade of the tile's steepest track (its rise over its track length). */
  grade: number;
  /** The steepest grade plus curve drag, over the tile's tracks. */
  effectiveGrade: number;
  /** True when the effective grade is above the layout's grade limit. */
  steep: boolean;
}

/** A ramp as it stands in the layout: working, or broken by a change, with the reason. */
export interface RampState {
  ramp: Ramp;
  /** A, B, C… in the order the ramps were made. */
  letter: string;
  /** Why the ramp doesn't work any more (see chainEdges), or null when it does. */
  problem: string | null;
  /** Rise per tile in mm (0 for a broken ramp). */
  step: number;
  /** The tiles, low end first; empty for a broken ramp. */
  tiles: RampTile[];
}

/**
 * The lower of the two levels a ramp built on `level` joins: a chain climbs to the level above, or on the top level
 * goes down to the level below. Either way it's the same ramp, with its low end on the lower level.
 */
export function rampBaseLevel(level: number): number {
  return level >= LEVELS[LEVELS.length - 1] ? level - 1 : level;
}

/** A ramp's letter from its position in the list: A to Z, then numbers. */
export function rampLetter(index: number): string {
  return index < 26 ? String.fromCharCode(65 + index) : String(index + 1);
}

const tileName = (tiles: PlacedTile[], i: number) => `tile ${i + 1} (${tileType(tiles[i].typeId).name})`;

const sameHex = (a: PlacedTile, b: PlacedTile) => a.q === b.q && a.r === b.r;

/** The edge of `a` that `b` lies across, or null when they aren't neighbours. */
function edgeTowards(a: PlacedTile, b: PlacedTile): Edge | null {
  return EDGES.find((e) => sameHex({ ...a, ...neighbor(a, e) }, b)) ?? null;
}

/** How the track runs through each tile of a chain that passes the ramp checks. */
export interface ChainTile {
  entryEdge: Edge;
  exitEdge: Edge;
  tracks: TileTrack[];
}

/**
 * Check tiles in chain order (low end first) as a ramp, and find the edges the track runs through (§2.2): at least
 * MIN_RAMP_TILES tiles on one level (see rampBaseLevel for the levels the ramp joins), no two on the same hex; each sharing an edge with the next; no
 * junctions; every track running along the chain, with no side exits; and the track lining up at every joint. Other
 * tiles may border the chain anywhere, including other tiles of the chain where no track runs between them (a ramp
 * curling round a hex): only the track counts.
 * Returns the edges per tile, or the first problem found, worded for the user.
 */
export function chainEdges(tiles: PlacedTile[]): { tiles: ChainTile[] } | { problem: string } {
  const n = tiles.length;
  if (n < MIN_RAMP_TILES) return { problem: `A ramp needs at least ${MIN_RAMP_TILES} tiles.` };
  if (tiles.some((t) => t.level !== tiles[0].level)) return { problem: 'The tiles are on different levels.' };

  const links: Edge[] = [];
  for (let i = 0; i + 1 < n; i++) {
    const e = edgeTowards(tiles[i], tiles[i + 1]);
    if (e === null) return { problem: `${tileName(tiles, i)} and ${tileName(tiles, i + 1)} don't share an edge.` };
    links.push(e);
  }
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (sameHex(tiles[i], tiles[j])) return { problem: `${tileName(tiles, i)} and ${tileName(tiles, j)} are on the same hex.` };
    }
  }

  const result: ChainTile[] = [];
  for (let i = 0; i < n; i++) {
    const t = tiles[i];
    const tracks = tileTracks(tileType(t.typeId), t.rotation);
    if (!tracks) return { problem: `${tileName(tiles, i)} has a turnout, crossover or wye; ramps can't.` };
    const prev = i > 0 ? oppositeEdge(links[i - 1]) : null;
    const next = i < n - 1 ? links[i] : null;
    // The edges the first track joins; every track must join the same two, and they must face the chain.
    const pair = tracks[0].ends.map((p) => p.edge);
    const sideExit = (tracks: TileTrack[]) =>
      tracks.some((tr) => {
        const edges = tr.ends.map((p) => p.edge);
        return !(edges.includes(pair[0]) && edges.includes(pair[1])) || pair[0] === pair[1];
      });
    if (sideExit(tracks) || (prev !== null && !pair.includes(prev)) || (next !== null && !pair.includes(next))) {
      return { problem: `Track leaves ${tileName(tiles, i)} through a side edge; on a ramp all track runs along the chain.` };
    }
    const entryEdge = prev ?? pair.find((e) => e !== next)!;
    const exitEdge = next ?? pair.find((e) => e !== prev)!;
    result.push({ entryEdge, exitEdge, tracks });
  }

  for (let i = 0; i + 1 < n; i++) {
    const out = result[i].tracks.flatMap((tr) => tr.ends.filter((p) => p.edge === result[i].exitEdge)).map(portKey);
    const into = result[i + 1].tracks
      .flatMap((tr) => tr.ends.filter((p) => p.edge === result[i + 1].entryEdge))
      .map((p) => portKey(matingPort(p)));
    if (out.length !== into.length || !out.every((k) => into.includes(k))) {
      return { problem: `The track doesn't line up between ${tileName(tiles, i)} and ${tileName(tiles, i + 1)}.` };
    }
  }
  return { tiles: result };
}

/** True when track on `a` leaving through edge `e` lines up with track on `b`, whatever their levels. */
function tracksMeet(a: PlacedTile, e: Edge, b: PlacedTile): boolean {
  const into = new Set(tilePorts(tileType(b.typeId), b.rotation).map(portKey));
  return tilePorts(tileType(a.typeId), a.rotation).some((p) => p.edge === e && into.has(portKey(matingPort(p))));
}

/** True when track runs from `a` into `b`: neighbours on one level, with track meeting at the edge between them. */
function trackJoins(a: PlacedTile, b: PlacedTile): boolean {
  const e = a.level === b.level ? edgeTowards(a, b) : null;
  return e !== null && tracksMeet(a, e, b);
}

/**
 * Selected tiles in chain order, starting from one end: the track runs from each into the next, and no tile's track
 * runs into more than two of the others. Tiles that only border each other, with no track between them, don't count,
 * so a chain may curl round a hex. Null when the tiles don't form such a chain, or the track closes into a loop.
 */
export function chainOrder(tiles: PlacedTile[]): PlacedTile[] | null {
  if (tiles.length <= 1) return [...tiles];
  const neighbours = tiles.map((a) => tiles.filter((b) => b !== a && trackJoins(a, b)));
  if (neighbours.some((ns) => ns.length > 2)) return null;
  const start = tiles.find((_, i) => neighbours[i].length === 1);
  if (!start) return null;
  const order = [start];
  for (;;) {
    const last = order[order.length - 1];
    const next = neighbours[tiles.indexOf(last)].find((t) => !order.includes(t));
    if (!next) break;
    order.push(next);
  }
  return order.length === tiles.length ? order : null;
}

/** The ramp a tile belongs to, if any. */
export function rampOf(layout: RampLayout, tileId: string): Ramp | undefined {
  return layout.ramps.find((r) => r.tileIds.includes(tileId));
}

/**
 * Make the selected tiles a ramp (§2.1). They must form a chain that passes the checks (see chainEdges) and not belong
 * to a ramp already. The low end is the end whose track runs on into a tile on the lower of the two levels the ramp
 * joins (or whose other end runs into one on the upper level; see rampBaseLevel); only tiles the track lines up with count, as both ends may face the same hex
 * when a ramp climbs over its own start. When that doesn't decide it, the end selected first. Returns the new layout,
 * or the problem.
 */
export function makeRamp<L extends RampLayout>(layout: L, selectedIds: string[]): { layout: L } | { problem: string } {
  const selected = layout.tiles.filter((t) => selectedIds.includes(t.id));
  const taken = selected.map((t) => layout.ramps.findIndex((r) => r.tileIds.includes(t.id))).find((i) => i >= 0);
  if (taken !== undefined) return { problem: `Some of the tiles are already part of ramp ${rampLetter(taken)}.` };
  const order = chainOrder(selected);
  if (!order || order.length !== selected.length) {
    return { problem: "The tiles don't form one chain: the track must run through them all, from one end to the other, without branching or closing into a loop." };
  }
  const checked = chainEdges(order);
  if ('problem' in checked) return checked;

  const level = rampBaseLevel(order[0].level);
  const others = layout.tiles.filter((t) => !selectedIds.includes(t.id));
  const outside = (t: PlacedTile, e: Edge, lv: number) =>
    others.some((o) => o.level === lv && hexKey(o) === hexKey(neighbor(t, e)) && tracksMeet(t, e, o));
  const first = order[0];
  const last = order[order.length - 1];
  const [entry, exit] = [checked.tiles[0].entryEdge, checked.tiles[order.length - 1].exitEdge];
  const firstLow = outside(first, entry, level);
  const lastLow = outside(last, exit, level);
  const firstHigh = outside(first, entry, level + 1);
  const lastHigh = outside(last, exit, level + 1);
  let reverse: boolean;
  if (firstLow !== lastLow) reverse = lastLow;
  else if (firstHigh !== lastHigh) reverse = firstHigh;
  else reverse = selectedIds.indexOf(last.id) < selectedIds.indexOf(first.id);
  const ids = (reverse ? [...order].reverse() : order).map((t) => t.id);
  return { layout: { ...layout, ramps: [...layout.ramps, { id: newRampId(), tileIds: ids }] } };
}

/** A new ramp id. */
export function newRampId(): string {
  return `r${newTileId().slice(1)}`;
}

/** Swap a ramp's low and high ends. */
export function reverseRamp<L extends RampLayout>(layout: L, rampId: string): L {
  return { ...layout, ramps: layout.ramps.map((r) => (r.id === rampId ? { ...r, tileIds: [...r.tileIds].reverse() } : r)) };
}

/**
 * Remove ramps none of whose tiles are left, e.g. after deleting the whole ramp. A ramp with some tiles left stays, as
 * broken, so it can be fixed; with none there's nothing to fix or show. Returns the layout itself when none go.
 */
export function withoutEmptyRamps<L extends RampLayout>(layout: L): L {
  const ids = new Set(layout.tiles.map((t) => t.id));
  const kept = layout.ramps.filter((r) => r.tileIds.some((id) => ids.has(id)));
  return kept.length === layout.ramps.length ? layout : { ...layout, ramps: kept };
}

/** Remove a ramp; its tiles stay where they are, as plain tiles. */
export function removeRamp<L extends RampLayout>(layout: L, rampId: string): L {
  return { ...layout, ramps: layout.ramps.filter((r) => r.id !== rampId) };
}

/**
 * Every ramp as it stands: its tiles' edges, heights, spacers and grades, or why it's broken (§2.3, §2.5).
 * A ramp of n tiles joining levels B and B + 1 (B from rampBaseLevel) rises LEVEL_SPACING in n equal steps from
 * B × LEVEL_SPACING, low end first, whichever of the two levels its tiles were built on; a tile's grade is the step
 * over the length of its shortest track, and its effective grade adds the curve drag of each track.
 */
export function rampStates(layout: RampLayout): RampState[] {
  const byId = new Map(layout.tiles.map((t) => [t.id, t]));
  const limit = layout.gradeLimit / 100;
  return layout.ramps.map((ramp, i) => {
    const letter = rampLetter(i);
    const broken = (problem: string): RampState => ({ ramp, letter, problem, step: 0, tiles: [] });
    const tiles = ramp.tileIds.map((id) => byId.get(id));
    if (tiles.some((t) => !t)) return broken('A tile of the ramp was deleted.');
    const checked = chainEdges(tiles as PlacedTile[]);
    if ('problem' in checked) return broken(checked.problem);
    const step = LEVEL_SPACING / tiles.length;
    const base = rampBaseLevel(tiles[0]!.level) * LEVEL_SPACING;
    return {
      ramp,
      letter,
      problem: null,
      step,
      tiles: checked.tiles.map((c, index) => {
        const grade = Math.max(...c.tracks.map((tr) => step / tr.length));
        const effectiveGrade = Math.max(...c.tracks.map((tr) => step / tr.length + curveDrag(tr.minRadius)));
        return {
          tileId: tiles[index]!.id,
          index,
          entryEdge: c.entryEdge,
          exitEdge: c.exitEdge,
          entryHeight: base + index * step,
          exitHeight: base + (index + 1) * step,
          spacer: index * step,
          grade,
          effectiveGrade,
          steep: effectiveGrade > limit + 1e-9,
        };
      }),
    };
  });
}

/**
 * Tiles in conflict with a ramp: on another level, on a hex that holds a ramp tile (§2.4). Levels may only cross where
 * both are flat, so these are marked like overlapping tiles. Broken ramps count too, as the ramp is still there.
 */
export function rampConflictIds(layout: RampLayout): Set<string> {
  const rampIds = new Set(layout.ramps.flatMap((r) => r.tileIds));
  const rampTiles = layout.tiles.filter((t) => rampIds.has(t.id));
  return new Set(
    layout.tiles.filter((t) => !rampIds.has(t.id) && rampTiles.some((r) => sameHex(r, t) && r.level !== t.level)).map((t) => t.id),
  );
}

/** Every tile drawn red: lying on another tile on its level (see overlappingIds), or above or below a ramp. */
export function conflictIds(layout: RampLayout): Set<string> {
  return new Set([...overlappingIds(layout.tiles), ...rampConflictIds(layout)]);
}

/** The tiles of working ramps by id, for the connection check (see checkConnections). */
export function rampTilesById(states: readonly RampState[]): Map<string, RampTile> {
  return new Map(states.flatMap((s) => s.tiles.map((t) => [t.tileId, t] as const)));
}
