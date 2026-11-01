import type { RampSpacer, RampState } from '../state/ramps';

// What to make for the ramps (docs/multi-level.md §2.6, §4): every ramp tile is a plain base tile (the scenery tile)
// with a spacer under each climbing track, and a flat one under level track on the upper level. Spacers are made to measure, so they're listed one by one, tile by tile.

/** A height in mm as shown: rounded to 0.1 mm (docs/multi-level.md §2.3). */
export const formatMm = (mm: number) => `${+mm.toFixed(1)} mm`;

/** A grade (a fraction) as shown: in percent, to 0.1%. */
export const formatGrade = (grade: number) => `${(grade * 100).toFixed(1)}%`;

/** One spacer as listed: its name and the track heights at its low and high end, in mm above the base tile. */
export interface SpacerPart {
  name: string;
  baseHeight: number;
  topHeight: number;
}

/** One ramp's parts: a base tile and spacers per tile, low end first; or, for a ramp that doesn't work, why. */
export type RampPartsList =
  | {
      letter: string;
      grade: number;
      tiles: SpacerPart[][];
      /** Per tile: for a tile an earlier ramp lists too, its number there (e.g. "A1"), where its base tile is counted. */
      shared: (string | undefined)[];
      problem?: undefined;
    }
  | { letter: string; problem: string };

/** Everything to make for the ramps. */
export interface RampParts {
  ramps: RampPartsList[];
  /** Base tiles (one per ramp tile, a tile in two ramps once) and spacers (see RampTile.spacers), over the working ramps. */
  baseTiles: number;
  spacers: number;
}

/**
 * A spacer's name for the parts list: its shape and size, and for curves and S-tracks which way it turns or shifts
 * going uphill (left and right ones are mirror images). E.g. "Straight 248 mm", "Curve R249, turns left". A flat
 * spacer, under level track, has no hand: it serves either way round. A lane-change curve is named by its tightest
 * radius.
 */
export function spacerName(s: RampSpacer): string {
  const turns = s.shape === 'curve' || s.shape === 'lane-curve';
  const going = s.hand ? `, ${turns ? 'turns' : 'shifts'} ${s.hand}` : '';
  switch (s.shape) {
    case 'straight':
      return `Straight ${+s.length.toFixed(1)} mm`;
    case 'curve':
      return `Curve R${s.radius}${going}`;
    case 'lane-curve':
      return `Lane-change curve R${s.radius}${going}`;
    case 's-track':
      return `S-track R${s.radius}${going}`;
    case 'wide-s':
      return `Wide S R${s.radius}${going}`;
  }
}

/** The ramp parts for the layout's ramps (see rampStates), in ramp order. */
export function rampParts(states: readonly RampState[]): RampParts {
  const ramps = states.map((s): RampPartsList => {
    if (s.problem) return { letter: s.letter, problem: s.problem };
    const tiles = s.tiles.map((t) =>
      t.spacers.map((sp) => ({ name: spacerName(sp), baseHeight: sp.baseHeight, topHeight: sp.topHeight })),
    );
    return { letter: s.letter, grade: s.grade, tiles, shared: s.tiles.map((t) => t.sharedWith) };
  });
  const working = ramps.flatMap((r) => (r.problem === undefined ? r.tiles : []));
  const bases = ramps.flatMap((r) => (r.problem === undefined ? r.shared.filter((x) => x === undefined) : []));
  return { ramps, baseTiles: bases.length, spacers: working.reduce((n, t) => n + t.length, 0) };
}

/**
 * One ramp tile as a line of text: "A2  base tile + spacer Curve R249, turns left: 10 mm to 20.3 mm", or for a tile an
 * earlier ramp lists too, "B1  on A1's base tile + spacer …". Plain characters only, as the PDF's built-in fonts can't
 * show arrows.
 */
export function rampTileText(letter: string, index: number, spacers: readonly SpacerPart[], sharedWith?: string): string {
  const parts = spacers.map((s) =>
    s.baseHeight === s.topHeight ? `${s.name}: flat, ${formatMm(s.baseHeight)}` : `${s.name}: ${formatMm(s.baseHeight)} to ${formatMm(s.topHeight)}`,
  );
  const base = sharedWith ? `on ${sharedWith}'s base tile` : 'base tile';
  return `${letter}${index + 1}  ${base} + ${spacers.length === 1 ? 'spacer' : `${spacers.length} spacers`} ${parts.join('; ')}`;
}

/** The ramp parts as lines of text, for the copied parts list; none when the layout has no ramps. */
export function rampPartsText(parts: RampParts): string[] {
  if (parts.ramps.length === 0) return [];
  const lines = [`Ramp parts: ${parts.baseTiles} base tiles (scenery tiles) and ${parts.spacers} spacers, made to measure`];
  for (const r of parts.ramps) {
    if (r.problem !== undefined) lines.push(`Ramp ${r.letter}: doesn't work yet. ${r.problem}`);
    else lines.push(`Ramp ${r.letter}, grade ${formatGrade(r.grade)}:`, ...r.tiles.map((t, i) => `  ${rampTileText(r.letter, i, t, r.shared[i])}`));
  }
  return lines;
}
