/**
 * Milestone Z.3, step 1: every way Rokuhan pieces, plus printed curves, can join a pose inside the hex to a port.
 *
 * A stock route is a straight run, up to `maxArcs` arcs (consecutive pieces of one radius and direction merged into one
 * arc) with straight runs between them, and a closing straight run. For a given middle part the two outer runs are solved
 * exactly so the end lands on the port, then snapped to lengths buildable from Rokuhan straights; the route is kept if
 * it still lands within the tolerance and stays inside the hex.
 *
 * A printed route is a straight run, one arc of any radius (R016 flex track on a printed guide) and a closing straight
 * run. The arc's radius is solved so that it is tangent to both runs.
 */
import type { Grid } from '../../geometry/grid';
import { advance, deg, type Point, type Pose, type Segment } from '../../geometry/pose';
import { portPose, type Port } from '../../geometry/ports';
import { sampleRoute } from '../../geometry/track';
import { insideDistance } from '../shared/hexFit';
import { addPieces, pieceCount, type Pieces } from '../shared/pieces';
import { nearestRun, nearRuns, runTable, type RunOption } from '../shared/runs';
import { CURVES, FLEX, ROKUHAN_A_GRID, ROKUHAN_B_GRID, STRAIGHTS } from './lineup';

/** Spacing (mm) of the points used to check clearance and the hex edge. */
export const SAMPLE_STEP = 4;

export interface Rules {
  /** The study's option letter ('A', 'B'), used in report wording and tile IDs. */
  option: string;
  grid: Grid;
  /** Max distance (mm) between a route's end and its port. */
  tolerance: number;
  /** Min centre-to-centre distance (mm) between separate tracks. */
  clearance: number;
  /** Min distance (mm) from track centre to the hex edge, away from the ports (half the roadbed width). */
  bedMargin: number;
  /** Longest centreline (mm) considered inside one hex. */
  maxPath: number;
  /** Most stock arcs in a route from port to port, and in a continuation after a turnout or crossing. */
  maxArcs: number;
  maxBranchArcs: number;
  /** Allow printed curves (R016 flex track on a guide). */
  printed: boolean;
  /** Use printed curves only to ports no stock route reaches from the same start, so stock track stays first. */
  printedOnlyWhereNeeded?: boolean;
}

/**
 * Option B (docs/rokuhan-z-scale.md §4): 220 mm hex, five lanes. Separate tracks keep 22 mm apart, 3 mm less than the
 * lane spacing, as HEX TRAK's 30 mm is 3 mm less than its 33 mm. Rokuhan's roadbed is 16 mm wide, so the track centre
 * keeps 8 mm from the hex edge. 290 mm of centreline covers a 60° curve on the outermost lane (R240.5: 252 mm).
 */
export const OPTION_B_RULES: Rules = {
  option: 'B',
  grid: ROKUHAN_B_GRID,
  tolerance: ROKUHAN_B_GRID.snapTolerance,
  clearance: 22,
  bedMargin: 8,
  maxPath: 290,
  maxArcs: 3,
  maxBranchArcs: 2,
  printed: true,
};

/** Option B with three lanes (−1 to +1), as HEX TRAK: the other choice left open in §9 of the study. */
export const OPTION_B_THREE_LANE_RULES: Rules = { ...OPTION_B_RULES, grid: { ...ROKUHAN_B_GRID, maxOffset: 1 } };

/**
 * Option A (docs/rokuhan-z-scale.md §3): 275 mm hex, stock track only, five lanes. Clearance and roadbed as option B.
 * 360 mm of centreline covers a 60° curve on the outermost lane (S25 + R245-60 + S25: 307 mm) and a turnout with a
 * three-arc continuation, in the same proportion to the hex as option B's 290 mm.
 */
export const OPTION_A_RULES: Rules = {
  option: 'A',
  grid: ROKUHAN_A_GRID,
  tolerance: ROKUHAN_A_GRID.snapTolerance,
  clearance: 22,
  bedMargin: 8,
  maxPath: 360,
  maxArcs: 3,
  maxBranchArcs: 2,
  printed: false,
};

/** Option A with three lanes (−1 to +1). */
export const OPTION_A_THREE_LANE_RULES: Rules = { ...OPTION_A_RULES, grid: { ...ROKUHAN_A_GRID, maxOffset: 1 } };

/**
 * Option A's 275 mm hex with printed curves added where stock track can't reach a port: what flex track adds to the
 * stock tiles. Where both could, the stock route is the only one (otherwise the printed curve's larger radius wins).
 */
