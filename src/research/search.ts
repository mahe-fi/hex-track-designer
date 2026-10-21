/**
 * Milestone 4, step 1: find every way KATO pieces can join two ports of a hex.
 *
 * A route is: straight run, then up to `maxArcs` arcs (consecutive pieces of one radius and direction merged into one
 * arc) with straight gaps between them, then a closing straight run. For a given start pose and middle part, the two
 * outer runs are solved exactly so the end lands on a port; they are then snapped to lengths buildable from KATO
 * straights, and the result is kept if it still lands within the snap tolerance and stays inside the hex.
 */
import { APOTHEM } from '../geometry/hex';
import { advance, deg, type Point, type Pose, type Segment } from '../geometry/pose';
import { MAX_OFFSET, portPose, SNAP_TOLERANCE, type Port } from '../geometry/ports';
import { CURVES, EXPANSION, STRAIGHTS, type StraightDef } from './lineup';

export interface Rules {
  /** Pieces left out, e.g. R183-45 in phase 1. */
  excluded: string[];
  /** Max distance (mm) between a route's end and the port. */
  tolerance: number;
  /** Min centre-to-centre distance (mm) between separate tracks. */
  clearance: number;
  /** Min distance (mm) from track centre to the hex edge, away from the ports (half the roadbed width). */
  bedMargin: number;
  /** Longest centreline (mm) considered inside one hex. */
  maxPath: number;
  /** Most arcs in a route from port to port, and in a continuation after a turnout or crossing. */
  maxArcs: number;
  maxBranchArcs: number;
  /** Allow the 20-050 expansion track (78–108 mm) to absorb a misfit. */
  expansion: boolean;
}

export const PHASE1_RULES: Rules = {
  // R183 waits for phase 2; the other compact curves (R150, R117) are left out as plain pieces.
  // The compact turnouts' own R150 diverging curves are still used.
  excluded: ['R183-45', 'R150-45', 'R117-45'],
  tolerance: SNAP_TOLERANCE,
  clearance: 30,
  bedMargin: 12,
  maxPath: 320,
  maxArcs: 3,
  maxBranchArcs: 2,
  // Variable-length track is left out: tiles use fixed pieces only.
  expansion: false,
};

export type Pieces = Record<string, number>;

export function addPieces(...all: Pieces[]): Pieces {
  const out: Pieces = {};
  for (const p of all) for (const [k, n] of Object.entries(p)) out[k] = (out[k] ?? 0) + n;
  return out;
}

export const pieceCount = (p: Pieces) => Object.values(p).reduce((a, b) => a + b, 0);

// ---------------------------------------------------------------------------------------------------------------
// Straight runs

export interface RunOption {
  length: number;
  pieces: Pieces;
}

/** Every straight length up to `max` buildable from the pieces, each with its fewest-pieces combination. */
export function runTable(straights: readonly StraightDef[], max: number): RunOption[] {
  const units = (l: number) => Math.round(l * 2);
  const size = units(max);
  const best: (Pieces | null)[] = new Array(size + 1).fill(null);
  const count: number[] = new Array(size + 1).fill(Infinity);
  best[0] = {};
  count[0] = 0;
  // Larger pieces first, so ties go to the combination with bigger pieces.
  const sorted = [...straights].sort((a, b) => b.length - a.length);
  for (let i = 1; i <= size; i++) {
    for (const s of sorted) {
      const j = i - units(s.length);
      if (j >= 0 && count[j] + 1 < count[i]) {
        count[i] = count[j] + 1;
        best[i] = addPieces(best[j]!, { [s.code]: 1 });
      }
    }
  }
  return best.flatMap((p, i) => (p ? [{ length: i / 2, pieces: p }] : []));
}

/** The buildable runs just below and above `r` (negative r counts as 0). */
function nearRuns(table: RunOption[], r: number): RunOption[] {
  const x = Math.max(0, r);
  let lo = 0;
  let hi = table.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (table[mid].length < x) lo = mid + 1;
    else hi = mid;
  }
  return lo > 0 && table[lo].length !== x ? [table[lo - 1], table[lo]] : [table[lo]];
}

