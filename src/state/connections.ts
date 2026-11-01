import { tilePorts, tileType } from '../catalog/tiles';
import { hexKey, neighbor, oppositeEdge, type Axial, type Edge } from '../geometry/hex';
import { matingPort, portKey, type Port } from '../geometry/ports';
import { overlappingIds, type PlacedTile } from './layout';
import { HEIGHT_TOLERANCE, type RampTile } from './ramps';
import type { TrackSystem } from '../systems/types';

/**
 * How a track end at a tile edge meets the neighbouring tile:
 * - connected: the neighbour has track at the matching point;
 * - open: there's no neighbouring tile (normal at the layout's edge or for a stub siding);
 * - mismatch: there is a neighbouring tile, but its track doesn't continue there (missing, or in another lane).
 */
export type EndStatus = 'connected' | 'open' | 'mismatch';

export interface TrackEnd {
  tileId: string;
  /** The tile's hex. */
  hex: Axial;
  /** The port on that tile, with the tile's rotation applied. */
  port: Port;
  status: EndStatus;
}

const portsCache = new Map<string, Port[]>();

/** A tile's ports at a rotation, cached per system, tile type and rotation. */
function portsOf(system: TrackSystem, t: PlacedTile): Port[] {
  const key = `${system.id}:${t.typeId}:${t.rotation}`;
  let ports = portsCache.get(key);
  if (!ports) {
    ports = tilePorts(system, tileType(system, t.typeId), t.rotation);
    portsCache.set(key, ports);
  }
  return ports;
}

/** Ramp tiles' edges and heights by tile id, as rampStates gives them. */
export type RampHeights = ReadonlyMap<string, Pick<RampTile, 'entryEdge' | 'exitEdge' | 'entryHeight' | 'exitHeight' | 'levelPorts'>>;

/**
 * Height of a track end of a tile, in mm above level 0: its level's height; on a ramp tile, the height of a level
 * track there, or of the climbing track at its entry or exit edge.
 */
export function portHeight(system: TrackSystem, t: PlacedTile, port: Port, ramps: RampHeights): number {
  const r = ramps.get(t.id);
  if (!r) return t.level * system.sizes.levelSpacing;
  return r.levelPorts.get(portKey(port)) ?? edgeHeight(r, port.edge);
}

/** A ramp tile's climbing track height at an edge: at its entry or exit, halfway between elsewhere (a rough height). */
function edgeHeight(r: Pick<RampTile, 'entryEdge' | 'exitEdge' | 'entryHeight' | 'exitHeight'>, e: Edge): number {
  if (e === r.entryEdge) return r.entryHeight;
  if (e === r.exitEdge) return r.exitHeight;
  return (r.entryHeight + r.exitHeight) / 2;
}

/**
 * The heights a tile presents at an edge, in mm above level 0: those of its track ends there, or its rough surface
 * height where no track crosses (its level's, or a ramp's halfway height). A ramp tile with level track beside the
 * climbing track has more than one.
 */
export function heightsAt(system: TrackSystem, t: PlacedTile, e: Edge, ramps: RampHeights): number[] {
  const r = ramps.get(t.id);
  if (!r) return [t.level * system.sizes.levelSpacing];
  const ends = portsOf(system, t).filter((p) => p.edge === e);
  return ends.length > 0 ? ends.map((p) => portHeight(system, t, p, ramps)) : [edgeHeight(r, e)];
}

/**
 * Check every track end on the layout against the neighbouring tile at the same height: on the same level, or the
 * matching end of a ramp (climbing or level track). A tile at another height is no neighbour, so an end facing only that is open. Tiles lying on
 * top of other tiles (see overlappingIds) are left out: they're marked as overlapping instead, and the tile underneath
 * is checked.
 */
export function checkConnections(system: TrackSystem, tiles: readonly PlacedTile[], ramps: RampHeights = new Map()): TrackEnd[] {
  const over = overlappingIds(tiles);
  const base = tiles.filter((t) => !over.has(t.id));
  const byHex = new Map<string, PlacedTile[]>();
  for (const t of base) byHex.set(hexKey(t), [...(byHex.get(hexKey(t)) ?? []), t]);
  return base.flatMap((t) =>
    portsOf(system, t).map((port) => {
      const height = portHeight(system, t, port, ramps);
      const near = (h: number) => Math.abs(h - height) < HEIGHT_TOLERANCE;
      const facing = oppositeEdge(port.edge);
      const others = byHex.get(hexKey(neighbor(t, port.edge))) ?? [];
      const wanted = portKey(matingPort(port));
      const meets = others.some((o) => portsOf(system, o).some((p) => portKey(p) === wanted && near(portHeight(system, o, p, ramps))));
      const blocked = others.some((o) => heightsAt(system, o, facing, ramps).some(near));
      const status: EndStatus = meets ? 'connected' : blocked ? 'mismatch' : 'open';
      return { tileId: t.id, hex: { q: t.q, r: t.r }, port, status };
    }),
  );
}

/** How many track ends are open and how many mismatched. */
export function countEnds(ends: readonly TrackEnd[]): { open: number; mismatch: number } {
  return {
    open: ends.filter((e) => e.status === 'open').length,
    mismatch: ends.filter((e) => e.status === 'mismatch').length,
  };
}