export const OPTION_A_FLEX_RULES: Rules = { ...OPTION_A_RULES, printed: true, printedOnlyWhereNeeded: true };
export const OPTION_A_FLEX_THREE_LANE_RULES: Rules = { ...OPTION_A_FLEX_RULES, grid: OPTION_A_THREE_LANE_RULES.grid };

/**
 * The code of a printed curve: R016 flex track laid as an arc of `radius` mm turning `angle`°, with a straight of
 * `before` mm ahead of it or `after` mm behind it (0 for none). E.g. F(R190.5-60), F(S28.9+R165.5-60).
 */
export function flexCode(radius: number, angle: number, before = 0, after = 0): string {
  const arc = `R${radius.toFixed(1)}-${Math.abs(angle)}`;
  return `F(${[before ? `S${before.toFixed(1)}` : '', arc, after ? `S${after.toFixed(1)}` : ''].filter(Boolean).join('+')})`;
}

/** True for a printed curve's code. */
export const isFlex = (code: string) => code.startsWith('F(');

// ---------------------------------------------------------------------------------------------------------------
// Stock arcs and shapes (the middle part of a stock route)

export interface Arc {
  radius: number;
  /** Signed degrees, positive = right turn. */
  angle: number;
  pieces: Pieces;
}

const arcLength = (radius: number, angle: number) => (radius * Math.abs(angle) * Math.PI) / 180;

/** For each radius, the fewest curve pieces giving each angle (whole degrees) up to 180°, within `maxPath`. */
export function arcOptions(maxPath: number): Arc[] {
  const byRadius = new Map<number, { code: string; angle: number }[]>();
  for (const c of CURVES) byRadius.set(c.radius, [...(byRadius.get(c.radius) ?? []), { code: c.code, angle: c.angle }]);
  const arcs: Arc[] = [];
  for (const [radius, pieces] of byRadius) {
    const best = new Map<number, Pieces>([[0, {}]]);
    for (let a = 1; a <= 180 && arcLength(radius, a) <= maxPath; a++) {
      let choice: Pieces | null = null;
      for (const p of pieces) {
        const prev = best.get(a - p.angle);
        if (prev && (!choice || pieceCount(prev) + 1 < pieceCount(choice))) choice = addPieces(prev, { [p.code]: 1 });
      }
      if (!choice) continue;
      best.set(a, choice);
      arcs.push({ radius, angle: a, pieces: choice }, { radius, angle: -a, pieces: choice });
    }
  }
  return arcs;
}

export interface Shape {
  arcs: Arc[];
  gaps: RunOption[];
  /** Displacement (mm) and net turn (degrees) of the middle part, starting at the origin heading east. */
  dx: number;
  dy: number;
  net: number;
  length: number;
  segs: Segment[];
}

