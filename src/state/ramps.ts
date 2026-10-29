import { tilePorts, tileTracks, tileType, type TileTrack } from '../catalog/tiles';
import { EDGES, hexKey, neighbor, oppositeEdge, type Edge } from '../geometry/hex';
import type { Point } from '../geometry/pose';
import { matingPort, portKey } from '../geometry/ports';
import { LEVEL_SPACING, newTileId, overlappingIds, type PlacedTile } from './layout';
import type { TrackSystem } from '../systems/types';

// Ramps join track on one level to track on another over a chain of tiles (docs/multi-level.md §2). A ramp is stored as
// its tile ids in chain order and has no direction of its own: which end is low comes from the tiles its track runs
// into at each end, worked out afresh after every change, like the edges, heights and grades.
// Grades here are fractions (0.05 = 5%); the grade limit setting is in percent, as the user sees it.

/** A ramp: the ids of its tiles in chain order, from either end. */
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
/** Heights closer than this (mm) count as the same, where track meets track. */
export const HEIGHT_TOLERANCE = 0.5;

/** Curve drag constant in mm: a curve of radius R mm pulls like an extra grade of CURVE_DRAG ÷ R. */
export const CURVE_DRAG = 4.445;

/**
 * How much a curve of `radius` mm pulls, as extra grade (a fraction): CURVE_DRAG ÷ radius, an N scale modellers' rule
 * of thumb (docs/background/clearances.md). R249 adds 1.8%, R216 2.1%; straight track (Infinity) nothing.
 */
export function curveDrag(radius: number): number {
  return Number.isFinite(radius) ? CURVE_DRAG / radius : 0;
}

/**
 * The spacer under one track of a ramp tile (docs/multi-level.md §2.6): a track-wide strip on the tile's base, shaped
 * like the track, rising from its base height to its top height. Heights are mm above the base tile, which stands on
 * the ramp's low level.
 */
export interface RampSpacer {
  shape: 'straight' | 'curve' | 's-track' | 'wide-s';
  /** Radius of its curves in mm; Infinity for a straight. */
  radius: number;
  /** Which way it turns (a curve) or shifts (an S) going uphill; null for a straight. Left and right are mirror images. */
  hand: 'left' | 'right' | null;
  /** Track length along it, in mm. */
  length: number;
  /** Height of the track at the spacer's low end, and at its high end. */
  baseHeight: number;
  topHeight: number;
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
  /** One spacer per track, in the tile's track order. */
  spacers: RampSpacer[];
  /** Grade of the tile's steepest track (its rise over its track length). */
  grade: number;
  /** The steepest grade plus curve drag, over the tile's tracks. */
  effectiveGrade: number;
  /** True when the effective grade is above the layout's grade limit. */
  steep: boolean;
  /** The levels the ramp joins, at its low and high end. */
  lowLevel: number;
  highLevel: number;
}

/** A ramp as it stands in the layout: working, or broken by a change, with the reason. */
export interface RampState {
  ramp: Ramp;
  /** A, B, C… in the order the ramps were made. */
  letter: string;
  /** Why the ramp doesn't work (see chainEdges and rampEnds), or null when it does. */
  problem: string | null;
  /** The ramp's grade along its track, the same on every tile (0 for a broken ramp). */
  grade: number;
  /** The tiles, low end first; empty for a broken ramp. */
  tiles: RampTile[];
}

/** A ramp's letter from its position in the list: A to Z, then numbers. */
export function rampLetter(index: number): string {
  return index < 26 ? String.fromCharCode(65 + index) : String(index + 1);
}

const tileName = (system: TrackSystem, tiles: PlacedTile[], i: number) => `tile ${i + 1} (${tileType(system, tiles[i].typeId).name})`;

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
 * Check tiles in chain order as one continuous run of track, and find the edges it runs through (§2.2): no two tiles on
 * the same hex; each sharing an edge with the next; no junctions; every track running along the chain, with no side
 * exits; and the track lining up at every joint. The tiles' levels don't matter. Other tiles may border the chain
 * anywhere, including other tiles of the chain where no track runs between them (a ramp curling round a hex): only the
 * track counts. Entry and exit edges follow the given order. Returns the edges per tile, or the first problem found,
 * worded for the user.
 */
