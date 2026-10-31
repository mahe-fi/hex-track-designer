/**
 * The KATO pieces the tile search can use, in the shapes the search needs. Straights, curves, turnouts, the wye and
 * the crossover come from the app's piece catalog (src/catalog/pieces.ts), so both always agree; crossings and the
 * expansion track are defined here because no tile can use them (see docs/research/README.md).
 * Viaduct, bridge and other decorated versions share the plain pieces' geometry and are left out; double-track pieces
 * (33 mm spacing, R282/R315 and larger) can't fit a hex.
 */
import { pieceIn, type PieceDef } from '../../catalog/pieces';
import { KATO_N_PIECES } from '../../systems/katoN/pieces';

const piece = (code: string) => pieceIn(KATO_N_PIECES, code);
import type { Segment } from '../../geometry/pose';

/** The single segment of a one-route, one-segment piece (a plain straight or curve), if it is one. */
function onlySegment(d: PieceDef): Segment | undefined {
  return d.routes.length === 1 && d.routes[0].length === 1 ? d.routes[0][0] : undefined;
}

const plain = Object.values(KATO_N_PIECES).filter((d) => !d.includedWith);

export interface StraightDef {
  code: string;
  item: string;
  length: number;
  /** Only available inside another pack (the S60s come with the #4 turnouts). */
  includedWith?: string;
}

/** Plain straights, one per length (the S62F feeder has the same geometry as S62), in catalog order. */
export const STRAIGHTS: readonly StraightDef[] = plain
  .flatMap((d) => {
    const seg = onlySegment(d);
    return seg?.kind === 'line' ? [{ code: d.code, item: d.item, length: seg.length }] : [];
  })
  .filter((s, i, all) => all.findIndex((o) => o.length === s.length) === i);

/** S60L/S60R come with the 20-220/221 #4 turnouts and aren't sold separately; the search treats them as one piece. */
export const S60: StraightDef = {
  code: 'S60',
  item: '20-220/221',
  length: (piece('S60L').routes[0][0] as { length: number }).length,
  includedWith: '#4 turnout',
};

/** 20-050 expansion track: any length from 78 to 108 mm. Not in the app's catalog: no tile uses it. */
export const EXPANSION = { code: 'S78S', item: '20-050', min: 78, max: 108 } as const;

export interface CurveDef {
  code: string;
  item: string;
  radius: number;
  angle: number;
}

/** Plain curves, in catalog order. */
export const CURVES: readonly CurveDef[] = plain.flatMap((d) => {
  const seg = onlySegment(d);
  return seg?.kind === 'arc' ? [{ code: d.code, item: d.item, radius: seg.radius, angle: Math.abs(seg.angle) }] : [];
});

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

/** A turnout's left and right pieces from the catalog, as one TurnoutDef. */
function turnout(name: string, code: string, includes?: StraightDef[]): TurnoutDef {
  const left = piece(`${code}L`);
  const [[straight], [diverging]] = left.routes;
  if (straight.kind !== 'line' || diverging.kind !== 'arc') throw new Error(`${code} is not a turnout`);
  return {
    name,
    code,
    items: { L: left.item, R: piece(`${code}R`).item },
    straight: straight.length,
    radius: diverging.radius,
    angle: Math.abs(diverging.angle),
    ...(includes && { includes }),
  };
}

export const TURNOUTS: readonly TurnoutDef[] = [
  turnout('compact turnout', 'EP150-45'),
  turnout('#4 turnout', 'EP481-15', [S60]),
  turnout('#6 turnout', 'EP718-15'),
];

/** 20-222 wye: R481 legs splitting 15° to each side. The two R481-15 needed to reach 33 mm offsets are sold separately. */
export const WYE = (() => {
  const leg = piece('EP481-15Y').routes[0][0];
  if (leg.kind !== 'arc') throw new Error('EP481-15Y is not a wye');
  return { name: 'wye', code: 'EP481-15Y', item: piece('EP481-15Y').item, radius: leg.radius, angle: Math.abs(leg.angle) } as const;
})();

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
export const CROSSOVER = (() => {
  const [first] = piece('SX248L').routes;
  return {
    name: 'single crossover',
    code: 'SX248',
    items: { L: piece('SX248L').item, R: piece('SX248R').item },
    length: first[0].kind === 'line' ? first[0].length : NaN,
  } as const;
})();
