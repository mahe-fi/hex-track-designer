// Draws the figures for docs/rokuhan-z-scale.md: hex tiles from Rokuhan Z track (stock 275 mm hex, and 220 mm and 190 mm
// hexes with printed curves), an example layout, and smallest loops compared with HEX TRAK. Run with `node scripts/rokuhan-figures.mjs`
// (Playwright's Firefox renders them; see "Tools" in README.md); writes PNGs to docs/rokuhan-z-scale/.
// Units are mm and degrees. Geometry uses y up; the SVG flips it. Every track end that doesn't meet another end within
// 3 mm is marked red on the drawing and listed on the console, so a drawn layout is also a fit check.
import { mkdirSync } from 'node:fs';
import { firefox } from '@playwright/test';

const OUT = new URL('../docs/rokuhan-z-scale/', import.meta.url);
const SNAP = 3;
const rad = (d) => (d * Math.PI) / 180;
const u = (deg) => [Math.cos(rad(deg)), Math.sin(rad(deg))];

// ---------- track systems and tile sets ----------

const Z = { lane: 25, roadbed: 16, gauge: 6.5 };
const N = { lane: 33, roadbed: 25, gauge: 9 };
/** Pieces: straight, arc, and the same marked as custom (flex rail on printed roadbed). */
const s = (...lengths) => lengths.map((len) => ({ s: len }));
const arc = (r, a, dir = 'L') => ({ r, a, dir });
const custom = (piece) => ({ ...piece, custom: true });
const mirror = (steps) => steps.map((st) => ('s' in st ? st : { ...st, dir: st.dir === 'R' ? 'L' : 'R' }));

/**
 * Return leg of a 110 mm turnout in a hex D across: after the turnout's R490-13° branch, a straight and a reverse 13° arc
 * that end on the next lane (25 mm over) at the far edge. Solves s·sin13 + R·(1 − cos13) = lateral left,
 * s·cos13 + R·sin13 = length left.
 */
function turnoutReturn(D) {
  const sn = Math.sin(rad(13)), cs = Math.cos(rad(13));
  const lat = 25 - 490 * (1 - cs), len = D - 490 * sn;
  const det = sn * sn - cs * (1 - cs);
  const st = (lat * sn - len * (1 - cs)) / det, R = (len * sn - lat * cs) / det;
  return { s: st, R };
}

/** 60° curve on a lane: radius steps by the lane spacing, straights (if any) stay the same. */
const stockCurve = (set, lane, dir) => {
  const r = set.curveR + (dir === 'L' ? -1 : 1) * lane * set.sys.lane;
  return [...set.curveT, arc(r, 30, dir), arc(r, 30, dir), ...set.curveT];
};
const customCurve = (set, lane, dir) => [custom(arc(set.curveR + (dir === 'L' ? -1 : 1) * lane * set.sys.lane, 60, dir))];

