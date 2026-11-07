import type { PrimitiveSet } from '../types';
import { startPose, type Primitive } from '../../geometry/primitives';
import { buildAssembly, type Assembly, type TrackChain } from '../../geometry/track';
import { KATO_N_GRID } from './grid';
import { KATO_N_PIECES } from './pieces';

/**
 * KATO's primitive kinds and the pieces that build them (Hex TRAK deck and docs/research).
 * Offsets count 33 mm lanes.
 */
export type KatoPrimitive =
  | { kind: 'straight'; offset: number }
  | { kind: 'curve60'; dir: 'L' | 'R'; offset: number }
  | { kind: 'compactTurnout'; hand: 'L' | 'R' }
  /** Shifts one track spacing towards `dir` (L = north) with 2x R481-15. */
  | { kind: 'sTrack'; dir: 'L' | 'R'; offset: number }
  /** #4 turnout assembly (deck slide 11): diverges one track spacing towards `hand`. */
  | { kind: 'turnout4'; hand: 'L' | 'R'; offset: number }
  /** #2 wye with an R481-15 on each leg (slide 12): splits the middle track to both outer tracks. */
  | { kind: 'wye' }
  /** 248 mm single crossover between the track at `offset` and its neighbour towards `hand`. */
  | { kind: 'crossover'; hand: 'L' | 'R'; offset: number }
  /** Shifts two track spacings towards `dir` with 4x R249-15. */
  | { kind: 'wideS'; dir: 'L' | 'R'; offset: number }
  /** #6 turnout: EP718-15 + S62, the diverging route brought parallel with R249-15, one track spacing towards `hand`. */
  | { kind: 'turnout6'; hand: 'L' | 'R'; offset: number }
  /** Deck slide 12: a #2 wye whose legs run into #4 turnouts on both outer tracks (three tracks in, two out). */
  | { kind: 'wyeLadder' };

/** Radius of a 60° curve: a curve turning left has offset +1 (north) on its inside. */
export function curveRadius(dir: 'L' | 'R', offset: number): number {
  return 216 - 33 * offset * (dir === 'L' ? 1 : -1);
}

const builders: { [K in KatoPrimitive['kind']]: (p: Extract<KatoPrimitive, { kind: K }>, t: TrackChain) => void } = {
  straight: (_p, t) => t.straight('S248'),
  curve60: (p, t) => {
    const r = curveRadius(p.dir, p.offset);
    // R183 needs cut track and is not used (dropped 2026-11-01).
    if (r !== 216 && r !== 249) throw new Error(`No 60° curve of radius ${r} in Hex TRAK's catalog`);
    t.curve(`R${r}-45`, p.dir).curve(`R${r}-15`, p.dir);
  },
  compactTurnout: (p, t) =>
    t
      .straight('S29')
      .turnout(`EP150-45${p.hand}`, (d) => d.curve('R315-15', p.hand))
      .straight('S62')
      .straight('S33'),
  sTrack: (p, t) => {
    const back = p.dir === 'L' ? 'R' : 'L';
    t.curve('R481-15', p.dir).curve('R481-15', back);
  },
  turnout4: (p, t) => {
    const back = p.hand === 'L' ? 'R' : 'L';
    t.turnout(`EP481-15${p.hand}`, (d) => d.curve('R481-15-4', back))
      .straight(`S60${p.hand}`)
      .straight('S62');
  },
  wye: (_p, t) => {
    t.turnout('EP481-15Y', (d) => d.curve('R481-15', 'L')).curve('R481-15', 'R');
  },
  crossover: (p, t) => t.doubleTrack(`SX248${p.hand}`),
  wideS: (p, t) => {
    const back = p.dir === 'L' ? 'R' : 'L';
    t.curve('R249-15', p.dir).curve('R249-15', p.dir).curve('R249-15', back).curve('R249-15', back);
  },
  turnout6: (p, t) => {
    const back = p.hand === 'L' ? 'R' : 'L';
    t.turnout(`EP718-15${p.hand}`, (d) => d.curve('R249-15', back)).straight('S62');
  },
  wyeLadder: (_p, t) => {
    // The wye's north leg (route 0) joins the north track through a left #4 facing west; the south leg mirrors it.
    t.turnout('EP481-15Y', (south) =>
      south.trailingTurnout('EP481-15R', 1, (west) => west.straight('S60L').straight('S62')),
    ).trailingTurnout('EP481-15L', 1, (west) => west.straight('S60R').straight('S62'));
  },
};

/** KATO track laid for one primitive, starting on the west edge. */
export function primitiveAssembly(p: KatoPrimitive): Assembly {
  const build = builders[p.kind] as (p: KatoPrimitive, t: TrackChain) => void;
  return buildAssembly(KATO_N_PIECES, startPose(KATO_N_GRID, 'offset' in p ? p.offset : 0), (t) => build(p, t));
}

/** KATO's primitive set: every kind a tile may use, the plain-track ones, and how to build them. */
export const KATO_N_PRIMITIVES: PrimitiveSet = {
  kinds: Object.keys(builders),
  plainTrack: ['straight', 'curve60', 'sTrack', 'wideS'],
  spacerShapes: { straight: 'straight', curve60: 'curve', sTrack: 's-track', wideS: 'wide-s' },
  features: {
    straight: { feature: 'straight' },
    curve60: { feature: 'curve' },
    sTrack: { feature: 'lane-change' },
    wideS: { feature: 'lane-change' },
    turnout4: { feature: 'turnout', section: '#4' },
    turnout6: { feature: 'turnout', section: '#6' },
    compactTurnout: { feature: 'turnout', section: 'Compact' },
    wye: { feature: 'turnout', section: 'Wye' },
    wyeLadder: { feature: 'turnout', section: 'Wye' },
    crossover: { feature: 'crossing', tracks: 2 },
  },
  sections: ['#4', '#6', 'Compact', 'Wye'],
  assembly: (p: Primitive) => primitiveAssembly(p as KatoPrimitive),
};
