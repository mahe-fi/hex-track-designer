/**
 * Makes the test-fit kits in test-fit/<system>/ (test-fit/README.md): full-size sheets with a catalog
 * tile's track drawn on them, as A3 and as A4 halves, or as A4 for a kit whose hex fits on it, their previews, and for systems with printed curves the bending
 * guides from the OpenSCAD model's presets. The figures come from the app's systems (src/testfit/). Run with
 * `pnpm test-fit`; the previews need Playwright's Firefox (see "Tools" in README.md). Units are mm.
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { jsPDF } from 'jspdf';
import { findSystem } from '../src/systems';
import { systemName } from '../src/systems/types';
import { pageOf, sheetShapes, sheetSvg, type Page, type Shape } from '../src/testfit/drawing';
import { guideFileName, guideMesh, meshStl, parsePresets, scadDefaults } from '../src/testfit/guides';
import { KITS } from '../src/testfit/sheets';

const ROOT = join(import.meta.dirname, '..');
const MODEL = join(ROOT, 'models/curve-guide');
const FIXED_DATE = new Date('2026-11-04T00:00:00Z');

/** The PDF's built-in fonts show Latin-1 only (see export/pages.test.ts): replace the few other characters used. */
const latin1 = (s: string) => s.replace(/−/g, '-').replace(/×/g, 'x').replace(/·/g, '|').replace(/°/g, ' deg').replace(/→/g, '->');

function toPdf(pdf: jsPDF, shapes: Shape[], dy = 0) {
  for (const s of shapes) {
    if (s.kind === 'poly') {
      pdf.setDrawColor(s.color).setLineWidth(s.width);
      pdf.setLineDashPattern(s.dash ?? [], 0);
      const [first, ...rest] = s.points;
      let prev = first;
      const deltas = rest.map((p) => {
        const d: [number, number] = [p.x - prev.x, p.y - prev.y];
        prev = p;
        return d;
      });
      pdf.lines(deltas, first.x, first.y + dy, [1, 1], 'S', false);
    } else {
      pdf.setFont('helvetica', s.bold ? 'bold' : 'normal').setFontSize((s.size / 25.4) * 72).setTextColor('#000');
      pdf.text(latin1(s.str), s.x, s.y + dy, { align: s.align ?? 'left' });
    }
  }
  pdf.setLineDashPattern([], 0);
}

/**
 * The sheet for A4 printers: cut across into two A4 landscape pages (210 mm tall) that overlap by 25 mm, with a dashed
 * line on each where the other page's edge lies, to line them up and tape them. The pages start 10 mm and 195 mm down
 * the A3 sheet, which keeps the title and the 100 mm bar clear of the printer's margins.
 */
function a4Halves(pdf: jsPDF, shapes: Shape[], sheetId: string, first: boolean) {
  const tops = [10, 195];
  const joins = [tops[1] - tops[0], tops[0] + 210 - tops[1]];
  tops.forEach((top, i) => {
    if (!first || i > 0) pdf.addPage('a4', 'landscape');
    pdf.saveGraphicsState();
    pdf.rect(0, 0, 297, 210, null);
    pdf.clip();
    pdf.discardPath();
    toPdf(pdf, shapes, -top);
    pdf.restoreGraphicsState();
    pdf.setDrawColor('#000').setLineWidth(0.3).setLineDashPattern([3, 2], 0);
    pdf.line(5, joins[i], 292, joins[i]);
    pdf.setLineDashPattern([], 0);
    pdf.setFont('helvetica', 'normal').setFontSize(8).setTextColor('#000');
    pdf.text(`Sheet ${sheetId}, ${i === 0 ? 'top' : 'bottom'} half: overlap the pages on the dashed line`, 292, i === 0 ? joins[0] - 2 : joins[1] + 4, { align: 'right' });
  });
}

/** Fixes a PDF's date and file id, so regenerating a kit whose sheets haven't changed leaves its files as they are. */
function fixMetadata(pdf: jsPDF) {
  pdf.setCreationDate(FIXED_DATE);
  pdf.setFileId('00000000000000000000000000000000');
}

