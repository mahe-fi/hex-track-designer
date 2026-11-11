import type { Grid } from '../../geometry/grid';

/**
 * T Hex Track 180 (docs/research/eishindo): a 180 mm hex, an S120 and an S60 across the flats, with three tracks at
 * Eishindo's 12.5 mm track spacing. A track end may miss its port by at most 2 mm, the joint warning: laid from one port,
 * the stock 60° curves miss the other by 1.62 mm.
 */
export const EISHINDO_T_GRID: Grid = { acrossFlats: 180, laneSpacing: 12.5, maxOffset: 1, snapTolerance: 2 };
