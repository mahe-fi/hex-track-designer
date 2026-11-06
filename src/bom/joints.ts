import { checkConnections } from '../state/connections';
import { rampHeights, rampStates, type RampLayout } from '../state/ramps';
import type { JointParts, LayoutSystem } from '../systems/types';

// Tile joints: where track on one tile meets track on the next. Some systems leave every tile edge bare and join the
// track there with loose parts (see JointParts); the parts list counts the joints for them.

export interface TileJoints {
  /** Places where two tiles' track meets. */
  joints: number;
  /** What each joint takes, from the layout system. */
  parts: JointParts;
}

/**
 * The joints between tiles' track on a layout, for a system with loose joint parts; undefined for one without. A joint
 * is a pair of connected track ends (see checkConnections), ramps included; open and mismatched ends are no joint.
 */
export function tileJoints(system: LayoutSystem, layout: RampLayout): TileJoints | undefined {
  if (!system.joints) return undefined;
  const ends = checkConnections(system, layout.tiles, rampHeights(system, layout, rampStates(system, layout)));
  return { joints: ends.filter((e) => e.status === 'connected').length / 2, parts: system.joints };
}

/** The joints as a line of text, without a heading; none when there are no joints. */
export function jointsLines(j: TileJoints): string[] {
  if (j.joints === 0) return [];
  return [
    `${j.joints} ${j.joints === 1 ? 'joint' : 'joints'} between tiles, each with ${j.parts.perJoint}. The joiners taken off the ` +
      `tiles' track ends can be used; spares: ${j.parts.spares}.`,
  ];
}

/** The joints as text for the copied parts list, starting "Tile joints:"; none when there are no joints. */
export function jointsText(j: TileJoints): string[] {
  const [line] = jointsLines(j);
  return line === undefined ? [] : [`Tile joints: ${line}`];
}
