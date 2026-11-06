import type { Grid } from '../../geometry/grid';

/**
 * Rokuhan Z (L) (docs/rokuhan-z.md §3): a 275 mm hex, an S220
 * and an S55 across the flats, with three tracks at Rokuhan's 25 mm double-track spacing. As for Rokuhan Z, a track end
 * may miss its port by at most 1 mm; the worst tile misses by 0.47 mm (docs/research/rokuhan, findings for option A).
 */
export const ROKUHAN_Z_L_GRID: Grid = { acrossFlats: 275, laneSpacing: 25, maxOffset: 1, snapTolerance: 1 };
