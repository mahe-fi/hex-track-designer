import { tileJunctions, tilePorts, tileTracks, tileType, type TileTrack } from '../catalog/tiles';
import { EDGES, hexKey, neighbor, type Edge } from '../geometry/hex';
import type { Point } from '../geometry/pose';
import { matingPort, portKey, type Port } from '../geometry/ports';
import { newTileId, overlappingIds, type PlacedTile } from './layout';
import type { LayoutSystem } from '../systems/types';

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

/** Heights closer than this (mm) count as the same, where track meets track. */
export const HEIGHT_TOLERANCE = 0.5;

/**
 * How much a curve of `radius` mm pulls, as extra grade (a fraction): the system's curve drag ÷ radius (for Hex TRAK,
 * 4.445 ÷ R, an N scale modellers' rule of thumb: R249 adds 1.8%, R216 2.1%). Straight track (Infinity): nothing.
 */
export function curveDrag(system: LayoutSystem, radius: number): number {
  return Number.isFinite(radius) ? system.sizes.curveDrag / radius : 0;
}

/**
 * The spacer under one track of a ramp tile (docs/multi-level.md §2.6): a track-wide strip on the tile's base, shaped
 * like the track, rising from its base height to its top height. Heights are mm above the base tile, which stands on
 * the ramp's low level.
 */
/** The shapes ramp spacers come in, one per kind of plain track (see PrimitiveSet.spacerShapes). */
export type SpacerShape = 'straight' | 'curve' | 'lane-curve' | 's-track' | 'wide-s';

