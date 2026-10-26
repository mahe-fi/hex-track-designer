import { readDoc, type LayoutDoc } from '../state/document';
import { parseDocText } from '../state/layoutFile';
import { rampStates, type RampSpacer } from '../state/ramps';
import { spacerName } from './rampParts';

// The ramp parts of a layout as a file for the CAD side (CAD/hextrak_cad.py builds a spacer from each entry), so the
// spacers are printed from the same heights the planner shows. Heights in mm, grades as fractions.

/** What a ramp parts file says it is, and its version. */
export const RAMP_PARTS_FORMAT = 'hex-trak-ramp-parts';
export const RAMP_PARTS_VERSION = 1;

/** One spacer to make. */
export interface SpacerEntry {
  /** Its number in the parts list: the tile's ("A2"), with "-1", "-2"… after it on a tile with several tracks. */
  part: string;
  tileId: string;
  /** As in the parts list, e.g. "Curve R249, turns left". */
  name: string;
  shape: RampSpacer['shape'];
  /** Radius of its curves in mm; null for a straight. */
  radius: number | null;
  /** Which way it turns or shifts going uphill: L or R; null for a straight. */
  hand: 'L' | 'R' | null;
  /** Track length along it, in mm. */
  length: number;
  /** Track height at its low end and its high end, mm above the base tile. */
  baseHeight: number;
  topHeight: number;
}

/** One ramp: its spacers low end first, or why it doesn't work. */
export interface RampEntry {
  letter: string;
  /** Grade along the track (a fraction); 0 for a ramp that doesn't work. */
  grade: number;
  problem: string | null;
  spacers: SpacerEntry[];
}

export interface RampPartsFile {
  format: typeof RAMP_PARTS_FORMAT;
  version: typeof RAMP_PARTS_VERSION;
  layoutName: string;
  /** The layout's grade limit, in percent. */
  gradeLimit: number;
  ramps: RampEntry[];
}

const HANDS = { left: 'L', right: 'R' } as const;

/** Every spacer of every ramp in a layout, numbered as in the planner's parts list (A1, A2…, low end first). */
export function rampPartsFile(doc: LayoutDoc): RampPartsFile {
  const ramps = rampStates(doc).map((state): RampEntry => {
    const spacers = state.tiles.flatMap((tile, i) =>
      tile.spacers.map((s): SpacerEntry => ({
        part: `${state.letter}${i + 1}${tile.spacers.length > 1 ? `-${tile.spacers.indexOf(s) + 1}` : ''}`,
        tileId: tile.tileId,
        name: spacerName(s),
        shape: s.shape,
        radius: Number.isFinite(s.radius) ? s.radius : null,
        hand: s.hand ? HANDS[s.hand] : null,
        length: s.length,
        baseHeight: s.baseHeight,
        topHeight: s.topHeight,
      })),
    );
    return { letter: state.letter, grade: state.grade, problem: state.problem, spacers };
  });
  return { format: RAMP_PARTS_FORMAT, version: RAMP_PARTS_VERSION, layoutName: doc.name, gradeLimit: doc.gradeLimit, ramps };
}

/**
 * The ramp parts file for a layout file's text (as exported by the planner), or why the text can't be read. Like
 * importing the layout, it keeps what's usable and lists what it dropped.
 */
export function layoutTextToRampParts(text: string): { parts: RampPartsFile; dropped: string[] } | { error: string } {
  const parsed = parseDocText(text);
  if ('error' in parsed) return parsed;
  const { doc, dropped } = readDoc(parsed.data);
  return { parts: rampPartsFile(doc), dropped };
}
