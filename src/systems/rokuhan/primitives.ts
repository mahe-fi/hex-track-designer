import type { Grid } from '../../geometry/grid';
import { startPose, type Primitive } from '../../geometry/primitives';
import type { PieceTable } from '../../catalog/pieces';
import { buildAssembly, type Assembly, type TrackChain } from '../../geometry/track';
import type { PrimitiveSet } from '../types';

/**
 * The primitive kinds of both Rokuhan systems. Their ports are the same in both; each system builds them from its own
 * pieces (see rokuhanZ/primitives.ts, rokuhanZL/primitives.ts). Offsets count 25 mm lanes.
 */
export type RokuhanPrimitive =
  | { kind: 'straight'; offset: number }
  /** A 60° curve between the edge midpoints' lanes, turning towards `dir` (L = north). */
  | { kind: 'curve60'; dir: 'L' | 'R'; offset: number }
  /** A 60° curve from lane 0 that ends one lane further out (W0 to NE+1 for a left one). */
  | { kind: 'laneCurve60'; dir: 'L' | 'R' }
  /** Shifts one lane towards `dir` (L = north) with 2 × R490-13°. */
  | { kind: 'sTrack'; dir: 'L' | 'R'; offset: number }
  /** 110 mm turnout; the diverging route brought back parallel one lane towards `hand` by R490-13°. */
  | { kind: 'turnout'; hand: 'L' | 'R'; offset: number }
  /** R078 double crossover between the track at `offset` and its neighbour towards `hand` (L = north). */
  | { kind: 'doubleCrossover'; hand: 'L' | 'R'; offset: number };

/** How a system lays each kind of primitive with a track chain that starts on the west edge. */
export type RokuhanBuilders = {
  [K in RokuhanPrimitive['kind']]: (p: Extract<RokuhanPrimitive, { kind: K }>, t: TrackChain) => void;
};

/** The lane a primitive's track is laid from: the double crossover's second track lies south, so a left one starts north. */
function startOffset(p: RokuhanPrimitive): number {
  if (p.kind === 'doubleCrossover' && p.hand === 'L') return p.offset + 1;
  return 'offset' in p ? p.offset : 0;
}

/** Rokuhan track laid for one primitive by `builders`, from `pieces`, starting on the west edge of `grid`'s hex. */
export function rokuhanAssembly(pieces: PieceTable, grid: Grid, builders: RokuhanBuilders, p: RokuhanPrimitive): Assembly {
  const build = builders[p.kind] as (p: RokuhanPrimitive, t: TrackChain) => void;
  return buildAssembly(pieces, startPose(grid, startOffset(p)), (t) => build(p, t));
}

/** A Rokuhan system's primitive set: the shared kinds, their palette features and spacer shapes, built by `builders`. */
export function rokuhanPrimitiveSet(pieces: PieceTable, grid: Grid, builders: RokuhanBuilders): PrimitiveSet {
  return {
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
    assembly: (p: Primitive) => rokuhanAssembly(pieces, grid, builders, p as RokuhanPrimitive),
  };
}
