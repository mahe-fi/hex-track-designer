/**
 * Geometry of every KATO N-scale Unitrack piece the tile search can use, from
 * docs/background/kato-unitrack-lineup.md. Viaduct, bridge and other decorated versions share the geometry of the
 * plain pieces below and are left out; double-track pieces (33 mm spacing, R282/R315 and larger) can't fit a hex.
 */

export interface StraightDef {
  code: string;
  item: string;
  length: number;
  /** Only available inside another pack (the S60s come with the #4 turnouts). */
  includedWith?: string;
}

export const STRAIGHTS: readonly StraightDef[] = [
  { code: 'S248', item: '20-000', length: 248 },
  { code: 'S186', item: '20-010', length: 186 },
  { code: 'S124', item: '20-020', length: 124 },
  { code: 'S64', item: '20-030', length: 64 },
  { code: 'S62', item: '20-040', length: 62 },
  { code: 'S45.5', item: '20-091', length: 45.5 },
  { code: 'S38', item: '20-092', length: 38 },
  { code: 'S33', item: '20-092', length: 33 },
  { code: 'S29', item: '20-091', length: 29 },
];

/** S60L/S60R come with the 20-220/221 #4 turnouts and aren't sold separately. */
export const S60: StraightDef = { code: 'S60', item: '20-220/221', length: 60, includedWith: '#4 turnout' };

/** 20-050 expansion track: any length from 78 to 108 mm. */
export const EXPANSION = { code: 'S78S', item: '20-050', min: 78, max: 108 } as const;

export interface CurveDef {
  code: string;
  item: string;
  radius: number;
  angle: number;
}

export const CURVES: readonly CurveDef[] = [
  { code: 'R718-15', item: '20-150', radius: 718, angle: 15 },
  { code: 'R481-15', item: '20-160', radius: 481, angle: 15 },
  { code: 'R381-30', item: '20-140', radius: 381, angle: 30 },
  { code: 'R348-30', item: '20-130', radius: 348, angle: 30 },
  { code: 'R348-45', item: '20-132', radius: 348, angle: 45 },
  { code: 'R315-45', item: '20-120', radius: 315, angle: 45 },
  { code: 'R315-15', item: '20-121', radius: 315, angle: 15 },
  { code: 'R282-45', item: '20-110', radius: 282, angle: 45 },
  { code: 'R282-15', item: '20-111', radius: 282, angle: 15 },
  { code: 'R249-45', item: '20-100', radius: 249, angle: 45 },
  { code: 'R249-15', item: '20-101', radius: 249, angle: 15 },
  { code: 'R216-45', item: '20-170', radius: 216, angle: 45 },
  { code: 'R216-15', item: '20-171', radius: 216, angle: 15 },
  { code: 'R183-45', item: '20-172', radius: 183, angle: 45 },
  { code: 'R150-45', item: '20-174', radius: 150, angle: 45 },
  { code: 'R117-45', item: '20-176', radius: 117, angle: 45 },
];

/** A turnout: straight route of `straight` mm, diverging route an arc of `radius`, `angle` degrees. */
export interface TurnoutDef {
  name: string;
  /** Geometry code without hand, e.g. 'EP150-45'. */
  code: string;
  items: { L: string; R: string };
  straight: number;
  radius: number;
  angle: number;
  /** Extra pieces in the pack that the tile may use. */
  includes?: StraightDef[];
}

export const TURNOUTS: readonly TurnoutDef[] = [
  { name: 'compact turnout', code: 'EP150-45', items: { L: '20-240', R: '20-241' }, straight: 124, radius: 150, angle: 45 },
  // The #4's straight route is 126 mm: KATO's chart shows EP481-15 + S60 + S62 = 248.
  { name: '#4 turnout', code: 'EP481-15', items: { L: '20-220', R: '20-221' }, straight: 126, radius: 481, angle: 15, includes: [S60] },
  { name: '#6 turnout', code: 'EP718-15', items: { L: '20-202', R: '20-203' }, straight: 186, radius: 718, angle: 15 },
];

/** 20-222 wye: R481 legs splitting 15° to each side. The two R481-15 needed to reach 33 mm offsets are sold separately. */
export const WYE = { name: 'wye', code: 'EP481-15Y', item: '20-222', radius: 481, angle: 15 } as const;

/** Crossings: a straight of `length` crossed at its midpoint by another straight of the same length at `angle`. */
export interface CrossingDef {
  name: string;
  code: string;
  item: string;
  length: number;
  angle: number;
}

export const CROSSINGS: readonly CrossingDef[] = [
  { name: '15° crossing', code: 'X15L', item: '20-300', length: 186, angle: -15 },
  { name: '15° crossing', code: 'X15R', item: '20-301', length: 186, angle: 15 },
  { name: '90° crossing', code: 'X90', item: '20-320', length: 124, angle: 90 },
];

/** 20-230/231 single crossover: two tracks 33 mm apart, 248 mm long, joined by a crossover. */
export const CROSSOVER = { name: 'single crossover', code: 'SX248', items: { L: '20-230', R: '20-231' }, length: 248 } as const;
