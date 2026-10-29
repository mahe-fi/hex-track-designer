import { portPose, snapToPort, type Port } from './ports';
import { KATO_N_GRID } from '../systems/katoN';
import { KATO_N_PIECES } from '../systems/katoN/pieces';
import type { Pose } from './pose';
import { buildAssembly, type Assembly, type TrackChain } from './track';

/**
 * One piece of trackwork inside a tile, in the tile's own frame (before rotation).
 * Every primitive starts at the west edge (edge 3) and heads east.
 * Offsets count 33 mm steps from the edge midpoint, positive clockwise along the start edge (north for edge 3).
 */
export type Primitive =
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

const START_EDGE = 3;

function startPose(offset: number): Pose {
  const p = portPose(KATO_N_GRID, { edge: START_EDGE, offset });
  return { ...p, heading: p.heading + Math.PI };
}

/** Radius of a 60° curve: a curve turning left has offset +1 (north) on its inside. */
export function curveRadius(dir: 'L' | 'R', offset: number): number {
  return 216 - 33 * offset * (dir === 'L' ? 1 : -1);
}

const builders: { [K in Primitive['kind']]: (p: Extract<Primitive, { kind: K }>, t: TrackChain) => void } = {
  straight: (_p, t) => t.straight('S248'),
  curve60: (p, t) => {
    const r = curveRadius(p.dir, p.offset);
    // R183 needs cut track and is left for phase 4.
    if (r !== 216 && r !== 249) throw new Error(`No 60° curve of radius ${r} in phase 1`);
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

/** A primitive placed in a tile at `rotation` (0..5, in 60° steps clockwise). */
export interface Placement {
  prim: Primitive;
  rotation: number;
}

/**
 * The same placement mirrored across the tile's east-west axis (edges 3-0): left and right swap,
 * offsets change sign (north becomes south on the start edge) and the rotation turns the other way.
 */
export function mirrorPlacement({ prim, rotation }: Placement): Placement {
  const flip = (side: 'L' | 'R') => (side === 'L' ? 'R' : 'L');
  const mirrored = { ...prim } as Record<string, unknown>;
  if ('dir' in prim) mirrored.dir = flip(prim.dir);
  if ('hand' in prim) mirrored.hand = flip(prim.hand);
  if ('offset' in prim) mirrored.offset = -prim.offset + 0;
  return { prim: mirrored as Primitive, rotation: (6 - rotation) % 6 };
}

/** Every primitive kind a tile may use. */
export const PRIMITIVE_KINDS = Object.keys(builders) as Primitive['kind'][];

function startOffset(p: Primitive): number {
  return 'offset' in p ? p.offset : 0;
}

export function primitiveAssembly(p: Primitive): Assembly {
  const build = builders[p.kind] as (p: Primitive, t: TrackChain) => void;
  return buildAssembly(KATO_N_PIECES, startPose(startOffset(p)), (t) => build(p, t));
}

/** The ports an assembly's loose ends sit on. Throws if an end misses every port. */
export function assemblyPorts(a: Assembly): Port[] {
  return a.endpoints.map((e) => {
    const port = snapToPort(KATO_N_GRID, e);
    if (!port) throw new Error(`Track end at (${e.x.toFixed(1)}, ${e.y.toFixed(1)}) is not on a port`);
    return port;
  });
}
