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
