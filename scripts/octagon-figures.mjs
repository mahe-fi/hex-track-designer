// Draws the figures for docs/rokuhan-octagon-tiling.md: octagon + square tiles built from Rokuhan Z track, example layouts,
// and smallest loops compared with HEX TRAK. Run with `node scripts/octagon-figures.mjs`; writes PNGs to docs/octagon-tiling/.
// Units are mm and degrees. Geometry uses y up; the SVG flips it. Every track end that doesn't meet another end within
// 3 mm is marked red on the drawing and listed on the console, so a drawn layout is also a fit check.
import { mkdirSync } from 'node:fs';
import { firefox } from '@playwright/test';

const OUT = new URL('../docs/octagon-tiling/', import.meta.url);
const SNAP = 3;
const rad = (d) => (d * Math.PI) / 180;
const u = (deg) => [Math.cos(rad(deg)), Math.sin(rad(deg))];

// ---------- track systems and tile sizes ----------

const Z = { lane: 25, roadbed: 16, gauge: 6.5 };
const N = { lane: 33, roadbed: 25, gauge: 9 };
const s = (...lengths) => lengths.map((len) => ({ s: len }));
const arc = (r, a, dir = 'L') => ({ r, a, dir });

/** Octagon tile sets: across-flats size, square side, and the piece sequences each tile type uses. */
const OCT271 = {
  name: 'octagon 270.7 mm', D: 270.7, sys: Z,
  straight: s(220, 25, 25), square: s(112.8),
  curveR: 145, curveT: s(25, 25, 25),
  sTrack: [arc(490, 13), arc(490, 13, 'R'), ...s(25, 25)],
  turnout: { straight: s(110, 110, 25, 25), diverging: [arc(490, 13), arc(490, 13, 'R'), ...s(25, 25)], label: '110 mm turnout' },
};
const OCT191 = {
  name: 'octagon 190.9 mm', D: 190.9, sys: Z,
  straight: s(110, 55, 25), square: s(55, 25),
  curveR: 170, curveT: s(25),
  sTrack: [arc(127, 26), arc(127, 26, 'R'), ...s(55, 25)],
  turnout: { straight: s(55, 110, 25), diverging: [arc(127, 26), arc(127, 26, 'R'), ...s(55, 25)], label: '55 mm turnout' },
};
for (const t of [OCT271, OCT191]) {
  t.a = t.D / 2;
  t.edge = t.D * Math.tan(rad(22.5));
}

// ---------- turtle ----------

/** Walks the steps from a pose; returns SVG path data (y up), the joints between pieces and the end pose. */
function walk(pose, steps) {
  let { x, y, h } = pose;
  let d = `M${x.toFixed(2)},${y.toFixed(2)}`;
  const joints = [{ x, y, h }];
  for (const st of steps) {
    if ('s' in st) {
      x += st.s * Math.cos(rad(h));
      y += st.s * Math.sin(rad(h));
      d += ` L${x.toFixed(2)},${y.toFixed(2)}`;
    } else {
      const sg = st.dir === 'R' ? -1 : 1;
      const cx = x - Math.sin(rad(h)) * st.r * sg, cy = y + Math.cos(rad(h)) * st.r * sg;
      h += st.a * sg;
      x = cx + Math.sin(rad(h)) * st.r * sg;
      y = cy - Math.cos(rad(h)) * st.r * sg;
      d += ` A${st.r},${st.r} 0 0 ${sg > 0 ? 1 : 0} ${x.toFixed(2)},${y.toFixed(2)}`;
    }
    joints.push({ x, y, h });
  }
  return { d, joints, end: { x, y, h } };
}

// ---------- drawing state ----------

function newDrawing(sys) {
  return { sys, tiles: [], tracks: [], labels: [], marks: [] };
}
const polygon = (cx, cy, r, n, start) =>
  Array.from({ length: n }, (_, i) => u(start + (360 / n) * i).map((v, k) => (k ? cy : cx) + r * v));
