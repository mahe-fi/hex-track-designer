import { tilePorts, tileType } from '../catalog/tiles';
import { neighbor, type Axial } from '../geometry/hex';
import { matingPort, portKey, type Port } from '../geometry/ports';
import { overlappingIds, placeKey, type PlacedTile } from './layout';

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

/** A tile's ports at a rotation, cached per tile type and rotation. */
function portsOf(t: PlacedTile): Port[] {
  const key = `${t.typeId}:${t.rotation}`;
  let ports = portsCache.get(key);
  if (!ports) {
    ports = tilePorts(tileType(t.typeId), t.rotation);
    portsCache.set(key, ports);
  }
  return ports;
}

/**
 * Check every track end on the layout against its neighbouring tile on the same level; a tile on another level is no
 * neighbour, so an end facing only that is open. Tiles lying on top of other tiles (see overlappingIds) are left out:
 * they're marked as overlapping instead, and the tile underneath is checked.
 */
export function checkConnections(tiles: readonly PlacedTile[]): TrackEnd[] {
  const over = overlappingIds(tiles);
  const base = tiles.filter((t) => !over.has(t.id));
  const byPlace = new Map(base.map((t) => [placeKey(t), t]));
  return base.flatMap((t) =>
    portsOf(t).map((port) => {
      const n = neighbor(t, port.edge);
      const other = byPlace.get(placeKey({ ...n, level: t.level }));
      const wanted = portKey(matingPort(port));
      const status: EndStatus = !other ? 'open' : portsOf(other).some((p) => portKey(p) === wanted) ? 'connected' : 'mismatch';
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
