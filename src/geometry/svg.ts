import { deg, type Pose, type Segment, advance } from './pose';
import { pieceRoutes, type Assembly, type PlacedPiece } from './track';
import type { Grid } from './grid';
import { hexCorners, hexToPixel, type Axial } from './hex';

const n = (v: number) => +v.toFixed(2);

/** SVG path data for one route of a piece, starting at `start`. */
export function routePath(start: Pose, segs: Segment[]): string {
  let d = `M${n(start.x)} ${n(start.y)}`;
  let p = start;
  for (const s of segs) {
    const next = advance(p, s);
    if (s.kind === 'shift') d += ` M${n(next.x)} ${n(next.y)}`;
    else if (s.kind === 'line') d += ` L${n(next.x)} ${n(next.y)}`;
    else d += ` A${s.radius} ${s.radius} 0 0 ${s.angle > 0 ? 1 : 0} ${n(next.x)} ${n(next.y)}`;
    p = next;
  }
  return d;
}

export function piecePaths(p: PlacedPiece): string[] {
  return pieceRoutes(p).map((segs) => routePath(p.pose, segs));
}

export function assemblyPaths(a: Assembly): string[] {
  return a.pieces.flatMap(piecePaths);
}

/** Rail joints between pieces (the white dots in the Hex TRAK drawings), excluding tile edges. */
export function jointPoses(a: Assembly): Pose[] {
  const edge = (p: Pose) => a.endpoints.some((e) => Math.hypot(e.x - p.x, e.y - p.y) < 1);
  return a.pieces.map((p) => p.pose).filter((p) => !edge(p));
}

/** Outline of one hex centred on the origin. */
export function hexOutlinePath(g: Grid): string {
  const c = hexCorners(g);
  return `M${c.map((p) => `${n(p.x)} ${n(p.y)}`).join(' L')} Z`;
}

/** Short tick across the track at a joint, as in KATO diagrams. */
export function jointTick(p: Pose, half = 8): string {
  const a = p.heading + deg(90);
  const dx = half * Math.cos(a);
  const dy = half * Math.sin(a);
  return `M${n(p.x - dx)} ${n(p.y - dy)} L${n(p.x + dx)} ${n(p.y + dy)}`;
}

/** One SVG path outlining all the given hexes (shared edges are drawn twice, which doesn't show). */
export function gridPath(g: Grid, hexes: Axial[]): string {
  const corners = hexCorners(g);
  return hexes
    .map((h) => {
      const c = hexToPixel(g, h);
      return `M${corners.map((p) => `${(p.x + c.x).toFixed(1)} ${(p.y + c.y).toFixed(1)}`).join('L')}Z`;
    })
    .join('');
}

