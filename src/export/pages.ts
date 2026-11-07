import { guidesText, type Bom, type OtherParts } from '../bom/aggregate';
import { tightestCurveText } from '../catalog/radius';
import { jointsLines } from '../bom/joints';
import { levelSupportsLines } from '../bom/levelSupports';
import { moduleHeading, moduleLines } from '../bom/modules';
import { contentsText, sparesText } from '../bom/packs';
import { formatGrade, rampTileText } from '../bom/rampParts';
import type { BomPrefs } from '../bom/recipes';

/** A4 in mm, portrait. */
export const A4 = { width: 210, height: 297 };
/** Page margin on every side, in mm. */
export const MARGIN = 12;
/** Height of the title block above the drawing, in mm. */
export const HEADER = 22;

export interface Size {
  width: number;
  height: number;
}

/** Drawing scales a modeller would expect on paper (1:N), smallest N first. */
export const PRINT_SCALES = [5, 10, 20, 25, 50, 100, 200] as const;

/** Real lengths a scale bar can show, in mm. */
const BAR_LENGTHS = [100, 200, 250, 500, 1000, 2000, 2500, 5000, 10000];

/**
 * The drawing page: A4 turned to suit the drawing's shape (landscape when wider than tall),
 * and the area left for the drawing inside the margins and below the title block (mm).
 */
export function drawingPage(drawing: Size): { orientation: 'portrait' | 'landscape'; page: Size; area: Size } {
  const landscape = drawing.width > drawing.height;
  const page = landscape ? { width: A4.height, height: A4.width } : A4;
  return {
    orientation: landscape ? 'landscape' : 'portrait',
    page,
    area: { width: page.width - 2 * MARGIN, height: page.height - 2 * MARGIN - HEADER },
  };
}

/**
 * The largest standard scale (1:N) at which a drawing of real size `drawing` (mm) fits in `area` (mm).
 * A layout too big for 1:200 gets the smallest whole N that fits.
 */
export function chooseScale(drawing: Size, area: Size): number {
  const needed = Math.max(drawing.width / area.width, drawing.height / area.height);
  return PRINT_SCALES.find((s) => s >= needed) ?? Math.ceil(needed);
}

/** The shortest round real length (mm) whose scale bar is at least 30 mm long on paper at 1:`scale` (10 m at most). */
export function scaleBarLength(scale: number): number {
  return BAR_LENGTHS.find((l) => l / scale >= 30) ?? BAR_LENGTHS[BAR_LENGTHS.length - 1];
}

/** "100 mm", "250 mm", "1 m", "2.5 m": a length as a modeller would label a scale bar. */
export function lengthLabel(mm: number): string {
  return mm < 1000 ? `${mm} mm` : `${mm / 1000} m`;
}

/** A footprint (mm) as "1.24 × 0.86 m", to the centimetre. */
export function footprintLabel(size: Size): string {
  return `${(size.width / 1000).toFixed(2)} × ${(size.height / 1000).toFixed(2)} m`;
}

/** One line of the printed parts list. */
export type PartsRow =
  | { kind: 'heading'; text: string }
  | { kind: 'group'; text: string }
  | { kind: 'part'; qty: number; code: string; item: string; description: string }
  | { kind: 'pack'; qty: number; item: string; name: string; contents: string }
  | { kind: 'note'; text: string };

/**
 * The printed parts list: the packs to buy and the spare pieces they leave, the pieces used by group, pieces that come
 * in other packs, the build options in use (the recipe option chosen for each piece that has alternatives), and the
 * printed bending guides, the tightest curve, joints to check, tile joints, ramp parts, level supports and the
 * ready-made modules to use instead when the layout has them.
 */
