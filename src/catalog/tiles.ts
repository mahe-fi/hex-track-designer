import { piece } from './pieces';
import { deg } from '../geometry/pose';
import { portKey, rotatePort, type Port } from '../geometry/ports';
import { assemblyPorts, primitiveAssembly, type Primitive } from '../geometry/primitives';
import { mergeAssemblies, rotateAssembly, type Assembly } from '../geometry/track';
import tileData from './tiles.json';

export interface TileType {
  id: string;
  name: string;
  category: 'straight' | 'curve' | 'turnout' | 'turnout4' | 's-track' | 'crossover';
  /** Primitives with their rotation inside the tile (0..5, in 60° steps clockwise). */
  primitives: { prim: Primitive; rotation: number }[];
  companionId?: string;
  label?: string;
}

export const TILE_TYPES: readonly TileType[] = tileData as TileType[];

export function tileType(id: string): TileType {
  const t = TILE_TYPES.find((x) => x.id === id);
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

export interface BomLine {
  code: string;
  item: string;
  description: string;
  qty: number;
}

/** KATO pieces needed for the given tiles, in catalog order of first use. */
export function billOfMaterials(tiles: TileType[]): BomLine[] {
  const lines = new Map<string, BomLine>();
  for (const t of tiles) {
    for (const p of tileAssembly(t).pieces) {
      const line = lines.get(p.code);
      if (line) line.qty += 1;
      else {
        const def = piece(p.code);
        lines.set(p.code, { code: def.code, item: def.item, description: def.description, qty: 1 });
      }
    }
  }
  return [...lines.values()];
}
