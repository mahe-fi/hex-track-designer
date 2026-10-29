// Sweeps octagon sizes for an octagon + square tiling built from Rokuhan Z track (docs/rokuhan-octagon-tiling.md).
// Run with `node scripts/octagon-sweep.mjs`. Units are mm and degrees; fit = distance from the last piece's end to the port.
const rad = (d) => (d * Math.PI) / 180, TAN225 = Math.tan(rad(22.5)), LANE = 25;
const PIECES = [25, 55, 110, 112.8, 220];
const sums = new Map();
(function rec(i, len, used) {
  if (len > 450) return;
  const k = Math.round(len * 10) / 10;
  if (!sums.has(k) || used.length < sums.get(k).length) sums.set(k, [...used]);
  for (let j = i; j < PIECES.length; j++) rec(j, len + PIECES[j], [...used, PIECES[j]]);
})(0, 0, []);
const LENGTHS = [...sums.keys()].sort((a, b) => a - b);
const nearest = (L) => LENGTHS.reduce((b, k) => (Math.abs(k - L) < Math.abs(b - L) ? k : b), 0);
const recipe = (L) => (L === 0 ? '—' : sums.get(L).map((x) => `S${x}`).join('+'));

function run(steps) {
  let x = 0, y = 0, h = 0;
  for (const s of steps) {
    if ('s' in s) { x += s.s * Math.cos(h); y += s.s * Math.sin(h); continue; }
    const sg = s.dir === 'R' ? -1 : 1, cx = x - Math.sin(h) * s.r * sg, cy = y + Math.cos(h) * s.r * sg;
    h += rad(s.a) * sg; x = cx + Math.sin(h) * s.r * sg; y = cy - Math.cos(h) * s.r * sg;
  }
  return { x, y, h: (h * 180) / Math.PI };
}
// Port on an edge whose outward normal is at angle phi, of an octagon with apothem a centred at (a, 0); lane k to the left of travel.
const port = (a, phi, k) => ({ x: a + a * Math.cos(rad(phi)) - k * LANE * Math.sin(rad(phi)), y: a * Math.sin(rad(phi)) + k * LANE * Math.cos(rad(phi)) });
const miss = (p, t) => Math.hypot(p.x - t.x, p.y - t.y);

