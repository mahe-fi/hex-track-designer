// Reference figures for the layout systems the tests check, in mm (grades in percent).
//
// These are written down from the sources, never imported from the app code: a test that compared the app against its
// own constants would pass whatever they were. Rules that hold for any layout system run once per entry in
// TEST_SYSTEMS (describe.each); tests of one system's pieces and values name that system in their title.

import type { Grid } from '../geometry/grid';

export interface TestSystem {
  /** The app's id for the system (LayoutSystem.id). */
  id: string;
  /** The hex system's name (LayoutSystem.hex.name), also shown in test titles. */
  name: string;
  /** The track system's name (LayoutSystem.track.name). */
  track: string;
  /** The model railway scale. */
  scale: string;
  /** Hex size across the flats: the length a straight track crosses. */
  acrossFlats: number;
  /** Hex edge length, which is also the centre-to-corner distance: acrossFlats ÷ √3. */
  hexEdge: number;
  /** Distance between parallel tracks (lanes), centre to centre. */
  laneSpacing: number;
  /** Lane offsets a port can have, in lane spacings from the edge midpoint. */
  laneOffsets: readonly number[];
  /** How far a track end may miss its port and still count as on it. */
  snapTolerance: number;
  /** How far apart two tiles' track ends may meet before the designer warns about the joint. */
  jointTolerance: number;
  /** Separate tracks on one tile stay at least this far apart, centre to centre. */
  minClearance: number;
  /** Half the width a train needs beside its track centreline. */
  trackHalfWidth: number;
  /** Side of a level support post's hexagon. */
  postSide: number;
  /** Height between levels, tile top to tile top. */
  levelSpacing: number;
  /** Thickness of a tile. */
  tileThickness: number;
  /** Default ramp grade limit, in percent. */
  defaultGradeLimit: number;
  /** Curve drag: a curve of radius R pulls like an extra grade of curveDrag ÷ R. */
  curveDrag: number;
  /** The curve radius vehicles are sure to take when they don't state their own minimum. */
  safeRadius: number;
}

/**
 * KATO Unitrack, N scale (Hex TRAK). Sources: the Hex TRAK deck (248 mm module, 33 mm track spacing, three tracks),
 * docs/research (3 mm fit, 30 mm between tracks), docs/background/clearances.md (34 mm clearance outline, 60 mm levels,
 * 12 mm tiles, curve drag 4.445 ÷ R), docs/multi-level.md (8 mm posts, 5% grade limit).
 */
export const KATO_N: TestSystem = {
  id: 'kato-n',
  name: 'Hex TRAK',
  track: 'KATO Unitrack',
  scale: 'N',
  acrossFlats: 248,
  hexEdge: 143.18, // 248 ÷ √3 = 143.1830
  laneSpacing: 33,
  laneOffsets: [-1, 0, 1],
  snapTolerance: 3,
  jointTolerance: 2, // issue #62: until test fits measure what a Unijoiner takes
  minClearance: 30,
  trackHalfWidth: 17,
  postSide: 8,
  levelSpacing: 60,
  tileThickness: 12, // Train Trax UK's MDF modules: "Overall thickness is 12mm" (issue #59)
  defaultGradeLimit: 5,
  curveDrag: 4.445,
  safeRadius: 249, // KATO's catalog: R249 unless a vehicle states its own minimum (docs/background/kato-unitrack-lineup.md)
};

/**
 * A system made up for the tests (src/testing/madeUpSystem.ts), with every figure different from Hex TRAK's. The hex is
 * 200 mm across the flats; its edge is 200 ÷ √3 = 115.47 mm.
 */
export const MADE_UP: TestSystem = {
  id: 'made-up',
  name: 'made-up system',
  track: 'made-up track',
  scale: 'X',
  acrossFlats: 200,
  hexEdge: 115.47,
  laneSpacing: 25,
  laneOffsets: [-1, 0, 1],
  snapTolerance: 2,
  jointTolerance: 1.5,
  minClearance: 20,
  trackHalfWidth: 13,
  postSide: 6,
  levelSpacing: 50,
  tileThickness: 8,
  defaultGradeLimit: 4,
  curveDrag: 3,
  safeRadius: 230,
};