/** Every middle part of up to `maxArcs` arcs, grouped by net turn. */
function buildShapes(rules: Rules, gapTable: RunOption[], maxArcs: number): Map<number, Shape[]> {
  const arcs = arcOptions(rules.maxPath);
  const byNet = new Map<number, Shape[]>();
  const push = (s: Shape) => byNet.set(s.net, [...(byNet.get(s.net) ?? []), s]);
  const empty: Shape = { arcs: [], gaps: [], dx: 0, dy: 0, net: 0, length: 0, segs: [] };
  push(empty);

  const extend = (shape: Shape, end: Pose) => {
    if (shape.arcs.length === maxArcs) return;
    const last = shape.arcs[shape.arcs.length - 1];
    for (const gap of shape.arcs.length ? gapTable : [gapTable[0]]) {
      if (shape.length + gap.length > rules.maxPath) break;
      const afterGap = gap.length ? advance(end, { kind: 'line', length: gap.length }) : end;
      for (const a of arcs) {
        // The same radius and direction straight after one another is just a longer arc.
        if (gap.length === 0 && last && last.radius === a.radius && Math.sign(last.angle) === Math.sign(a.angle)) continue;
        const length = shape.length + gap.length + arcLength(a.radius, a.angle);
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
  extend(empty, { x: 0, y: 0, heading: 0 });
  return byNet;
}

// ---------------------------------------------------------------------------------------------------------------
// Solving routes

export interface Route {
  start: Pose;
  segs: Segment[];
  port: Port;
  /** Distance (mm) between the route's end and the port. */
  error: number;
  pieces: Pieces;
  minRadius: number;
  /** Number of printed curves (0 or 1). */
  printed: number;
  /** The printed curve's segments, as a range of indices into `segs` (start inclusive, end exclusive). */
  flex?: [number, number];
}

const unit = (h: number): Point => ({ x: Math.cos(deg(h)), y: Math.sin(deg(h)) });
const wrap = (d: number) => {
  const t = ((d % 360) + 360) % 360;
  return t > 180 ? t - 360 : t;
};

/** Track stays inside the hex, and clear of its edges except near the ports at either end. */
function fitsInHex(points: Point[], ends: Point[], rules: Rules): boolean {
  return points.every((p) => {
    const d = insideDistance(rules.grid, p);
    if (d >= rules.bedMargin) return true;
    // Near a port the track meets the edge; it may overshoot by as much as the tolerance.
    return d >= -rules.tolerance && ends.some((e) => Math.hypot(e.x - p.x, e.y - p.y) < 20);
  });
}

export interface SearchContext {
  rules: Rules;
  runs: RunOption[];
  shapes: Map<number, Shape[]>;
}

export function makeContext(rules: Rules): SearchContext {
  // Steps of 0.1 mm, for the 112.8 mm straight.
  const runs = runTable(STRAIGHTS, rules.maxPath, 10);
  return { rules, runs, shapes: buildShapes(rules, runs, Math.max(rules.maxArcs, rules.maxBranchArcs)) };
}

/** Lays `segs` from `start`; the route if it ends within the tolerance of `port` and fits the hex, else null. */
function finish(ctx: SearchContext, start: Pose, segs: Segment[], port: Port, startOnEdge: boolean): { error: number } | null {
  const target = portPose(ctx.rules.grid, port);
  let end = start;
  for (const s of segs) end = advance(end, s);
  const error = Math.hypot(end.x - target.x, end.y - target.y);
  if (error > ctx.rules.tolerance) return null;
  const ends = startOnEdge ? [start, target] : [target];
  return fitsInHex(sampleRoute(start, segs, SAMPLE_STEP), ends, ctx.rules) ? { error } : null;
}

const line = (length: number): Segment[] => (length ? [{ kind: 'line', length }] : []);

/** Stock routes from `start` (heading `headingDeg`, whole degrees) to `port`, whose net turn is `net`°. */
function stockRoutes(ctx: SearchContext, start: Pose, headingDeg: number, port: Port, net: number, maxArcs: number, startOnEdge: boolean): Route[] {
  const { rules, runs, shapes } = ctx;
  const out: Route[] = [];
  const u0 = unit(headingDeg);
  const uk = unit(headingDeg + net);
  const target = portPose(rules.grid, port);
  for (const shape of shapes.get(net) ?? []) {
    if (shape.arcs.length > maxArcs) continue;
    const mx = shape.dx * u0.x - shape.dy * u0.y;
    const my = shape.dx * u0.y + shape.dy * u0.x;
    const dx = target.x - start.x - mx;
    const dy = target.y - start.y - my;
    let pair: [RunOption, RunOption] | null = null;
    if (net === 0) {
      if (Math.abs(u0.x * dy - u0.y * dx) > rules.tolerance) continue;
      const along = u0.x * dx + u0.y * dy;
      if (along < -rules.tolerance) continue;
      if (shape.arcs.length === 0) pair = [nearestRun(runs, along), runs[0]];
      else {
        // Any split of `along` works; prefer the middle part centred.
        let best = Infinity;
        for (const a of runs) {
          if (a.length > along + rules.tolerance) break;
          const b = nearestRun(runs, along - a.length);
          const s = Math.abs(a.length + b.length - along) * 1000 + Math.abs(a.length - b.length);
          if (s < best) {
            best = s;
            pair = [a, b];
          }
        }
      }
    } else {
      const det = u0.x * uk.y - u0.y * uk.x;
      const r0 = (dx * uk.y - dy * uk.x) / det;
      const rk = (u0.x * dy - u0.y * dx) / det;
      if (r0 < -4 * rules.tolerance || rk < -4 * rules.tolerance) continue;
      let best = Infinity;
      for (const a of nearRuns(runs, r0)) {
        for (const b of nearRuns(runs, rk)) {
          const err = Math.hypot(dx - a.length * u0.x - b.length * uk.x, dy - a.length * u0.y - b.length * uk.y);
          if (err < best) {
            best = err;
            pair = [a, b];
          }
        }
      }
    }
    if (!pair) continue;
    const [a, b] = pair;
    const segs = [...line(a.length), ...shape.segs, ...line(b.length)];
    const fit = finish(ctx, start, segs, port, startOnEdge);
    if (!fit) continue;
    out.push({
      start,
      segs,
      port,
      error: fit.error,
      pieces: addPieces(a.pieces, b.pieces, ...shape.arcs.map((x) => x.pieces), ...shape.gaps.map((g) => g.pieces)),
      minRadius: Math.min(Infinity, ...shape.arcs.map((x) => x.radius)),
      printed: 0,
    });
  }
  return out;
}

/** Printed routes kept per port: the best by radius, then fewest pieces. */
const PRINTED_PER_PORT = 3;

/** Lengths of flex track below this (mm) are left out; the end error check catches what that misses. */
const MIN_FLEX_STRAIGHT = 0.5;

/**
 * Printed routes from `start` to `port`: a stock run, a printed curve turning `net`° and a stock run. The printed curve is
 * one R016 flex track on a guide: an arc, and a straight on whichever side needs one. The arc is tangent to the track
 * lines through the start and the port, so its tangent length R · tan(|net| / 2) is the shorter of the two distances
 * left to where those lines meet; the flex straight takes up the difference. Radius and straight are rounded to 0.1 mm.
 */
function printedRoutes(ctx: SearchContext, start: Pose, headingDeg: number, port: Port, net: number, startOnEdge: boolean): Route[] {
  const { rules, runs } = ctx;
  const found: { route: Route; rank: number }[] = [];
  const u0 = unit(headingDeg);
  const uk = unit(headingDeg + net);
  const target = portPose(rules.grid, port);
  const dx = target.x - start.x;
  const dy = target.y - start.y;
  // Where the start's track line meets the port's: d0 along from the start, dk back from the port.
  const det = u0.x * uk.y - u0.y * uk.x;
  const d0 = (dx * uk.y - dy * uk.x) / det;
  const dk = (u0.x * dy - u0.y * dx) / det;
  const tanHalf = Math.tan(deg(Math.abs(net) / 2));
  const round = (x: number) => Math.round(x * 10) / 10;
  for (const a of runs) {
    if (d0 - a.length <= 0) break;
    for (const b of runs) {
      if (dk - b.length <= 0) break;
      const radius = round(Math.min(d0 - a.length, dk - b.length) / tanHalf);
      if (radius < FLEX.minRadius) continue;
      const tangent = radius * tanHalf;
      const before = round(d0 - a.length - tangent);
      const after = round(dk - b.length - tangent);
      const s0 = before >= MIN_FLEX_STRAIGHT ? before : 0;
      const sk = after >= MIN_FLEX_STRAIGHT ? after : 0;
      const flex = s0 + arcLength(radius, net) + sk;
      if (flex > FLEX.length || a.length + flex + b.length > rules.maxPath) continue;
      const lead = line(a.length);
      const flexSegs: Segment[] = [...line(s0), { kind: 'arc', radius, angle: net }, ...line(sk)];
      const segs: Segment[] = [...lead, ...flexSegs, ...line(b.length)];
      const fit = finish(ctx, start, segs, port, startOnEdge);
      if (!fit) continue;
      const pieces = addPieces(a.pieces, b.pieces, { [flexCode(radius, net, s0, sk)]: 1 });
      found.push({
        route: { start, segs, port, error: fit.error, pieces, minRadius: radius, printed: 1, flex: [lead.length, lead.length + flexSegs.length] },
        rank: 1e5 / radius + pieceCount(pieces) * 10,
      });
    }
  }
  return found.sort((x, y) => x.rank - y.rank).slice(0, PRINTED_PER_PORT).map((f) => f.route);
}

/**
 * Every route from `start` (heading `headingDeg`, whole degrees) to any port of the hex, stock and printed.
 * `startOnEdge` marks starts that are themselves ports (they may touch the hex edge).
 */
export function routesFrom(ctx: SearchContext, start: Pose, headingDeg: number, maxArcs: number, startOnEdge: boolean): Route[] {
  const { grid } = ctx.rules;
  const out: Route[] = [];
  for (let edge = 0; edge < 6; edge++) {
    const net = wrap(edge * 60 - headingDeg);
    if (Math.abs(net) === 180) continue;
    for (let offset = -grid.maxOffset; offset <= grid.maxOffset; offset++) {
      const port: Port = { edge: edge as Port['edge'], offset };
      const stock = stockRoutes(ctx, start, headingDeg, port, net, maxArcs, startOnEdge);
      out.push(...stock);
      const printed = ctx.rules.printed && net !== 0 && !(ctx.rules.printedOnlyWhereNeeded && stock.length);
      if (printed) out.push(...printedRoutes(ctx, start, headingDeg, port, net, startOnEdge));
    }
  }
  return out;
}
