import type { JointParts, Sizes, TrackLook, TrackSystem } from '../types';

// What both Z Hex Track systems share: the same scale and the same track, so the same clearances, drawing and joints
// (docs/z-hex-track.md). Only the hex, and so the grid, pieces used and catalog, differ.

/** Rokuhan's sectional track, laid on both Z Hex Track systems. */
export const ROKUHAN_TRACK: TrackSystem = { name: 'Rokuhan' };

/**
 * docs/background/clearances-z.md: levels 50 mm apart and 10 mm tiles leave at least 34 mm over the
 * lower rail; NMRA Modern's Z clearance outline is 24 mm wide (12 mm each side); curve drag is N's rule scaled by gauge;
 * 4% for short trains; R195 as the safe radius. Hex TRAK's 8 mm posts. Joints more than 2 mm off are pointed out, as
 * for Hex TRAK, until test fits give a figure (issue #62).
 */
export const ROKUHAN_SIZES: Sizes = {
  levelSpacing: 50,
  tileThickness: 10,
  postSide: 8,
  trackHalfWidth: 12,
  curveDrag: 3.2,
  defaultGradeLimit: 4,
  safeRadius: 195,
  jointTolerance: 2,
};

/** Hex TRAK's drawing widths scaled from its 25 mm roadbed to Rokuhan's 16 mm. */
export const ROKUHAN_LOOK: TrackLook = { bedWidth: 8, railWidth: 4.5 };

/**
 * The joint rule (docs/z-hex-track.md §7): every port bare, loose joiners at each joint. Spares: docs/background/rokuhan-track-lineup.md.
 */
export const ROKUHAN_JOINTS: JointParts = {
  perJoint: '2 metal rail joiners and 1 plastic roadbed joiner',
  spares: 'Rokuhan A012, 10 metal + 10 plastic joiners',
};

/** The maker, as shown before catalog numbers in the parts list. */
export const ROKUHAN_VENDOR = 'Rokuhan';
