import type { PrimitiveSet } from '../types';
import { startPose, type Primitive } from '../../geometry/primitives';
import type { Segment } from '../../geometry/pose';
import { buildAssembly, type Assembly, type TrackChain } from '../../geometry/track';
import { ROKUHAN_Z_GRID } from './grid';
import { ROKUHAN_PIECES } from '../rokuhan/pieces';

/**
 * Rokuhan's primitive kinds and the pieces that build them, as found by the tile research (docs/research/rokuhan,
 * option B). Offsets count 25 mm lanes. Curves are printed: R016 flex track on a printed guide.
 */
export type RokuhanPrimitive =
  | { kind: 'straight'; offset: number }
  /** A printed 60° curve, a pure arc between the edge midpoints' lanes (see curveRadius). */
  | { kind: 'curve60'; dir: 'L' | 'R'; offset: number }
  /** A printed 60° curve from lane 0 that ends one lane further in: 43.3 mm of straight flex, then R165.5 60°. */
  | { kind: 'laneCurve60'; dir: 'L' | 'R' }
  /** Shifts one lane towards `dir` (L = north) with 2 × R490-13°. */
  | { kind: 'sTrack'; dir: 'L' | 'R'; offset: number }
  /** 110 mm turnout and S110 cut straight; the diverging route brought back parallel one lane towards `hand` by R490-13°. */
  | { kind: 'turnout'; hand: 'L' | 'R'; offset: number }
  /** R078 double crossover between the track at `offset` and its neighbour towards `hand` (L = north). */
  | { kind: 'doubleCrossover'; hand: 'L' | 'R'; offset: number };

/**
 * Radius of a printed 60° curve in mm: a pure arc of 110 · √3 = 190.53 mm on lane 0 (study §4), 25 mm less or more a
 * lane in or out, rounded to 0.1 mm as the research and the test-fit guides are. A curve turning left has offset +1
 * (north) on its inside.
 */
export function curveRadius(dir: 'L' | 'R', offset: number): number {
  return 190.5 - 25 * offset * (dir === 'L' ? 1 : -1);
}

/** The lane-change curve's straight run: 25 · √3 = 43.3 mm (docs/research/rokuhan, findings for option B). */
const LANE_CHANGE_STRAIGHT = 43.3;
const LANE_CHANGE_RADIUS = 165.5;

const line = (length: number): Segment => ({ kind: 'line', length });
const arc = (radius: number, angle: number): Segment => ({ kind: 'arc', radius, angle });

const builders: { [K in RokuhanPrimitive['kind']]: (p: Extract<RokuhanPrimitive, { kind: K }>, t: TrackChain) => void } = {
  straight: (_p, t) => t.straight('S220'),
  curve60: (p, t) => {
    const r = curveRadius(p.dir, p.offset);
    t.flex('R016', [arc(r, 60)], p.dir, `R${r} 60°`);
  },
  // A plain arc's guide serves both hands (run the other way, it turns the other way), but this one doesn't: its
  // straight comes first, and the guide can't be turned over (its walls are on top). So the hand is in its name.
  laneCurve60: (p, t) =>
    t.flex(
      'R016',
      [line(LANE_CHANGE_STRAIGHT), arc(LANE_CHANGE_RADIUS, 60)],
      p.dir,
      `S${LANE_CHANGE_STRAIGHT} + R${LANE_CHANGE_RADIUS} 60°, ${p.dir === 'L' ? 'left' : 'right'}`,
    ),
  sTrack: (p, t) => {
    const back = p.dir === 'L' ? 'R' : 'L';
    t.curve('R490-13', p.dir).curve('R490-13', back);
  },
  turnout: (p, t) => {
    const back = p.hand === 'L' ? 'R' : 'L';
    t.turnout(`EP490-13${p.hand}`, (d) => d.curve('R490-13', back)).straight('S110C');
  },
  doubleCrossover: (_p, t) => t.doubleTrack('DX220'),
};

/** The lane a primitive's track is laid from: the double crossover's second track lies south, so a left one starts north. */
function startOffset(p: RokuhanPrimitive): number {
  if (p.kind === 'doubleCrossover' && p.hand === 'L') return p.offset + 1;
  return 'offset' in p ? p.offset : 0;
}

/** Rokuhan track laid for one primitive, starting on the west edge. */
export function primitiveAssembly(p: RokuhanPrimitive): Assembly {
  const build = builders[p.kind] as (p: RokuhanPrimitive, t: TrackChain) => void;
  return buildAssembly(ROKUHAN_PIECES, startPose(ROKUHAN_Z_GRID, startOffset(p)), (t) => build(p, t));
}

/** Rokuhan's primitive set: every kind a tile may use, the plain-track ones, and how to build them. */
export const ROKUHAN_Z_PRIMITIVES: PrimitiveSet = {
  kinds: Object.keys(builders),
  plainTrack: ['straight', 'curve60', 'laneCurve60', 'sTrack'],
  spacerShapes: { straight: 'straight', curve60: 'curve', laneCurve60: 'lane-curve', sTrack: 's-track' },
  features: {
    straight: { feature: 'straight' },
    curve60: { feature: 'curve' },
    laneCurve60: { feature: 'lane-change' },
    sTrack: { feature: 'lane-change' },
    turnout: { feature: 'turnout' },
    doubleCrossover: { feature: 'crossing', tracks: 2 },
  },
  assembly: (p: Primitive) => primitiveAssembly(p as RokuhanPrimitive),
};
