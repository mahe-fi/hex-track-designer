import type { Grid } from '../../geometry/grid';

/**
 * Z Hex Track 220 (docs/z-hex-track.md §4): a 220 mm hex, one Rokuhan S220 across the flats, with three
 * tracks at Rokuhan's 25 mm double-track spacing. Rokuhan joiners have little play, so a track end
 * may miss its port by at most 1 mm; the worst tile misses by 0.47 mm (docs/research/rokuhan).
 */
export const ROKUHAN_Z_GRID: Grid = { acrossFlats: 220, laneSpacing: 25, maxOffset: 1, snapTolerance: 1 };