const HEX275 = {
  name: 'Hex 275 mm, stock Rokuhan track', D: 275, sys: Z,
  straight: s(220, 55),
  curveR: 195, curveT: s(25), curve: stockCurve, curveLabel: '60° curve: S25 + 2 × R195-30° + S25',
  sTrack: [arc(490, 13), arc(490, 13, 'R'), ...s(55)], sLabel: 'S-track: 2 × R490-13° + S55',
  turnout: { straight: s(110, 110, 55), diverging: [arc(490, 13), arc(490, 13, 'R'), ...s(55)] },
  turnoutLabel: '110 mm turnout + R490-13° + S55',
};
const ret190 = turnoutReturn(190);
const HEX190 = {
  name: 'Hex 190 mm, printed curves', D: 190, sys: Z,
  straight: s(110, 55, 25),
  curveR: 190 * Math.sqrt(3) / 2, curve: customCurve, curveLabel: '60° curve: printed R164.5',
  sTrack: [custom(arc(367.3, 15)), custom(arc(367.3, 15, 'R'))], sLabel: 'S-track: printed 2 × R367-15°',
  turnout: { straight: s(110, 55, 25), diverging: [arc(490, 13), custom({ s: ret190.s }), custom(arc(ret190.R, 13, 'R'))] },
  turnoutLabel: `110 mm turnout + printed S${ret190.s.toFixed(0)} + R${ret190.R.toFixed(0)}-13°`,
};
const HEX220 = {
  name: 'Hex 220 mm, printed curves only', D: 220, sys: Z,
  straight: s(220),
  curveR: 220 * Math.sqrt(3) / 2, curve: customCurve, curveLabel: '60° curve: printed R190.5',
  sTrack: [arc(490, 13), arc(490, 13, 'R')], sLabel: 'S-track: 2 × R490-13°',
  turnout: { straight: s(110, 110), diverging: [arc(490, 13), arc(490, 13, 'R')] },
  turnoutLabel: '110 mm turnout + R490-13°',
  extraCells: (dr, set) => [
    ['Triple curve R165.5 / R190.5 / R215.5', (cx, cy) => [1, 0, -1].forEach((k) => addTrack(dr, cx, cy, set.a, 180, k, set.curve(set, k, 'L')))],
    ['Double crossover (schematic)', (cx, cy) => {
      [0, 1].forEach((k) => addTrack(dr, cx, cy, set.a, 180, k, s(220)));
      // the piece's inner geometry isn't published, so the crossing routes are straight lines between the tracks
      const len = Math.hypot(220, 25), ang = (Math.atan2(25, 220) * 180) / Math.PI;
      for (const [y0, h] of [[0, ang], [25, -ang]]) {
        const start = { x: cx - set.a, y: cy + y0, h };
        dr.tracks.push({ ...walk(start, s(len)), start });
      }
    }],
  ],
};
for (const t of [HEX275, HEX190, HEX220]) t.a = t.D / 2;

// ---------- turtle ----------

/** Walks the steps from a pose; returns one SVG path per piece (y up), the joints between pieces and the end pose. */
function walk(pose, steps) {
  let { x, y, h } = pose;
  const segs = [], joints = [{ x, y, h }];
  for (const st of steps) {
    let d = `M${x.toFixed(2)},${y.toFixed(2)}`;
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
    segs.push({ d, custom: !!st.custom });
    joints.push({ x, y, h });
  }
  return { segs, joints, end: { x, y, h } };
}

// ---------- drawing ----------

const newDrawing = (sys) => ({ sys, tiles: [], tracks: [], labels: [] });
const polygon = (cx, cy, r, n, start) =>
  Array.from({ length: n }, (_, i) => u(start + (360 / n) * i).map((v, k) => (k ? cy : cx) + r * v));
/** Pointy-top hex D across the flats (edges face 0°, 60°, … 300°). */
const addHex = (dr, D, cx, cy, fill = '#ecdfc3') => dr.tiles.push({ pts: polygon(cx, cy, D / 2 / Math.cos(rad(30)), 6, 30), fill });

/**
 * Lays a track that enters a tile (centre cx, cy, apothem a) through the edge whose outward normal is `phi` degrees,
 * on lane `lane` (positive = left of the direction of travel), and follows `steps`.
 */
function addTrack(dr, cx, cy, a, phi, lane, steps) {
  const h = phi + 180;
  const [nx, ny] = u(phi), [lx, ly] = u(h + 90);
  const start = { x: cx + a * nx + lane * dr.sys.lane * lx, y: cy + a * ny + lane * dr.sys.lane * ly, h };
  const w = walk(start, steps);
  dr.tracks.push({ ...w, start });
  return w;
}

function openEnds(dr) {
  const ends = dr.tracks.flatMap((t) => [t.start, t.end]);
  return ends.filter((e, i) => !ends.some((f, j) => j !== i && Math.hypot(e.x - f.x, e.y - f.y) <= SNAP));
}

const COLORS = { stock: '#7a6654', custom: '#4f7896' };

