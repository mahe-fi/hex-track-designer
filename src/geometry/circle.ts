import type { Point } from './pose';

/** A circle: centre and radius, in mm. */
export interface Circle {
  centre: Point;
  radius: number;
}

const SLACK = 1e-9;

const through2 = (a: Point, b: Point): Circle => {
  const centre = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  return { centre, radius: Math.hypot(a.x - centre.x, a.y - centre.y) };
};

/** The circle through three points, or null if they lie on a line. */
const through3 = (a: Point, b: Point, c: Point): Circle | null => {
  const d = 2 * (a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y));
  if (Math.abs(d) < SLACK) return null;
  const a2 = a.x ** 2 + a.y ** 2;
  const b2 = b.x ** 2 + b.y ** 2;
  const c2 = c.x ** 2 + c.y ** 2;
  const centre = {
    x: (a2 * (b.y - c.y) + b2 * (c.y - a.y) + c2 * (a.y - b.y)) / d,
    y: (a2 * (c.x - b.x) + b2 * (a.x - c.x) + c2 * (b.x - a.x)) / d,
  };
  return { centre, radius: Math.hypot(a.x - centre.x, a.y - centre.y) };
};

/**
 * The smallest circle holding every point. It passes through two or three of them, so this tries every pair and triple:
 * fine for the handful of track ends on a tile, not for large sets. No points give a zero circle at the origin.
 */
export function smallestEnclosingCircle(points: readonly Point[]): Circle {
  if (points.length === 0) return { centre: { x: 0, y: 0 }, radius: 0 };
  if (points.length === 1) return { centre: points[0], radius: 0 };
  const holdsAll = (c: Circle) => points.every((p) => Math.hypot(p.x - c.centre.x, p.y - c.centre.y) <= c.radius + SLACK);
  let best: Circle | null = null;
  const consider = (c: Circle | null) => {
    if (c && (!best || c.radius < best.radius) && holdsAll(c)) best = c;
  };
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      consider(through2(points[i], points[j]));
      for (let k = j + 1; k < points.length; k++) consider(through3(points[i], points[j], points[k]));
    }
  }
  return best!;
}
