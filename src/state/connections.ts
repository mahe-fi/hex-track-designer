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
export type RampHeights = ReadonlyMap<string, Pick<RampTile, 'entryEdge' | 'exitEdge' | 'entryHeight' | 'exitHeight'>>;

/**
 * Height of a tile's surface at an edge, in mm above level 0: its level's height, or on a ramp the track height at its
 * entry or exit edge, and halfway between at the other edges (there's no track there, so only the rough height counts).
 */
export function heightAt(system: TrackSystem, t: PlacedTile, e: Edge, ramps: RampHeights): number {
  const r = ramps.get(t.id);
  if (!r) return t.level * system.sizes.levelSpacing;
  if (e === r.entryEdge) return r.entryHeight;
  if (e === r.exitEdge) return r.exitHeight;
  return (r.entryHeight + r.exitHeight) / 2;
}

/**
 * Check every track end on the layout against the neighbouring tile at the same height: on the same level, or the
 * matching end of a ramp. A tile at another height is no neighbour, so an end facing only that is open. Tiles lying on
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
      const height = heightAt(system, t, port.edge, ramps);
      const facing = oppositeEdge(port.edge);
      const other = byHex
        .get(hexKey(neighbor(t, port.edge)))
        ?.find((o) => Math.abs(heightAt(system, o, facing, ramps) - height) < HEIGHT_TOLERANCE);
      const wanted = portKey(matingPort(port));
      const status: EndStatus = !other ? 'open' : portsOf(system, other).some((p) => portKey(p) === wanted) ? 'connected' : 'mismatch';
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
