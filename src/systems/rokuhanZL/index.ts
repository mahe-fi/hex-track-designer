import { checkCatalog } from '../../catalog/tiles';
import { ROKUHAN_PACKS } from '../rokuhan/packs';
import { ROKUHAN_PIECES } from '../rokuhan/pieces';
import { ROKUHAN_JOINTS, ROKUHAN_LOOK, ROKUHAN_SIZES, ROKUHAN_VENDOR } from '../rokuhan/track';
import type { TrackSystem, TrackSystemParts } from '../types';
import { ROKUHAN_Z_L_GRID } from './grid';
import { ROKUHAN_Z_L_PRIMITIVES } from './primitives';
import { ROKUHAN_Z_L_RECIPES } from './recipes';
import tileData from './tiles.json';

// The same scale and track as Rokuhan Z, so the same sizes, look and joints (docs/rokuhan-z-l.md).
const parts: TrackSystemParts = {
  id: 'rokuhan-z-l',
  name: 'Rokuhan Z (L)',
  grid: ROKUHAN_Z_L_GRID,
  pieces: ROKUHAN_PIECES,
  primitives: ROKUHAN_Z_L_PRIMITIVES,
  sizes: ROKUHAN_SIZES,
  recipes: ROKUHAN_Z_L_RECIPES,
  vendor: ROKUHAN_VENDOR,
  packs: ROKUHAN_PACKS,
  look: ROKUHAN_LOOK,
  joints: ROKUHAN_JOINTS,
};

/** Rokuhan Z track on a 275 mm hex (option A of docs/rokuhan-z-scale.md), from stock pieces only. */
export const ROKUHAN_Z_L: TrackSystem = { ...parts, tiles: checkCatalog(parts, tileData) };
