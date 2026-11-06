// Screenshots of the app's colour palette, for docs/palette.md: the app in light and dark mode, and the PDF's drawing
// in colour and in grey. Run with `node scripts/palette-screenshots.mjs` (Playwright's Firefox renders them; see "Tools"
// in README.md); writes PNGs to docs/palette/.
import { firefox } from '@playwright/test';
import { createServer } from 'vite';

const OUT = new URL('../docs/palette/', import.meta.url);
const PORT = 5176;

/** The app's two modes, light and dark, as the page's colour scheme. */
const MODES = { drafting: 'light', 'drafting-dark': 'dark' };

const tile = (id, typeId, q, r, rotation = 0, level = 0) => ({ id, typeId, q, r, rotation, level });

/**
 * A KATO N layout that shows every colour: both levels, a steep ramp (60 mm over four tiles is 6%, above the 5% limit),
 * curves, turnouts, a crossover, open ends, a mismatch (the offset straight beside the curve) and a selected tile.
 */
const LAYOUT = {
  format: 'hex-trak-layout',
  version: 3,
  system: 'kato-n',
  name: 'Palette test',
  tiles: [
    tile('ground', 'straight', -1, 0),
    ...[0, 1, 2, 3].map((q) => tile(`s${q}`, 'straight', q, 0)),
    tile('under', 'scenery', 4, 0),
    tile('upper', 'straight', 4, 0, 0, 1),
    tile('a', 'curve-double', -2, 1, 1),
    tile('b', 'turnout4-L', -1, 1),
    tile('c', 'straight-double', 0, 1),
    tile('d', 'crossover-L', 1, 1),
    tile('e', 'curve-r216', 2, 1),
    tile('f', 'straight-offset', 3, 1),
    tile('g', 'scenery', 4, 1),
    tile('h', 'curve-r249', 4, 1, 3, 1),
  ],
  ramps: [{ id: 'r', tileIds: ['s0', 's1', 's2', 's3'] }],
  bomPrefs: {},
  gradeLimit: 5,
};

/** Click the centre of hex (q, r) of a KATO N layout: 248 mm across, pointy-top (see e2e/helpers.ts). */
async function clickHex(page, q, r) {
  const mm = { x: 248 * (q + r / 2), y: ((248 * Math.sqrt(3)) / 2) * r };
  const p = await page.evaluate(({ x, y }) => {
    const svg = document.querySelector('svg[aria-label="Layout canvas"]');
    const s = new DOMPoint(x, y).matrixTransform(svg.getScreenCTM());
    return { x: s.x, y: s.y };
  }, mm);
  await page.mouse.click(p.x, p.y);
}

/**
 * The PDF's layout drawing in colour and in grey (as a black-and-white printer gives it), drawn by the app's own
 * layoutSvg with the ramp tiles numbered as the PDF numbers them.
 */
async function pdfDrawings(server, browser) {
  const { layoutSvg } = await server.ssrLoadModule('/src/export/drawing.ts');
  const { findTrackSystem } = await server.ssrLoadModule('/src/systems/index.ts');
  const labels = new Map(LAYOUT.ramps[0].tileIds.map((id, i) => [id, `A${i + 1}`]));
  const { svg } = layoutSvg(findTrackSystem('kato-n'), LAYOUT.tiles, labels);
  const sized = (text) => text.replace(/width="[\d.]+mm" height="[\d.]+mm"/, 'width="520"');
  const panel = (caption, text, grey) =>
    `<figure style="margin:0"><figcaption style="font:15px sans-serif;color:#333;margin-bottom:6px">${caption}</figcaption>` +
    `<div style="background:#fff;border:1px solid #bbb;padding:16px;${grey ? 'filter:grayscale(1)' : ''}">${sized(text)}</div></figure>`;
  const panels = [panel('Colour', svg, false), panel('Printed in grey', svg, true)];
  const page = await browser.newPage({ viewport: { width: 1400, height: 1000 } });
  await page.setContent(
    `<html><body style="margin:0;background:#f4f4f4"><div id="f" style="display:inline-grid;grid-template-columns:auto auto;` +
      `gap:20px;padding:20px">${panels.join('')}</div></body></html>`,
  );
  await page.locator('#f').screenshot({ path: new URL('pdf.png', OUT).pathname });
  await page.close();
  console.log('wrote pdf');
}

async function main() {
  const server = await createServer({ server: { port: PORT, strictPort: true }, logLevel: 'error' });
  await server.listen();
  const browser = await firefox.launch();
  try {
    await pdfDrawings(server, browser);
    for (const [name, scheme] of Object.entries(MODES)) {
      const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, colorScheme: scheme });
      await page.addInitScript((text) => window.localStorage.setItem('hex-trak-designer/layout', text), JSON.stringify(LAYOUT));
      await page.goto(`http://localhost:${PORT}/`);
      await page.getByRole('button', { name: 'Fit' }).click();
      await clickHex(page, 0, 1);
      await page.mouse.move(0, 400); // no hover highlight
      await page.screenshot({ path: new URL(`${name}.png`, OUT).pathname });
      // Close up: the selected double straight, the crossover and the turnout, zoomed in.
      for (let i = 0; i < 2; i++) await page.getByRole('button', { name: 'Zoom in' }).click();
      await page.mouse.move(0, 400);
      await page.locator('svg[aria-label="Layout canvas"]').screenshot({ path: new URL(`${name}-close.png`, OUT).pathname });
      await page.close();
      console.log('wrote', name);
    }
  } finally {
    await browser.close();
    await server.close();
  }
}

main();
