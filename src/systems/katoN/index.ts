import { checkCatalog } from '../../catalog/tiles';
import type { TrackSystem, TrackSystemParts } from '../types';
import { KATO_N_GRID } from './grid';
import { KATO_N_PACKS } from './packs';
import { KATO_N_PIECES } from './pieces';
import { KATO_N_PRIMITIVES } from './primitives';
import { KATO_N_RECIPES } from './recipes';
import tileData from './tiles.json';

export { KATO_N_GRID } from './grid';

const parts: TrackSystemParts = {
  id: 'kato-n',
  name: 'KATO N',
  grid: KATO_N_GRID,
  pieces: KATO_N_PIECES,
  primitives: KATO_N_PRIMITIVES,
  categories: [
    { id: 'straight', label: 'Straight' },
    { id: 'curve', label: 'Curves' },
    { id: 'turnout', label: 'Compact' },
    { id: 's-track', label: 'S-track' },
    { id: 'wide-s', label: 'Wide S' },
    { id: 'turnout4', label: '#4' },
    { id: 'turnout4-combo', label: '#4 combos' },
    { id: 'turnout6', label: '#6' },
    { id: 'turnout6-combo', label: '#6 combos' },
    { id: 'crossover', label: 'Crossover' },
    { id: 'scenery', label: 'Scenery' },
  ],
  // docs/background/clearances.md and docs/multi-level.md: levels 60 mm apart, 10 mm tiles, 8 mm posts; NMRA's modern
  // N scale clearance outline is 34 mm wide (17 mm each side); curve drag is an N scale rule of thumb; 5% decided
  // 2026-10-23.
  sizes: { levelSpacing: 60, tileThickness: 10, postSide: 8, trackHalfWidth: 17, curveDrag: 4.445, defaultGradeLimit: 5 },
  recipes: KATO_N_RECIPES,
  vendor: 'KATO',
  packs: KATO_N_PACKS,
  // As in the HEX TRAK deck's drawings.
  look: { bedWidth: 12, railWidth: 7 },
};

/** KATO Unitrack in N scale: the HEX TRAK system. */
export const KATO_N: TrackSystem = { ...parts, tiles: checkCatalog(parts, tileData) };