/** The buildable run closest to `r`. */
function nearestRun(table: RunOption[], r: number): RunOption {
  const [a, b] = nearRuns(table, r);
  return !b || Math.abs(a.length - r) <= Math.abs(b.length - r) ? a : b;
}

/** A run of exactly `r` mm using one expansion track plus fixed pieces, or null. */
function expansionRun(table: RunOption[], r: number): RunOption | null {
  let best: RunOption | null = null;
  for (const t of table) {
    const rest = r - t.length;
    if (rest < EXPANSION.min) break;
    if (rest <= EXPANSION.max && (!best || pieceCount(t.pieces) < pieceCount(best.pieces))) {
      best = { length: r, pieces: addPieces(t.pieces, { [EXPANSION.code]: 1 }) };
    }
  }
  return best;
}

// ---------------------------------------------------------------------------------------------------------------
// Arcs and shapes (the middle part of a route)

export interface Arc {
  radius: number;
  /** Signed degrees, positive = right turn. */
  angle: number;
  pieces: Pieces;
}

/** For each radius, the fewest pieces giving each multiple of 15°. */
function arcOptions(rules: Rules): Arc[] {
  const byRadius = new Map<number, { code: string; angle: number }[]>();
  for (const c of CURVES) {
    if (rules.excluded.includes(c.code)) continue;
    byRadius.set(c.radius, [...(byRadius.get(c.radius) ?? []), { code: c.code, angle: c.angle }]);
  }
  const arcs: Arc[] = [];
  for (const [radius, pieces] of byRadius) {
    const best = new Map<number, Pieces>([[0, {}]]);
    for (let a = 15; a <= 180; a += 15) {
      let choice: Pieces | null = null;
      for (const p of pieces) {
        const prev = best.get(a - p.angle);
        if (prev && (!choice || pieceCount(prev) + 1 < pieceCount(choice))) choice = addPieces(prev, { [p.code]: 1 });
      }
      if (!choice) continue;
      best.set(a, choice);
      if ((radius * a * Math.PI) / 180 > rules.maxPath) break;
      arcs.push({ radius, angle: a, pieces: choice }, { radius, angle: -a, pieces: choice });
    }
  }
  return arcs;
}

export interface Shape {
  arcs: Arc[];
  gaps: RunOption[];
  /** Displacement and net turn (degrees) of the middle part, starting at the origin heading east. */
  dx: number;
  dy: number;
  net: number;
  length: number;
  segs: Segment[];
}

const arcLength = (a: Arc) => (a.radius * Math.abs(a.angle) * Math.PI) / 180;

export function buildShapes(rules: Rules, gapTable: RunOption[], maxArcs: number): Map<number, Shape[]> {
  const arcs = arcOptions(rules);
  const byNet = new Map<number, Shape[]>();
  const push = (s: Shape) => {
    const list = byNet.get(s.net);
    if (list) list.push(s);
    else byNet.set(s.net, [s]);
  };
  push({ arcs: [], gaps: [], dx: 0, dy: 0, net: 0, length: 0, segs: [] });

  const extend = (shape: Shape, end: Pose) => {
    if (shape.arcs.length === maxArcs) return;
    const last = shape.arcs[shape.arcs.length - 1];
    for (const gap of shape.arcs.length ? gapTable : [{ length: 0, pieces: {} }]) {
      if (shape.length + gap.length > rules.maxPath) break;
      const afterGap = gap.length ? advance(end, { kind: 'line', length: gap.length }) : end;
      for (const a of arcs) {
        // Same radius and direction straight after one another is just a longer arc.
        if (gap.length === 0 && last && last.radius === a.radius && Math.sign(last.angle) === Math.sign(a.angle)) continue;
        const length = shape.length + gap.length + arcLength(a);
        const net = shape.net + a.angle;
        if (length > rules.maxPath || Math.abs(net) > 180) continue;
        const seg: Segment = { kind: 'arc', radius: a.radius, angle: a.angle };
        const p = advance(afterGap, seg);
        const next: Shape = {
          arcs: [...shape.arcs, a],
          gaps: shape.arcs.length ? [...shape.gaps, gap] : [],
          dx: p.x,
          dy: p.y,
          net,
          length,
          segs: [...shape.segs, ...(gap.length ? [{ kind: 'line', length: gap.length } as Segment] : []), seg],
        };
        push(next);
        extend(next, p);
      }
    }
  };
  extend(byNet.get(0)![0], { x: 0, y: 0, heading: 0 });
  return byNet;
}

