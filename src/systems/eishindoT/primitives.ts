import { startPose, type Primitive } from '../../geometry/primitives';
import { buildAssembly, type Assembly, type TrackChain } from '../../geometry/track';
import { EISHINDO_PIECES } from '../eishindo/pieces';
import type { PrimitiveSet } from '../types';
import { EISHINDO_T_GRID } from './grid';

// T Hex Track 180's primitives, from Eishindo stock pieces as the tile research found them (docs/research/eishindo,
// stock track). Every primitive starts on the west edge and is laid from there, piece by piece in the research's order,
// so the misfit of the 60° curves falls on the far end, where the research measured it. Offsets count 12.5 mm lanes,
// positive north on the west edge; L turns or shifts north.

/** How a branch after a turnout carries on to the edge: straight, or an S-curve towards or away from the turnout's hand. */
export type Branch = 'toward' | 'away';

export type EishindoTPrimitive =
  /** S120 + S60. */
  | { kind: 'straight'; offset: number }
  /**
   * A 60° curve between the lanes at the same offset: 2 × R157.5-30 on lane 0, 2 × R145-30 one lane in, and
   * R132.5-30 + S30 + R145-30 one lane out (not concentric with the others).
   */
  | { kind: 'curve60'; dir: 'L' | 'R'; offset: number }
  /** The 60° curve on lane 0 as R157.5-15 + R145-15 + R157.5-30, which keeps clear of some neighbours. */
  | { kind: 'curve60Split'; dir: 'L' | 'R' }
  /** A 60° curve from the outer lane in to lane 0: R145-15 + R157.5-15 + R120-30 + S30. */
  | { kind: 'laneCurveIn'; dir: 'L' | 'R' }
  /** A 60° curve from lane 0 out to the outer lane: the same pieces the other way round, S30 + R120-30 + R157.5-15 + R145-15. */
  | { kind: 'laneCurveOut'; dir: 'L' | 'R' }
  /** A 60° curve from lane 0 out to the outer lane, another way: R132.5-15 + S30 + R157.5-15 + R120-30. */
  | { kind: 'laneCurveOutSplit'; dir: 'L' | 'R' }
  /** One lane over: S30 + S-curve + S60. */
  | { kind: 'sTrack'; dir: 'L' | 'R'; offset: number }
  /** Two lanes over, from the outer lane on the other side: 2 × S-curve. */
  | { kind: 'sTrack2'; dir: 'L' | 'R' }
  /** Two lanes over with R120-15 pairs, S30 + R120-15 + S60 + R120-15 + S30: 23.7 mm across, not 25. */
  | { kind: 'sTrack2Bend'; dir: 'L' | 'R' }
  /**
   * The 90 mm turnout, its diverging route one lane towards `hand`. Each route carries on 90 mm to the edge: straight
   * (S60 + S30), or one lane further with an S-curve towards or away from `hand`. When both run straight on, the
   * straights go before the turnout instead.
   */
  | { kind: 'turnout'; hand: 'L' | 'R'; offset: number; main?: Branch; diverging?: Branch }
  /**
   * A 30° or 90° crossing set at 15° to the hex: from the outer lane, S30 + R120-15 towards `dir` lead in, the crossing,
   * and R120-15 back + S30 out to the far side's other outer lane. The second leg turns further towards `dir` and
   * carries on R120-15 + S30 at both ends.
   */
  | { kind: 'crossing'; dir: 'L' | 'R'; angle: 30 | 90 }
  /**
   * Two tracks swapping their outer lanes over the 30° crossing: R120-15 towards `dir`, the crossing, R120-15 back + S60;
   * the second leg turns back against `dir`, with R120-15 + S60 ahead and R120-15 behind it.
   */
  | { kind: 'crossingSwap'; dir: 'L' | 'R' };

/** The other side. */
const other = (side: 'L' | 'R'): 'L' | 'R' => (side === 'L' ? 'R' : 'L');

/** The stock pieces of the 60° curve at `offset`: lane 0, one lane inside the curve or one lane outside it. */
function curvePieces(dir: 'L' | 'R', offset: number): (t: TrackChain) => void {
  // A left curve has its inside to the north, where offsets are positive.
  const outwards = -offset * (dir === 'L' ? 1 : -1);
  if (outwards === 0) return (t) => t.curve('R157.5-30', dir).curve('R157.5-30', dir);
  if (outwards === -1) return (t) => t.curve('R145-30', dir).curve('R145-30', dir);
  return (t) => t.curve('R132.5-30', dir).straight('S30').curve('R145-30', dir);
}

/** A branch after a turnout carried on to the edge. */
function carryOn(t: TrackChain, hand: 'L' | 'R', branch: Branch | undefined): void {
  if (branch === undefined) t.straight('S60').straight('S30');
  else t.straight(`SC90${branch === 'toward' ? hand : other(hand)}`);
}

type Builders = { [K in EishindoTPrimitive['kind']]: (p: Extract<EishindoTPrimitive, { kind: K }>, t: TrackChain) => void };

