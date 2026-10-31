// Makes the Z.2 test-fit kit in test-fit/ (docs/rokuhan-z-scale.md §9): full-size paper templates of the Rokuhan hex
// options with the planned track drawn on them, and 3D-printable curve guides for the flex-track curves.
// Run with `node scripts/test-fit.mjs`; add LD_LIBRARY_PATH as for the e2e tests (AGENTS.md) to also render previews.
// Units are mm and degrees. Track geometry uses y up; drawings flip it to the page's y down.
import { mkdirSync, writeFileSync } from 'node:fs';
import { jsPDF } from 'jspdf';

const OUT = new URL('../test-fit/', import.meta.url);
const LANE = 25;
const ROADBED = 16;
const rad = (d) => (d * Math.PI) / 180;
const u = (deg) => [Math.cos(rad(deg)), Math.sin(rad(deg))];

// ---------- track: pieces laid end to end from a pose ----------

const s = (...lengths) => lengths.map((len) => ({ s: len }));
const arc = (r, a, dir = 'L') => ({ r, a, dir });

/** Points about 0.5 mm apart along the steps, and the joints between them, from a pose (y up). */
function walk(pose, steps) {
  let { x, y, h } = pose;
  const points = [[x, y]];
  const joints = [{ x, y, h }];
  for (const st of steps) {
    if ('s' in st) {
      const n = Math.max(1, Math.ceil(st.s / 2));
      for (let i = 1; i <= n; i++) points.push([x + (st.s * i * Math.cos(rad(h))) / n, y + (st.s * i * Math.sin(rad(h))) / n]);
      x += st.s * Math.cos(rad(h));
      y += st.s * Math.sin(rad(h));
    } else {
      const sg = st.dir === 'R' ? -1 : 1;
      const cx = x - Math.sin(rad(h)) * st.r * sg, cy = y + Math.cos(rad(h)) * st.r * sg;
      const n = Math.max(2, Math.ceil((st.r * rad(st.a)) / 0.5));
      for (let i = 1; i <= n; i++) {
        const hh = h + (st.a * sg * i) / n;
        points.push([cx + Math.sin(rad(hh)) * st.r * sg, cy - Math.cos(rad(hh)) * st.r * sg]);
      }
      h += st.a * sg;
      x = cx + Math.sin(rad(h)) * st.r * sg;
      y = cy - Math.cos(rad(h)) * st.r * sg;
    }
    joints.push({ x, y, h });
  }
  return { points, joints };
}

/** Where a track enters through the edge facing `phi` degrees, on `lane` (positive = left of travel), heading inward. */
function entry(a, phi, lane) {
  const h = phi + 180;
  const [nx, ny] = u(phi), [lx, ly] = u(h + 90);
  return { x: a * nx + lane * LANE * lx, y: a * ny + lane * LANE * ly, h };
}

/** The offset curve `d` mm to the left of a polyline (for the roadbed edges). */
function offsetLine(points, d) {
  return points.map((p, i) => {
    const q = points[Math.min(i + 1, points.length - 1)], o = points[Math.max(i - 1, 0)];
    const dx = q[0] - o[0], dy = q[1] - o[1], len = Math.hypot(dx, dy) || 1;
    return [p[0] - (dy / len) * d, p[1] + (dx / len) * d];
  });
}

/**
 * Return leg of a 110 mm turnout for option C: after the turnout's R490-13° branch, a straight and a reverse 13° arc
 * that end 25 mm over at the far edge (docs/rokuhan-z-scale.md §5).
 */
function turnoutReturn(D) {
  const sn = Math.sin(rad(13)), cs = Math.cos(rad(13));
  const lat = 25 - 490 * (1 - cs), len = D - 490 * sn;
  const det = sn * sn - cs * (1 - cs);
  return { s: (lat * sn - len * (1 - cs)) / det, R: (len * sn - lat * cs) / det };
}

// ---------- the sheets ----------

const COLORS = ['#c0392b', '#1f6fb2', '#2e8b57', '#8e44ad'];

/** Track drawn on a sheet: its steps from an entry port, a colour and a legend line. */
const track = (phi, lane, steps, label, color) => ({ phi, lane, steps, label, color });

