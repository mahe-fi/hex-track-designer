/**
 * The dimensions of a layout system's hex grid, in mm. Every geometry function that needs a size takes a grid, so no
 * layout system's figures are built into the shared code.
 */
export interface Grid {
  /** Hex size across the flats: the length a straight track crosses. */
  acrossFlats: number;
  /** Distance between parallel tracks (lanes), centre to centre. */
  laneSpacing: number;
  /** Largest lane offset from the edge midpoint: 1 allows three lanes (−1, 0, +1). */
  maxOffset: number;
  /** How far a chain of pieces may miss a port and still count as meeting it. */
  snapTolerance: number;
}

/** Centre to edge midpoint, in mm. */
export function apothem(g: Grid): number {
  return g.acrossFlats / 2;
}

/** Centre to corner, which equals the edge length, in mm: across-flats ÷ √3. */
export function hexSize(g: Grid): number {
  return g.acrossFlats / Math.sqrt(3);
}
