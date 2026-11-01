import type { Grid } from '../../geometry/grid';

/**
 * Option B of docs/rokuhan-z-scale.md (chosen 2026-10-31): a 220 mm hex, one Rokuhan S220 across the flats, with three
 * tracks at Rokuhan's 25 mm double-track spacing (decided 2026-11-01). Rokuhan joiners have little play, so a track end
 * may miss its port by at most 1 mm; the worst tile misses by 0.47 mm (docs/research/rokuhan).
 */
export const ROKUHAN_Z_GRID: Grid = { acrossFlats: 220, laneSpacing: 25, maxOffset: 1, snapTolerance: 1 };