function sheets() {
  const ret = turnoutReturn(190);
  const r190 = 190 * Math.sqrt(3) / 2, r220 = 220 * Math.sqrt(3) / 2;
  return [
    {
      id: 'A1', D: 275, lanes: 2, title: 'Option A · hex 275 mm · straight and turnout',
      tracks: [
        track(180, -1, s(220, 55), 'Straight on lane −1: S220 + S55', COLORS[0]),
        track(180, 0, s(110, 110, 55), 'Turnout, straight route: 110 mm turnout + S110 + S55', COLORS[1]),
        track(180, 0, [arc(490, 13), arc(490, 13, 'R'), ...s(55)], 'Turnout, diverging to lane +1: turnout + R490-13° + S55 (S-track: same line)', COLORS[2]),
      ],
    },
    {
      id: 'A2', D: 275, lanes: 2, title: 'Option A · hex 275 mm · double curve',
      tracks: [
        track(180, 0, [...s(25), arc(195, 30), arc(195, 30), ...s(25)], 'Curve, lane 0: S25 + 2 × R195-30° + S25', COLORS[0]),
        track(180, -1, [...s(25), arc(220, 30), arc(220, 30), ...s(25)], 'Outer curve, lane −1: S25 + 2 × R220-30° + S25', COLORS[1]),
      ],
    },
    {
      id: 'B1', D: 220, lanes: 2, title: 'Option B · hex 220 mm · straight and turnout',
      tracks: [
        track(180, -1, s(220), 'Straight on lane −1: S220', COLORS[0]),
        track(180, 0, s(110, 110), 'Turnout, straight route: 110 mm turnout + S110', COLORS[1]),
        track(180, 0, [arc(490, 13), arc(490, 13, 'R')], 'Turnout, diverging to lane +1: turnout + R490-13° (S-track: same line)', COLORS[2]),
      ],
    },
    {
      id: 'B2', D: 220, lanes: 2, title: 'Option B · hex 220 mm · printed curves (R016 flex track)',
      tracks: [
        track(180, 1, [arc(r220 - LANE, 60)], 'Inner curve, lane +1: R165.5', COLORS[2]),
        track(180, 0, [arc(r220, 60)], 'Curve, lane 0: R190.5 (guide curve-guide-r190.5.stl)', COLORS[0]),
        track(180, -1, [arc(r220 + LANE, 60)], 'Outer curve, lane −1: R215.5 (guide curve-guide-r215.5.stl)', COLORS[1]),
      ],
    },
    {
      id: 'C1', D: 190, lanes: 1, title: 'Option C · hex 190 mm · straight and turnout',
      tracks: [
        track(180, -1, s(110, 55, 25), 'Straight on lane −1: S110 + S55 + S25', COLORS[0]),
        track(180, 0, s(110, 55, 25), 'Turnout, straight route: 110 mm turnout + S55 + S25', COLORS[1]),
        track(180, 0, [arc(490, 13), ...s(ret.s), arc(ret.R, 13, 'R')], `Turnout, diverging to lane +1: turnout + printed S${ret.s.toFixed(1)} + R${ret.R.toFixed(1)}-13°`, COLORS[2]),
      ],
    },
    {
      id: 'C2', D: 190, lanes: 1, title: 'Option C · hex 190 mm · printed curves (R016 flex track)',
      tracks: [
        track(180, 0, [arc(r190, 60)], 'Curve, lane 0: R164.5 (guide curve-guide-r164.5.stl)', COLORS[0]),
        track(180, -1, [arc(r190 + LANE, 60)], 'Outer curve, lane −1: R189.5', COLORS[1]),
      ],
    },
    {
      id: 'C3', D: 190, lanes: 1, title: 'Option C · hex 190 mm · printed S-track',
      tracks: [track(180, 0, [arc(367.3, 15), arc(367.3, 15, 'R')], 'S-track, lane 0 to lane +1: printed 2 × R367.3-15°', COLORS[0])],
    },
  ];
}

// ---------- drawing: a sheet as a list of shapes in page mm (y down), rendered to PDF or SVG ----------

const A3 = { w: 297, h: 420 };
const HEX_TOP = 40; // page y of the hex's top corner: leaves room below the 275 mm hex for the legend and scale bar