function svg(dr, { margin = 40, scale = 1.6, buffers = [] } = {}) {
  const pts = dr.tiles.flatMap((t) => t.pts);
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const minX = Math.min(...xs) - margin, maxX = Math.max(...xs) + margin;
  const minY = Math.min(...ys) - margin - (dr.labels.length ? 30 : 0), maxY = Math.max(...ys) + margin;
  const W = maxX - minX, H = maxY - minY;
  const { roadbed, gauge } = dr.sys;
  const segs = dr.tracks.flatMap((t) => t.segs);
  const out = [];
  out.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(W * scale)}" height="${Math.round(H * scale)}" viewBox="${minX} ${-maxY} ${W} ${H}">`);
  out.push('<g transform="scale(1,-1)">');
  for (const t of dr.tiles) out.push(`<polygon points="${t.pts.map((p) => p.join(',')).join(' ')}" fill="${t.fill}" stroke="#a8946c" stroke-width="1.5"/>`);
  for (const g of segs) out.push(`<path d="${g.d}" fill="none" stroke="${g.custom ? COLORS.custom : COLORS.stock}" stroke-width="${roadbed}"/>`);
  for (const g of segs) {
    out.push(`<path d="${g.d}" fill="none" stroke="#2d2d2d" stroke-width="${gauge + 1.4}"/>`);
    out.push(`<path d="${g.d}" fill="none" stroke="${g.custom ? COLORS.custom : COLORS.stock}" stroke-width="${gauge - 1.2}"/>`);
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
  for (const l of dr.labels) out.push(`<text x="${l.x}" y="${-l.y}" font-family="sans-serif" font-size="${l.size ?? 13}" text-anchor="middle" fill="#333">${l.text}</text>`);
  out.push('</svg>');
  return out.join('\n');
}

function report(name, dr, buffers = []) {
  if (dr.noCheck) return console.log(`${name}: ${dr.tracks.length} tracks (loose tiles, not checked)`);
  const open = openEnds(dr).filter((e) => !buffers.some((b) => Math.hypot(b.x - e.x, b.y - e.y) < 1));
  const pts = dr.tiles.flatMap((t) => t.pts), xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const size = `${(Math.max(...xs) - Math.min(...xs)).toFixed(0)} × ${(Math.max(...ys) - Math.min(...ys)).toFixed(0)} mm`;
  console.log(`${name}: ${dr.tracks.length} tracks, tiles ${size}, ${open.length} unmatched ends${open.length ? ' ' + JSON.stringify(open.map((e) => [e.x.toFixed(1), e.y.toFixed(1)])) : ''}`);
}

// ---------- tile sheets ----------

function catalog(set) {
  const dr = newDrawing(set.sys);
  const { a, D } = set;
  const cells = [
    ['Straight', (cx, cy) => addTrack(dr, cx, cy, a, 180, 0, set.straight)],
    ['Three straights, 25 mm apart', (cx, cy) => [-1, 0, 1].forEach((k) => addTrack(dr, cx, cy, a, 180, k, set.straight))],
    [set.curveLabel, (cx, cy) => addTrack(dr, cx, cy, a, 180, 0, set.curve(set, 0, 'L'))],
    [`Double curve, outer R${(set.curveR + 25).toFixed(1).replace(/\.0$/, '')}`, (cx, cy) => [0, -1].forEach((k) => addTrack(dr, cx, cy, a, 180, k, set.curve(set, k, 'L')))],
    [set.sLabel, (cx, cy) => addTrack(dr, cx, cy, a, 180, 0, set.sTrack)],
    [set.turnoutLabel, (cx, cy) => {
      addTrack(dr, cx, cy, a, 180, 0, set.turnout.straight);
      addTrack(dr, cx, cy, a, 180, 0, set.turnout.diverging);
    }],
    ['Junction: straight + 60° curve', (cx, cy) => {
      addTrack(dr, cx, cy, a, 180, 1, set.straight);
      addTrack(dr, cx, cy, a, 180, 0, set.curve(set, 0, 'R'));
    }],
    ['Two curves in opposite corners', (cx, cy) => {
      addTrack(dr, cx, cy, a, 180, 0, set.curve(set, 0, 'L'));
      addTrack(dr, cx, cy, a, 0, 0, set.curve(set, 0, 'L'));
    }],
  ];
  if (set.extraCells) cells.push(...set.extraCells(dr, set));
  const cols = cells.length > 8 ? 5 : 4, pitchX = D + 120, pitchY = D * 1.15 + 70;
  cells.forEach(([label, fn], i) => {
    const cx = (i % cols) * pitchX, cy = -Math.floor(i / cols) * pitchY;
    addHex(dr, D, cx, cy);
    fn(cx, cy);
    dr.labels.push({ x: cx, y: cy - D / 2 / Math.cos(rad(30)) - 22, text: label });
  });
  dr.noCheck = true;
  return dr;
}