function addOctagon(dr, set, cx, cy) {
  dr.tiles.push({ pts: polygon(cx, cy, set.a / Math.cos(rad(22.5)), 8, 22.5), fill: '#ecdfc3' });
}
function addSquare(dr, set, cx, cy) {
  dr.tiles.push({ pts: polygon(cx, cy, set.edge / Math.SQRT2, 4, 0), fill: '#e0cfa8' });
}
function addHex(dr, D, cx, cy) {
  dr.tiles.push({ pts: polygon(cx, cy, D / 2 / Math.cos(rad(30)), 6, 30), fill: '#ecdfc3' });
}

/**
 * Lays a track that enters a tile (centre cx, cy, apothem a) through the edge whose outward normal is `phi` degrees,
 * on lane `lane` (positive = left of the direction of travel), and follows `steps`.
 */
function addTrack(dr, cx, cy, a, phi, lane, steps, { dashed = false } = {}) {
  const h = phi + 180;
  const [nx, ny] = u(phi), [lx, ly] = u(h + 90);
  const start = { x: cx + a * nx + lane * dr.sys.lane * lx, y: cy + a * ny + lane * dr.sys.lane * ly, h };
  const w = walk(start, steps);
  dr.tracks.push({ ...w, start, dashed });
  return w;
}

/** A 45° (octagon) curve on a lane; a right-hand curve uses dir 'R'. Radius steps by the lane spacing per lane. */
function curve45(set, lane, dir = 'L') {
  const r = set.curveR + (dir === 'L' ? -1 : 1) * lane * set.sys.lane;
  return [...set.curveT, arc(r, 45, dir), ...set.curveT];
}

// ---------- open-end check ----------

function openEnds(dr) {
  const ends = dr.tracks.flatMap((t) => [t.start, t.end]);
  return ends.filter((e, i) => !ends.some((f, j) => j !== i && Math.hypot(e.x - f.x, e.y - f.y) <= SNAP));
}

// ---------- SVG ----------

function svg(dr, { margin = 40, scale = 1.6, buffers = [] } = {}) {
  const pts = dr.tiles.flatMap((t) => t.pts);
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const minX = Math.min(...xs) - margin, maxX = Math.max(...xs) + margin;
  const minY = Math.min(...ys) - margin, maxY = Math.max(...ys) + margin;
  const W = maxX - minX, H = maxY - minY;
  const { roadbed, gauge } = dr.sys;
  const out = [];
  out.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(W * scale)}" height="${Math.round(H * scale)}" viewBox="${minX} ${-maxY} ${W} ${H}">`);
  out.push(`<rect x="${minX}" y="${-maxY}" width="${W}" height="${H}" fill="#fbfaf7"/>`);
  out.push('<g transform="scale(1,-1)">');
  for (const t of dr.tiles) out.push(`<polygon points="${t.pts.map((p) => p.join(',')).join(' ')}" fill="${t.fill}" stroke="#a8946c" stroke-width="1.5"/>`);
  for (const t of dr.tracks) out.push(`<path d="${t.d}" fill="none" stroke="#7a6654" stroke-width="${roadbed}"${t.dashed ? ' stroke-opacity="0.55"' : ''}/>`);
  for (const t of dr.tracks) {
    out.push(`<path d="${t.d}" fill="none" stroke="#2d2d2d" stroke-width="${gauge + 1.4}"/>`);
    out.push(`<path d="${t.d}" fill="none" stroke="#7a6654" stroke-width="${gauge - 1.2}"/>`);
  }
  for (const t of dr.tracks) {
    for (const j of t.joints) {
      const [lx, ly] = u(j.h + 90), half = roadbed / 2 + 1;
      out.push(`<line x1="${j.x - lx * half}" y1="${j.y - ly * half}" x2="${j.x + lx * half}" y2="${j.y + ly * half}" stroke="#fbfaf7" stroke-width="1.6"/>`);
    }
  }
  for (const b of buffers) out.push(`<circle cx="${b.x}" cy="${b.y}" r="7" fill="#444"/>`);
  for (const e of dr.noCheck ? [] : openEnds(dr)) {
    if (buffers.some((b) => Math.hypot(b.x - e.x, b.y - e.y) < 1)) continue;
    out.push(`<circle cx="${e.x}" cy="${e.y}" r="9" fill="none" stroke="#d11" stroke-width="3"/>`);
  }
  out.push('</g>');
  for (const l of dr.labels) {
    out.push(`<text x="${l.x}" y="${-l.y}" font-family="sans-serif" font-size="${l.size ?? 15}" text-anchor="middle" fill="#333"${l.bold ? ' font-weight="bold"' : ''}>${l.text}</text>`);
  }
  out.push('</svg>');
  return out.join('\n');
}

