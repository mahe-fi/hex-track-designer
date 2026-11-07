import { checkCatalog } from '../../catalog/tiles';
import { ROKUHAN_PACKS } from '../rokuhan/packs';
import { ROKUHAN_PIECES } from '../rokuhan/pieces';
import { ROKUHAN_JOINTS, ROKUHAN_LOOK, ROKUHAN_SIZES, ROKUHAN_TRACK, ROKUHAN_VENDOR } from '../rokuhan/track';
import type { LayoutSystem, LayoutSystemParts } from '../types';
import { ROKUHAN_Z_GRID } from './grid';
import { ROKUHAN_Z_PRIMITIVES } from './primitives';
import { ROKUHAN_Z_RECIPES } from './recipes';
import tileData from './tiles.json';

const parts: LayoutSystemParts = {
  id: 'rokuhan-z',
  hex: { name: 'Z Hex Track 220', scale: 'Z' },
  track: ROKUHAN_TRACK,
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

/** Z Hex Track 220: a 220 mm hex with Rokuhan track, its curves bent from flex track (docs/z-hex-track.md §4). */
export const ROKUHAN_Z: LayoutSystem = { ...parts, tiles: checkCatalog(parts, tileData) };
