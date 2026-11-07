import { endFitAt } from '../catalog/endFit';
import { tileType } from '../catalog/tiles';
import { deg } from '../geometry/pose';
import { matingPort, portKey, type Port } from '../geometry/ports';
import type { Axial } from '../geometry/hex';
import { checkConnections, type RampHeights } from './connections';
import type { PlacedTile } from './layout';
import type { LayoutSystem } from '../systems/types';

// How well the track meets where two tiles join (docs/design.md §2): each tile's track is taken as placed to spread its
// misfit over its ends (catalog/endFit.ts), and a joint is as far off as the two ends are apart. Joints further off than
// the system's sizes.jointTolerance are pointed out: whether the track's joiners take that is for test fits to show.

/** A joint where two tiles' track ends meet further apart than the system's joint tolerance. */
export interface JointFit {
  /** The two tiles, `a` the one whose port this is. */
  a: string;
  b: string;
  /** Tile a's hex and port, where the joint is. */
  hex: Axial;
  port: Port;
  /** How far apart the two track ends are, in mm. */
  apart: number;
  /** Along the track: positive where the ends overlap (the track is too long), negative for a gap, in mm. */
  along: number;
  /** Across the track, in mm. */
  sideways: number;
}

/**
 * The joints of a layout whose two track ends are further apart than the system's joint tolerance, worst first. Only
 * joints where the track connects count (same level, or the matching end of a ramp); each joint is listed once.
 */
export function offJoints(system: LayoutSystem, tiles: readonly PlacedTile[], ramps: RampHeights = new Map()): JointFit[] {
  const byId = new Map(tiles.map((t) => [t.id, t]));
  const seen = new Set<string>();
  const joints: JointFit[] = [];
  for (const end of checkConnections(system, tiles, ramps)) {
    if (end.status !== 'connected' || end.meets === undefined) continue;
    const a = byId.get(end.tileId)!;
    const b = byId.get(end.meets)!;
    // The same joint seen from b's side: b's port is the mating one.
    const key = a.id < b.id ? `${a.id}|${b.id}|${portKey(end.port)}` : `${b.id}|${a.id}|${portKey(matingPort(end.port))}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const fa = endFitAt(system, a.typeId, a.rotation, end.port);
    const fb = endFitAt(system, b.typeId, b.rotation, matingPort(end.port));
    if (!fa || !fb) continue;
    // Both tiles' frames are turned the same way as the layout, so their errors subtract directly.
    const dx = fa.error.x - fb.error.x;
    const dy = fa.error.y - fb.error.y;
    const out = deg(end.port.edge * 60);
    const along = dx * Math.cos(out) + dy * Math.sin(out);
    const sideways = Math.abs(-dx * Math.sin(out) + dy * Math.cos(out));
    const apart = Math.hypot(dx, dy);
    if (apart > system.sizes.jointTolerance) joints.push({ a: a.id, b: b.id, hex: { q: a.q, r: a.r }, port: end.port, apart, along, sideways });
  }
  return joints.sort((x, y) => y.apart - x.apart);
}

const mm = (v: number) => `${v.toFixed(1)} mm`;

/** A joint as text naming both tiles, e.g. "#6 turnout, left and #6 turnout, right: 2.3 mm apart (2.3 mm too long)". */
export function jointText(system: LayoutSystem, tiles: readonly PlacedTile[], j: JointFit): string {
  const name = (id: string) => tileType(system, tiles.find((t) => t.id === id)!.typeId).name;
  const parts = [
    Math.abs(j.along) >= 0.05 ? `${mm(Math.abs(j.along))} ${j.along > 0 ? 'too long' : 'short'}` : null,
    j.sideways >= 0.05 ? `${mm(j.sideways)} sideways` : null,
  ].filter((p) => p !== null);
  return `${name(j.a)} and ${name(j.b)}: track ends ${mm(j.apart)} apart (${parts.join(', ')})`;
}

/** The off joints as lines of text, without a heading; none when every joint is within the tolerance. */
export function jointLines(system: LayoutSystem, tiles: readonly PlacedTile[], joints: readonly JointFit[]): string[] {
  if (joints.length === 0) return [];
  const n = joints.length;
  return [
    `${n} ${n === 1 ? 'joint has' : 'joints have'} track ends more than ${system.sizes.jointTolerance} mm apart, even with each tile's ` +
      `track placed to spread its misfit evenly. Check they join before fixing anything down.`,
    ...joints.map((j) => jointText(system, tiles, j)),
  ];
}
