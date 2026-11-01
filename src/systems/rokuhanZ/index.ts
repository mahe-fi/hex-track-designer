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
    { id: 'curve-combo', label: 'Curve combos' },
    { id: 'lane-change', label: 'Lane change' },
    { id: 's-track-combo', label: 'S-track combos' },
    { id: 'turnout', label: 'Turnouts' },
    { id: 'turnout-combo', label: 'Turnout combos' },
    { id: 'crossover', label: 'Crossover' },
    { id: 'scenery', label: 'Scenery' },
  ],
  // docs/background/clearances-z.md (decided 2026-11-01): levels 50 mm apart and 10 mm tiles leave at least 34 mm over
  // the lower rail; NMRA Modern's Z clearance outline is 24 mm wide (12 mm each side); curve drag is N's rule scaled by
  // gauge; 4% for short trains. HEX TRAK's 8 mm posts.
  sizes: { levelSpacing: 50, tileThickness: 10, postSide: 8, trackHalfWidth: 12, curveDrag: 3.2, defaultGradeLimit: 4 },
  recipes: ROKUHAN_Z_RECIPES,
  vendor: 'Rokuhan',
  packs: ROKUHAN_Z_PACKS,
  // KATO N's drawing widths scaled from its 25 mm roadbed to Rokuhan's 16 mm.
  look: { bedWidth: 8, railWidth: 4.5 },
  // The first joint rule of the study (§7): every port bare, loose joiners at each joint, until the test fit (Z.2)
  // settles it. Spares: docs/background/rokuhan-track-lineup.md.
  joints: { perJoint: '2 metal rail joiners and 1 plastic roadbed joiner', spares: 'Rokuhan A012, 10 metal + 10 plastic joiners' },
};

/** Rokuhan Z track on a 220 mm hex (option B of docs/rokuhan-z-scale.md), with printed curves. */
export const ROKUHAN_Z: TrackSystem = { ...parts, tiles: checkCatalog(parts, tileData) };
