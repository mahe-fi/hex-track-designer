import { describe, expect, it } from 'vitest';
import { advanceAll, type Pose } from '../../geometry/pose';
import { pieceIn } from '../../catalog/pieces';
import { EISHINDO_PIECES, reverseCurveArcs } from './pieces';

const start: Pose = { x: 0, y: 0, heading: 0 };
const route = (code: string, i = 0) => pieceIn(EISHINDO_PIECES, code).routes[i];
const end = (code: string, i = 0) => advanceAll(start, route(code, i));

describe('Eishindo pieces', () => {
  it('works out the reverse curve that gives the published 90 × 12.5 mm', () => {
    // Hand calculation: θ = 2 · atan(12.5 / 90) = 2 · 7.907° = 15.814°. Each arc moves the track 6.25 mm over 45 mm,
    // so R = (45² + 6.25²) / (2 · 6.25) = 2064.06 / 12.5 = 165.125 mm.
    const { radius, angle } = reverseCurveArcs(90, 12.5);
    expect(angle).toBeCloseTo(15.814, 3);
    expect(radius).toBeCloseTo(165.125, 3);
  });

  it('lays the straights at their lengths', () => {
    for (const [code, length] of [['S30', 30], ['S60', 60], ['S120', 120]] as const) {
      expect(end(code).x, code).toBeCloseTo(length, 9);
      expect(end(code).y, code).toBeCloseTo(0, 9);
    }
  });

  it('lays each curve at its radius and angle', () => {
    // Hand calculation for R157.5 30°: end 157.5 · sin 30° = 78.75 along, 157.5 · (1 − cos 30°) = 21.10 across.
    const e = end('R157.5-30');
    expect(e.x).toBeCloseTo(78.75, 2);
    expect(Math.abs(e.y)).toBeCloseTo(21.1, 2);
    expect((Math.abs(e.heading) * 180) / Math.PI).toBeCloseTo(30, 9);
    // R120 15°: 120 · sin 15° = 31.06 along.
    expect(end('R120-15').x).toBeCloseTo(31.06, 2);
    for (const r of [120, 132.5, 145, 157.5]) for (const a of [15, 30]) expect(EISHINDO_PIECES[`R${r}-${a}`], `R${r}-${a}`).toBeDefined();
  });

  it('moves the S-curve one 12.5 mm lane over in 90 mm and leaves it parallel', () => {
    for (const code of ['SC90L', 'SC90R']) {
      expect(end(code).x, code).toBeCloseTo(90, 9);
      expect(Math.abs(end(code).y), code).toBeCloseTo(12.5, 9);
      expect(end(code).heading, code).toBeCloseTo(0, 9);
    }
  });

  it('moves the right S-curve to the side a right curve turns to, the left one to the other', () => {
    const right = Math.sign(end('R120-30').y);
    expect(Math.sign(end('SC90R').y)).toBe(right);
    expect(Math.sign(end('SC90L').y)).toBe(-right);
  });

  it('gives the turnouts a 90 mm straight route and a diverging route one lane over, parallel', () => {
    const right = Math.sign(end('R120-30').y);
    for (const [code, side] of [['T90R', right], ['T90L', -right]] as const) {
      expect(end(code, 0).x, code).toBeCloseTo(90, 9);
      expect(end(code, 0).y, code).toBeCloseTo(0, 9);
      expect(end(code, 1).x, code).toBeCloseTo(90, 9);
      expect(end(code, 1).y, code).toBeCloseTo(12.5 * side, 9);
      expect(end(code, 1).heading, code).toBeCloseTo(0, 9);
    }
  });

  it('gives the crossings a 60 mm leg', () => {
    for (const code of ['X30', 'X90']) expect(end(code).x, code).toBeCloseTo(60, 9);
  });

  it('crosses the second leg over the first at both centres, turned right by the crossing angle', () => {
    // Hand calculation: the legs cross at (30, 0). The second leg runs 30 mm either side of it at the crossing angle a:
    // from (30 − 30 cos a, −30 sin a) to (30 + 30 cos a, 30 sin a). For 30°: (4.019, −15) to (55.981, 15); for 90°:
    // (30, −30) to (30, 30).
    for (const [code, a, near, far] of [
      ['X30', 30, [4.019, -15], [55.981, 15]],
      ['X90', 90, [30, -30], [30, 30]],
    ] as const) {
      const [shift, leg] = route(code, 1);
      const nearEnd = advanceAll(start, [shift]);
      expect([nearEnd.x, nearEnd.y], code).toEqual([expect.closeTo(near[0], 3), expect.closeTo(near[1], 3)]);
      expect(nearEnd.heading, code).toBeCloseTo((a * Math.PI) / 180, 9);
      expect(leg, code).toEqual({ kind: 'line', length: 60 });
      const e = end(code, 1);
      expect([e.x, e.y], code).toEqual([expect.closeTo(far[0], 3), expect.closeTo(far[1], 3)]);
    }
  });
});