/** The shapes on one A3 sheet. */
function sheetShapes(sheet) {
  const shapes = [];
  const a = sheet.D / 2, R = sheet.D / Math.sqrt(3);
  const cx = A3.w / 2, cy = HEX_TOP + R;
  const P = ([x, y]) => [cx + x, cy - y];
  const poly = (points, style) => shapes.push({ kind: 'poly', points: points.map(P), ...style });
  const text = (x, y, str, size = 3.6, extra = {}) => shapes.push({ kind: 'text', x, y, str, size, ...extra });

  text(14, 16, `Z.2 test fit · ${sheet.title}`, 5.2, { bold: true });
  text(14, 23, 'Print at 100% (actual size), A3 portrait. Check the 100 mm bar first. Lay real track on the lines; record the results in docs/rokuhan-z-scale.md §9.', 3);
  text(14, 28, `Sheet ${sheet.id} · hex ${sheet.D} mm across the flats, edge ${R.toFixed(1)} mm · lanes 25 mm apart · grey band: 16 mm roadbed · ticks across track: piece joints`, 3);

  // hex outline
  const corners = [0, 1, 2, 3, 4, 5].map((i) => [R * Math.cos(rad(90 + 60 * i)), R * Math.sin(rad(90 + 60 * i))]);
  poly([...corners, corners[0]], { width: 0.5, color: '#000' });

  // lane marks on every edge: a tick across the edge at each lane, longer at the midpoint, with its offset
  for (let e = 0; e < 6; e++) {
    const phi = 60 * e;
    const [nx, ny] = u(phi), [tx, ty] = u(phi + 90);
    for (let k = -sheet.lanes; k <= sheet.lanes; k++) {
      const len = k === 0 ? 9 : 6;
      const px = a * nx + k * LANE * tx, py = a * ny + k * LANE * ty;
      poly([[px - nx * len, py - ny * len], [px + nx * 4, py + ny * 4]], { width: k === 0 ? 0.45 : 0.3, color: '#555' });
    }
  }
  // lane labels on the W edge, the edge every track enters by (+ is north, as in the planner)
  for (let k = -sheet.lanes; k <= sheet.lanes; k++) {
    const [x, y] = P([-a - 6, k * LANE]);
    text(x, y + 1.2, k === 0 ? '0' : k > 0 ? `+${k}` : `−${k * -1}`, 3, { align: 'right' });
  }
  // centre cross
  poly([[-4, 0], [4, 0]], { width: 0.25, color: '#777' });
  poly([[0, -4], [0, 4]], { width: 0.25, color: '#777' });

  // tracks: roadbed band edges, centreline, joint ticks
  for (const t of sheet.tracks) {
    const { points, joints } = walk(entry(a, t.phi, t.lane), t.steps);
    poly(offsetLine(points, ROADBED / 2), { width: 0.25, color: '#999', dash: [1.5, 1] });
    poly(offsetLine(points, -ROADBED / 2), { width: 0.25, color: '#999', dash: [1.5, 1] });
    poly(points, { width: 0.45, color: t.color });
    for (const j of joints) {
      const [lx, ly] = u(j.h + 90);
      poly([[j.x - lx * 10, j.y - ly * 10], [j.x + lx * 10, j.y + ly * 10]], { width: 0.35, color: t.color });
    }
  }

  // legend and scale bar below the hex
  let y = cy + R + 12;
  for (const t of sheet.tracks) {
    shapes.push({ kind: 'poly', points: [[16, y - 1.2], [28, y - 1.2]], width: 0.8, color: t.color });
    text(32, y, t.label, 3.4);
    y += 5.5;
  }
  y += 4;
  shapes.push({ kind: 'poly', points: [[16, y], [116, y]], width: 0.6, color: '#000' });
  for (let i = 0; i <= 10; i++) shapes.push({ kind: 'poly', points: [[16 + 10 * i, y - (i % 5 ? 2 : 4)], [16 + 10 * i, y]], width: 0.3, color: '#000' });
  text(120, y + 1, '100 mm: measure this before trusting the sheet', 3);
  return shapes;
}

function toPdf(pdf, shapes, dy = 0) {
  for (const sh of shapes) {
    if (sh.kind === 'poly') {
      pdf.setDrawColor(sh.color).setLineWidth(sh.width);
      pdf.setLineDashPattern(sh.dash ?? [], 0);
      const [first, ...rest] = sh.points;
      let [px, py] = first;
      const deltas = rest.map(([x, y]) => {
        const d = [x - px, y - py];
        [px, py] = [x, y];
        return d;
      });
      pdf.lines(deltas, first[0], first[1] + dy, [1, 1], 'S', false);
    } else {
      pdf.setFont('helvetica', sh.bold ? 'bold' : 'normal').setFontSize((sh.size / 25.4) * 72).setTextColor('#000');
      pdf.text(ascii(sh.str), sh.x, sh.y + dy, { align: sh.align ?? 'left' });
    }
  }
  pdf.setLineDashPattern([], 0);
}

