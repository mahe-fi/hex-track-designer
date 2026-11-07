import type { Segment } from '../../geometry/pose';
import type { Assembly } from '../../geometry/track';
import { ROKUHAN_PIECES } from '../rokuhan/pieces';
import { rokuhanAssembly, rokuhanPrimitiveSet, type RokuhanBuilders, type RokuhanPrimitive } from '../rokuhan/primitives';
import { ROKUHAN_Z_GRID } from './grid';

// Z Hex Track 220's primitives and the pieces that build them, as found by the tile research (docs/research/rokuhan,
// option B). Curves are printed: R016 flex track on a printed guide.

/**
 * Radius of a printed 60° curve in mm: a pure arc of 110 · √3 = 190.53 mm on lane 0 (docs/z-hex-track.md §4), 25 mm less or more a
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

const builders: RokuhanBuilders = {
  straight: (_p, t) => t.straight('S220'),
  // A printed curve: a pure arc between the edge midpoints' lanes (see curveRadius).
  curve60: (p, t) => {
    const r = curveRadius(p.dir, p.offset);
    t.flex('R016', [arc(r, 60)], p.dir, `R${r} 60°`);
  },
  // A printed curve: 43.3 mm of straight flex, then R165.5 60°. A plain arc's guide serves both hands (run the other
  // way, it turns the other way), but this one doesn't: its straight comes first, and the guide can't be turned over
  // (its walls are on top). So the hand is in its name.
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
  // The 110 mm turnout and its S110 cut straight.
  turnout: (p, t) => {
    const back = p.hand === 'L' ? 'R' : 'L';
    t.turnout(`EP490-13${p.hand}`, (d) => d.curve('R490-13', back)).straight('S110C');
  },
  doubleCrossover: (_p, t) => t.doubleTrack('DX220'),
};

/** Rokuhan Z track laid for one primitive, starting on the west edge. */
export function primitiveAssembly(p: RokuhanPrimitive): Assembly {
  return rokuhanAssembly(ROKUHAN_PIECES, ROKUHAN_Z_GRID, builders, p);
}

/** Z Hex Track 220's primitive set: every kind a tile may use, the plain-track ones, and how to build them. */
export const ROKUHAN_Z_PRIMITIVES = rokuhanPrimitiveSet(ROKUHAN_PIECES, ROKUHAN_Z_GRID, builders);
