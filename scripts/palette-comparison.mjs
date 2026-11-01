// Screenshots of the app in each candidate colour palette, for docs/palette.md. Run with
// `node scripts/palette-comparison.mjs` (Playwright's Firefox renders them; see "Tools" in README.md); writes PNGs to
// docs/palette/. The app itself isn't changed: each palette overrides the colour variables in src/index.css, and a dark
// one also restyles the controls the stylesheet colours white outright (see EXTRA_CSS).
import { firefox } from '@playwright/test';
import { createServer } from 'vite';

const OUT = new URL('../docs/palette/', import.meta.url);
const PORT = 5176;

/** The candidates, as values for the variables in :root of src/index.css. "current" is that file as it stands. */
const PALETTES = {
  current: {},
  drafting: {
    '--bg': '#dfe4e8',
    '--panel': '#f7f8f9',
    '--panel-border': '#c5ccd3',
    '--hex': '#fbfaf6',
    '--hex-level-1': '#d9e6f6',
    '--hex-edge': '#39424b',
    '--grid': 'rgba(40, 60, 80, 0.14)',
    '--bed': '#454b52',
    '--rail': '#aeb5bd',
    '--joint': '#1d2228',
    '--select': '#1f5fbf',
    '--steep': '#b58900',
    '--end-open': '#e8790c',
    '--end-mismatch': '#d11',
    '--text': '#1b2026',
    '--muted': '#56606a',
  },
  'drafting-dark': {
    '--bg': '#1b2127',
    '--panel': '#252c33',
    '--panel-border': '#3d4650',
    '--hex': '#2f3740',
    '--hex-level-1': '#2e4058',
    '--hex-edge': '#5d6874',
    '--grid': 'rgba(255, 255, 255, 0.07)',
    '--bed': '#7d8792',
    '--rail': '#d0d6dc',
    '--joint': '#e6ebf0',
    '--select': '#5a9bf0',
    '--blocked': '#ff5a5a',
    '--steep': '#e0b43c',
    '--end-open': '#ff9a2e',
    '--end-mismatch': '#ff4d4d',
    '--text': '#e6ebf0',
    '--muted': '#9aa5b1',
  },
  workbench: {
    '--bg': '#36414a',
    '--panel': '#f2efe9',
    '--panel-border': '#c8c1b6',
    '--hex': '#e8d6b3',
    '--hex-level-1': '#c4d4b8',
    '--hex-edge': '#2a2622',
    '--grid': 'rgba(255, 255, 255, 0.10)',
    '--bed': '#3d3a37',
    '--rail': '#b9b4ad',
    '--joint': '#111',
    '--select': '#2f7de1',
    '--steep': '#b58900',
    '--end-open': '#f08a00',
    '--end-mismatch': '#e0262a',
    '--text': '#1a1a1a',
    '--muted': '#5b5650',
  },
};

/**
 * Rules beyond the variables, per palette: src/index.css gives buttons, tabs, menus and the outline around canvas labels
 * a fixed white, which a dark palette has to change. A real dark mode would make these variables too.
 */
const EXTRA_CSS = {
  'drafting-dark': `
    .toolbar button, .palette-tab, .copy, .context-menu, .layout-name:focus, select, input {
      background: #2f3740; color: var(--text); border-color: var(--panel-border);
    }
    .toolbar button[aria-pressed='true'], .palette-tab[aria-selected='true'] { background: var(--select); color: #fff; }
    .ramp-label { stroke: #1b2127; }
  `,
};

/**
 * The PDF's colours, as `src/export/drawing.ts` writes them, and their drafting counterparts. The PDF is for paper, so
 * it has one palette whatever the screen's mode.
 */
const PDF_COLOURS = {
  current: {},
  drafting: {
    'fill="#fdc690" stroke="#222"': 'fill="#fbfaf6" stroke="#39424b"',
    'fill="#c9c3ef" stroke="#222"': 'fill="#d9e6f6" stroke="#39424b"',
    'stroke="#8f8a88"': 'stroke="#454b52"',
    'stroke="#c9bfbc"': 'stroke="#aeb5bd"',
    'stroke="#222"': 'stroke="#1d2228"',
    'fill="#1a1a1a"': 'fill="#1b2026"',
  },
};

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
 * The PDF's layout drawing in each of PDF_COLOURS, in colour and in grey (as a black-and-white printer gives it), drawn
 * by the app's own layoutSvg with the ramp tiles numbered as the PDF numbers them.
 */
async function pdfDrawings(server, browser) {
  const { layoutSvg } = await server.ssrLoadModule('/src/export/drawing.ts');
  const { findTrackSystem } = await server.ssrLoadModule('/src/systems/index.ts');
  const labels = new Map(LAYOUT.ramps[0].tileIds.map((id, i) => [id, `A${i + 1}`]));
  const { svg } = layoutSvg(findTrackSystem('kato-n'), LAYOUT.tiles, labels);
  const recolour = (map) => Object.entries(map).reduce((text, [from, to]) => text.replaceAll(from, to), svg);
  const sized = (text) => text.replace(/width="[\d.]+mm" height="[\d.]+mm"/, 'width="520"');
  const panel = (caption, text, grey) =>
    `<figure style="margin:0"><figcaption style="font:15px sans-serif;color:#333;margin-bottom:6px">${caption}</figcaption>` +
    `<div style="background:#fff;border:1px solid #bbb;padding:16px;${grey ? 'filter:grayscale(1)' : ''}">${sized(text)}</div></figure>`;
  const panels = Object.entries(PDF_COLOURS).flatMap(([name, map]) => [
    panel(`${name}, colour`, recolour(map), false),
    panel(`${name}, printed in grey`, recolour(map), true),
  ]);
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
    for (const [name, vars] of Object.entries(PALETTES)) {
      const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
      await page.addInitScript((text) => window.localStorage.setItem('hex-trak-designer/layout', text), JSON.stringify(LAYOUT));
      await page.goto(`http://localhost:${PORT}/`);
      const css = `:root { ${Object.entries(vars).map(([k, v]) => `${k}: ${v};`).join(' ')} } ${EXTRA_CSS[name] ?? ''}`;
      await page.addStyleTag({ content: css });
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
