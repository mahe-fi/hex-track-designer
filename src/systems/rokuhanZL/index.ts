import { checkCatalog } from '../../catalog/tiles';
import { ROKUHAN_PACKS } from '../rokuhan/packs';
import { ROKUHAN_PIECES } from '../rokuhan/pieces';
import { ROKUHAN_JOINTS, ROKUHAN_LOOK, ROKUHAN_SIZES, ROKUHAN_TRACK, ROKUHAN_VENDOR } from '../rokuhan/track';
import type { LayoutSystem, LayoutSystemParts } from '../types';
import { ROKUHAN_Z_L_GRID } from './grid';
import { ROKUHAN_Z_L_PRIMITIVES } from './primitives';
import { ROKUHAN_Z_L_RECIPES } from './recipes';
import tileData from './tiles.json';

// The same scale and track as Z Hex Track 220, so the same sizes, look and joints (docs/z-hex-track.md §8).
const parts: LayoutSystemParts = {
  id: 'rokuhan-z-l',
  hex: { name: 'Z Hex Track 275', scale: 'Z' },
  track: ROKUHAN_TRACK,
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

/** Z Hex Track 275: a 275 mm hex with Rokuhan track, stock pieces only (docs/z-hex-track.md §3). */
export const ROKUHAN_Z_L: LayoutSystem = { ...parts, tiles: checkCatalog(parts, tileData) };