// ---------------------------------------------------------------------------------------------------------------
// Solving routes

export interface Route {
  start: Pose;
  segs: Segment[];
  port: Port;
  error: number;
  pieces: Pieces;
  minRadius: number;
  expansion: boolean;
  length: number;
}

const unit = (h: number): Point => ({ x: Math.cos(deg(h)), y: Math.sin(deg(h)) });
const wrap = (d: number) => {
  const t = ((d % 360) + 360) % 360;
  return t > 180 ? t - 360 : t;
};

/** Distance from a point to the hex boundary (negative outside). */
export function insideDistance(p: Point): number {
  let max = -Infinity;
  for (let e = 0; e < 6; e++) max = Math.max(max, p.x * Math.cos(deg(60 * e)) + p.y * Math.sin(deg(60 * e)));
  return APOTHEM - max;
}

export function sampleSegs(start: Pose, segs: Segment[], step = 4): Point[] {
  const pts: Point[] = [{ x: start.x, y: start.y }];
  let pose = start;
  for (const s of segs) {
    if (s.kind === 'shift') {
      // Moves to a double-track piece's second track without laying any.
      pose = advance(pose, s);
      continue;
    }
    const len = s.kind === 'line' ? s.length : (s.radius * Math.abs(s.angle) * Math.PI) / 180;
    const n = Math.max(1, Math.ceil(len / step));
    for (let i = 1; i <= n; i++) {
      const part: Segment = s.kind === 'line' ? { ...s, length: (s.length * i) / n } : { ...s, angle: (s.angle * i) / n };
      pts.push(advance(pose, part));
    }
    pose = advance(pose, s);
  }
  return pts;
}

/** Track stays inside the hex, and clear of its edges except near the ports at either end. */
function fitsInHex(points: Point[], ends: Point[], rules: Rules): boolean {
  return points.every((p) => {
    const d = insideDistance(p);
    if (d >= rules.bedMargin) return true;
    // Near a port the track meets the edge; it may overshoot by as much as the snap tolerance.
    return d >= -rules.tolerance && ends.some((e) => Math.hypot(e.x - p.x, e.y - p.y) < 20);
  });
}

function compose(r0: RunOption, shape: Shape, rk: RunOption): { segs: Segment[]; pieces: Pieces } {
  const segs: Segment[] = [];
  if (r0.length) segs.push({ kind: 'line', length: r0.length });
  segs.push(...shape.segs);
  if (rk.length) segs.push({ kind: 'line', length: rk.length });
  return { segs, pieces: addPieces(r0.pieces, rk.pieces, ...shape.arcs.map((a) => a.pieces), ...shape.gaps.map((g) => g.pieces)) };
}

export interface SearchContext {
  rules: Rules;
  runs: RunOption[];
  shapes: Map<number, Shape[]>;
}

export function makeContext(rules: Rules, extraStraights: StraightDef[] = []): SearchContext {
  const runs = runTable([...STRAIGHTS, ...extraStraights], rules.maxPath);
  // Gaps between arcs: fixed pieces only.
  return { rules, runs, shapes: buildShapes(rules, runs, Math.max(rules.maxArcs, rules.maxBranchArcs)) };
}

/**
 * Every route from `start` (heading `headingDeg`, a multiple of 15) to any port.
 * `startOnEdge` marks starts that are themselves ports (they may touch the hex edge).
 */