const builders: Builders = {
  straight: (_p, t) => t.straight('S120').straight('S60'),
  curve60: (p, t) => curvePieces(p.dir, p.offset)(t),
  curve60Split: (p, t) => t.curve('R157.5-15', p.dir).curve('R145-15', p.dir).curve('R157.5-30', p.dir),
  laneCurveIn: (p, t) => t.curve('R145-15', p.dir).curve('R157.5-15', p.dir).curve('R120-30', p.dir).straight('S30'),
  laneCurveOut: (p, t) => t.straight('S30').curve('R120-30', p.dir).curve('R157.5-15', p.dir).curve('R145-15', p.dir),
  laneCurveOutSplit: (p, t) => t.curve('R132.5-15', p.dir).straight('S30').curve('R157.5-15', p.dir).curve('R120-30', p.dir),
  sTrack: (p, t) => t.straight('S30').straight(`SC90${p.dir}`).straight('S60'),
  sTrack2: (p, t) => t.straight(`SC90${p.dir}`).straight(`SC90${p.dir}`),
  sTrack2Bend: (p, t) => t.straight('S30').curve('R120-15', p.dir).straight('S60').curve('R120-15', other(p.dir)).straight('S30'),
  turnout: (p, t) => {
    const bothStraight = p.main === undefined && p.diverging === undefined;
    if (bothStraight) t.straight('S60').straight('S30');
    t.turnout(`T90${p.hand}`, (d) => {
      if (!bothStraight) carryOn(d, p.hand, p.diverging);
    });
    if (!bothStraight) carryOn(t, p.hand, p.main);
  },
  crossing: (p, t) =>
    t
      .straight('S30')
      .curve('R120-15', p.dir)
      .crossing(`X${p.angle}`, p.dir, (ahead, behind) => {
        ahead.curve('R120-15', p.dir).straight('S30');
        behind.curve('R120-15', p.dir).straight('S30');
      })
      .curve('R120-15', other(p.dir))
      .straight('S30'),
  crossingSwap: (p, t) =>
    t
      .curve('R120-15', p.dir)
      .crossing('X30', other(p.dir), (ahead, behind) => {
        ahead.curve('R120-15', p.dir).straight('S60');
        behind.curve('R120-15', p.dir);
      })
      .curve('R120-15', other(p.dir))
      .straight('S60'),
};

/** The kinds that start on the outer lane away from where they go: south (−1) for those going north (L). */
const FROM_OUTER_LANE: readonly string[] = ['laneCurveIn', 'sTrack2', 'sTrack2Bend', 'crossing', 'crossingSwap'];

/**
 * The lane a primitive starts on. The lane-change curve inwards, the two-lane S-tracks and the crossings start on the
 * outer lane away from where they go.
 */
function startOffset(p: EishindoTPrimitive): number {
  if (FROM_OUTER_LANE.includes(p.kind) && 'dir' in p) return p.dir === 'L' ? -1 : 1;
  return 'offset' in p ? p.offset : 0;
}

/** T Hex Track 180 track laid for one primitive, starting on the west edge. */
export function primitiveAssembly(p: EishindoTPrimitive): Assembly {
  const build = builders[p.kind] as (p: EishindoTPrimitive, t: TrackChain) => void;
  return buildAssembly(EISHINDO_PIECES, startPose(EISHINDO_T_GRID, startOffset(p)), (t) => build(p, t));
}

/** T Hex Track 180's primitive set. */
export const EISHINDO_T_PRIMITIVES: PrimitiveSet = {
  kinds: Object.keys(builders),
  plainTrack: ['straight', 'curve60', 'curve60Split', 'laneCurveIn', 'laneCurveOut', 'laneCurveOutSplit', 'sTrack', 'sTrack2', 'sTrack2Bend'],
  spacerShapes: {
    straight: 'straight',
    curve60: 'curve',
    curve60Split: 'curve',
    laneCurveIn: 'lane-curve',
    laneCurveOut: 'lane-curve',
    laneCurveOutSplit: 'lane-curve',
    sTrack: 's-track',
    sTrack2: 'wide-s',
    sTrack2Bend: 'wide-s',
  },
  features: {
    straight: { feature: 'straight' },
    curve60: { feature: 'curve' },
    curve60Split: { feature: 'curve' },
    laneCurveIn: { feature: 'lane-change' },
    laneCurveOut: { feature: 'lane-change' },
    laneCurveOutSplit: { feature: 'lane-change' },
    sTrack: { feature: 'lane-change' },
    sTrack2: { feature: 'lane-change' },
    sTrack2Bend: { feature: 'lane-change' },
    turnout: { feature: 'turnout' },
    crossing: { feature: 'crossing', tracks: 2 },
    crossingSwap: { feature: 'crossing', tracks: 2 },
  },
  assembly: (p: Primitive) => primitiveAssembly(p as EishindoTPrimitive),
};