function report(name, dr, buffers = []) {
  if (dr.noCheck) return console.log(`${name}: ${dr.tracks.length} tracks (loose tiles, not checked)`);
  const open = openEnds(dr).filter((e) => !buffers.some((b) => Math.hypot(b.x - e.x, b.y - e.y) < 1));
  console.log(`${name}: ${dr.tracks.length} tracks, ${open.length} unmatched ends${open.length ? ' ' + JSON.stringify(open.map((e) => [e.x.toFixed(1), e.y.toFixed(1)])) : ''}`);
}

// ---------- figure 1 and 2: tile catalogs ----------

function catalog(set) {
  const dr = newDrawing(set.sys);
  const { a, D } = set;
  const pitch = D + 110;
  const cells = [];
  const cell = (label, fn, isSquare = false) => cells.push({ label, fn, isSquare });

  cell('Straight', (cx, cy) => addTrack(dr, cx, cy, a, 180, 0, set.straight));
  cell('Three straights, 25 mm apart', (cx, cy) => [-1, 0, 1].forEach((k) => addTrack(dr, cx, cy, a, 180, k, set.straight)));
  cell(`Square: straight ${set.square.reduce((t, p) => t + p.s, 0)} mm`, (cx, cy) => addTrack(dr, cx, cy, set.edge / 2, 225, 0, set.square), true);
  cell(`45° curve R${set.curveR}`, (cx, cy) => addTrack(dr, cx, cy, a, 180, 0, curve45(set, 0)));
  cell(`Double curve R${set.curveR} + R${set.curveR + 25}`, (cx, cy) => [0, -1].forEach((k) => addTrack(dr, cx, cy, a, 180, k, curve45(set, k))));
  cell('S-track, one lane over', (cx, cy) => addTrack(dr, cx, cy, a, 180, 0, set.sTrack));
  cell(set.turnout.label, (cx, cy) => {
    addTrack(dr, cx, cy, a, 180, 0, set.turnout.straight);
    addTrack(dr, cx, cy, a, 180, 0, set.turnout.diverging);
  });
  cell('Junction: straight + 45° curve', (cx, cy) => {
    addTrack(dr, cx, cy, a, 180, 1, set.straight);
    addTrack(dr, cx, cy, a, 180, 0, curve45(set, 0, 'R'));
  });
  if (set === OCT271) {
    cell('Double crossover (drawn schematically)', (cx, cy) => {
      [0, 1].forEach((k) => addTrack(dr, cx, cy, a, 180, k, s(220, 25, 25)));
      // 220 mm crossover with its two diagonals; geometry inside the piece is not published, so these are straight lines
      const x0 = cx - a, y0 = cy;
      dr.tracks.push({ ...walk({ x: x0, y: y0, h: Math.atan2(25, 220) * 180 / Math.PI }, s(Math.hypot(220, 25))), start: { x: x0, y: y0 }, dashed: true });
      dr.tracks.push({ ...walk({ x: x0, y: y0 + 25, h: -Math.atan2(25, 220) * 180 / Math.PI }, s(Math.hypot(220, 25))), start: { x: x0, y: y0 + 25 }, dashed: true });
    });
  }
  const cols = 3;
  cells.forEach((c, i) => {
    const cx = (i % cols) * pitch, cy = -Math.floor(i / cols) * (pitch + 30);
    if (c.isSquare) addSquare(dr, set, cx, cy); else addOctagon(dr, set, cx, cy);
    c.fn(cx, cy);
    dr.labels.push({ x: cx, y: cy - a - 34, text: c.label });
  });
  // a catalog shows loose tiles, so every port is an open end: don't mark them
  dr.noCheck = true;
  return dr;
}

// ---------- layouts on the octagon grid ----------

const DIRS = { 0: [1, 0], 45: [1, 1], 90: [0, 1], 135: [-1, 1], 180: [-1, 0], 225: [-1, -1], 270: [0, -1], 315: [1, -1] };
const norm = (deg) => ((deg % 360) + 360) % 360;

