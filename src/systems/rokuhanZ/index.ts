import { checkCatalog } from '../../catalog/tiles';
import type { TrackSystem, TrackSystemParts } from '../types';
import { ROKUHAN_Z_GRID } from './grid';
import { ROKUHAN_Z_PACKS } from './packs';
import { ROKUHAN_Z_PIECES } from './pieces';
import { ROKUHAN_Z_PRIMITIVES } from './primitives';
import { ROKUHAN_Z_RECIPES } from './recipes';
import tileData from './tiles.json';

const parts: TrackSystemParts = {
  id: 'rokuhan-z',
  name: 'Rokuhan Z',
  grid: ROKUHAN_Z_GRID,
  pieces: ROKUHAN_Z_PIECES,
  primitives: ROKUHAN_Z_PRIMITIVES,
  categories: [
    { id: 'straight', label: 'Straight' },
    { id: 'curve', label: 'Curves' },
    { id: 'lane-change', label: 'Lane change' },
    { id: 'turnout', label: 'Turnouts' },
    { id: 'crossover', label: 'Crossover' },
    { id: 'scenery', label: 'Scenery' },
  ],
  // Provisional until milestone Z.5 works out Z levels, ramps and tile hardware: HEX TRAK's level spacing, tiles, posts,
  // curve drag and grade limit. The track half-width is half the 22 mm the tile research keeps between tracks.
  sizes: { levelSpacing: 60, tileThickness: 10, postSide: 8, trackHalfWidth: 11, curveDrag: 4.445, defaultGradeLimit: 5 },
  recipes: ROKUHAN_Z_RECIPES,
  vendor: 'Rokuhan',
  packs: ROKUHAN_Z_PACKS,
  // KATO N's drawing widths scaled from its 25 mm roadbed to Rokuhan's 16 mm.
  look: { bedWidth: 8, railWidth: 4.5 },
};

/** Rokuhan Z track on a 220 mm hex (option B of docs/rokuhan-z-scale.md), with printed curves. */
export const ROKUHAN_Z: TrackSystem = { ...parts, tiles: checkCatalog(parts, tileData) };
