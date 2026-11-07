import { checkCatalog } from '../../catalog/tiles';
import type { LayoutSystem, LayoutSystemParts } from '../types';
import { KATO_N_GRID } from './grid';
import { TRAIN_TRAX_MODULES } from './modules';
import { KATO_N_PACKS } from './packs';
import { KATO_N_PIECES } from './pieces';
import { KATO_N_PRIMITIVES } from './primitives';
import { KATO_N_RECIPES } from './recipes';
import tileData from './tiles.json';

export { KATO_N_GRID } from './grid';

const parts: LayoutSystemParts = {
  id: 'kato-n',
  hex: { name: 'Hex TRAK', scale: 'N' },
  track: { name: 'KATO Unitrack' },
  grid: KATO_N_GRID,
  pieces: KATO_N_PIECES,
  primitives: KATO_N_PRIMITIVES,
  // docs/background/clearances.md and docs/multi-level.md: levels 60 mm apart, 12 mm tiles (as Train Trax UK's MDF
  // modules), 8 mm posts; NMRA's modern N scale clearance outline is 34 mm wide (17 mm each side); curve drag is an
  // N scale rule of thumb; 5% decided 2026-10-23. Joints more than 2 mm off are pointed out until test fits show what
  // a Unijoiner takes (issues #45, #62).
  sizes: {
    levelSpacing: 60,
    tileThickness: 12,
    postSide: 8,
    trackHalfWidth: 17,
    curveDrag: 4.445,
    defaultGradeLimit: 5,
    safeRadius: 249,
    jointTolerance: 2,
  },
  recipes: KATO_N_RECIPES,
  vendor: 'KATO',
  packs: KATO_N_PACKS,
  // As in the Hex TRAK deck's drawings.
  look: { bedWidth: 12, railWidth: 7 },
  modules: TRAIN_TRAX_MODULES,
};

/** Hex TRAK, the original N scale hex system, with KATO Unitrack. */
export const KATO_N: LayoutSystem = { ...parts, tiles: checkCatalog(parts, tileData) };