export function routesFrom(ctx: SearchContext, start: Pose, headingDeg: number, maxArcs: number, startOnEdge: boolean): Route[] {
  const { rules, runs, shapes } = ctx;
  const out: Route[] = [];
  const u0 = unit(headingDeg);
  for (let edge = 0; edge < 6; edge++) {
    const theta = edge * 60;
    const net = wrap(theta - headingDeg);
    if (Math.abs(net) === 180) continue;
    const bucket = shapes.get(net);
    if (!bucket) continue;
    const uk = unit(theta);
    for (const shape of bucket) {
      if (shape.arcs.length > maxArcs) continue;
      const mx = shape.dx * u0.x - shape.dy * u0.y;
      const my = shape.dx * u0.y + shape.dy * u0.x;
      for (let offset = -MAX_OFFSET; offset <= MAX_OFFSET; offset++) {
        const port: Port = { edge: edge as Port['edge'], offset };
        const target = portPose(port);
        const dx = target.x - start.x - mx;
        const dy = target.y - start.y - my;
        const candidates: [RunOption, RunOption][] = [];
        if (net === 0) {
          const lateral = u0.x * dy - u0.y * dx;
          if (Math.abs(lateral) > rules.tolerance) continue;
          const along = u0.x * dx + u0.y * dy;
          if (along < -rules.tolerance) continue;
          if (shape.arcs.length === 0) {
            candidates.push([nearestRun(runs, along), runs[0]]);
          } else {
            // Any split of `along` works; prefer the middle part centred.
            let best: [RunOption, RunOption] | null = null;
            let score = Infinity;
            for (const a of runs) {
              if (a.length > along + rules.tolerance) break;
              const b = nearestRun(runs, along - a.length);
              const s = Math.abs(a.length + b.length - along) * 1000 + Math.abs(a.length - b.length);
              if (s < score) {
                score = s;
                best = [a, b];
              }
            }
            if (best) candidates.push(best);
          }
        } else {
          const det = u0.x * uk.y - u0.y * uk.x;
          const r0 = (dx * uk.y - dy * uk.x) / det;
          const rk = (u0.x * dy - u0.y * dx) / det;
          // Negative runs are impossible, but a run of 0 may still land within tolerance; the end error decides.
          if (r0 < -4 * rules.tolerance || rk < -4 * rules.tolerance) continue;
          // Plain pieces: the closest of the nearby buildable combinations.
          let plain: [RunOption, RunOption] | null = null;
          let plainErr = Infinity;
          for (const a of nearRuns(runs, r0)) {
            for (const b of nearRuns(runs, rk)) {
              const ex = dx - a.length * u0.x - b.length * uk.x;
              const ey = dy - a.length * u0.y - b.length * uk.y;
              const err = Math.hypot(ex, ey);
              if (err < plainErr) {
                plainErr = err;
                plain = [a, b];
              }
            }
          }
          if (plain) candidates.push(plain);
          if (rules.expansion) {
            const e0 = expansionRun(runs, r0);
            const ek = expansionRun(runs, rk);
            if (e0) candidates.push([e0, nearestRun(runs, rk)]);
            if (ek) candidates.push([nearestRun(runs, r0), ek]);
          }
        }
        for (const [a, b] of candidates) {
          const { segs, pieces } = compose(a, shape, b);
          let end = start;
          for (const s of segs) end = advance(end, s);
          const error = Math.hypot(end.x - target.x, end.y - target.y);
          if (error > rules.tolerance) continue;
          const pts = sampleSegs(start, segs);
          const ends = startOnEdge ? [start, target] : [target];
          if (!fitsInHex(pts, ends, rules)) continue;
          const exp = EXPANSION.code in pieces;
          out.push({
            start,
            segs,
            port,
            error,
            pieces,
            minRadius: Math.min(Infinity, ...shape.arcs.map((x) => x.radius)),
            expansion: exp,
            length: a.length + shape.length + b.length,
          });
          break; // the plain-piece candidate is tried first; an expansion one only if it failed
        }
      }
    }
  }
  return out;
}
