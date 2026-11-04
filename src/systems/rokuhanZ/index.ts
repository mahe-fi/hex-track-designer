import { checkCatalog } from '../../catalog/tiles';
import { ROKUHAN_PACKS } from '../rokuhan/packs';
import { ROKUHAN_PIECES } from '../rokuhan/pieces';
import { ROKUHAN_JOINTS, ROKUHAN_LOOK, ROKUHAN_SIZES, ROKUHAN_VENDOR } from '../rokuhan/track';
import type { TrackSystem, TrackSystemParts } from '../types';
import { ROKUHAN_Z_GRID } from './grid';
import { ROKUHAN_Z_PRIMITIVES } from './primitives';
import { ROKUHAN_Z_RECIPES } from './recipes';
import tileData from './tiles.json';

const parts: TrackSystemParts = {
  id: 'rokuhan-z',
  name: 'Rokuhan Z',
  grid: ROKUHAN_Z_GRID,
  pieces: ROKUHAN_PIECES,
  primitives: ROKUHAN_Z_PRIMITIVES,
  sizes: ROKUHAN_SIZES,
  recipes: ROKUHAN_Z_RECIPES,
  vendor: ROKUHAN_VENDOR,
  packs: ROKUHAN_PACKS,
  look: ROKUHAN_LOOK,
  joints: ROKUHAN_JOINTS,
};

/** Rokuhan Z track on a 220 mm hex (option B of docs/rokuhan-z-scale.md), with printed curves. */
export const ROKUHAN_Z: TrackSystem = { ...parts, tiles: checkCatalog(parts, tileData) };
