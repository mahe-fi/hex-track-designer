import { deg, type Point, type Segment } from '../geometry/pose';
import { portKey, rotatePort, type Port } from '../geometry/ports';
import { assemblyPorts, mirrorPlacement, type Placement } from '../geometry/primitives';
import { mergeAssemblies, pieceRoutes, rotateAssembly, sampleRoute, type Assembly } from '../geometry/track';
import type { TrackSystem, TrackSystemParts } from '../systems/types';

// A track system's tile catalog: checking it, finding tiles, their track, ports, rotations and mirror images.
// Every function takes the system the tiles belong to.

/** The category of tiles with no track, used to fill out a layout; the only tiles allowed no primitives. */
const SCENERY = 'scenery';

/** Most tiles one palette tab can show without scrolling (measured at 1280 × 800 with the 220 px palette). */
export const MAX_TILES_PER_TAB = 8;

export interface TileType {
  id: string;
  name: string;
  /** One of the system's categories (palette tabs). */
  category: string;
  /** Primitives with their rotation inside the tile (0..5, in 60° steps clockwise). */
  primitives: Placement[];
  /** The tile's mirror image, if it has one (set from `mirrorOf` in tiles.json). */
  companionId?: string;
  label?: string;
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isStep = (v: unknown, min: number, max: number) => Number.isInteger(v) && (v as number) >= min && (v as number) <= max;

/** Problems with one primitive placement, described for an error message. */
function primitiveProblems(parts: TrackSystemParts, placement: unknown): string[] {
  if (!isRecord(placement) || !isRecord(placement.prim)) return ['a primitive entry is not { prim, rotation }'];
  const { prim, rotation } = placement;
  const problems: string[] = [];
  if (!parts.primitives.kinds.includes(prim.kind as string)) problems.push(`unknown primitive kind "${String(prim.kind)}"`);
  if (!isStep(rotation, 0, 5)) problems.push(`rotation ${String(rotation)} is not 0..5`);
  if ('offset' in prim && !isStep(prim.offset, -parts.grid.maxOffset, parts.grid.maxOffset)) problems.push(`offset ${String(prim.offset)} is out of range`);
  for (const side of ['dir', 'hand'] as const) {
    if (side in prim && prim[side] !== 'L' && prim[side] !== 'R') problems.push(`${side} must be "L" or "R"`);
  }
  return problems;
}

/**
 * Check tile catalog data (the parsed tiles.json) and return the tile types.
 * An entry is either a full tile ({ id, name, category, primitives }; only scenery tiles have no primitives) or the
 * mirror image of one ({ id, name, mirrorOf }): its category and primitives are derived, and the two become each
 * other's companions.
 * Throws one error listing every problem, so a broken catalog fails at startup with a clear message.
 * Track geometry (ports, clearance) is checked by the catalog tests instead.
 */
export function checkCatalog(parts: TrackSystemParts, data: unknown): TileType[] {
  const categoryIds = parts.categories.map((c) => c.id);
  if (!Array.isArray(data)) throw new Error('Tile catalog must be an array');
  const problems: string[] = [];
  const ids = new Map<string, Record<string, unknown>>();
  data.forEach((t, i) => {
    if (!isRecord(t) || typeof t.id !== 'string' || !t.id) {
      problems.push(`entry ${i}: missing id`);
      return;
    }
    const at = (msg: string) => problems.push(`${t.id}: ${msg}`);
    if (ids.has(t.id)) at('duplicate id');
    ids.set(t.id, t);
    if (typeof t.name !== 'string' || !t.name) at('missing name');
    if ('companionId' in t) at('companionId is derived from mirrorOf; remove it');
    if (t.mirrorOf !== undefined) {
      if ('category' in t || 'primitives' in t) at('a mirrorOf entry takes its category and primitives from the original');
      return;
    }
    if (!categoryIds.includes(t.category as string)) at(`unknown category "${String(t.category)}"`);
    if (!Array.isArray(t.primitives)) at('no primitives');
    else if (t.category === SCENERY && t.primitives.length > 0) at('a scenery tile has no track, so no primitives');
    else if (t.category !== SCENERY && t.primitives.length === 0) at('no primitives (only scenery tiles have no track)');
    else t.primitives.flatMap((p) => primitiveProblems(parts, p)).forEach(at);
  });
  const mirrored = new Set<string>();
  for (const [id, t] of ids) {
    if (t.mirrorOf === undefined) continue;
    const original = ids.get(String(t.mirrorOf));
    if (!original) problems.push(`${id}: mirrorOf "${String(t.mirrorOf)}" doesn't exist`);
    else if (original.mirrorOf !== undefined) problems.push(`${id}: mirrorOf "${String(t.mirrorOf)}" is itself a mirror`);
    else if (mirrored.has(String(t.mirrorOf))) problems.push(`${id}: "${String(t.mirrorOf)}" is already mirrored by another tile`);
    mirrored.add(String(t.mirrorOf));
  }
  if (problems.length) throw new Error(`Tile catalog has problems:\n${problems.join('\n')}`);

  const entries = data as (Omit<TileType, 'companionId'> & { mirrorOf?: string })[];
  const mirrorOf = new Map(entries.filter((e) => e.mirrorOf).map((e) => [e.mirrorOf!, e.id]));
  return entries.map(({ mirrorOf: originalId, ...e }) => {
    if (!originalId) return { ...e, ...(mirrorOf.has(e.id) && { companionId: mirrorOf.get(e.id) }) };
    const original = entries.find((o) => o.id === originalId)!;
    return {
      ...e,
      category: original.category,
      primitives: original.primitives.map(mirrorPlacement),
      companionId: originalId,
    };
  });
}

const byIdCache = new WeakMap<TrackSystem, Map<string, TileType>>();

/** The system's tile type with this id, or undefined (for checking data from outside the app). */
export function findTileType(system: TrackSystem, id: string): TileType | undefined {
  let byId = byIdCache.get(system);
  if (!byId) {
    byId = new Map(system.tiles.map((t) => [t.id, t]));
    byIdCache.set(system, byId);
  }
  return byId.get(id);
}

/** The system's tile type with this id; throws if there is none. */
export function tileType(system: TrackSystem, id: string): TileType {
  const t = findTileType(system, id);
  if (!t) throw new Error(`Unknown tile type ${id}`);
  return t;
}

/** All track on a tile, turned by `rotation` (0..5). */
export function tileAssembly(system: TrackSystem, t: TileType, rotation = 0): Assembly {
  return mergeAssemblies(
    t.primitives.map(({ prim, rotation: r }) => rotateAssembly(system.primitives.assembly(prim), deg(60 * (r + rotation)))),
  );
}

/** The ports a tile's track ends on, turned by `rotation`. */
export function tilePorts(system: TrackSystem, t: TileType, rotation = 0): Port[] {
  return assemblyPorts(system.grid, tileAssembly(system, t)).map((p) => rotatePort(p, rotation));
}

/** One track running through a tile from edge to edge, as ramps need it (see tileTracks). */
export interface TileTrack {
  /** The primitive kind of the track, one of the system's plain-track kinds (a straight, a curve, an S-track…). */
  kind: string;
  /** The ports at its two ends, with the tile's rotation applied; the path runs from the first to the second. */
  ends: [Port, Port];
  /** Track length along the centreline, in mm. */
  length: number;
  /** Radius of its tightest curve in mm; Infinity for straight track. */
  minRadius: number;
  /** Points along the centreline, about 5 mm apart, in mm around the hex centre, from ends[0] to ends[1]. */
  path: Point[];
}

const segmentLength = (s: Segment) => (s.kind === 'line' ? s.length : s.kind === 'arc' ? (s.radius * Math.abs(s.angle) * Math.PI) / 180 : 0);

/**
 * The tracks on a tile turned by `rotation`, one per primitive, or null when the tile has a junction (a turnout,
 * crossover or wye), whose tracks don't each run on their own from one edge to another.
 */
export function tileTracks(system: TrackSystem, t: TileType, rotation = 0): TileTrack[] | null {
  if (!t.primitives.every(({ prim }) => system.primitives.plainTrack.includes(prim.kind))) return null;
  return t.primitives.map(({ prim, rotation: r }) => {
    const asm = rotateAssembly(system.primitives.assembly(prim), deg(60 * (r + rotation)));
    const [start, end] = assemblyPorts(system.grid, asm);
    const segments = asm.pieces.flatMap((p) => pieceRoutes(p)[0]);
    const arcs = segments.flatMap((s) => (s.kind === 'arc' ? [s.radius] : []));
    return {
      kind: prim.kind,
      ends: [start, end],
      length: segments.reduce((sum, s) => sum + segmentLength(s), 0),
      minRadius: Math.min(Infinity, ...arcs),
      path: asm.pieces.flatMap((p, i) => sampleRoute(p.pose, pieceRoutes(p)[0]).slice(i === 0 ? 0 : 1)),
    };
  });
}

/**
 * Identifies how a set of primitive placements looks when turned by `rotation`: for each primitive, the ports it connects.
 * Two arrangements with the same signature are indistinguishable on the layout.
 */
function signature(system: TrackSystem, primitives: Placement[], rotation: number): string {
  return primitives
    .map(({ prim, rotation: r }) =>
      assemblyPorts(system.grid, system.primitives.assembly(prim))
        .map((p) => portKey(rotatePort(p, r + rotation)))
        .sort()
        .join(' '),
    )
    .sort()
    .join(' | ');
}

function rotationSignature(system: TrackSystem, t: TileType, rotation: number): string {
  return signature(system, t.primitives, rotation);
}

// Keyed by tile type object, which belongs to one system.
const distinctCache = new WeakMap<TileType, number[]>();

/** The rotations (0..5) that look different, e.g. [0, 1, 2] for a straight. */
export function distinctRotations(system: TrackSystem, t: TileType): number[] {
  let result = distinctCache.get(t);
  if (!result) {
    const seen = new Set<string>();
    result = [];
    for (let r = 0; r < 6; r++) {
      const sig = rotationSignature(system, t, r);
      if (!seen.has(sig)) {
        seen.add(sig);
        result.push(r);
      }
    }
    distinctCache.set(t, result);
  }
  return result;
}

/** The distinct rotation that looks the same as `rotation`. */
export function canonicalRotation(system: TrackSystem, t: TileType, rotation: number): number {
  const r = ((rotation % 6) + 6) % 6;
  const target = rotationSignature(system, t, r);
  return distinctRotations(system, t).find((d) => rotationSignature(system, t, d) === target) ?? r;
}

const mirrorCache = new WeakMap<TileType, { typeId: string; turn: number }>();

/**
 * How a tile's mirror image (across its own east-west axis, edges 3-0) is made from the catalog: its companion
 * if it has one, or else the tile itself, turned by `turn` 60° steps. A curve, for example, is its own mirror
 * image turned. Throws if the catalog has neither, which the catalog tests rule out.
 */
export function mirrorImage(system: TrackSystem, t: TileType): { typeId: string; turn: number } {
  let result = mirrorCache.get(t);
  if (!result) {
    const target = signature(system, t.primitives.map(mirrorPlacement), 0);
    const candidate = t.companionId ? tileType(system, t.companionId) : t;
    const turn = [0, 1, 2, 3, 4, 5].find((r) => rotationSignature(system, candidate, r) === target);
    if (turn === undefined) throw new Error(`${t.id} has no mirror image in the catalog`);
    result = { typeId: candidate.id, turn };
    mirrorCache.set(t, result);
  }
  return result;
}

/**
 * A placed tile mirrored across a line through its centre at `axis` × 60° clockwise from east (the east-west axis
 * of a tile with rotation `axis`): the type and canonical rotation that look like the mirror image.
 * With `axis` equal to the tile's own rotation this is the tile's own mirror image, in place.
 */
export function mirroredTile(
  system: TrackSystem,
  typeId: string,
  rotation: number,
  axis: number,
): { typeId: string; rotation: number } {
  // Mirroring across axis k turns a tile at rotation t into its mirror image at rotation 2k − t.
  const { typeId: mirrorId, turn } = mirrorImage(system, tileType(system, typeId));
  return { typeId: mirrorId, rotation: canonicalRotation(system, tileType(system, mirrorId), 2 * axis - rotation + turn) };
}

/**
 * The line a tile is mirrored across when it's the pivot of a mirror (see mirrorGroup in state/selection.ts), as k:
 * the line through its centre at k × 60° clockwise from east (k and k + 3 are the same line).
 *
 * It's chosen so that the tile's mirror image picks the same line again, so mirroring twice gives back the original.
 * A tile with a left/right companion (turn 0) uses its own east-west axis, so a turnout keeps its through route.
 * A tile that's its own mirror image turned by `turn` steps lands at rotation 2k − t + turn; that names the same line
 * when k ≡ t − 2·turn (mod 3). A curve (turn 4), for example, is mirrored across the line it's symmetric about.
 */
export function mirrorAxis(system: TrackSystem, typeId: string, rotation: number): number {
  const { turn } = mirrorImage(system, tileType(system, typeId));
  return (((rotation - 2 * turn) % 3) + 3) % 3;
}

export interface PaletteTab {
  category: string;
  label: string;
  tiles: TileType[];
}

/** The palette's tabs in tab order, each with its tiles in catalog order; empty categories are left out. */
export function paletteTabs(system: TrackSystem, tiles: readonly TileType[] = system.tiles): PaletteTab[] {
  return system.categories.map((c) => ({ category: c.id, label: c.label, tiles: tiles.filter((t) => t.category === c.id) })).filter(
    (tab) => tab.tiles.length > 0,
  );
}