/** The PDF's built-in fonts show Latin-1 only (see export/pages.test.ts): replace the few other characters used. */
const ascii = (str) => str.replace(/−/g, '-').replace(/×/g, 'x').replace(/·/g, '|').replace(/°/g, ' deg');

function toSvg(shapes) {
  const esc = (str) => str.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const body = shapes.map((sh) =>
    sh.kind === 'poly'
      ? `<polyline points="${sh.points.map((p) => p.map((v) => v.toFixed(2)).join(',')).join(' ')}" fill="none" stroke="${sh.color}" stroke-width="${sh.width}"${sh.dash ? ` stroke-dasharray="${sh.dash.join(' ')}"` : ''}/>`
      : `<text x="${sh.x}" y="${sh.y}" font-family="Helvetica, Arial, sans-serif" font-size="${sh.size}"${sh.bold ? ' font-weight="bold"' : ''}${sh.align === 'right' ? ' text-anchor="end"' : ''}>${esc(sh.str)}</text>`,
  );
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${A3.w}mm" height="${A3.h}mm" viewBox="0 0 ${A3.w} ${A3.h}"><rect width="100%" height="100%" fill="#fff"/>${body.join('')}</svg>`;
}

/**
 * The same sheets for A4 printers: each A3 sheet is cut across into two A4 landscape pages (210 mm tall) that overlap
 * by 25 mm, with a dashed line on each where the other page's edge lies, so they can be lined up and taped. The pages
 * start 10 mm and 195 mm down the A3 sheet, which keeps the title and the 100 mm bar clear of the printer's margins.
 */
function a4Tiles(pdf, shapes, sheet, first) {
  const tiles = [
    { top: 10, label: 'top' },
    { top: 195, label: 'bottom' },
  ];
  // Where the other page's edge lies, in each page's own y: the bottom page's top edge on the top page, and the top
  // page's bottom edge on the bottom page.
  const joins = [tiles[1].top - tiles[0].top, tiles[0].top + 210 - tiles[1].top];
  tiles.forEach((tile, i) => {
    if (!first || i > 0) pdf.addPage('a4', 'landscape');
    pdf.saveGraphicsState();
    pdf.rect(0, 0, 297, 210, null);
    pdf.clip();
    pdf.discardPath();
    toPdf(pdf, shapes, -tile.top);
    pdf.restoreGraphicsState();
    pdf.setDrawColor('#000').setLineWidth(0.3).setLineDashPattern([3, 2], 0);
    pdf.line(5, joins[i], 292, joins[i]);
    pdf.setLineDashPattern([], 0);
    pdf.setFont('helvetica', 'normal').setFontSize(8).setTextColor('#000');
    pdf.text(`Sheet ${sheet.id}, ${tile.label} half: overlap the pages on the dashed line`, 292, i === 0 ? joins[0] - 2 : joins[1] + 4, { align: 'right' });
  });
}

// ---------- curve guides: a U-channel swept along an arc, as STL ----------

/**
 * A guide that holds flex track at radius `radius` over `angle` degrees: a base plate with a wall either side of the
 * roadbed. Cross-section (radial position, height): the channel is `inner` wide, walls `wall` thick and `wallHeight`
 * above a `base`-thick plate. The ends are square to the track, so they line up with the port ticks on a sheet.
 */