export function partsRows(bom: Bom, prefs: BomPrefs, { ramps, supports, joints, modules, jointsOff = [] }: OtherParts = {}): PartsRow[] {
  const rows: PartsRow[] = [{ kind: 'heading', text: 'Packs to buy' }];
  for (const p of bom.packs) rows.push({ kind: 'pack', qty: p.packs, item: p.item, name: p.name, contents: contentsText(p.contents) });
  if (bom.packs.length === 0) rows.push({ kind: 'note', text: 'No track.' });
  if (bom.spares.length > 0) rows.push({ kind: 'note', text: `Spare pieces: ${sparesText(bom.spares)}` });

  if (bom.lines.length > 0) rows.push({ kind: 'heading', text: 'Pieces used' });
  bom.lines.forEach((l, i) => {
    if (i === 0 || bom.lines[i - 1].group !== l.group) rows.push({ kind: 'group', text: l.group });
    rows.push({ kind: 'part', qty: l.qty, code: l.code, item: l.item, description: l.description });
  });

  if (bom.included.length > 0) {
    rows.push({ kind: 'heading', text: 'Included in the packs above, no need to buy' });
    for (const l of bom.included) rows.push({ kind: 'note', text: `${l.qty} × ${l.code}: comes with ${l.includedWith}` });
  }

  if (bom.recipes.length > 0) {
    rows.push({ kind: 'heading', text: 'Build options' });
    for (const r of bom.recipes) {
      const option = r.options.find((o) => o.id === prefs[r.code]) ?? r.options[0];
      rows.push({ kind: 'note', text: `${r.name}: ${option.label}` });
    }
  }

  if (bom.packs.length > 0) {
    rows.push({ kind: 'note', text: 'Packs are rounded up from the pieces used; the spares are what is left over.' });
  }

  if (bom.guides.length > 0) {
    rows.push({ kind: 'heading', text: 'Printed bending guides' });
    rows.push({ kind: 'note', text: `One of each, to bend the flex track on: ${guidesText(bom.guides)}` });
  }

  if (bom.tightest) {
    rows.push({ kind: 'heading', text: 'Curves' });
    rows.push({ kind: 'note', text: tightestCurveText(bom.tightest) });
  }

  if (jointsOff.length > 0) {
    rows.push({ kind: 'heading', text: 'Joints to check' });
    for (const text of jointsOff) rows.push({ kind: 'note', text });
  }

  const jointLines = joints ? jointsLines(joints) : [];
  if (jointLines.length > 0) {
    rows.push({ kind: 'heading', text: 'Tile joints' });
    for (const text of jointLines) rows.push({ kind: 'note', text });
  }

  if (ramps && ramps.ramps.length > 0) {
    rows.push({ kind: 'heading', text: 'Ramp parts' });
    rows.push({ kind: 'note', text: `${ramps.baseTiles} base tiles (scenery tiles) and ${ramps.spacers} spacers, made to measure` });
    for (const r of ramps.ramps) {
      if (r.problem !== undefined) {
        rows.push({ kind: 'group', text: `Ramp ${r.letter}` });
        rows.push({ kind: 'note', text: `Doesn't work yet. ${r.problem}` });
        continue;
      }
      rows.push({ kind: 'group', text: `Ramp ${r.letter}, grade ${formatGrade(r.grade)}` });
      r.tiles.forEach((t, i) => rows.push({ kind: 'note', text: rampTileText(r.letter, i, t, r.shared[i]) }));
    }
  }

  const supportLines = supports ? levelSupportsLines(supports) : [];
  if (supportLines.length > 0) {
    rows.push({ kind: 'heading', text: 'Level supports' });
    for (const text of supportLines) rows.push({ kind: 'note', text });
  }

  if (modules) {
    rows.push({ kind: 'heading', text: moduleHeading(modules) });
    for (const text of moduleLines(modules)) rows.push({ kind: 'note', text });
  }
  return rows;
}

/**
 * Split rows into pages of at most `perPage` rows. A heading or group title never ends a page:
 * it moves to the next page with the rows it introduces.
 */
export function paginate(rows: readonly PartsRow[], perPage: number): PartsRow[][] {
  const pages: PartsRow[][] = [];
  let page: PartsRow[] = [];
  for (const row of rows) {
    if (page.length === perPage) {
      const carried: PartsRow[] = [];
      while (page.length > 1 && page[page.length - 1].kind !== 'part' && page[page.length - 1].kind !== 'note') {
        carried.unshift(page.pop()!);
      }
      pages.push(page);
      page = carried;
    }
    page.push(row);
  }
  if (page.length > 0) pages.push(page);
  return pages;
}
