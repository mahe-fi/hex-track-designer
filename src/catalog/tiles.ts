import { deg } from '../geometry/pose';
import { MAX_OFFSET, portKey, rotatePort, type Port } from '../geometry/ports';
import { assemblyPorts, mirrorPlacement, PRIMITIVE_KINDS, primitiveAssembly, type Placement, type Primitive } from '../geometry/primitives';
import { mergeAssemblies, rotateAssembly, type Assembly } from '../geometry/track';
import tileData from './tiles.json';

/** Palette tabs: category id and tab label, in tab order. */
export const TILE_CATEGORIES = [
  { id: 'straight', label: 'Straight' },
  { id: 'curve', label: 'Curves' },
  { id: 'turnout', label: 'Compact' },
  { id: 's-track', label: 'S-track' },
  { id: 'wide-s', label: 'Wide S' },
  { id: 'turnout4', label: '#4' },
  { id: 'turnout4-combo', label: '#4 combos' },
  { id: 'turnout6', label: '#6' },
  { id: 'turnout6-combo', label: '#6 combos' },
  { id: 'crossover', label: 'Crossover' },
] as const;

export type TileCategory = (typeof TILE_CATEGORIES)[number]['id'];

const CATEGORY_IDS: readonly string[] = TILE_CATEGORIES.map((c) => c.id);

/** Most tiles one palette tab can show without scrolling (measured at 1280 × 800 with the 220 px palette). */
export const MAX_TILES_PER_TAB = 8;

export interface TileType {
  id: string;
  name: string;
  category: TileCategory;
  /** Primitives with their rotation inside the tile (0..5, in 60° steps clockwise). */
  primitives: Placement[];
  /** The tile's mirror image, if it has one (set from `mirrorOf` in tiles.json). */
  companionId?: string;
  label?: string;
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isStep = (v: unknown, min: number, max: number) => Number.isInteger(v) && (v as number) >= min && (v as number) <= max;

/** Problems with one primitive placement, described for an error message. */
function primitiveProblems(placement: unknown): string[] {
  if (!isRecord(placement) || !isRecord(placement.prim)) return ['a primitive entry is not { prim, rotation }'];
  const { prim, rotation } = placement;
  const problems: string[] = [];
  if (!PRIMITIVE_KINDS.includes(prim.kind as Primitive['kind'])) problems.push(`unknown primitive kind "${String(prim.kind)}"`);
  if (!isStep(rotation, 0, 5)) problems.push(`rotation ${String(rotation)} is not 0..5`);
  if ('offset' in prim && !isStep(prim.offset, -MAX_OFFSET, MAX_OFFSET)) problems.push(`offset ${String(prim.offset)} is out of range`);
  for (const side of ['dir', 'hand'] as const) {
    if (side in prim && prim[side] !== 'L' && prim[side] !== 'R') problems.push(`${side} must be "L" or "R"`);
  }
  return problems;
}

/**
 * Check tile catalog data (the parsed tiles.json) and return the tile types.
 * An entry is either a full tile ({ id, name, category, primitives }) or the mirror image of one
 * ({ id, name, mirrorOf }): its category and primitives are derived, and the two become each other's companions.
 * Throws one error listing every problem, so a broken catalog fails at startup with a clear message.
 * Track geometry (ports, clearance) is checked by the catalog tests instead.
 */
export function checkCatalog(data: unknown): TileType[] {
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
    if (!CATEGORY_IDS.includes(t.category as string)) at(`unknown category "${String(t.category)}"`);
    if (!Array.isArray(t.primitives) || t.primitives.length === 0) at('no primitives');
    else t.primitives.flatMap(primitiveProblems).forEach(at);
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

export const TILE_TYPES: readonly TileType[] = checkCatalog(tileData);

const byId = new Map(TILE_TYPES.map((t) => [t.id, t]));

/** The tile type with this id, or undefined (for checking data from outside the app). */
export function findTileType(id: string): TileType | undefined {
  return byId.get(id);
}

/** The tile type with this id; throws if there is none. */
export function tileType(id: string): TileType {
  const t = byId.get(id);
  if (!t) throw new Error(`Unknown tile type ${id}`);
  return t;
}

/** All track on a tile, turned by `rotation` (0..5). */
export function tileAssembly(t: TileType, rotation = 0): Assembly {
  return mergeAssemblies(
    t.primitives.map(({ prim, rotation: r }) => rotateAssembly(primitiveAssembly(prim), deg(60 * (r + rotation)))),
  );
}

export function tilePorts(t: TileType, rotation = 0): Port[] {
  return assemblyPorts(tileAssembly(t)).map((p) => rotatePort(p, rotation));
}

/**
 * Identifies how a rotated tile looks: for each primitive, the ports it connects.
 * Two rotations with the same signature are indistinguishable on the layout.
 */
function rotationSignature(t: TileType, rotation: number): string {
  return t.primitives
    .map(({ prim, rotation: r }) =>
      assemblyPorts(primitiveAssembly(prim))
        .map((p) => portKey(rotatePort(p, r + rotation)))
        .sort()
        .join(' '),
    )
    .sort()
    .join(' | ');
}

const distinctCache = new Map<string, number[]>();

/** The rotations (0..5) that look different, e.g. [0, 1, 2] for a straight. */
export function distinctRotations(t: TileType): number[] {
  let result = distinctCache.get(t.id);
  if (!result) {
    const seen = new Set<string>();
    result = [];
    for (let r = 0; r < 6; r++) {
      const sig = rotationSignature(t, r);
      if (!seen.has(sig)) {
        seen.add(sig);
        result.push(r);
      }
    }
    distinctCache.set(t.id, result);
  }
  return result;
}

/** The distinct rotation that looks the same as `rotation`. */
export function canonicalRotation(t: TileType, rotation: number): number {
  const r = ((rotation % 6) + 6) % 6;
  const target = rotationSignature(t, r);
  return distinctRotations(t).find((d) => rotationSignature(t, d) === target) ?? r;
}

/** Step to the next (`step` = 1) or previous (-1) distinct rotation. */
export function nextRotation(t: TileType, rotation: number, step: 1 | -1 = 1): number {
  const list = distinctRotations(t);
  const i = list.indexOf(canonicalRotation(t, rotation));
  return list[(i + step + list.length) % list.length];
}

export interface PaletteTab {
  category: TileCategory;
  label: string;
  tiles: TileType[];
}

/** The palette's tabs in tab order, each with its tiles in catalog order; empty categories are left out. */
export function paletteTabs(tiles: readonly TileType[] = TILE_TYPES): PaletteTab[] {
  return TILE_CATEGORIES.map((c) => ({ category: c.id, label: c.label, tiles: tiles.filter((t) => t.category === c.id) })).filter(
    (tab) => tab.tiles.length > 0,
  );
}