// ---------- layouts on the hex grid ----------

/**
 * Follows a route over the grid, one hex per move: 'S' straight, 'L' / 'R' 60° curve. Places the hexes and the track.
 * Positions are hex centres in mm; neighbours are D apart at 0°, 60°, … 300°.
 */
function route(dr, set, start, heading, moves, lane = 0) {
  let [x, y] = start, h = heading;
  for (const m of moves) {
    addHex(dr, set.D, x, y);
    addTrack(dr, x, y, set.a, h + 180, lane, m === 'S' ? set.straight : set.curve(set, lane, m));
    if (m === 'L') h = (h + 60) % 360;
    if (m === 'R') h = (h + 300) % 360;
    x += set.D * Math.cos(rad(h));
    y += set.D * Math.sin(rad(h));
  }
  return { at: [x, y], heading: h };
}
const step = (set, [x, y], h, n = 1) => [x + n * set.D * Math.cos(rad(h)), y + n * set.D * Math.sin(rad(h))];
const tile = (dr, set, [x, y], fn) => {
  addHex(dr, set.D, x, y);
  fn(x, y);
};

/** Oval with a passing loop on the far side and a 60° branch line to a siding on the near side. */
function exampleOval(set) {
  const dr = newDrawing(set.sys);
  const { a } = set;
  const p0 = [0, 0], p1 = step(set, p0, 0), p2 = step(set, p0, 0, 2), p3 = step(set, p0, 0, 3);
  // near side, heading east: turnout to lane +1, junction (lane +1 carries on, lane 0 branches off to the south-east), S back
  tile(dr, set, p0, (x, y) => {
    addTrack(dr, x, y, a, 180, 0, set.turnout.straight);
    addTrack(dr, x, y, a, 180, 0, set.turnout.diverging);
  });
  tile(dr, set, p1, (x, y) => {
    addTrack(dr, x, y, a, 180, 1, set.straight);
    addTrack(dr, x, y, a, 180, 0, set.curve(set, 0, 'R'));
  });
  tile(dr, set, p2, (x, y) => addTrack(dr, x, y, a, 180, 1, mirror(set.sTrack)));
  // the branch: curve back to east, then straights to a buffer
  route(dr, set, step(set, p1, 300), 300, ['L', 'S', 'S']);
  const buffers = [dr.tracks[dr.tracks.length - 1].end];
  // right end and far side
  const r = route(dr, set, p3, 0, ['L', 'L', 'L']);
  // far side heading west: turnout to lane +1 (south), double straight, right-hand turnout facing back
  const f2 = r.at, f1 = step(set, f2, 180), f0 = step(set, f2, 180, 2);
  tile(dr, set, f2, (x, y) => {
    addTrack(dr, x, y, a, 0, 0, set.turnout.straight);
    addTrack(dr, x, y, a, 0, 0, set.turnout.diverging);
  });
  tile(dr, set, f1, (x, y) => [0, 1].forEach((k) => addTrack(dr, x, y, a, 0, k, set.straight)));
  tile(dr, set, f0, (x, y) => {
    addTrack(dr, x, y, a, 180, 0, set.turnout.straight);
    addTrack(dr, x, y, a, 180, 0, mirror(set.turnout.diverging));
  });
  route(dr, set, step(set, f2, 180, 3), 180, ['L', 'L', 'L']);
  return { dr, buffers };
}