/** A kit drawn on A4: one portrait page per sheet, in sheets-a4.pdf. */
function a4Kit(out: string, title: string, sheets: Shape[][]): void {
  const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
  pdf.setProperties({ title: `${title} (A4)`, creator: 'Hex Track Designer' });
  fixMetadata(pdf);
  sheets.forEach((shapes, i) => {
    if (i > 0) pdf.addPage('a4', 'portrait');
    toPdf(pdf, shapes);
  });
  writeFileSync(join(out, 'sheets-a4.pdf'), Buffer.from(pdf.output('arraybuffer')));
}

async function main() {
  const previews: [string, string, Page][] = [];
  for (const kit of KITS) {
    const system = findSystem(kit.systemId)!;
    const out = join(ROOT, 'test-fit', kit.id);
    rmSync(join(out, 'previews'), { recursive: true, force: true });
    mkdirSync(join(out, 'previews'), { recursive: true });
    const page = pageOf(kit);
    const sheetsShapes = kit.sheets.map((sheet) => sheetShapes(system, kit, sheet));
    kit.sheets.forEach((sheet, i) => previews.push([join(out, 'previews', `${sheet.id}.png`), sheetSvg(sheetsShapes[i], page), page]));

    if (kit.paper === 'A4') {
      a4Kit(out, `Test fit, ${systemName(system)}: sheets`, sheetsShapes);
      console.log(`${kit.id}: ${kit.sheets.length} A4 sheets`);
    } else {
      const a3 = new jsPDF({ unit: 'mm', format: 'a3', orientation: 'portrait' });
      a3.setProperties({ title: `Test fit, ${systemName(system)}: sheets (A3)`, creator: 'Hex Track Designer' });
      const a4 = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape' });
      a4.setProperties({ title: `Test fit, ${systemName(system)}: sheets (A4, two pages per sheet)`, creator: 'Hex Track Designer' });
      for (const pdf of [a3, a4]) fixMetadata(pdf);
      kit.sheets.forEach((sheet, i) => {
        const shapes = sheetsShapes[i];
        if (i > 0) a3.addPage('a3', 'portrait');
        toPdf(a3, shapes);
        a4Halves(a4, shapes, sheet.id, i === 0);
      });
      writeFileSync(join(out, 'sheets-a3.pdf'), Buffer.from(a3.output('arraybuffer')));
      writeFileSync(join(out, 'sheets-a4.pdf'), Buffer.from(a4.output('arraybuffer')));
      console.log(`${kit.id}: ${kit.sheets.length} A3 sheets, ${2 * kit.sheets.length} A4 pages`);
    }

    if (kit.guides) {
      const defaults = scadDefaults(readFileSync(join(MODEL, 'model.scad'), 'utf8'));
      for (const preset of parsePresets(readFileSync(join(MODEL, 'meta.yaml'), 'utf8'))) {
        const file = guideFileName(preset);
        const mesh = guideMesh({ ...defaults, ...preset.params });
        writeFileSync(join(out, file), meshStl(file.replace(/\.stl$/, ''), mesh));
        console.log(`  ${file}: ${mesh.size.map((v) => v.toFixed(1)).join(' × ')} mm, ${(mesh.volume / 1000).toFixed(1)} cm³`);
      }
    }
  }

  // Previews of the sheets, for the READMEs and for checking them.
  if (process.env.PREVIEW !== '0') {
    try {
      const { firefox } = await import('@playwright/test');
      const browser = await firefox.launch();
      const tab = await browser.newPage();
      for (const [path, svg, { w, h }] of previews) {
        await tab.setViewportSize({ width: 2 * w, height: 2 * h });
        await tab.setContent(`<html><body style="margin:0">${svg.replace(`width="${w}mm" height="${h}mm"`, `width="${2 * w}" height="${2 * h}"`)}</body></html>`);
        await tab.screenshot({ path });
      }
      await browser.close();
      console.log('previews written');
    } catch (e) {
      console.log(`previews skipped: ${(e as Error).message.split('\n')[0]}`);
    }
  }
}

await main();