const CURVES45 = [145, 170, 195, 220].map((r) => ({ r, arcs: [{ r, a: 45 }], label: `R${r}-45°` }));
const CURVES90 = [
  ...[145, 170, 195, 220].map((r) => ({ r, arcs: [{ r, a: 45 }, { r, a: 45 }], label: `2× R${r}-45°` })),
  ...[195, 220, 245, 270].map((r) => ({ r, arcs: [0, 0, 0].map(() => ({ r, a: 30 })), label: `3× R${r}-30°` })),
];
// Best curve for a turn of `turn` degrees on lane 0 (inner lanes +k shrink R by 25k; outer lanes grow it, same straights).
function bestCurve(a, turn, options) {
  let best = null;
  for (const c of options) {
    const T = a - c.r * Math.tan(rad(turn / 2));
    if (T < -0.5) continue;
    const t = nearest(Math.max(T, 0));
    const end = run([{ s: t }, ...c.arcs, { s: t }]);
    const e = miss(end, port(a, turn, 0));
    if (!best || e < best.e) best = { e, label: c.label, r: c.r, t };
  }
  return best;
}
function evaluate(D) {
  const a = D / 2, e = D * TAN225;
  const sq = nearest(e), oc = nearest(D);
  const c45 = bestCurve(a, 45, CURVES45), c90 = bestCurve(a, 90, CURVES90);
  const sGap = nearest(D - 220.46);
  const sEnd = run([{ r: 490, a: 13 }, { r: 490, a: 13, dir: 'R' }, { s: sGap }]);
  const sMiss = miss(sEnd, port(a, 0, 1));
  const tStraight = Math.abs(110 + nearest(D - 110) - D);
  return { D, edge: e, oc, sq, octErr: Math.abs(oc - D), sqErr: Math.abs(sq - e), c45, c90, sGap, sMiss, tStraight, tStraightRecipe: nearest(D - 110) };
}
const rows = [];
for (let D = 120; D <= 400.001; D += 0.1) rows.push(evaluate(Math.round(D * 10) / 10));
const fmt = (r) => ({
  D: r.D, octagon: `${recipe(r.oc)} (${r.octErr.toFixed(1)})`, square: `${r.edge.toFixed(1)}: ${recipe(r.sq)} (${r.sqErr.toFixed(1)})`,
  c45: r.c45 ? `${r.c45.label} T=${r.c45.t} (${r.c45.e.toFixed(2)})` : '—', c90: r.c90 ? `${r.c90.label} T=${r.c90.t} (${r.c90.e.toFixed(2)})` : '—',
  S: `+${r.sGap} (${r.sMiss.toFixed(2)})`, turnoutStraight: r.tStraight.toFixed(1),
});
const ok = (r, tol) => r.octErr <= tol && r.sqErr <= tol && r.c45 && r.c45.e <= tol;
const full = (r, tol) => ok(r, tol) && r.sMiss <= tol && r.tStraight <= tol;
// keep the best D within each ±1.5 mm cluster
const pick = (pred) => {
  const hits = rows.filter(pred), out = [];
  for (const h of hits) {
    const score = (r) => Math.max(r.octErr, r.sqErr, r.c45.e, r.sMiss);
    const last = out[out.length - 1];
    if (last && h.D - last.D < 1.5) { if (score(h) < score(last)) out[out.length - 1] = h; } else out.push(h);
  }
  return out;
};
console.log('== plain track (octagon straight, square straight, 45° curve) within 1 mm');
console.table(pick((r) => ok(r, 1)).map(fmt));
console.log('== plus S-track and turnout within 1 mm');
console.table(pick((r) => full(r, 1)).map(fmt));
console.log('== plain within 1 mm, S/turnout within 3 mm');
console.table(pick((r) => ok(r, 1) && r.sMiss <= 3 && r.tStraight <= 3).map(fmt));
const L = new Set();
(function rec(i, len) { if (len > 450) return; L.add(Math.round(len * 10) / 10); for (let j = i; j < PIECES.length; j++) rec(j, len + PIECES[j]); })(0, 0);
const near = (x) => [...L].reduce((b, k) => (Math.abs(k - x) < Math.abs(b - x) ? k : b), 0);
console.log('\n== extras on candidates');
for (const D of [190.9, 270.7, 272.2, 300.8, 332.8]) {
  const a = D / 2, r = evaluate(D);
  const x90 = (D - 25) / 2, x90e = Math.abs(near(x90) - x90) * 2;
  const dx = Math.abs(220 + near(D - 220) - D);
  // concentric lanes on the 45° curve: same straights, R ± 25
  const lanes = [-2, -1, 1, 2].map((k) => { const R = r.c45.r - 25 * k; return `${k}:R${R}`; }).join(' ');
  const area = 2 * (Math.SQRT2 - 1) * D * D / 1e6 + (r.edge * r.edge) / 1e6;
  console.log(D, { edge: r.edge.toFixed(1), curve: r.c45.label, lanes, x90cross: `2x${near(x90)}+25 err ${x90e.toFixed(1)}`, doubleCrossover: `220+${near(D - 220)} err ${dx.toFixed(1)}`, areaPerCell_m2: area.toFixed(4) });
}
console.log('\n== small octagons with R127 S-track / 55 mm turnout (2x R127-26° = 111.35 long, 25.7 shift), plain within 1 mm');
for (let D = 150; D <= 262; D = Math.round((D + 0.1) * 10) / 10) {
  const r = evaluate(D);
  if (!(r.octErr <= 1 && r.sqErr <= 1 && r.c45 && r.c45.e <= 1)) continue;
  const g = near(D - 111.35);
  const sEnd = run([{ r: 127, a: 26 }, { r: 127, a: 26, dir: 'R' }, { s: g }]);
  const sMiss = miss(sEnd, port(D / 2, 0, 1));
  const t55 = Math.abs(55 + near(D - 55) - D);
  if (sMiss <= 3 && t55 <= 3) console.log(D, { octagon: r.oc, square: `${r.edge.toFixed(1)}->${r.sq}`, curve: `${r.c45.label} T=${r.c45.t} (${r.c45.e.toFixed(2)})`, S127: `+${g} (${sMiss.toFixed(2)})`, turnout55Straight: t55.toFixed(1) });
}
