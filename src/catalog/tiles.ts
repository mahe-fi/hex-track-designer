import { piece } from './pieces';
import { deg } from '../geometry/pose';
import { rotatePort, type Port } from '../geometry/ports';
import { assemblyPorts, primitiveAssembly, type Primitive } from '../geometry/primitives';
import { mergeAssemblies, rotateAssembly, type Assembly } from '../geometry/track';
import tileData from './tiles.json';

export interface TileType {
  id: string;
  name: string;
  category: 'straight' | 'curve' | 'turnout' | 's-track';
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