/**
 * Z Hex Track 220 (docs/z-hex-track.md §4): a 220 mm hex, edge 220 ÷ √3 = 127.02 mm (§4),
 * Rokuhan's 25 mm double-track spacing, three lanes. From the tile research
 * (docs/research/rokuhan): ends within 1 mm of their port, tracks 22 mm apart. docs/background/clearances-z.md: train
 * half-width 12 mm (NMRA Modern's 24 mm outline), levels 50 mm apart, 10 mm tiles, curve drag 3.2 ÷ R, 4% grade limit;
 * docs/multi-level.md: 8 mm posts.
 */
export const ROKUHAN_Z: TestSystem = {
  id: 'rokuhan-z',
  name: 'Z Hex Track 220',
  track: 'Rokuhan',
  scale: 'Z',
  acrossFlats: 220,
  hexEdge: 127.02,
  laneSpacing: 25,
  laneOffsets: [-1, 0, 1],
  snapTolerance: 1,
  jointTolerance: 2, // issue #62
  minClearance: 22,
  trackHalfWidth: 12,
  postSide: 8,
  levelSpacing: 50,
  tileThickness: 10,
  defaultGradeLimit: 4,
  curveDrag: 3.2,
  // Rokuhan publishes no minimum; R195 is what Märklin users treat as safe for long coaches (docs/z-hex-track.md §2).
  safeRadius: 195,
};

/**
 * Z Hex Track 275 (docs/z-hex-track.md §3): a 275 mm hex from stock track only, S220 + S55 across the
 * flats; edge 275 ÷ √3 = 158.77 mm. Lanes, fit, clearances and sizes as Z Hex Track 220 (docs/z-hex-track.md §8): the same scale
 * and track. The research (docs/research/rokuhan, option A) uses the same 1 mm fit and 22 mm between tracks.
 */
export const ROKUHAN_Z_L: TestSystem = {
  id: 'rokuhan-z-l',
  name: 'Z Hex Track 275',
  track: 'Rokuhan',
  scale: 'Z',
  acrossFlats: 275,
  hexEdge: 158.77,
  laneSpacing: 25,
  laneOffsets: [-1, 0, 1],
  snapTolerance: 1,
  jointTolerance: 2, // issue #62
  minClearance: 22,
  trackHalfWidth: 12,
  postSide: 8,
  levelSpacing: 50,
  tileThickness: 10,
  defaultGradeLimit: 4,
  curveDrag: 3.2,
  // As Z Hex Track 220; here R195 is also the tightest curve the catalog has.
  safeRadius: 195,
};

/**
 * T Hex Track 180 (docs/research/eishindo): a 180 mm hex, S120 + S60 across the flats, edge 180 ÷ √3 = 103.92 mm;
 * Eishindo's 12.5 mm track spacing, three lanes. From the tile research: ends within 2 mm of their port (the stock 60°
 * curves miss by 1.62 mm), separate tracks 12.4 mm apart. docs/background/clearances-t.md: levels 30 mm apart, 8 mm
 * tiles, 8 mm posts, train half-width 6.25 mm (half the roadbed), curve drag 1.6 ÷ R, 4% grade limit, R120 safe.
 */
export const EISHINDO_T: TestSystem = {
  id: 'eishindo-t',
  name: 'T Hex Track 180',
  track: 'Eishindo',
  scale: 'T',
  acrossFlats: 180,
  hexEdge: 103.92,
  laneSpacing: 12.5,
  laneOffsets: [-1, 0, 1],
  snapTolerance: 2,
  jointTolerance: 2, // issue #62
  minClearance: 12.4,
  trackHalfWidth: 6.25,
  postSide: 8,
  levelSpacing: 30,
  tileThickness: 8,
  defaultGradeLimit: 4,
  curveDrag: 1.6,
  // Eishindo's smallest curve and stated minimum (David K. Smith's track reference).
  safeRadius: 120,
};

/** Every system the system-independent rules run against. */
export const TEST_SYSTEMS: readonly TestSystem[] = [KATO_N, ROKUHAN_Z, ROKUHAN_Z_L, EISHINDO_T, MADE_UP];

/** A system's grid from these reference figures, to call the geometry functions with values independent of the app. */
export function gridOf(s: TestSystem): Grid {
  return { acrossFlats: s.acrossFlats, laneSpacing: s.laneSpacing, maxOffset: Math.max(...s.laneOffsets), snapTolerance: s.snapTolerance };
}