/** Smallest closed loop: six curve tiles round one plain hex. */
function ring(set) {
  const dr = newDrawing(set.sys);
  const D = set.D;
  addHex(dr, D, -D / 2, D * Math.sqrt(3) / 2, '#f3ead7');
  route(dr, set, [0, 0], 0, ['L', 'L', 'L', 'L', 'L', 'L']);
  return dr;
}
const KATO248 = { D: 248, a: 124, sys: N, curveR: 216, curve: (set, lane, dir) => [arc(216, 15, dir), arc(216, 45, dir)] };

async function main() {
  mkdirSync(OUT, { recursive: true });
  const figures = [];

  for (const [set, file, scale] of [[HEX190, 'tiles-190.png', 1.7], [HEX220, 'tiles-220.png', 1.4], [HEX275, 'tiles-275.png', 1.3]]) {
    const dr = catalog(set);
    report(`tiles ${set.name}`, dr);
    figures.push([file, `${set.name}: tiles`, [{ svg: svg(dr, { scale }) }]]);
  }

  for (const [set, file, scale] of [[HEX190, 'layout-190.png', 1.0], [HEX220, 'layout-220.png', 0.9], [HEX275, 'layout-275.png', 0.75]]) {
    const ex = exampleOval(set);
    report(`layout ${set.name}`, ex.dr, ex.buffers);
    figures.push([file, `${set.name}: oval with a passing loop and a branch to a siding`, [{ svg: svg(ex.dr, { scale, buffers: ex.buffers }) }]]);
  }

  const loops = [
    ['HEX TRAK (KATO N)<br>hex 248 mm, R216<br>744 × 716 mm', KATO248],
    ['Rokuhan Z, stock track<br>hex 275 mm, R195<br>825 × 794 mm', HEX275],
    ['Rokuhan Z, printed curves only<br>hex 220 mm, R190.5<br>660 × 635 mm', HEX220],
    ['Rokuhan Z, printed curves and S-tracks<br>hex 190 mm, R164.5<br>570 × 549 mm', HEX190],
  ].map(([caption, set]) => {
    const dr = ring(set);
    report(`ring ${caption.replaceAll('<br>', ', ')}`, dr);
    return { caption, svg: svg(dr, { scale: 0.5, margin: 20 }) };
  });
  figures.push(['smallest-loops.png', 'Smallest closed loops, same scale (footprint of the tiles)', loops]);

  const browser = await firefox.launch();
  const page = await browser.newPage();
  await page.setViewportSize({ width: 2400, height: 1200 });
  const legend = `<div style="font:14px sans-serif;color:#444;margin-bottom:8px">`
    + `<span style="display:inline-block;width:28px;height:10px;background:${COLORS.stock};vertical-align:middle"></span> stock Rokuhan track &nbsp; `
    + `<span style="display:inline-block;width:28px;height:10px;background:${COLORS.custom};vertical-align:middle"></span> flex rail on printed roadbed`
    + ` &nbsp; white ticks: joints</div>`;
  for (const [file, title, parts] of figures) {
    const panels = parts
      .map((p) => `<figure style="margin:0">${p.caption ? `<figcaption style="font:15px/1.35 sans-serif;color:#333;text-align:center;margin-bottom:6px">${p.caption}</figcaption>` : ''}${p.svg}</figure>`)
      .join('');
    const html = `<html><body style="margin:0;background:#fbfaf7"><div id="f" style="display:inline-block;padding:16px 20px;background:#fbfaf7">`
      + `<div style="font:bold 24px sans-serif;color:#222;margin-bottom:6px">${title}</div>${legend}`
      + `<div style="display:flex;gap:24px;align-items:flex-end">${panels}</div></div></body></html>`;
    await page.setContent(html);
    await page.locator('#f').screenshot({ path: new URL(file, OUT).pathname });
    console.log('wrote', file);
  }
  await browser.close();
}

main();
