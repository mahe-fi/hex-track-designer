import type { Grid } from '../../geometry/grid';

/**
 * Hex TRAK's grid: a module is one KATO S248 straight across the flats, with up to three tracks at KATO's 33 mm
 * double-track spacing. KATO geometry isn't exact, so a track end may miss its port by up to 3 mm.
 */
export const KATO_N_GRID: Grid = { acrossFlats: 248, laneSpacing: 33, maxOffset: 1, snapTolerance: 3 };
