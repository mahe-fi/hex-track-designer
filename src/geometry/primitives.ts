import type { Grid } from './grid';
import { portPose, snapToPort, type Port } from './ports';
import type { Pose } from './pose';
import type { Assembly } from './track';

/**
 * One piece of trackwork inside a tile, in the tile's own frame (before rotation): a kind from the layout system's
 * primitive set (see LayoutSystem), and the fields it uses. Every primitive starts at the west edge (edge 3) and heads
 * east. `dir` and `hand` say which way it turns or diverges (L = north); `offset` is the lane it starts on, in lane
 * spacings from the edge midpoint, positive clockwise along the start edge (north for edge 3).
 */
export interface Primitive {
  kind: string;
  dir?: 'L' | 'R';
  hand?: 'L' | 'R';
  offset?: number;
}

/** A primitive placed in a tile at `rotation` (0..5, in 60° steps clockwise). */
export interface Placement {
  prim: Primitive;
  rotation: number;
}

/**
 * The same placement mirrored across the tile's east-west axis (edges 3-0): left and right swap,
 * offsets change sign (north becomes south on the start edge) and the rotation turns the other way.
 */
export function mirrorPlacement({ prim, rotation }: Placement): Placement {
  const flip = (side: 'L' | 'R') => (side === 'L' ? 'R' : 'L');
  const mirrored: Primitive = { ...prim };
  if (prim.dir) mirrored.dir = flip(prim.dir);
  if (prim.hand) mirrored.hand = flip(prim.hand);
  if (prim.offset !== undefined) mirrored.offset = -prim.offset + 0;
  return { prim: mirrored, rotation: (6 - rotation) % 6 };
}

/** The edge every primitive starts on: west. */
export const START_EDGE = 3;

/** Where a primitive starting on lane `offset` begins: on the west edge, heading east into the tile. */
export function startPose(g: Grid, offset: number): Pose {
  const p = portPose(g, { edge: START_EDGE, offset });
  return { ...p, heading: p.heading + Math.PI };
}

/** The ports an assembly's loose ends sit on. Throws if an end misses every port. */
export function assemblyPorts(g: Grid, a: Assembly): Port[] {
  return a.endpoints.map((e) => {
    const port = snapToPort(g, e);
    if (!port) throw new Error(`Track end at (${e.x.toFixed(1)}, ${e.y.toFixed(1)}) is not on a port`);
    return port;
  });
}
