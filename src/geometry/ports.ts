import { apothem, type Grid } from './grid';
import { edge, EDGES, oppositeEdge, type Edge } from './hex';
import { deg, distance, normalizeAngle, type Pose } from './pose';

/**
 * Where a track crosses a tile edge. `offset` counts lane spacings from the edge midpoint, positive clockwise along
 * the edge.
 */
export interface Port {
  edge: Edge;
  offset: number;
}

/** The port's position in mm, heading outward through the edge. */
export function portPose(g: Grid, p: Port): Pose {
  const n = deg(p.edge * 60);
  const t = n + Math.PI / 2;
  const d = p.offset * g.laneSpacing;
  const a = apothem(g);
  return {
    x: a * Math.cos(n) + d * Math.cos(t),
    y: a * Math.sin(n) + d * Math.sin(t),
    heading: n,
  };
}

/** The port on the neighbouring tile that a track through `p` continues into. */
export function matingPort(p: Port): Port {
  return { edge: oppositeEdge(p.edge), offset: -p.offset + 0 };
}

export function rotatePort(p: Port, rotation: number): Port {
  return { edge: edge(p.edge + rotation), offset: p.offset };
}

export function portKey(p: Port): string {
  return `${p.edge}:${p.offset}`;
}

/** The port an outward-facing pose sits on, or null if it isn't on one (beyond the outermost lane counts as off). */
export function snapToPort(g: Grid, pose: Pose): Port | null {
  for (const e of EDGES) {
    if (Math.abs(normalizeAngle(pose.heading - deg(e * 60))) > deg(0.5)) continue;
    const t = deg(e * 60) + Math.PI / 2;
    const mid = portPose(g, { edge: e, offset: 0 });
    const along = (pose.x - mid.x) * Math.cos(t) + (pose.y - mid.y) * Math.sin(t);
    const offset = Math.round(along / g.laneSpacing) + 0;
    if (Math.abs(offset) > g.maxOffset) return null;
    const port = { edge: e, offset };
    return distance(pose, portPose(g, port)) <= g.snapTolerance ? port : null;
  }
  return null;
}
