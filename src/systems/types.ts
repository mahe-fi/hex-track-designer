import type { PieceTable } from '../catalog/pieces';
import type { Grid } from '../geometry/grid';

/**
 * A track system: one scale and one maker's sectional track (KATO N, later Rokuhan Z), with everything the planner
 * needs to know about it. Shared code takes a system (or the part of it it needs) as a parameter.
 */
export interface TrackSystem {
  /** Stored in layout files. */
  id: string;
  /** Shown to the user, e.g. "KATO N". */
  name: string;
  grid: Grid;
  /** Every piece of track the system's tiles are built from, by code. */
  pieces: PieceTable;
}
