import type { Point } from './pose';

// Pointy-top hexes in axial coordinates (q, r).
// A HEX TRAK module measures one S248 straight across the flats.

export const ACROSS_FLATS = 248;
export const APOTHEM = ACROSS_FLATS / 2;
/** Circumradius, which equals the edge length (~143.2 mm). */
export const HEX_SIZE = (2 * APOTHEM) / Math.sqrt(3);

/** Edge e faces outward at e * 60°, clockwise from east: 0 E, 1 SE, 2 SW, 3 W, 4 NW, 5 NE. */
export type Edge = 0 | 1 | 2 | 3 | 4 | 5;
export const EDGES: readonly Edge[] = [0, 1, 2, 3, 4, 5];

export interface Axial {
  q: number;
  r: number;
}

export const DIRECTIONS: readonly Axial[] = [
  { q: 1, r: 0 },
  { q: 0, r: 1 },
  { q: -1, r: 1 },
  { q: -1, r: 0 },
  { q: 0, r: -1 },
  { q: 1, r: -1 },
];

export function edge(n: number): Edge {
  return (((n % 6) + 6) % 6) as Edge;
}

export function oppositeEdge(e: Edge): Edge {
  return edge(e + 3);
}

export function neighbor(h: Axial, e: Edge): Axial {
  const d = DIRECTIONS[e];
  return { q: h.q + d.q, r: h.r + d.r };
}

/**
 * Turn a hex about a pivot hex by `steps` × 60° clockwise on screen (negative: anticlockwise), the same sense
 * as tile rotation: the neighbour across edge e ends up across edge e + steps.
 */
export function rotateAround(h: Axial, pivot: Axial, steps: number): Axial {
  let q = h.q - pivot.q;
  let r = h.r - pivot.r;
  const turns = ((steps % 6) + 6) % 6;
  // One clockwise step in axial coordinates: (q, r) → (−r, q + r).
  for (let i = 0; i < turns; i++) [q, r] = [-r, q + r];
  return { q: q + pivot.q + 0, r: r + pivot.r + 0 };
}

/**
 * Mirror a hex across the line through a pivot hex's centre at `axis` × 60° clockwise from east
 * (the east-west axis of a tile with rotation `axis`).
 */
export function mirrorAcross(h: Axial, pivot: Axial, axis: number): Axial {
  const flat = rotateAround(h, pivot, -axis);
  // Across the east-west line through the pivot: rows above and below swap, x stays, so (q, r) → (q + r, −r).
  const q = flat.q - pivot.q;
  const r = flat.r - pivot.r;
  return rotateAround({ q: pivot.q + q + r, r: pivot.r - r + 0 }, pivot, axis);
}

export function hexKey(h: Axial): string {
  return `${h.q},${h.r}`;
}

/** Centre of a hex in mm. */
export function hexToPixel(h: Axial): Point {
  return {
    x: HEX_SIZE * Math.sqrt(3) * (h.q + h.r / 2),
    y: HEX_SIZE * 1.5 * h.r,
  };
}

/** The hex containing a point in mm. */
export function pixelToHex(p: Point): Axial {
  const q = ((Math.sqrt(3) / 3) * p.x - p.y / 3) / HEX_SIZE;
  const r = ((2 / 3) * p.y) / HEX_SIZE;
  return roundAxial(q, r);
}

function roundAxial(q: number, r: number): Axial {
  const s = -q - r;
  let rq = Math.round(q);
  let rr = Math.round(r);
  const rs = Math.round(s);
  const dq = Math.abs(rq - q);
  const dr = Math.abs(rr - r);
  const ds = Math.abs(rs - s);
  if (dq > dr && dq > ds) rq = -rr - rs;
  else if (dr > ds) rr = -rq - rs;
  // Normalise -0 so keys and equality checks behave.
  return { q: rq + 0, r: rr + 0 };
}

/** Corners of a hex centred on the origin, starting at the top and going clockwise. */
export function hexCorners(): Point[] {
  return EDGES.map((i) => {
    const a = (Math.PI / 3) * i - Math.PI / 2;
    return { x: HEX_SIZE * Math.cos(a), y: HEX_SIZE * Math.sin(a) };
  });
}

/** An axis-aligned rectangle in mm. */
export interface Bounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

/**
 * Every hex that overlaps the rectangle (with a margin of one hex), row by row.
 * Returns an empty list when that would be more than `max` hexes, e.g. when zoomed far out.
 */
export function visibleHexes(b: Bounds, max: number): Axial[] {
  const rowH = HEX_SIZE * 1.5;
  const colW = HEX_SIZE * Math.sqrt(3);
  const r0 = Math.floor(b.minY / rowH) - 1;
  const r1 = Math.ceil(b.maxY / rowH) + 1;
  const qRange = (r: number) => [Math.floor(b.minX / colW - r / 2) - 1, Math.ceil(b.maxX / colW - r / 2) + 1];
  // Count first, stopping as soon as the limit is passed, so a far-out zoom costs little.
  let count = 0;
  for (let r = r0; r <= r1; r++) {
    const [q0, q1] = qRange(r);
    count += q1 - q0 + 1;
    if (count > max) return [];
  }
  const hexes: Axial[] = [];
  for (let r = r0; r <= r1; r++) {
    const [q0, q1] = qRange(r);
    for (let q = q0; q <= q1; q++) hexes.push({ q, r });
  }
  return hexes;
}

