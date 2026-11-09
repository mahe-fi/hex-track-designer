/**
 * The Eishindo T gauge pieces the tile search can use, from docs/background/eishindo-track-lineup.md (TGauge.com and
 * David K. Smith's T gauge technical reference).
 * Codes name the geometry (S120 = 120 mm straight, R157.5-30 = R157.5 30° curve, SC90L = S-curve moving the track one
 * lane to the left over 90 mm, T90L = 90 mm turnout diverging to the left). Eishindo's item numbers are given where the
 * sources state them.
 *
 * The search's own lineup, separate from the KATO and Rokuhan research in src/research/kato/ and src/research/rokuhan/.
 */
import type { Grid } from '../../geometry/grid';

/**
 * A 180 mm hex (S120 + S60 across the flats), lanes at Eishindo's 12.5 mm spacing (the S-curve's offset, the turnout's
 * track spacing and the step between curve radii). Three lanes, −1 to +1, as Hex TRAK. A track end may miss its port by
 * at most 2 mm, the app's joint warning: the stock 60° curves miss by 1.62 mm (search.ts).
 */
export const EISHINDO_GRID: Grid = { acrossFlats: 180, laneSpacing: 12.5, maxOffset: 1, snapTolerance: 2 };

export interface StraightDef {
  code: string;
  length: number;
}

/** Fixed straights. The power and isolating tracks have the same lengths (30 and 60 mm). */
export const STRAIGHTS: readonly StraightDef[] = [
  { code: 'S30', length: 30 },
  { code: 'S60', length: 60 },
  { code: 'S120', length: 120 },
];

export interface CurveDef {
  code: string;
  radius: number;
  /** Degrees. */
  angle: number;
}

/** Every radius, R120 to R157.5 in steps of the 12.5 mm lane spacing, in 15° and 30° pieces. */
export const CURVES: readonly CurveDef[] = [120, 132.5, 145, 157.5].flatMap((radius) =>
  [15, 30].map((angle) => ({ code: `R${radius}-${angle}`, radius, angle })),
);

/**
 * A reverse curve that moves the track `shift` mm sideways over `length` mm and leaves it parallel: two equal arcs of
 * opposite hand. Each arc covers half the move, and the chord of an arc turning θ points θ / 2 off its start heading,
 * so tan(θ / 2) = (shift / 2) / (length / 2) and R = (length / 2) / sin θ. Eishindo's S-curve and turnout don't
 * publish their arcs; this is the pair that gives the stated length and offset (90 and 12.5 mm) exactly.
 */
export function reverseCurve(length: number, shift: number): { radius: number; angle: number } {
  const angle = 2 * Math.atan(shift / length);
  return { radius: length / 2 / Math.sin(angle), angle: (angle * 180) / Math.PI };
}

/** R-018, a left and right pair: 90 mm long, moves the track one lane (12.5 mm) over. */
export const S_CURVE = { name: 'S-curve', code: 'SC90', item: 'R-018', length: 90, shift: 12.5 } as const;

/**
 * The turnout (R-016 left, R-017 right): straight route 90 mm, diverging route a reverse curve that ends parallel to the
 * straight route, one lane over, at the same length: 90 mm long and 12.5 mm over, as the S-curve. A TRAX forum user
 * estimated its arcs at about R163.5 and 15.8° (89.0 by 12.4 mm); the exact 90 × 12.5 mm pair is R165.1 and 15.8°.
 */
export const TURNOUT = { name: 'turnout', code: 'T90', items: { L: 'R-016', R: 'R-017' }, length: 90, shift: 12.5 } as const;

/** Crossings: a straight of `length` mm crossed at its midpoint by another straight of the same length at `angle`°. */
export interface CrossingDef {
  name: string;
  code: string;
  length: number;
  angle: number;
}

/** The 30° crossing is used either way round. Both legs taken as 60 mm, crossing at their centres (to confirm). */
export const CROSSINGS: readonly CrossingDef[] = [
  { name: '30° crossing', code: 'X30', length: 60, angle: 30 },
  { name: '30° crossing', code: 'X30', length: 60, angle: -30 },
  { name: '90° crossing', code: 'X90', length: 60, angle: 90 },
];

/**
 * Flex track (200 mm; also longer) on a printed roadbed at the raised track's height, which is
 * also its curve guide: one arc of any radius per track. Its code in the results is F<radius>-<angle>, e.g.
 * F(R155.9-60). Its smallest radius isn't published; taken as Eishindo's smallest curve, R120.
 */
export const FLEX = { code: 'flex', length: 200, minRadius: 120 } as const;

/** Pieces in the lineup the search doesn't use, and why. */
export const LEFT_OUT: readonly { pieces: string; reason: string }[] = [
  { pieces: 'electric and one-way turnouts', reason: 'the same geometry as the manual turnout' },
  { pieces: 'longer flex track', reason: 'one 200 mm piece covers every curve in the hex' },
];