export function chainEdges(system: TrackSystem, tiles: PlacedTile[]): { tiles: ChainTile[] } | { problem: string } {
  const n = tiles.length;
  if (n === 0) return { problem: 'Select the tiles of the ramp first.' };

  const links: Edge[] = [];
  for (let i = 0; i + 1 < n; i++) {
    const e = edgeTowards(tiles[i], tiles[i + 1]);
    if (e === null) return { problem: `${tileName(system, tiles, i)} and ${tileName(system, tiles, i + 1)} don't share an edge.` };
    links.push(e);
  }
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (sameHex(tiles[i], tiles[j])) return { problem: `${tileName(system, tiles, i)} and ${tileName(system, tiles, j)} are on the same hex.` };
    }
  }

  const result: ChainTile[] = [];
  for (let i = 0; i < n; i++) {
    const t = tiles[i];
    const tracks = tileTracks(system, tileType(system, t.typeId), t.rotation);
    if (!tracks) return { problem: `${tileName(system, tiles, i)} has a turnout, crossover or wye; ramps can't.` };
    if (tracks.length === 0) return { problem: `${tileName(system, tiles, i)} has no track.` };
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
      return { problem: `Track leaves ${tileName(system, tiles, i)} through a side edge; on a ramp all track runs along the chain.` };
    }
    const other = (e: Edge) => (pair[0] === e ? pair[1] : pair[0]);
    const entryEdge = prev ?? (next !== null ? other(next) : pair[0]); // a single tile runs from its first track's start
    const exitEdge = next ?? other(entryEdge);
    result.push({ entryEdge, exitEdge, tracks });
  }

  for (let i = 0; i + 1 < n; i++) {
    const out = result[i].tracks.flatMap((tr) => tr.ends.filter((p) => p.edge === result[i].exitEdge)).map(portKey);
    const into = result[i + 1].tracks
      .flatMap((tr) => tr.ends.filter((p) => p.edge === result[i + 1].entryEdge))
      .map((p) => portKey(matingPort(p)));
    if (out.length !== into.length || !out.every((k) => into.includes(k))) {
      return { problem: `The track doesn't line up between ${tileName(system, tiles, i)} and ${tileName(system, tiles, i + 1)}.` };
    }
  }
  return { tiles: result };
}

/** True when track on `a` leaving through edge `e` lines up with track on `b`, whatever their levels. */
function tracksMeet(system: TrackSystem, a: PlacedTile, e: Edge, b: PlacedTile): boolean {
  const into = new Set(tilePorts(system, tileType(system, b.typeId), b.rotation).map(portKey));
  return tilePorts(system, tileType(system, a.typeId), a.rotation).some((p) => p.edge === e && into.has(portKey(matingPort(p))));
}

/** True when track runs from `a` into `b`: neighbours, on any levels, with track meeting at the edge between them. */
function trackJoins(system: TrackSystem, a: PlacedTile, b: PlacedTile): boolean {
  const e = edgeTowards(a, b);
  return e !== null && tracksMeet(system, a, e, b);
}

/**
 * Selected tiles in chain order, starting from one end: the track runs from each into the next, and no tile's track
 * runs into more than two of the others. Levels don't matter. Tiles that only border each other, with no track between
 * them, don't count, so a chain may curl round a hex. Null when the tiles don't form such a chain, or the track closes
 * into a loop.
 */
