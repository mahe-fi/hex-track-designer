import type { Grid } from './grid';
import { hexCorners } from './hex';
import type { Point } from './pose';

// Level supports (docs/multi-level.md §2.7): a level 1 tile stands on six hexagonal posts, one in each of its corners,
// on the tile below. A hexagon's corners are 120°, like the tile's, so a post sits with one corner in the tile's corner
// and two sides along its edges, in sockets in the tiles above and below. Posts aren't shared between tiles.

/**
 * Where the posts of a tile stand: the centres of hexagons of side `side` tucked into its six corners, in mm around the
 * hex centre. Each centre is `side` in from its corner, towards the hex centre.
 */
export function postCentres(g: Grid, side: number): Point[] {
  return hexCorners(g).map((c) => {
    const k = (Math.hypot(c.x, c.y) - side) / Math.hypot(c.x, c.y);
    return { x: c.x * k, y: c.y * k };
  });
}