/**
 * Follows a route over the grid, one octagon per move: 'S' straight, 'L' / 'R' 45° curve. Places the octagons,
 * the squares on diagonal moves, and the track. Returns the final cell and heading so routes can be chained.
 */
function route(dr, set, start, heading, moves, lane = 0) {
  let [i, j] = start, h = heading;
  for (const m of moves) {
    const cx = i * set.D, cy = j * set.D;
    addOctagon(dr, set, cx, cy);
    if (m === 'S') addTrack(dr, cx, cy, set.a, h + 180, lane, set.straight);
    else addTrack(dr, cx, cy, set.a, h + 180, lane, curve45(set, lane, m));
    if (m === 'L') h = norm(h + 45);
    if (m === 'R') h = norm(h - 45);
    const [di, dj] = DIRS[h];
    if (di && dj) {
      const sx = (i + di / 2) * set.D, sy = (j + dj / 2) * set.D;
      addSquare(dr, set, sx, sy);
      addTrack(dr, sx, sy, set.edge / 2, h + 180, lane, set.square);
    }
    i += di;
    j += dj;
  }
  return { cell: [i, j], heading: h };
}
const place = (dr, set, i, j, fn) => {
  addOctagon(dr, set, i * set.D, j * set.D);
  fn(i * set.D, j * set.D);
};

/** Oval with a passing loop on the far side and a 45° branch line to a siding on the near side. */
function exampleOval(set) {
  const dr = newDrawing(set.sys);
  const { a } = set;
  // near side, heading east: turnout to lane +1, junction (lane +1 carries on, lane 0 branches off to the south-east), S back
  place(dr, set, 0, 0, (cx, cy) => {
    addTrack(dr, cx, cy, a, 180, 0, set.turnout.straight);
    addTrack(dr, cx, cy, a, 180, 0, set.turnout.diverging);
  });
  place(dr, set, 1, 0, (cx, cy) => {
    addTrack(dr, cx, cy, a, 180, 1, set.straight);
    addTrack(dr, cx, cy, a, 180, 0, curve45(set, 0, 'R'));
  });
  place(dr, set, 2, 0, (cx, cy) => addTrack(dr, cx, cy, a, 180, 1, mirrorS(set.sTrack)));
  // the branch: square, curve back to east, two straights to a buffer
  addSquare(dr, set, 1.5 * set.D, -0.5 * set.D);
  addTrack(dr, 1.5 * set.D, -0.5 * set.D, set.edge / 2, 135, 0, set.square);
  route(dr, set, [2, -1], 315, ['L', 'S', 'S']);
  const branchEnd = dr.tracks[dr.tracks.length - 1].end;
  // right end, far side and left end
  route(dr, set, [3, 0], 0, ['L', 'L', 'L', 'L']);
  // far side heading west: turnout to lane +1 (south), double straight, right-hand turnout facing back
  place(dr, set, 2, 3, (cx, cy) => {
    addTrack(dr, cx, cy, a, 0, 0, set.turnout.straight);
    addTrack(dr, cx, cy, a, 0, 0, set.turnout.diverging);
  });
  place(dr, set, 1, 3, (cx, cy) => [0, 1].forEach((k) => addTrack(dr, cx, cy, a, 0, k, set.straight)));
  place(dr, set, 0, 3, (cx, cy) => {
    addTrack(dr, cx, cy, a, 180, 0, set.turnout.straight);
    addTrack(dr, cx, cy, a, 180, 0, mirrorS(set.turnout.diverging));
  });
  route(dr, set, [-1, 3], 180, ['L', 'L', 'L', 'L']);
  return { dr, buffers: [branchEnd] };
}
const mirrorS = (steps) => steps.map((st) => ('s' in st ? st : { ...st, dir: st.dir === 'R' ? 'L' : 'R' }));

/** A loop that uses all eight directions: every corner is two 45° curves with a diagonal straight between. */
function exampleDiagonalLoop(set) {
  const dr = newDrawing(set.sys);
  route(dr, set, [0, 0], 0, ['S', 'L', 'S', 'L', 'S', 'L', 'S', 'L', 'S', 'L', 'S', 'L', 'S', 'L', 'S', 'L']);
  return dr;
}

// ---------- smallest loops compared ----------