export function chainOrder(system: TrackSystem, tiles: PlacedTile[]): PlacedTile[] | null {
  if (tiles.length <= 1) return [...tiles];
  const neighbours = tiles.map((a) => tiles.filter((b) => b !== a && trackJoins(system, a, b)));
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

const RAMP_RULE = 'A ramp joins track on one level to track on another.';

/**
 * Where a chain's track leads at its two ends (§2.1): the levels of the tiles it runs into there (tiles the track lines
 * up with, not ramp tiles or tiles lying on top of others). One end must meet one level and the other end another;
 * the low end is the one on the lower level. `skip` holds the ids that don't count: the chain itself and other ramps.
 * Returns whether the first tile is at the low end, and the two levels, or why the ends don't qualify.
 */
export function rampEnds(
  system: TrackSystem,
  layout: RampLayout,
  tiles: PlacedTile[],
  chain: ChainTile[],
  skip: ReadonlySet<string>,
): { lowFirst: boolean; lowLevel: number; highLevel: number } | { problem: string } {
  const over = overlappingIds(layout.tiles);
  const levelsAt = (t: PlacedTile, e: Edge) =>
    new Set(
      layout.tiles
        .filter((o) => !skip.has(o.id) && !over.has(o.id) && hexKey(o) === hexKey(neighbor(t, e)) && tracksMeet(system, t, e, o))
        .map((o) => o.level),
    );
  const last = tiles.length - 1;
  const first = levelsAt(tiles[0], chain[0].entryEdge);
  const final = levelsAt(tiles[last], chain[last].exitEdge);
  for (const [levels, i] of [
    [first, 0],
    [final, last],
  ] as const) {
    if (levels.size === 0) {
      const where = tiles.length === 1 ? `one end of ${tileName(system, tiles, i)}` : `the end of ${tileName(system, tiles, i)}`;
      return { problem: `The track at ${where} doesn't run into another tile. ${RAMP_RULE}` };
    }
  }
  const pairs = [...first].flatMap((a) => [...final].filter((b) => b !== a).map((b) => [a, b] as const));
  if (pairs.length === 0) return { problem: `Both ends of the track meet level ${[...first][0]}. ${RAMP_RULE}` };
  if (pairs.length > 1) return { problem: 'Each end meets track on both levels, so it isn\'t clear which end is low.' };
  const [a, b] = pairs[0];
  return { lowFirst: a < b, lowLevel: Math.min(a, b), highLevel: Math.max(a, b) };
}

/**
 * Make the selected tiles a ramp (§2.1). They must form one continuous run of track (see chainOrder and chainEdges),
 * not belong to a ramp already, and the track must run into a tile on one level at one end and on another level at the
 * other (see rampEnds). The tiles move to the lower of the two levels, so a ramp sits on one level whichever its tiles
 * were placed on; its heights come from its ends. Returns the new layout, or the problem.
 */
export function makeRamp<L extends RampLayout>(system: TrackSystem, layout: L, selectedIds: string[]): { layout: L } | { problem: string } {
  const selected = layout.tiles.filter((t) => selectedIds.includes(t.id));
  const taken = selected.map((t) => layout.ramps.findIndex((r) => r.tileIds.includes(t.id))).find((i) => i >= 0);
  if (taken !== undefined) return { problem: `Some of the tiles are already part of ramp ${rampLetter(taken)}.` };
  const order = chainOrder(system, selected);
  if (!order || order.length !== selected.length) {
    return { problem: "The tiles don't form one run of track: it must run through them all, from one end to the other, without branching or closing into a loop." };
  }
  const checked = chainEdges(system, order);
  if ('problem' in checked) return checked;
  const skip = new Set([...selectedIds, ...layout.ramps.flatMap((r) => r.tileIds)]);
  const ends = rampEnds(system, layout, order, checked.tiles, skip);
  if ('problem' in ends) return ends;
  const ids = (ends.lowFirst ? order : [...order].reverse()).map((t) => t.id);
  const tiles = layout.tiles.map((t) => (selectedIds.includes(t.id) ? { ...t, level: ends.lowLevel } : t));
  return { layout: { ...layout, tiles, ramps: [...layout.ramps, { id: newRampId(), tileIds: ids }] } };
}

/** A new ramp id. */
export function newRampId(): string {
  return `r${newTileId().slice(1)}`;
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

/** How a track turns or shifts going from the start of `path` to its end: to the right or left; null when straight. */
function handOf(path: readonly Point[]): 'left' | 'right' | null {
  const [a, b, end] = [path[0], path[1], path[path.length - 1]];
  // Where the end lies relative to the starting direction; y points down on screen, so positive means right.
  const side = (b.x - a.x) * (end.y - a.y) - (b.y - a.y) * (end.x - a.x);
  return Math.abs(side) < 1e-6 ? null : side > 0 ? 'right' : 'left';
}

const SPACER_SHAPES: Record<TileTrack['kind'], RampSpacer['shape']> = {
  straight: 'straight',
  curve60: 'curve',
  sTrack: 's-track',
  wideS: 'wide-s',
  // Junctions never reach a ramp (chainEdges refuses them); listed only so every kind has a shape.
  compactTurnout: 'straight',
  turnout4: 'straight',
  wye: 'straight',
  crossover: 'straight',
  turnout6: 'straight',
  wyeLadder: 'straight',
};

/**
 * Every ramp as it stands: its tiles' edges, heights, spacers and grades, or why it doesn't work (§2.3, §2.5).
 * The low end is found from the track at its ends (see rampEnds). The ramp rises from its low level to its high level
 * at an even grade along the track: each tile rises in proportion to its track length (the mean of its tracks, which
 * share its edge heights), so a longer curve climbs more than a straight. Each track's own grade is the tile's rise
 * over its length, and its effective grade adds its curve drag.
 */
export function rampStates(system: TrackSystem, layout: RampLayout): RampState[] {
  const byId = new Map(layout.tiles.map((t) => [t.id, t]));
  const limit = layout.gradeLimit / 100;
  const rampIds = new Set(layout.ramps.flatMap((r) => r.tileIds));
  return layout.ramps.map((ramp, i) => {
    const letter = rampLetter(i);
    const broken = (problem: string): RampState => ({ ramp, letter, problem, grade: 0, tiles: [] });
    const found = ramp.tileIds.map((id) => byId.get(id));
    if (found.some((t) => !t)) return broken('A tile of the ramp was deleted.');
    const checked = chainEdges(system, found as PlacedTile[]);
    if ('problem' in checked) return broken(checked.problem);
    const ends = rampEnds(system, layout, found as PlacedTile[], checked.tiles, rampIds);
    if ('problem' in ends) return broken(ends.problem);
    // Low end first: the other way round, each tile's track comes in through its exit edge and leaves through its entry.
    const tiles = ends.lowFirst ? (found as PlacedTile[]) : [...(found as PlacedTile[])].reverse();
    const chain = ends.lowFirst
      ? checked.tiles
      : [...checked.tiles].reverse().map((c) => ({ ...c, entryEdge: c.exitEdge, exitEdge: c.entryEdge }));
    const { lowLevel, highLevel } = ends;
    const lengths = chain.map((c) => c.tracks.reduce((sum, tr) => sum + tr.length, 0) / c.tracks.length);
    const grade = ((highLevel - lowLevel) * LEVEL_SPACING) / lengths.reduce((a, b) => a + b, 0);
    const base = lowLevel * LEVEL_SPACING;
    let height = base;
    return {
      ramp,
      letter,
      problem: null,
      grade,
      tiles: chain.map((c, index) => {
        const rise = lengths[index] * grade;
        const [entryHeight, exitHeight] = [height, height + rise];
        height = exitHeight;
        const spacers = c.tracks.map((tr): RampSpacer => {
          const path = tr.ends[0].edge === c.entryEdge ? tr.path : [...tr.path].reverse();
          return {
            shape: SPACER_SHAPES[tr.kind],
            radius: tr.minRadius,
            hand: handOf(path),
            length: tr.length,
            baseHeight: entryHeight - base,
            topHeight: exitHeight - base,
          };
        });
        const effectiveGrade = Math.max(...c.tracks.map((tr) => rise / tr.length + curveDrag(tr.minRadius)));
        return {
          tileId: tiles[index].id,
          index,
          entryEdge: c.entryEdge,
          exitEdge: c.exitEdge,
          entryHeight,
          exitHeight,
          spacers,
          grade: Math.max(...c.tracks.map((tr) => rise / tr.length)),
          effectiveGrade,
          steep: effectiveGrade > limit + 1e-9,
          lowLevel,
          highLevel,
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
