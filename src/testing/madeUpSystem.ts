import { packTable } from '../catalog/packs';
import { pieceTable } from '../catalog/pieces';
import { checkCatalog } from '../catalog/tiles';
import { startPose, type Primitive } from '../geometry/primitives';
import type { Segment } from '../geometry/pose';
import { buildAssembly } from '../geometry/track';
import type { TrackSystem, TrackSystemParts } from '../systems/types';

// A track system that exists only in the tests, with every size different from KATO N's, so the rules that hold for
// any system show that no KATO figure is left in the shared code. Its reference figures are in systems.ts (MADE_UP).
//
// Hand calculations: the hex is 200 mm across the flats, so a 60° curve between edge midpoints is a pure arc of
// R = 100 · √3 = 173.205 mm (the chord equals the radius for 60°); the lanes either side are 25 mm away, R148.205 and
// R198.205, with the same centre.

const line = (length: number): Segment => ({ kind: 'line', length });
const arc = (radius: number, angle: number): Segment => ({ kind: 'arc', radius, angle });
const CURVE_R = 173.205;
const LANE = 25;

const pieces = pieceTable([
  { code: 'S200', item: 'T-1', group: 'straight', description: 'Straight 200 mm', routes: [[line(200)]] },
  { code: 'R148', item: 'T-2', group: 'curve', description: 'Curve R148.2 60°', routes: [[arc(CURVE_R - LANE, 60)]] },
  { code: 'R173', item: 'T-3', group: 'curve', description: 'Curve R173.2 60°', routes: [[arc(CURVE_R, 60)]] },
  { code: 'R198', item: 'T-4', group: 'curve', description: 'Curve R198.2 60°', routes: [[arc(CURVE_R + LANE, 60)]] },
]);

const grid = { acrossFlats: 200, laneSpacing: LANE, maxOffset: 1, snapTolerance: 2 };

/** A curve turning left has its +1 lane on the inside. */
const curveCode = (dir: 'L' | 'R', offset: number) => ({ [-1]: 'R148', 0: 'R173', 1: 'R198' })[offset * (dir === 'L' ? -1 : 1)]!;

const parts: TrackSystemParts = {
  id: 'made-up',
  name: 'Made-up test system',
  grid,
  pieces,
  primitives: {
    kinds: ['straight', 'curve60'],
    plainTrack: ['straight', 'curve60'],
    spacerShapes: { straight: 'straight', curve60: 'curve' },
    assembly: (p: Primitive) =>
      buildAssembly(pieces, startPose(grid, p.offset ?? 0), (t) => {
        if (p.kind === 'straight') t.straight('S200');
        else t.curve(curveCode(p.dir!, p.offset ?? 0), p.dir!);
      }),
  },
  categories: [
    { id: 'straight', label: 'Straight' },
    { id: 'curve', label: 'Curves' },
    { id: 'scenery', label: 'Scenery' },
  ],
  sizes: { levelSpacing: 50, tileThickness: 8, postSide: 6, trackHalfWidth: 13, curveDrag: 3, defaultGradeLimit: 4 },
  recipes: [],
  vendor: 'TEST',
  // Straights in pairs, curves one at a time.
  packs: packTable([
    { item: 'T-1', name: 'Straight 200 mm', contents: [{ code: 'S200', qty: 2 }] },
    { item: 'T-2', name: 'Curve R148.2 60°', contents: [{ code: 'R148', qty: 1 }] },
    { item: 'T-3', name: 'Curve R173.2 60°', contents: [{ code: 'R173', qty: 1 }] },
    { item: 'T-4', name: 'Curve R198.2 60°', contents: [{ code: 'R198', qty: 1 }] },
  ]),
  look: { bedWidth: 8, railWidth: 5 },
};

const tiles = [
  { id: 'straight', name: 'Straight', category: 'straight', primitives: [{ prim: { kind: 'straight', offset: 0 }, rotation: 0 }] },
  {
    id: 'straight-double',
    name: 'Double straight',
    category: 'straight',
    primitives: [
      { prim: { kind: 'straight', offset: 0 }, rotation: 0 },
      { prim: { kind: 'straight', offset: 1 }, rotation: 0 },
    ],
  },
  { id: 'curve', name: 'Curve', category: 'curve', primitives: [{ prim: { kind: 'curve60', dir: 'L', offset: 0 }, rotation: 0 }] },
  {
    id: 'curve-double',
    name: 'Double curve',
    category: 'curve',
    primitives: [
      { prim: { kind: 'curve60', dir: 'L', offset: 0 }, rotation: 0 },
      { prim: { kind: 'curve60', dir: 'L', offset: -1 }, rotation: 0 },
    ],
  },
  { id: 'scenery', name: 'Scenery', category: 'scenery', primitives: [] },
];

export const MADE_UP_SYSTEM: TrackSystem = { ...parts, tiles: checkCatalog(parts, tiles) };
