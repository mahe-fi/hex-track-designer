import { smallestEnclosingCircle } from '../geometry/circle';
import { deg, type Point } from '../geometry/pose';
import { portKey, portPose, snapToPort, type Port } from '../geometry/ports';
import { rotateAssembly } from '../geometry/track';
import type { LayoutSystem } from '../systems/types';
import { tileType } from './tiles';

// Where a tile's track ends really are, against its ports (docs/design.md §2). A system's pieces don't always fit the hex
// exactly, and the tile's track is built from its first port, so all of a track's misfit lands on its other ends. A
// builder can instead place the track to spread the misfit evenly over its ends (docs/tile-design.md); that is what is
// worked out here, for each separate track (primitive) on the tile on its own.

/** One track end of a tile and how far it misses its port, with its track placed evenly. */
export interface EndFit {
  port: Port;
  /** From the port to the track end, in mm, in the tile's own (turned) frame. */
  error: Point;
}

const cache = new Map<string, EndFit[]>();

/**
 * The track ends of a tile type at a rotation, each with how far it misses its port in mm, when every separate track on
 * the tile is placed so its worst end misses as little as possible: the track is moved by the centre of the smallest
 * circle round its ends' misfits, which leaves each end at most that circle's radius from its port.
 */
export function endFits(system: LayoutSystem, typeId: string, rotation: number): EndFit[] {
  const key = `${system.id}:${typeId}:${rotation}`;
  const cached = cache.get(key);
  if (cached) return cached;
  const g = system.grid;
  const fits = tileType(system, typeId).primitives.flatMap(({ prim, rotation: r }) => {
    const ends = rotateAssembly(system.primitives.assembly(prim), deg(60 * (r + rotation))).endpoints.flatMap((e) => {
      const port = snapToPort(g, e);
      if (!port) return [];
      const at = portPose(g, port);
      return [{ port, error: { x: e.x - at.x, y: e.y - at.y } }];
    });
    const { centre } = smallestEnclosingCircle(ends.map((e) => e.error));
    return ends.map((e) => ({ port: e.port, error: { x: e.error.x - centre.x, y: e.error.y - centre.y } }));
  });
  cache.set(key, fits);
  return fits;
}

/** The fit of a tile's track end at a port, or null if no track ends there. */
export function endFitAt(system: LayoutSystem, typeId: string, rotation: number, port: Port): EndFit | null {
  return endFits(system, typeId, rotation).find((f) => portKey(f.port) === portKey(port)) ?? null;
}