function guideStl(name, { radius, angle = 60, inner = ROADBED + 0.4, wall = 2, base = 1.6, wallHeight = 2.5 }) {
  const r0 = radius - inner / 2 - wall, r1 = radius + inner / 2 + wall, h1 = base, h2 = base + wallHeight;
  // the profile, counter-clockwise, with every point the cap triangles need
  const profile = [[r0, 0], [r1, 0], [r1, h1], [r1, h2], [r1 - wall, h2], [r1 - wall, h1], [r0 + wall, h1], [r0 + wall, h2], [r0, h2], [r0, h1]];
  // cap triangles: the base plate (0 1 2 9, with 5 and 6 on its top edge, so the edges match the walls) and the walls
  const caps = [[0, 1, 2], [0, 2, 5], [0, 5, 6], [0, 6, 9], [5, 2, 3], [5, 3, 4], [9, 6, 7], [9, 7, 8]];
  const n = Math.ceil((radius * rad(angle)) / 1.5);
  // rings of profile points; the arc is centred on the origin and starts on the +x axis
  const ring = (i) => {
    const t = rad((angle * i) / n);
    return profile.map(([r, z]) => [r * Math.cos(t), r * Math.sin(t), z]);
  };
  const rings = Array.from({ length: n + 1 }, (_, i) => ring(i));
  const tris = [];
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < profile.length; k++) {
      const a = rings[i][k], b = rings[i][(k + 1) % profile.length], c = rings[i + 1][(k + 1) % profile.length], d = rings[i + 1][k];
      tris.push([a, b, c], [a, c, d]);
    }
  }
  for (const [p, q, r] of caps) {
    tris.push([rings[0][r], rings[0][q], rings[0][p]]);
    tris.push([rings[n][p], rings[n][q], rings[n][r]]);
  }
  // orient outward: flip every triangle if the signed volume comes out negative
  const vol = tris.reduce((v, [a, b, c]) => v + (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6, 0);
  const oriented = vol < 0 ? tris.map(([a, b, c]) => [a, c, b]) : tris;
  const normal = ([a, b, c]) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1;
    return [nx / l, ny / l, nz / l];
  };
  const f = (v) => v.toFixed(4);
  const lines = [`solid ${name}`];
  for (const t of oriented) {
    lines.push(`  facet normal ${normal(t).map(f).join(' ')}`, '    outer loop');
    for (const v of t) lines.push(`      vertex ${v.map(f).join(' ')}`);
    lines.push('    endloop', '  endfacet');
  }
  lines.push(`endsolid ${name}`);
  const xs = oriented.flat().map((v) => v[0]), ys = oriented.flat().map((v) => v[1]);
  return {
    stl: lines.join('\n') + '\n',
    volume: Math.abs(vol),
    size: [Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), h2],
    triangles: oriented.length,
  };
}

// ---------- main ----------

async function main() {
  mkdirSync(OUT, { recursive: true });
  const all = sheets();

  const a3 = new jsPDF({ unit: 'mm', format: 'a3', orientation: 'portrait' });
  a3.setProperties({ title: 'Z.2 test fit: Rokuhan hex templates (A3)', creator: 'HEX TRAK Planner' });
  const a4 = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape' });
  a4.setProperties({ title: 'Z.2 test fit: Rokuhan hex templates (A4, two pages per sheet)', creator: 'HEX TRAK Planner' });
  const svgs = [];
  all.forEach((sheet, i) => {
    const shapes = sheetShapes(sheet);
    if (i > 0) a3.addPage('a3', 'portrait');
    toPdf(a3, shapes);
    a4Tiles(a4, shapes, sheet, i === 0);
    svgs.push([sheet.id, toSvg(shapes)]);
  });
  writeFileSync(new URL('templates-a3.pdf', OUT), Buffer.from(a3.output('arraybuffer')));
  writeFileSync(new URL('templates-a4.pdf', OUT), Buffer.from(a4.output('arraybuffer')));
  console.log(`templates: ${all.length} A3 sheets, ${2 * all.length} A4 pages`);

  for (const radius of [164.5, 190.5, 215.5]) {
    const g = guideStl(`curve-guide-r${radius}`, { radius });
    writeFileSync(new URL(`curve-guide-r${radius}.stl`, OUT), g.stl);
    console.log(`curve-guide-r${radius}.stl: ${g.triangles} triangles, ${g.size.map((v) => v.toFixed(1)).join(' × ')} mm, ${(g.volume / 1000).toFixed(1)} cm³`);
  }

  // previews of the sheets, for the README and for checking them (needs Playwright's Firefox)
  if (process.env.PREVIEW !== '0') {
    try {
      const { firefox } = await import('@playwright/test');
      const browser = await firefox.launch();
      const page = await browser.newPage({ viewport: { width: 594, height: 840 } });
      mkdirSync(new URL('previews/', OUT), { recursive: true });
      for (const [id, svg] of svgs) {
        await page.setContent(`<html><body style="margin:0">${svg.replace('width="297mm" height="420mm"', 'width="594" height="840"')}</body></html>`);
        await page.screenshot({ path: new URL(`previews/${id}.png`, OUT).pathname });
      }
      await browser.close();
      console.log('previews written');
    } catch (e) {
      console.log(`previews skipped: ${e.message.split('\n')[0]}`);
    }
  }
}

main();
