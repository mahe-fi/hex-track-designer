import { checkCatalog } from '../../catalog/tiles';
import { EISHINDO_PACKS } from '../eishindo/packs';
import { EISHINDO_PIECES } from '../eishindo/pieces';
import { EISHINDO_LOOK, EISHINDO_SIZES, EISHINDO_TRACK, EISHINDO_VENDOR } from '../eishindo/track';
import type { LayoutSystem, LayoutSystemParts } from '../types';
import { EISHINDO_T_GRID } from './grid';
import { EISHINDO_T_PRIMITIVES } from './primitives';
import { EISHINDO_T_RECIPES } from './recipes';
import tileData from './tiles.json';

// No joint parts: every Eishindo end carries its own joiner (src/systems/eishindo/track.ts).
const parts: LayoutSystemParts = {
  id: 'eishindo-t',
  hex: { name: 'T Hex Track 180', scale: 'T' },
  track: EISHINDO_TRACK,
  grid: EISHINDO_T_GRID,
  pieces: EISHINDO_PIECES,
  primitives: EISHINDO_T_PRIMITIVES,
  sizes: EISHINDO_SIZES,
  recipes: EISHINDO_T_RECIPES,
  vendor: EISHINDO_VENDOR,
  packs: EISHINDO_PACKS,
  look: EISHINDO_LOOK,
};

/** T Hex Track 180: a 180 mm hex with Eishindo T gauge track (docs/research/eishindo). */
export const EISHINDO_T: LayoutSystem = { ...parts, tiles: checkCatalog(parts, tileData) };