function hexRing(dr, D, R, T, ox) {
  for (let j = 0; j < 6; j++) {
    const th = 60 * j, [ux, uy] = u(th);
    const cx = ox + D * ux, cy = D * uy;
    addHex(dr, D, cx, cy);
    addTrack(dr, cx, cy, D / 2, th - 120, 0, [...s(T).filter((p) => p.s > 0), arc(R, 30), arc(R, 30), ...s(T).filter((p) => p.s > 0)]);
  }
  addHex(dr, D, ox, 0);
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  const figures = [];

  const c271 = catalog(OCT271);
  report('catalog 271', c271);
  figures.push(['tiles-271.png', 'Octagon 270.7 mm + square 112.1 mm: tiles from Rokuhan track', [{ svg: svg(c271, { scale: 1.4 }) }]]);

  const c191 = catalog(OCT191);
  report('catalog 191', c191);
  figures.push(['tiles-191.png', 'Octagon 190.9 mm + square 79.1 mm: tiles from Rokuhan track', [{ svg: svg(c191, { scale: 1.8 }) }]]);

  for (const [set, file, scale] of [[OCT271, 'layout-oval-branch.png', 0.75], [OCT191, 'layout-oval-branch-191.png', 1.0]]) {
    const ex = exampleOval(set);
    report(`example oval ${set.name}`, ex.dr, ex.buffers);
    figures.push([file, `Octagon ${set.D} mm: oval with a passing loop and a 45° branch to a siding`, [{ svg: svg(ex.dr, { scale, buffers: ex.buffers }) }]]);
  }

  const loop = exampleDiagonalLoop(OCT271);
  report('diagonal loop 271', loop);
  figures.push(['layout-eight-directions.png', 'Octagon 270.7 mm: a loop using all eight directions', [{ svg: svg(loop, { scale: 0.75 }) }]]);

  // smallest closed loops, all at the same scale
  const hexZ = newDrawing(Z);
  hexRing(hexZ, 275, 195, 25, 0);
  const hexN = newDrawing(N);
  hexRing(hexN, 248, 216, 0, 0);
  const ringOct = (set) => {
    const dr = newDrawing(set.sys);
    route(dr, set, [0, 0], 0, ['L', 'L', 'L', 'L', 'L', 'L', 'L', 'L']);
    return dr;
  };
  const rings = [
    ['HEX TRAK (KATO N)<br>hex 248 mm, R216<br>744 × 716 mm', hexN],
    ['Rokuhan Z<br>hex 275 mm, R195<br>825 × 794 mm', hexZ],
    [`Rokuhan Z<br>octagon 190.9 mm, R170<br>${(4 * 190.9).toFixed(0)} × ${(4 * 190.9).toFixed(0)} mm`, ringOct(OCT191)],
    [`Rokuhan Z<br>octagon 270.7 mm, R145<br>${(4 * 270.7).toFixed(0)} × ${(4 * 270.7).toFixed(0)} mm`, ringOct(OCT271)],
  ];
  for (const [name, dr] of rings) report(`ring ${name.replaceAll('<br>', ', ')}`, dr);
  figures.push(['smallest-loops.png', 'Smallest closed loops, same scale (footprint of the tiles)', rings.map(([caption, dr]) => ({ caption, svg: svg(dr, { scale: 0.5, margin: 20 }) }))]);

  const browser = await firefox.launch();
  const page = await browser.newPage();
  for (const [file, title, parts] of figures) {
    const panels = parts
      .map((p) => `<figure style="margin:0">${p.caption ? `<figcaption style="font:15px/1.35 sans-serif;color:#333;text-align:center;margin-bottom:6px">${p.caption}</figcaption>` : ''}${p.svg}</figure>`)
      .join('');
    const html = `<html><body style="margin:0;background:#fbfaf7"><div id="f" style="display:inline-block;padding:16px 20px">`
      + `<div style="font:bold 24px sans-serif;color:#222;margin-bottom:10px">${title}</div>`
      + `<div style="display:flex;gap:24px;align-items:flex-end">${panels}</div></div></body></html>`;
    await page.setViewportSize({ width: 2400, height: 1200 });
    await page.setContent(html);
    await page.locator('#f').screenshot({ path: new URL(file, OUT).pathname });
    console.log('wrote', file);
  }
  await browser.close();
}

main();
