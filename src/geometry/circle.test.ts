import { describe, expect, it } from 'vitest';
import { smallestEnclosingCircle } from './circle';

describe('smallest enclosing circle', () => {
  it('is a zero circle for no points, and the point itself for one', () => {
    expect(smallestEnclosingCircle([])).toEqual({ centre: { x: 0, y: 0 }, radius: 0 });
    expect(smallestEnclosingCircle([{ x: 2, y: -1 }])).toEqual({ centre: { x: 2, y: -1 }, radius: 0 });
  });

  it('has two points as its diameter', () => {
    const c = smallestEnclosingCircle([
      { x: 0, y: 0 },
      { x: 2.28, y: 0 },
    ]);
    expect(c.centre.x).toBeCloseTo(1.14, 9);
    expect(c.centre.y).toBeCloseTo(0, 9);
    expect(c.radius).toBeCloseTo(1.14, 9);
  });

  it("takes an obtuse triangle's longest side as its diameter, not the circle through all three", () => {
    // (0,0), (4,0), (1,1): the angle at (1,1) is obtuse, so the circle on (0,0)-(4,0) holds it: centre (2,0), radius 2.
    const c = smallestEnclosingCircle([
      { x: 0, y: 0 },
      { x: 4, y: 0 },
      { x: 1, y: 1 },
    ]);
    expect(c.centre.x).toBeCloseTo(2, 9);
    expect(c.centre.y).toBeCloseTo(0, 9);
    expect(c.radius).toBeCloseTo(2, 9);
  });

  it('goes through all three corners of an acute triangle, ignoring points inside', () => {
    // An equilateral triangle with its corners 2 from the origin: (0,2), (±√3,−1). (0,0.5) lies inside.
    const s = Math.sqrt(3);
    const c = smallestEnclosingCircle([
      { x: 0, y: 2 },
      { x: -s, y: -1 },
      { x: s, y: -1 },
      { x: 0, y: 0.5 },
    ]);
    expect(c.centre.x).toBeCloseTo(0, 9);
    expect(c.centre.y).toBeCloseTo(0, 9);
    expect(c.radius).toBeCloseTo(2, 9);
  });

  it('handles points on a line', () => {
    const c = smallestEnclosingCircle([
      { x: 0, y: 0 },
      { x: 1, y: 1 },
      { x: 3, y: 3 },
    ]);
    expect(c.centre.x).toBeCloseTo(1.5, 9);
    expect(c.radius).toBeCloseTo(Math.hypot(1.5, 1.5), 9);
  });
});
