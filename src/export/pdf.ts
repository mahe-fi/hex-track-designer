import { jsPDF } from 'jspdf';
import { svg2pdf } from 'svg2pdf.js';
import { billOfMaterials } from '../bom/aggregate';
import { tileJoints } from '../bom/joints';
import { levelSupports } from '../bom/levelSupports';
import { moduleCount } from '../bom/modules';
import { rampParts } from '../bom/rampParts';
import { rampHeights, rampStates } from '../state/ramps';
import { jointLines, offJoints } from '../state/jointFit';
import { localDate } from '../state/persistence';
import type { LayoutDoc } from '../state/document';
import { layoutBounds, layoutSvg } from './drawing';
import { systemName, type LayoutSystem } from '../systems/types';
import {
  A4,
  chooseScale,
  drawingPage,
  footprintLabel,
  HEADER,
  lengthLabel,
  MARGIN,
  paginate,
  partsRows,
  scaleBarLength,
  type PartsRow,
} from './pages';
import { radiusLabel } from '../catalog/radius';

// Browser-only: draws with jsPDF and svg2pdf.js (which needs the DOM). The layout decisions are in pages.ts.

/** Height of one parts-list row, in mm. */
const ROW = 7;
/** Parts-list columns: right edge of the quantity, then the left edges of part, catalog number and description (mm). */
const COLUMNS = { qty: MARGIN + 10, code: MARGIN + 15, item: MARGIN + 42, description: MARGIN + 68 };

/**
 * The layout as a PDF, titled with the layout's name (or its hex system's): a page with the drawing at a standard scale (with footprint,
 * hex count and scale bar, and ramp tiles numbered A1, A2…), then the parts list, with the ramp parts and level
 * supports, on A4 portrait pages. The layout must have at least one tile.
 */
export async function layoutPdf(system: LayoutSystem, doc: LayoutDoc, date: Date): Promise<Blob> {
  const ramps = rampStates(system, doc);
  // A tile two ramps share carries both numbers, e.g. "A1 B1".
  const numbers = new Map<string, string>();
  for (const r of ramps) for (const t of r.tiles) numbers.set(t.tileId, [numbers.get(t.tileId), `${r.letter}${t.index + 1}`].filter(Boolean).join(' '));
  const drawing = layoutSvg(system, doc.tiles, numbers);
  const bounds = layoutBounds(system.grid, doc.tiles);
  if (!drawing || !bounds) throw new Error('The layout has no tiles.');
  const footprint = footprintLabel({ width: bounds.maxX - bounds.minX, height: bounds.maxY - bounds.minY });
  const bom = billOfMaterials(system, doc.tiles, doc.bomPrefs);
  const hexes = `${bom.hexes} ${bom.hexes === 1 ? 'hex' : 'hexes'}`;
  const dated = localDate(date);
  // A layout without a name is titled by its hex system, e.g. "Z Hex Track 220 layout".
  const title = doc.name || `${system.hex.name} layout`;

  // Page 1: the drawing.
  const { orientation, page, area } = drawingPage(drawing);
  const scale = chooseScale(drawing, area);
  const pdf = new jsPDF({ orientation, unit: 'mm', format: 'a4' });
  pdf.setProperties({ title: `${title} ${dated}`, creator: 'Hex Track Designer' });

  // The title stops short of the scale bar.
  const titleWidth = page.width - MARGIN - scaleBarLength(scale) / scale - 8 - MARGIN;
  pdf.setFont('helvetica', 'bold').setFontSize(16).text(fitText(pdf, title, titleWidth), MARGIN, MARGIN + 6);
  pdf.setFont('helvetica', 'normal').setFontSize(10);
  const curve = bom.tightest ? ` · tightest curve ${radiusLabel(bom.tightest.radius)}` : '';
  pdf.text(`${dated} · ${systemName(system)} · ${hexes}${curve} · footprint ${footprint} · scale 1:${scale} on A4 at 100%`, MARGIN, MARGIN + 13);
  drawScaleBar(pdf, scale, page.width - MARGIN, MARGIN + 6);

  const width = drawing.width / scale;
  const height = drawing.height / scale;
  const svg = new DOMParser().parseFromString(drawing.svg, 'image/svg+xml').documentElement;
  await svg2pdf(svg, pdf, {
    x: MARGIN + (area.width - width) / 2,
    y: MARGIN + HEADER + (area.height - height) / 2,
    width,
    height,
  });

  // Then the parts list.
  const perPage = Math.floor((A4.height - 2 * MARGIN - HEADER) / ROW);
  const others = {
    ramps: rampParts(ramps),
    supports: levelSupports(system, doc),
    joints: tileJoints(system, doc),
    modules: moduleCount(system, doc),
    jointsOff: jointLines(system, doc.tiles, offJoints(system, doc.tiles, rampHeights(system, doc, ramps))),
  };
  const pages = paginate(partsRows(bom, doc.bomPrefs, others), perPage);
  pages.forEach((rows, i) => {
    pdf.addPage('a4', 'portrait');
    pdf.setFont('helvetica', 'bold').setFontSize(16).text('Parts list', MARGIN, MARGIN + 6);
    pdf.setFont('helvetica', 'normal').setFontSize(10);
    pdf.text(`${title} · ${dated} · ${hexes}`, MARGIN, MARGIN + 13);
    if (pages.length > 1) pdf.text(`${i + 1} / ${pages.length}`, A4.width - MARGIN, MARGIN + 6, { align: 'right' });
    rows.forEach((row, j) => drawRow(pdf, system.vendor, row, MARGIN + HEADER + (j + 1) * ROW - 2));
  });

  return pdf.output('blob');
}

