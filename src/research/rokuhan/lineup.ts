/**
 * The Rokuhan Z pieces the tile search can use, from docs/background/rokuhan-track-lineup.md (rokuhan.com, 2026-10-29).
 * Codes name the geometry (S110 = 110 mm straight, R195-30 = R195 30° curve, EP490-13L = turnout with an R490 13°
 * diverging route to the left); items are Rokuhan's Classic Track numbers. PC Track has the same geometry.
 *
 * The search's own lineup, separate from the KATO research in src/research/kato/ and from the app's Rokuhan systems in
 * src/systems/.
 */
import type { Grid } from '../../geometry/grid';

/**
 * Option B, Rokuhan Z (docs/z-hex-track.md §4): a 220 mm hex (one S220 across the flats), lanes at Rokuhan's 25 mm double-track
 * spacing. Five lanes fit the 127 mm edge (−2 to +2). Rokuhan joiners have little play, so a track end may miss its port
 * by at most 1 mm; the hand calculations expect 0.5 mm or less.
 */
export const ROKUHAN_B_GRID: Grid = { acrossFlats: 220, laneSpacing: 25, maxOffset: 2, snapTolerance: 1 };

/**
 * Option A, Rokuhan Z (L) (docs/z-hex-track.md §3): a 275 mm hex (S220 + S55 across the flats), the smallest size where stock
 * curves, S-tracks and turnouts all fit. Same lanes and tolerance as option B; five lanes fit the 158.8 mm edge.
 */
export const ROKUHAN_A_GRID: Grid = { acrossFlats: 275, laneSpacing: 25, maxOffset: 2, snapTolerance: 1 };

export interface StraightDef {
  code: string;
  item: string;
  length: number;
}

/** Fixed straights. The 440 mm straight is longer than the hex and the 100–120 mm adjustable track is left out. */
export const STRAIGHTS: readonly StraightDef[] = [
  { code: 'S25', item: 'R030', length: 25 },
  { code: 'S55', item: 'R024', length: 55 },
  { code: 'S110', item: 'R001', length: 110 },
  { code: 'S112.8', item: 'R036', length: 112.8 },
  { code: 'S220', item: 'R009', length: 220 },
];

export interface CurveDef {
  code: string;
  item: string;
  radius: number;
  /** Degrees. */
  angle: number;
}

/** Curves of R145 and larger: Märklin's working minimum, which Rokuhan doesn't contradict (lineup file). */
export const CURVES: readonly CurveDef[] = [
  { code: 'R145-45', item: 'R005', radius: 145, angle: 45 },
  { code: 'R170-45', item: 'R003', radius: 170, angle: 45 },
  { code: 'R195-45', item: 'R002', radius: 195, angle: 45 },
  { code: 'R195-30', item: 'R032', radius: 195, angle: 30 },
  { code: 'R220-45', item: 'R004', radius: 220, angle: 45 },
  { code: 'R220-30', item: 'R033', radius: 220, angle: 30 },
  { code: 'R245-30', item: 'R014', radius: 245, angle: 30 },
  { code: 'R270-30', item: 'R015', radius: 270, angle: 30 },
  { code: 'R490-13', item: 'R012', radius: 490, angle: 13 },
];

/** A turnout: straight route of `straight` mm, diverging route an arc of `radius` mm turning `angle` degrees. */
export interface TurnoutDef {
  name: string;
  /** Geometry code without hand. */
  code: string;
  items: { L: string; R: string };
  straight: number;
  radius: number;
  angle: number;
}

export const TURNOUT: TurnoutDef = { name: 'turnout', code: 'EP490-13', items: { L: 'R039', R: 'R040' }, straight: 110, radius: 490, angle: 13 };

/** Crossings: a straight of `length` mm crossed at its midpoint by another straight of the same length at `angle`°. */
export interface CrossingDef {
  name: string;
  code: string;
  item: string;
  length: number;
  angle: number;
}

/**
 * The 13° crossing's 112.8 mm length is read from its manual's layouts (lineup file); it is used either way round.
 * The 90° crossing is 25 × 25 mm.
 */
export const CROSSINGS: readonly CrossingDef[] = [
  { name: '13° crossing', code: 'X13', item: 'R020', length: 112.8, angle: 13 },
  { name: '13° crossing', code: 'X13', item: 'R020', length: 112.8, angle: -13 },
  { name: '90° crossing', code: 'X90', item: 'R025', length: 25, angle: 90 },
];

/** R078 double crossover: two tracks 220 mm long. Spacing not published; taken as 25 mm, to confirm (docs/z-hex-track.md §9). */
export const DOUBLE_CROSSOVER = { name: 'double crossover', code: 'DX220', item: 'R078', length: 220 } as const;

/**
 * R016 flexible track, laid on a printed curve guide: one arc of any radius per track, made from one 330 mm R016.
 * Its code in the results is F<radius>-<angle>, e.g. F190.5-60.
 */
export const FLEX = { code: 'R016', item: 'R016', length: 330, minRadius: 145 } as const;

/** Pieces in the lineup the search doesn't use, and why. */
export const LEFT_OUT: readonly { pieces: string; reason: string }[] = [
  { pieces: 'R45, R70, R95, R120 (45°), R127-26 (R046, R018, R010, R011, R019)', reason: 'below R145' },
  { pieces: '55 mm turnout (R022/R023)', reason: 'diverging route R127, below R145; angle not published' },
  { pieces: 'curved turnout (R026/R027)', reason: 'where the inner route ends is not published' },
  { pieces: 'double slip (R034/R035)', reason: 'angle not published' },
  { pieces: 'S440 (R083), adjustable track R031', reason: 'longer than the hex; fixed pieces only' },
];
