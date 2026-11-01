import { apothem, type Grid } from '../../geometry/grid';
import { deg, type Point } from '../../geometry/pose';

/** Distance (mm) from a point to the boundary of the grid's hex, centred on the origin; negative outside. */
export function insideDistance(g: Grid, p: Point): number {
  let max = -Infinity;
  for (let e = 0; e < 6; e++) max = Math.max(max, p.x * Math.cos(deg(60 * e)) + p.y * Math.sin(deg(60 * e)));
  return apothem(g) - max;
}