/** The text, cut short with "..." if needed to fit `width` mm in the current font. */
function fitText(pdf: jsPDF, text: string, width: number): string {
  if (pdf.getTextWidth(text) <= width) return text;
  let cut = text;
  while (cut.length > 1 && pdf.getTextWidth(`${cut}...`) > width) cut = cut.slice(0, -1);
  return `${cut.trimEnd()}...`;
}

/** A scale bar ending at (right, y): a line with end ticks, labelled with its real length. */
function drawScaleBar(pdf: jsPDF, scale: number, right: number, y: number) {
  const real = scaleBarLength(scale);
  const left = right - real / scale;
  pdf.setLineWidth(0.4).setDrawColor(0);
  pdf.line(left, y, right, y);
  pdf.line(left, y - 1.5, left, y + 1.5);
  pdf.line(right, y - 1.5, right, y + 1.5);
  pdf.setFontSize(9).text(lengthLabel(real), (left + right) / 2, y - 1.5, { align: 'center' });
}

/** One parts-list row with its text baseline at y (mm). */
function drawRow(pdf: jsPDF, vendor: string, row: PartsRow, y: number) {
  switch (row.kind) {
    case 'heading':
      pdf.setFont('helvetica', 'bold').setFontSize(12).text(row.text, MARGIN, y);
      break;
    case 'group':
      pdf.setFont('helvetica', 'bold').setFontSize(10).text(row.text, COLUMNS.code, y);
      break;
    case 'part':
      pdf.setFont('helvetica', 'normal').setFontSize(10);
      pdf.text(String(row.qty), COLUMNS.qty, y, { align: 'right' });
      pdf.text(row.code, COLUMNS.code, y);
      pdf.text(`${vendor} ${row.item}`, COLUMNS.item, y);
      pdf.text(row.description, COLUMNS.description, y);
      break;
    case 'pack':
      pdf.setFont('helvetica', 'normal').setFontSize(10);
      pdf.text(String(row.qty), COLUMNS.qty, y, { align: 'right' });
      pdf.text(`${vendor} ${row.item}`, COLUMNS.code, y);
      pdf.text(`${row.name} (${row.contents})`, COLUMNS.item, y);
      break;
    case 'note':
      pdf.setFont('helvetica', 'normal').setFontSize(10).text(row.text, COLUMNS.code, y);
      break;
  }
}
