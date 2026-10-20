import { APOTHEM, edge, EDGES, oppositeEdge, type Edge } from './hex';
import { deg, distance, normalizeAngle, type Pose } from './pose';

/** KATO double-track centre spacing. */
export const TRACK_SPACING = 33;
/** Phase 1 allows at most 3 parallel tracks per hex: offsets -1, 0, +1. */
export const MAX_OFFSET = 1;
/** How far (mm) a chain of pieces may miss a port and still count as meeting it. KATO geometry is not exact. */
export const SNAP_TOLERANCE = 3;

/**
 * Where a track crosses a tile edge. `offset` counts TRACK_SPACING steps from the edge midpoint,
 * positive clockwise along the edge.
 */
export interface Port {
  edge: Edge;
  offset: number;
}

/** The port's position, heading outward through the edge. */
export function portPose(p: Port): Pose {
  const n = deg(p.edge * 60);
  const t = n + Math.PI / 2;
  const d = p.offset * TRACK_SPACING;
  return {
    x: APOTHEM * Math.cos(n) + d * Math.cos(t),
    y: APOTHEM * Math.sin(n) + d * Math.sin(t),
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

/** The port an outward-facing pose sits on, or null if it isn't on one. */
export function snapToPort(pose: Pose): Port | null {
  for (const e of EDGES) {
    if (Math.abs(normalizeAngle(pose.heading - deg(e * 60))) > deg(0.5)) continue;
    const t = deg(e * 60) + Math.PI / 2;
    const mid = portPose({ edge: e, offset: 0 });
    const along = (pose.x - mid.x) * Math.cos(t) + (pose.y - mid.y) * Math.sin(t);
    const offset = Math.round(along / TRACK_SPACING) + 0;
    if (Math.abs(offset) > MAX_OFFSET) return null;
    const port = { edge: e, offset };
    return distance(pose, portPose(port)) <= SNAP_TOLERANCE ? port : null;
  }
  return null;
}