export interface RampSpacer {
  shape: SpacerShape;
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
  /** The edge the climbing track comes in through from below, and the one it leaves through upwards. */
  entryEdge: Edge;
  exitEdge: Edge;
  entryHeight: number;
  exitHeight: number;
  /**
   * Per track, in the tile's track order: true when it climbs in this ramp, false when it is level track beside it or
   * climbs in another ramp sharing the tile.
   */
  rising: boolean[];
  /** For a tile that an earlier ramp lists too: its number there (e.g. "A1"), where its base tile is counted. */
  sharedWith?: string;
  /**
   * Height of the ends of the level tracks and junctions, by port key (see portKey); climbing track ends go by entry and exit. Tracks
   * that climb in another ramp sharing the tile aren't here.
   */
  levelPorts: ReadonlyMap<string, number>;
  /**
   * One spacer per climbing track, and a flat one per level track on a level above the ramp's base, in the tile's
   * track order. Level track on the base level needs none.
   */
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
  /** Why the ramp doesn't work (see chainRuns and rampShapes), or null when it does. */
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

const tileName = (system: LayoutSystem, tiles: PlacedTile[], i: number) => `tile ${i + 1} (${tileType(system, tiles[i].typeId).name})`;

const sameHex = (a: PlacedTile, b: PlacedTile) => a.q === b.q && a.r === b.r;

/** The edge of `a` that `b` lies across, or null when they aren't neighbours. */
function edgeTowards(a: PlacedTile, b: PlacedTile): Edge | null {
  return EDGES.find((e) => sameHex({ ...a, ...neighbor(a, e) }, b)) ?? null;
}

/** One track of a chain tile, in a run: its index in the tile's tracks, and its two ends in the run's direction. */
export interface RunPart {
  /** Position of the tile in the chain. */
  tile: number;
  /** Index of the track in the tile's tracks (tileTracks order). */
  track: number;
  /** The end the run comes in through (towards the start of the chain), and the end it leaves through. */
  from: Port;
  to: Port;
}

/** A run: track that continues from tile to tile of a chain, in chain order. A track that joins no other is a run alone. */
export type Run = RunPart[];

/** A chain's tracks per tile and the runs they form. */
export interface ChainRuns {
  tracks: TileTrack[][];
  /** Per tile, the ends of its junctions (turnouts, crossovers, wyes), which stay level (see rampShapes). */
  junctionEnds: Port[][];
  runs: Run[];
}

/**
 * Check tiles in chain order (§2.2) and follow their track from tile to tile: no two tiles on the same hex; each sharing
 * an edge with the next; some plain track on every tile. Junctions don't take part in runs: they can't climb. Tracks that meet across the edge between two chain
 * tiles belong to one run. Which runs climb is decided by where they lead (see rampShapes). The tiles' levels don't
 * matter. Other tiles may border the chain anywhere, including other tiles of the chain where no track runs between
 * them (a ramp curling round a hex). Returns the runs, or the first problem found, worded for the user.
 */
export function chainRuns(system: LayoutSystem, tiles: PlacedTile[]): ChainRuns | { problem: string } {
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

  const tracks: TileTrack[][] = [];
  const junctionEnds: Port[][] = [];
  for (let i = 0; i < n; i++) {
    const t = tiles[i];
    const found = tileTracks(system, tileType(system, t.typeId), t.rotation);
    const junctions = tileJunctions(system, tileType(system, t.typeId), t.rotation);
    if (found.length === 0) {
      return {
        problem:
          junctions.length > 0
            ? `${tileName(system, tiles, i)} has only a turnout, crossover or wye, and those can't climb.`
            : `${tileName(system, tiles, i)} has no track.`,
      };
    }
    tracks.push(found);
    junctionEnds.push(junctions.flat());
  }

  // The track of tile i + 1 that continues track k of tile i across their shared edge, and the end it comes in by.
  const next = (i: number, k: number): { track: number; from: Port } | null => {
    if (i + 1 >= n) return null;
    const out = tracks[i][k].ends.find((p) => p.edge === links[i]);
    if (!out) return null;
    const wanted = portKey(matingPort(out));
    for (const [m, tr] of tracks[i + 1].entries()) {
      const from = tr.ends.find((p) => portKey(p) === wanted);
      if (from) return { track: m, from };
    }
    return null;
  };
  const continued = new Set<string>(); // "i:k" of tracks that continue one in the tile before
  for (let i = 0; i + 1 < n; i++) {
    for (const k of tracks[i].keys()) {
      const c = next(i, k);
      if (c) continued.add(`${i + 1}:${c.track}`);
    }
  }
  const runs: Run[] = [];
  for (let i = 0; i < n; i++) {
    for (const [k, tr] of tracks[i].entries()) {
      if (continued.has(`${i}:${k}`)) continue;
      // A run starts here. It comes in by the end away from the next tile (or its first end on the last tile).
      const toNext = i + 1 < n ? tr.ends.find((p) => p.edge === links[i]) : undefined;
      let from = toNext ? (tr.ends[0] === toNext ? tr.ends[1] : tr.ends[0]) : tr.ends[0];
      let [tile, track] = [i, k];
      const run: Run = [];
      for (;;) {
        const ends = tracks[tile][track].ends;
        const to = portKey(ends[0]) === portKey(from) ? ends[1] : ends[0];
        run.push({ tile, track, from, to });
        if (tile + 1 >= n || to.edge !== links[tile]) break;
        const c = next(tile, track);
        if (!c) break;
        [tile, track, from] = [tile + 1, c.track, c.from];
      }
      runs.push(run);
    }
  }
  return { tracks, junctionEnds, runs };
}

/** How the track runs through one tile of a ramp, low end first. */
export interface RampTileShape {
  /** The edges the climbing track comes in through and leaves through. */
  entryEdge: Edge;
  exitEdge: Edge;
  tracks: TileTrack[];
  /** Per track: true when it climbs, false when it stays level. */
  rising: boolean[];
  /** Per track: the level a level track lies on; null for a climbing one. */
  levels: (number | null)[];
  /** The ends of the tile's junctions, which lie on the ramp's low level. */
  junctionEnds: Port[];
}

/** A chain that works as a ramp: which end is low, the levels it joins, and each tile's shape in chain order. */
export interface RampShape {
  lowFirst: boolean;
  lowLevel: number;
  highLevel: number;
  /** In the chain's own order; entry and exit already follow the climb. */
  tiles: RampTileShape[];
}

/** One plain track of a ramp tile, as "tile id:track index". */
const trackKey = (tileId: string, track: number) => `${tileId}:${track}`;

/** Where a track end leads: the ramp tiles' tracks it runs on through, in order, and the levels of the track it ends on. */
interface Reach {
  tracks: string[];
  levels: Set<number>;
}

/**
 * Functions finding where a track end (`end` of tile `t`) leads. `follow` follows the track through ramp tiles, which
 * have no level of their own, to where it ends: a tile that isn't a ramp tile (its level), a junction on a ramp tile
 * (which lies on the tile's level, the ramp's low level), or nothing; `seen` holds tracks already followed. `meets`
 * gives the levels of the tiles beyond the end that aren't ramp tiles. Tiles lying on top of others don't count.
 */
function trackFollower(system: LayoutSystem, layout: RampLayout, rampIds: ReadonlySet<string>) {
  const over = overlappingIds(layout.tiles);
  const byHex = new Map<string, PlacedTile[]>();
  for (const t of layout.tiles) if (!over.has(t.id)) byHex.set(hexKey(t), [...(byHex.get(hexKey(t)) ?? []), t]);
  const portKeys = new Map<string, Set<string>>();
  const portsOf = (t: PlacedTile) => {
    if (!portKeys.has(t.id)) portKeys.set(t.id, new Set(tilePorts(system, tileType(system, t.typeId), t.rotation).map(portKey)));
    return portKeys.get(t.id)!;
  };
  const beyond = (t: PlacedTile, end: Port) =>
    (byHex.get(hexKey(neighbor(t, end.edge))) ?? []).filter((o) => portsOf(o).has(portKey(matingPort(end))));
  const meets = (t: PlacedTile, end: Port) => new Set(beyond(t, end).filter((o) => !rampIds.has(o.id)).map((o) => o.level));
  const follow = (t: PlacedTile, end: Port, seen: Set<string>): Reach => {
    const wanted = portKey(matingPort(end));
    const there = beyond(t, end);
    const ramp = there.find((o) => rampIds.has(o.id));
    if (!ramp) return { tracks: [], levels: new Set(there.map((o) => o.level)) };
    const type = tileType(system, ramp.typeId);
    if (tileJunctions(system, type, ramp.rotation).some((ends) => ends.some((p) => portKey(p) === wanted))) {
      return { tracks: [], levels: new Set([ramp.level]) };
    }
    const tracks = tileTracks(system, type, ramp.rotation);
    const k = tracks.findIndex((tr) => tr.ends.some((p) => portKey(p) === wanted));
    const key = trackKey(ramp.id, k);
    if (k < 0 || seen.has(key)) return { tracks: [], levels: new Set() };
    seen.add(key);
    const [a, b] = tracks[k].ends;
    const rest = follow(ramp, portKey(a) === wanted ? b : a, seen);
    return { tracks: [key, ...rest.tracks], levels: rest.levels };
  };
  return { follow, meets };
}

/** A ramp's chain, checked (see chainRuns), with its tiles in chain order. */
type CheckedChain = { tiles: PlacedTile[]; chain: ChainRuns } | { problem: string };

/**
 * Which of each ramp's tracks climb, and where (§2.1, §2.2). Track is followed from tile to tile, through the tiles of
 * any ramp, to where it ends on a tile that isn't a ramp tile (tiles lying on top of others don't count). A track whose
 * two ends meet different levels climbs in one ramp only: the first, in ramp order, that it runs through from end to end
 * (all its tiles). Every climbing track of a ramp must go through the whole chain, all of them the same way between the
 * same edges. Every other track is level: on the level its end meets on its side of the climb, when it climbs in
 * another ramp; else on the level its ends meet, or the ramp's low level when they meet none. Junctions stay level too,
 * on the low level only: there is no spacer to raise them. A ramp needs at least one climbing track. Returns each
 * ramp's shape, or why it isn't a ramp.
 */
function rampShapes(system: LayoutSystem, layout: RampLayout, chains: CheckedChain[]): (RampShape | { problem: string })[] {
  const rampIds = new Set(layout.ramps.flatMap((r) => r.tileIds));
  const { follow, meets } = trackFollower(system, layout, rampIds);
  // Every run of every chain with the whole line of track it lies on: the tracks in order, and the levels at each end.
  const lines = chains.map((c) =>
    'problem' in c
      ? []
      : c.chain.runs.map((run) => {
          const own = run.map((p) => trackKey(c.tiles[p.tile].id, p.track));
          const [first, last] = [run[0], run[run.length - 1]];
          const before = follow(c.tiles[first.tile], first.from, new Set(own));
          const after = follow(c.tiles[last.tile], last.to, new Set([...own, ...before.tracks]));
          const tracks = [...[...before.tracks].reverse(), ...own, ...after.tracks];
          const pairs = [...before.levels].flatMap((a) => [...after.levels].filter((b) => b !== a).map((b) => [a, b] as const));
          return { own, tracks, start: before.levels, end: after.levels, pairs };
        }),
  );
  // The runs that go through a whole chain, by ramp.
  const fullRuns = chains.map((c, i) => ('problem' in c ? [] : lines[i].filter((_, r) => c.chain.runs[r].length === c.tiles.length)));
  // The ramp a line climbs in, and its tracks there: the first ramp with a whole run on it.
  const climberOf = (line: (typeof lines)[number][number]) => {
    if (line.pairs.length === 0) return null;
    const on = new Set(line.tracks);
    for (const [q, runs] of fullRuns.entries()) {
      const run = runs.find((l) => l.own.every((key) => on.has(key)));
      if (run) return { ramp: q, tracks: new Set(run.own) };
    }
    return null;
  };

  return chains.map((c, i): RampShape | { problem: string } => {
    if ('problem' in c) return c;
    const { tiles, chain } = c;
    const n = tiles.length;
    const climbers = lines[i].map(climberOf);
    const rising = chain.runs.flatMap((_, r) => (climbers[r]?.ramp === i && climbers[r]!.tracks.has(lines[i][r].own[0]) ? [r] : []));
    for (const [r, line] of lines[i].entries()) {
      if (line.pairs.length > 0 && !climbers[r]) {
        const tile = chain.runs[r][0].tile;
        return { problem: `Track on ${tileName(system, tiles, tile)} joins both levels but doesn't run through the whole ramp.` };
      }
    }
    if (rising.length === 0) {
      const r = lines[i].findIndex((_, r) => climbers[r] && chain.runs[r].length === n);
      if (r >= 0) {
        const { ramp, tracks } = climbers[r]!;
        const j = chain.runs[r].find((p) => tracks.has(trackKey(tiles[p.tile].id, p.track)))?.tile ?? 0;
        return { problem: `Track on ${tileName(system, tiles, j)} already climbs in ramp ${rampLetter(ramp)}.` };
      }
      return { problem: noClimb(system, tiles, chain, lines[i]) };
    }
    for (const r of rising) {
      if (lines[i][r].pairs.length > 1) return { problem: 'Each end meets track on both levels, so it isn\'t clear which end is low.' };
    }
    const [a, b] = lines[i][rising[0]].pairs[0];
    if (rising.some((r) => lines[i][r].pairs[0][0] !== a || lines[i][r].pairs[0][1] !== b)) {
      return { problem: "The ramp's tracks climb different ways." };
    }
    const lowFirst = a < b;
    const [lowLevel, highLevel] = [Math.min(a, b), Math.max(a, b)];

    const shapes: RampTileShape[] = [];
    for (let t = 0; t < n; t++) {
      const parts = rising.map((r) => chain.runs[r][t]);
      const [entry, exit] = [parts[0].from.edge, parts[0].to.edge];
      if (parts.some((p) => p.from.edge !== entry || p.to.edge !== exit)) {
        return { problem: `The climbing tracks on ${tileName(system, tiles, t)} run between different edges.` };
      }
      shapes.push({
        entryEdge: lowFirst ? entry : exit,
        exitEdge: lowFirst ? exit : entry,
        tracks: chain.tracks[t],
        rising: chain.tracks[t].map(() => false),
        levels: chain.tracks[t].map(() => lowLevel),
        junctionEnds: chain.junctionEnds[t],
      });
    }
    chain.runs.forEach((run, r) => {
      const line = lines[i][r];
      const climber = climbers[r];
      const climbs = rising.includes(r);
      // Where the line climbs in another ramp, track before the climb is on the start's level, track after on the end's.
      const at = climber ? line.tracks.map((key) => climber.tracks.has(key)) : [];
      const [lo, hi] = [at.indexOf(true), at.lastIndexOf(true)];
      const met = [...new Set([...line.start, ...line.end])];
      for (const part of run) {
        const x = line.tracks.indexOf(trackKey(tiles[part.tile].id, part.track));
        const side = !climber ? met : x < lo ? [...line.start] : x > hi ? [...line.end] : null;
        shapes[part.tile].rising[part.track] = climbs;
        // Null for track that climbs, here or in another ramp.
        shapes[part.tile].levels[part.track] = climbs || !side ? null : side.length === 1 ? side[0] : lowLevel;
      }
    });
    const below = shapes.findIndex((sh) => sh.levels.some((l) => l !== null && l < lowLevel));
    if (below >= 0) return { problem: `Level track on ${tileName(system, tiles, below)} would lie below the ramp's base.` };
    const offBase = chain.junctionEnds.findIndex((ends, t) =>
      ends.some((p) => [...meets(tiles[t], p)].some((l) => l !== lowLevel)),
    );
    if (offBase >= 0) {
      return { problem: `The junction on ${tileName(system, tiles, offBase)} meets track on another level; on a ramp tile it must stay on the ramp's low level.` };
    }
    return { lowFirst, lowLevel, highLevel, tiles: shapes };
  });
}

/** Each ramp's tiles in chain order and its runs (see chainRuns), or why they don't form a chain. */
function checkedChains(system: LayoutSystem, layout: RampLayout): CheckedChain[] {
  const byId = new Map(layout.tiles.map((t) => [t.id, t]));
  return layout.ramps.map((ramp) => {
    const found = ramp.tileIds.map((id) => byId.get(id));
    if (found.some((t) => !t)) return { problem: 'A tile of the ramp was deleted.' };
    const tiles = found as PlacedTile[];
    const chain = chainRuns(system, tiles);
    return 'problem' in chain ? chain : { tiles, chain };
  });
}

const RAMP_RULE = 'A ramp joins track on one level to track on another.';

/** Why no track of a chain climbs, worded as for a single run of track (the common case). */
function noClimb(
  system: LayoutSystem,
  tiles: PlacedTile[],
  chain: ChainRuns,
  ends: { start: Set<number>; end: Set<number> }[],
): string {
  const n = tiles.length;
  const r = chain.runs.findIndex((run) => run.length === n);
  if (r < 0) {
    // No track runs the whole chain: say where it stops.
    for (let i = 0; i + 1 < n; i++) {
      if (chain.runs.some((run) => run.some((p) => p.tile === i + 1) && run[0].tile <= i)) continue;
      const link = edgeTowards(tiles[i], tiles[i + 1])!;
      const leaves = chain.tracks[i].some((tr) => tr.ends.some((p) => p.edge === link));
      return leaves
        ? `The track doesn't line up between ${tileName(system, tiles, i)} and ${tileName(system, tiles, i + 1)}.`
        : `No track runs through the whole ramp: it leaves ${tileName(system, tiles, i)} through a side edge.`;
    }
  }
  const run = chain.runs[Math.max(r, 0)];
  const { start, end } = ends[Math.max(r, 0)];
  for (const [levels, i] of [
    [start, run[0].tile],
    [end, run[run.length - 1].tile],
  ] as const) {
    if (levels.size === 0) {
      const where = n === 1 ? `one end of ${tileName(system, tiles, i)}` : `the end of ${tileName(system, tiles, i)}`;
      return `The track at ${where} doesn't run into another tile. ${RAMP_RULE}`;
    }
  }
  return `Both ends of the track meet level ${[...start][0]}. ${RAMP_RULE}`;
}

/** True when track on `a` leaving through edge `e` lines up with track on `b`, whatever their levels. */
function tracksMeet(system: LayoutSystem, a: PlacedTile, e: Edge, b: PlacedTile): boolean {
  const into = new Set(tilePorts(system, tileType(system, b.typeId), b.rotation).map(portKey));
  return tilePorts(system, tileType(system, a.typeId), a.rotation).some((p) => p.edge === e && into.has(portKey(matingPort(p))));
}

/** True when track runs from `a` into `b`: neighbours, on any levels, with track meeting at the edge between them. */
function trackJoins(system: LayoutSystem, a: PlacedTile, b: PlacedTile): boolean {
  const e = edgeTowards(a, b);
  return e !== null && tracksMeet(system, a, e, b);
}

/**
 * Selected tiles in chain order, starting from one end: the track runs from each into the next, and no tile's track
 * runs into more than two of the others. Levels don't matter. Tiles that only border each other, with no track between
 * them, don't count, so a chain may curl round a hex. Null when the tiles don't form such a chain, or the track closes
 * into a loop.
 */
export function chainOrder(system: LayoutSystem, tiles: PlacedTile[]): PlacedTile[] | null {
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

/**
 * The ramp a selection stands for, to remove: one all of whose tiles are selected (the longest, if several), else the
 * ramp of a selected tile no other ramp shares, else the first ramp of a selected tile. Undefined when none is selected.
 */
export function rampOfSelection(layout: RampLayout, selectedIds: readonly string[]): Ramp | undefined {
  const whole = layout.ramps.filter((r) => r.tileIds.every((id) => selectedIds.includes(id)));
  if (whole.length > 0) return whole.reduce((a, b) => (b.tileIds.length > a.tileIds.length ? b : a));
  const owners = (id: string) => layout.ramps.filter((r) => r.tileIds.includes(id));
  const own = selectedIds.map(owners).find((rs) => rs.length === 1)?.[0];
  return own ?? selectedIds.map((id) => rampOf(layout, id)).find(Boolean);
}

/** Whether the selection is exactly the tiles of a ramp. */
export function isRampSelected(layout: RampLayout, selectedIds: readonly string[]): boolean {
  return layout.ramps.some((r) => r.tileIds.length === selectedIds.length && r.tileIds.every((id) => selectedIds.includes(id)));
}

/** The first ramp a tile belongs to, if any (a tile shared by two ramps belongs to both). */
export function rampOf(layout: RampLayout, tileId: string): Ramp | undefined {
  return layout.ramps.find((r) => r.tileIds.includes(tileId));
}

/**
 * Make the selected tiles a ramp (§2.1). They must form one continuous run of track (see chainOrder and chainRuns), and
 * some track must run into a tile on one level at one end and on another level at the other (see rampShapes). Tiles may
 * belong to other ramps too, as where two ramps leave the same double track (§2.2), as long as no track climbs in
 * two ramps and no other ramp breaks. The tiles move to the lower of the two levels, so a ramp sits on one level whichever its tiles
 * were placed on; its heights come from its ends. Returns the new layout, or the problem.
 */
export function makeRamp<L extends RampLayout>(system: LayoutSystem, layout: L, selectedIds: string[]): { layout: L } | { problem: string } {
  const selected = layout.tiles.filter((t) => selectedIds.includes(t.id));
  const order = chainOrder(system, selected);
  if (!order || order.length !== selected.length) {
    return { problem: "The tiles don't form one run of track: it must run through them all, from one end to the other, without branching or closing into a loop." };
  }
  if (layout.ramps.some((r) => r.tileIds.length === order.length && r.tileIds.every((id) => selectedIds.includes(id)))) {
    return { problem: 'These tiles are a ramp already.' };
  }
  // Its shape alongside the other ramps, whose tiles its track may run on through.
  const id = newRampId();
  const trial = { ...layout, ramps: [...layout.ramps, { id, tileIds: order.map((t) => t.id) }] };
  const ends = rampShapes(system, trial, checkedChains(system, trial))[layout.ramps.length];
  if ('problem' in ends) return ends;
  const ids = (ends.lowFirst ? order : [...order].reverse()).map((t) => t.id);
  const tiles = layout.tiles.map((t) => (selectedIds.includes(t.id) ? { ...t, level: ends.lowLevel } : t));
  const made = { ...layout, tiles, ramps: [...layout.ramps, { id, tileIds: ids }] };
  // With the other ramps: its climbing tracks mustn't climb in one of them already, nor may it break one.
  const before = rampStates(system, layout);
  const after = rampStates(system, made);
  const mine = after[after.length - 1];
  if (mine.problem) return { problem: mine.problem };
  const hurt = after.findIndex((st, i) => i < before.length && st.problem && !before[i].problem);
  if (hurt >= 0) return { problem: `That would break ramp ${rampLetter(hurt)}: ${after[hurt].problem}` };
  return { layout: made };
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

/**
 * Every ramp as it stands: its tiles' edges, heights, spacers and grades, or why it doesn't work (§2.3, §2.5).
 * Which tracks climb, and which end is low, is found from where the track leads (see rampShapes). The ramp rises from its low level to its high level
 * at an even grade along the track: each tile rises in proportion to its track length (the mean of its climbing tracks,
 * which share its edge heights), so a longer curve climbs more than a straight. Each track's own grade is the tile's rise
 * over its length, and its effective grade adds its curve drag.
 */
export function rampStates(system: LayoutSystem, layout: RampLayout): RampState[] {
  const limit = layout.gradeLimit / 100;
  // Every ramp's shape, then the climbing tracks claimed in ramp order: a track climbs in one ramp only.
  const chains = checkedChains(system, layout);
  const shapes = rampShapes(system, layout, chains).map((shape, i): { tiles: PlacedTile[]; shape: RampShape } | { problem: string } => {
    const c = chains[i];
    return 'problem' in shape ? shape : { tiles: (c as { tiles: PlacedTile[] }).tiles, shape };
  });
  const climbs = new Map<string, string>(); // "tile id:track index" of climbing tracks → the ramp's letter
  const claim = (tiles: PlacedTile[], shape: RampShape) =>
    shape.tiles.flatMap((c, j) => c.rising.flatMap((r, k) => (r ? [{ key: `${tiles[j].id}:${k}`, j }] : [])));
  shapes.forEach((sh, i) => {
    if ('problem' in sh) return;
    const taken = claim(sh.tiles, sh.shape).find(({ key }) => climbs.has(key));
    if (taken) {
      shapes[i] = { problem: `Track on ${tileName(system, sh.tiles, taken.j)} already climbs in ramp ${climbs.get(taken.key)}.` };
      return;
    }
    for (const { key } of claim(sh.tiles, sh.shape)) climbs.set(key, rampLetter(i));
  });
  const listed = new Map<string, string>(); // tile id → its number in the first ramp that lists it, e.g. "A1"

  return layout.ramps.map((ramp, i) => {
    const letter = rampLetter(i);
    const sh = shapes[i];
    if ('problem' in sh) return { ramp, letter, problem: sh.problem, grade: 0, tiles: [] };
    const { shape } = sh;
    // Low end first.
    const tiles = shape.lowFirst ? sh.tiles : [...sh.tiles].reverse();
    const chain = shape.lowFirst ? shape.tiles : [...shape.tiles].reverse();
    const { lowLevel, highLevel } = shape;
    const { levelSpacing } = system.sizes;
    const climbing = (c: RampTileShape) => c.tracks.filter((_, k) => c.rising[k]);
    const lengths = chain.map((c) => climbing(c).reduce((sum, tr) => sum + tr.length, 0) / climbing(c).length);
    const grade = ((highLevel - lowLevel) * levelSpacing) / lengths.reduce((a, b) => a + b, 0);
    const base = lowLevel * levelSpacing;
    let height = base;
    return {
      ramp,
      letter,
      problem: null,
      grade,
      tiles: chain.map((c, index): RampTile => {
        const rise = lengths[index] * grade;
        const [entryHeight, exitHeight] = [height, height + rise];
        height = exitHeight;
        const tileId = tiles[index].id;
        const sharedWith = listed.get(tileId);
        if (!sharedWith) listed.set(tileId, `${letter}${index + 1}`);
        const levelPorts = new Map<string, number>();
        const spacers = c.tracks.flatMap((tr, k): RampSpacer[] => {
          const shape = system.primitives.spacerShapes[tr.kind];
          if (!c.rising[k]) {
            if (climbs.has(`${tileId}:${k}`)) return []; // it climbs in another ramp, which places it
            const level = c.levels[k]!;
            for (const p of tr.ends) levelPorts.set(portKey(p), level * levelSpacing);
            // The first ramp to list the tile lists its level track's spacer, so it isn't counted twice.
            if (level === lowLevel || sharedWith) return [];
            // Level track above the base: a flat spacer the full height, the same either way round.
            const flat = (level - lowLevel) * levelSpacing;
            return [{ shape, radius: tr.minRadius, hand: null, length: tr.length, baseHeight: flat, topHeight: flat }];
          }
          const path = tr.ends[0].edge === c.entryEdge ? tr.path : [...tr.path].reverse();
          return [
            {
              shape,
              radius: tr.minRadius,
              hand: handOf(path),
              length: tr.length,
              baseHeight: entryHeight - base,
              topHeight: exitHeight - base,
            },
          ];
        });
        for (const p of c.junctionEnds) levelPorts.set(portKey(p), base);
        const grades = climbing(c).map((tr) => rise / tr.length);
        const effectiveGrade = Math.max(...climbing(c).map((tr) => rise / tr.length + curveDrag(system, tr.minRadius)));
        return {
          tileId,
          index,
          ...(sharedWith ? { sharedWith } : {}),
          entryEdge: c.entryEdge,
          exitEdge: c.exitEdge,
          entryHeight,
          exitHeight,
          rising: c.rising,
          levelPorts,
          spacers,
          grade: Math.max(...grades),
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

/** The tiles of working ramps by id; for a tile in two ramps, the first ramp's. */
export function rampTilesById(states: readonly RampState[]): Map<string, RampTile> {
  const byId = new Map<string, RampTile>();
  for (const t of states.flatMap((s) => s.tiles)) if (!byId.has(t.tileId)) byId.set(t.tileId, t);
  return byId;
}

/** Heights of a ramp tile's track ends, from every ramp it belongs to (see rampHeights). */
export interface TileHeights {
  /** Height of each track end, in mm above level 0, by port key (see portKey). */
  ports: ReadonlyMap<string, number>;
  /** A rough height for edges with no track: halfway up the first ramp's climb. */
  rough: number;
}

/**
 * The heights of every working ramp tile's track ends, by tile id, for the connection check: climbing tracks at the
 * height of their ramp at each end, level tracks at their level. A tile in two ramps gets each ramp's climbing track.
 */
export function rampHeights(system: LayoutSystem, layout: RampLayout, states: readonly RampState[]): Map<string, TileHeights> {
  const byId = new Map(layout.tiles.map((t) => [t.id, t]));
  const result = new Map<string, { ports: Map<string, number>; rough: number }>();
  for (const rt of states.flatMap((s) => s.tiles)) {
    const t = byId.get(rt.tileId)!;
    const entry = result.get(rt.tileId) ?? { ports: new Map<string, number>(), rough: (rt.entryHeight + rt.exitHeight) / 2 };
    const tracks = tileTracks(system, tileType(system, t.typeId), t.rotation);
    tracks.forEach((tr, k) => {
      if (!rt.rising[k]) return;
      for (const p of tr.ends) entry.ports.set(portKey(p), p.edge === rt.entryEdge ? rt.entryHeight : rt.exitHeight);
    });
    for (const [key, h] of rt.levelPorts) if (!entry.ports.has(key)) entry.ports.set(key, h);
    result.set(rt.tileId, entry);
  }
  return result;
}
