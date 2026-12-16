import { describe, expect, it } from 'vitest';
import { pieceTable } from '../catalog/pieces';
import { advance, type Pose } from './pose';
import { buildAssembly, pieceRoutes } from './track';

// A made-up 90° crossing with 60 mm legs (second leg from (30, −30) to (30, 30)) and a 10 mm straight.
const TABLE = pieceTable([
  { code: 'S10', item: 'S10', description: 'Straight 10 mm', group: 'straight', routes: [[{ kind: 'line', length: 10 }]] },
  {
    code: 'X',
    item: 'X',
    description: 'Crossing',
    group: 'turnout',
    routes: [[{ kind: 'line', length: 60 }], [{ kind: 'shift', forward: 30, lateral: -30, turn: 90 }, { kind: 'line', length: 60 }]],
  },
]);
const origin: Pose = { x: 0, y: 0, heading: 0 };
const at = (p: Pose) => [+p.x.toFixed(9) + 0, +p.y.toFixed(9) + 0]; // + 0 turns −0 into 0

describe('shift', () => {
  it('moves ahead and to the right, then turns, relative to the heading', () => {
    // Heading east: 10 ahead is +x, 5 to the right is +y (screen y points down); then a quarter turn right.
    const east = advance(origin, { kind: 'shift', forward: 10, lateral: 5, turn: 90 });
    expect(at(east)).toEqual([10, 5]);
    expect(east.heading).toBeCloseTo(Math.PI / 2, 9);
    // Heading south: ahead is +y, right is −x.
    const south = advance({ x: 0, y: 0, heading: Math.PI / 2 }, { kind: 'shift', forward: 10, lateral: 5, turn: 90 });
    expect(at(south)).toEqual([-5, 10]);
    expect(south.heading).toBeCloseTo(Math.PI, 9);
  });

  it('only moves sideways when given no forward distance or turn', () => {
    const p = advance(origin, { kind: 'shift', lateral: -12.5 });
    expect(at(p)).toEqual([0, -12.5]);
    expect(p.heading).toBe(0);
  });
});

describe('TrackChain.crossing', () => {
  const ends = (side: 'L' | 'R') =>
    buildAssembly(TABLE, origin, (t) =>
      t.crossing('X', side, (ahead, behind) => {
        ahead.straight('S10');
        behind.straight('S10');
      }).straight('S10'),
    ).endpoints.map(at);

  it('carries on along the first leg, and from both ends of the second, away from the crossing', () => {
    // Start (0, 0); first leg to (60, 0) + 10; second leg's far end (30, 30) + 10 south, near end (30, −30) + 10 north.
    expect(ends('R')).toEqual([[0, 0], [70, 0], [30, 40], [30, -40]]);
  });

  it('turns the second leg left when laid for the left', () => {
    expect(ends('L')).toEqual([[0, 0], [70, 0], [30, -40], [30, 40]]);
  });

  it('mirrors the second leg as laid, so it is drawn where it is', () => {
    const asm = buildAssembly(TABLE, origin, (t) => t.crossing('X', 'L', () => {}));
    const [, leg] = pieceRoutes(asm.pieces[0]);
    expect(leg[0]).toEqual({ kind: 'shift', forward: 30, lateral: 30, turn: -90 });
  });
});
