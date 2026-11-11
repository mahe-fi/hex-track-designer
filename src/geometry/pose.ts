// All geometry is in millimetres, in screen coordinates (x right, y down).
// Headings are radians: 0 = east, positive = clockwise on screen.

export interface Point {
  x: number;
  y: number;
}

export interface Pose extends Point {
  heading: number;
}

/**
 * One stretch of track: a straight line, or an arc turning by `angle` degrees (positive = right turn).
 * A `shift` moves without laying track, to where a piece's second track starts: `lateral` mm sideways (positive =
 * right), `forward` mm ahead (default 0), then turns by `turn` degrees (positive = right, default 0). A double-track
 * piece shifts sideways to its parallel track; a crossing moves to one end of its second leg and turns along it.
 */
export type Segment =
  | { kind: 'line'; length: number }
  | { kind: 'arc'; radius: number; angle: number }
  | { kind: 'shift'; lateral: number; forward?: number; turn?: number };

export const deg = (degrees: number): number => (degrees * Math.PI) / 180;

/** Angle in (-PI, PI]. */
export function normalizeAngle(a: number): number {
  const t = a % (2 * Math.PI);
  if (t <= -Math.PI) return t + 2 * Math.PI;
  if (t > Math.PI) return t - 2 * Math.PI;
  return t;
}

export function advance(p: Pose, seg: Segment): Pose {
  if (seg.kind === 'shift') {
    const forward = seg.forward ?? 0;
    return {
      x: p.x + forward * Math.cos(p.heading) + seg.lateral * Math.cos(p.heading + Math.PI / 2),
      y: p.y + forward * Math.sin(p.heading) + seg.lateral * Math.sin(p.heading + Math.PI / 2),
      heading: p.heading + deg(seg.turn ?? 0),
    };
  }
  if (seg.kind === 'line') {
    return {
      x: p.x + seg.length * Math.cos(p.heading),
      y: p.y + seg.length * Math.sin(p.heading),
      heading: p.heading,
    };
  }
  const turn = deg(seg.angle);
  const side = Math.sign(turn) * (Math.PI / 2);
  const cx = p.x + seg.radius * Math.cos(p.heading + side);
  const cy = p.y + seg.radius * Math.sin(p.heading + side);
  const end = rotatePoint({ x: p.x, y: p.y }, turn, { x: cx, y: cy });
  return { ...end, heading: p.heading + turn };
}

export function advanceAll(p: Pose, segs: Segment[]): Pose {
  return segs.reduce(advance, p);
}

export function rotatePoint(p: Point, angle: number, about: Point = { x: 0, y: 0 }): Point {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const dx = p.x - about.x;
  const dy = p.y - about.y;
  return { x: about.x + dx * c - dy * s, y: about.y + dx * s + dy * c };
}

/** Rotate a pose about the origin (the tile centre). */
export function rotatePose(p: Pose, angle: number): Pose {
  return { ...rotatePoint(p, angle), heading: p.heading + angle };
}

export function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
