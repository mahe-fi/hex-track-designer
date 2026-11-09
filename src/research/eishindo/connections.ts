/**
 * The Eishindo search, step 1 (continued): connections. A connection is one piece of trackwork inside a tile,
 * normalised to start at the west edge (edge 3): a plain route, or a route through one turnout or crossing with every
 * branch continued on to a port.
 */
import { advance, deg, type Point, type Pose, type Segment } from '../../geometry/pose';
import { portKey, portPose, type Port } from '../../geometry/ports';
import { sampleRoute } from '../../geometry/track';
import { addPieces, pieceCount, type Pieces } from '../shared/pieces';
import { topologyKey } from '../shared/tileKey';
import { CROSSINGS, reverseCurve, TURNOUT } from './lineup';
import { arcOptions, makeContext, routesFrom, SAMPLE_STEP, type Route, type Rules, type SearchContext } from './search';

export interface Track {
  start: Pose;
  segs: Segment[];
  /** Segments that are printed (flex track), as index ranges into `segs`. */
  flex?: [number, number][];
}

/** A route's flex range moved along by `n` segments laid before it, as a track's list of ranges. */
const shiftFlex = (r: Route, n: number): [number, number][] | undefined => (r.flex ? [[r.flex[0] + n, r.flex[1] + n]] : undefined);

export type Family = 'track' | 'turnout' | 'crossing';

export interface Connection {
  /** 'track', 'turnout L', 'turnout R', '30° crossing' or '90° crossing'. */
  kind: string;
  family: Family;
  ports: Port[];
  tracks: Track[];
  pieces: Pieces;
  /** Worst distance (mm) between a track end and its port. */
  error: number;
  /** Tightest curve, stock or printed (Infinity if none). */
  minRadius: number;
  /** Number of printed curves. */
  printed: number;
}

/** Lower is better: large radii, few pieces, few printed curves, small misfit. */
export function score(c: Pick<Connection, 'minRadius' | 'pieces' | 'error' | 'printed'>): number {
  return (isFinite(c.minRadius) ? 1e5 / c.minRadius : 0) + pieceCount(c.pieces) * 10 + c.printed * 10 + c.error * 5;
}

/** The pose a connection starts from: the west port at `offset`, heading east into the hex. */
function startPose(rules: Rules, offset: number): Pose {
  return { ...portPose(rules.grid, { edge: 3, offset }), heading: 0 };
}

export function trackPoints(tracks: Track[]): Point[] {
  return tracks.flatMap((t) => sampleRoute(t.start, t.segs, SAMPLE_STEP));
}

function minDistance(a: Point[], b: Point[]): number {
  let min = Infinity;
  for (const p of a) for (const q of b) min = Math.min(min, Math.hypot(p.x - q.x, p.y - q.y));
  return min;
}

/** Keep the `n` best per topology. */
function keepBest(all: Connection[], n: number): Connection[] {
  const groups = new Map<string, Connection[]>();
  for (const c of all) {
    const k = topologyKey(c.kind, c.ports);
    groups.set(k, [...(groups.get(k) ?? []), c]);
  }
  return [...groups.values()].flatMap((g) => g.sort((a, b) => score(a) - score(b)).slice(0, n));
}

/** The `n` best routes to each port. */
function bestPerPort(routes: Route[], n: number): Route[][] {
  const byPort = new Map<string, Route[]>();
  for (const r of routes) byPort.set(portKey(r.port), [...(byPort.get(portKey(r.port)) ?? []), r]);
  return [...byPort.values()].map((list) => list.sort((a, b) => score(a) - score(b)).slice(0, n));
}

const offsets = (rules: Rules) => Array.from({ length: 2 * rules.grid.maxOffset + 1 }, (_, i) => i - rules.grid.maxOffset);

/** Every plain track from a west port to another port. */
export function plainConnections(ctx: SearchContext): Connection[] {
  const all: Connection[] = [];
  for (const offset of offsets(ctx.rules)) {
    const start = startPose(ctx.rules, offset);
    for (const r of routesFrom(ctx, start, 0, ctx.rules.maxArcs, true)) {
      all.push({
        kind: 'track',
        family: 'track',
        ports: [{ edge: 3, offset }, r.port],
        tracks: [{ start, segs: r.segs, flex: shiftFlex(r, 0) }],
        pieces: r.pieces,
        error: r.error,
        minRadius: r.minRadius,
        printed: r.printed,
      });
    }
  }
  return all;
}

interface Branch {
  /** Track drawn from `start`: the junction's own route of this branch, then the continuation. */
  start: Pose;
  segs: Segment[];
  /** Continuations, grouped by port. */
  routes: Route[][];
}

/**
 * Combine one continuation per branch into connections: every branch on a different port (and not the start port),
 * the continuations kept apart from each other and from the lead-in.
 */
function combineBranches(
  ctx: SearchContext,
  kind: string,
  family: Family,
  startPort: Port,
  lead: Track,
  junctionPieces: Pieces,
  junctionRadius: number,
  branches: Branch[],
  /** Branches closer than this where they leave the junction may stay that close (minus 2 mm), but no closer. */
  separation: number,
): Connection[] {
  const out: Connection[] = [];
  const leadPoints = sampleRoute(lead.start, lead.segs, SAMPLE_STEP);
  const limit = Math.min(ctx.rules.clearance, separation) - 2;
  const choose = (i: number, picked: Route[]) => {
    if (i === branches.length) {
      const ports = [startPort, ...picked.map((r) => r.port)];
      if (new Set(ports.map(portKey)).size !== ports.length) return;
      const contPoints = picked.map((r) => sampleRoute(r.start, r.segs, SAMPLE_STEP));
      // The junction piece itself is Eishindo's; check what is added to it.
      for (let a = 0; a < picked.length; a++) {
        for (let b = a + 1; b < picked.length; b++) if (minDistance(contPoints[a], contPoints[b]) < limit) return;
        if (leadPoints.length > 1 && minDistance(contPoints[a], leadPoints.slice(0, -1)) < limit) return;
      }
      out.push({
        kind,
        family,
        ports,
        tracks: [lead, ...branches.map((b, j) => ({ start: b.start, segs: [...b.segs, ...picked[j].segs], flex: shiftFlex(picked[j], b.segs.length) }))],
        pieces: addPieces(junctionPieces, ...picked.map((r) => r.pieces)),
        error: Math.max(...picked.map((r) => r.error)),
        minRadius: Math.min(junctionRadius, ...picked.map((r) => r.minRadius)),
        printed: picked.reduce((n, r) => n + r.printed, 0),
      });
      return;
    }
    for (const list of branches[i].routes) for (const r of list) choose(i + 1, [...picked, r]);
  };
  choose(0, []);
  return out;
}

const VARIANTS_PER_TOPOLOGY = 3;
const ROUTES_PER_PORT = 2;
/** Straights before a turnout or crossing: at most as long as leaves room for the 90 mm turnout in the hex. */
const leads = (ctx: SearchContext) => ctx.runs.filter((r) => r.length <= ctx.rules.grid.acrossFlats - TURNOUT.length);
const leadTrack = (start: Pose, segs: Segment[]): Track => ({ start, segs });
const line = (length: number): Segment[] => (length ? [{ kind: 'line', length }] : []);

/** The 90 mm turnout, left and right hand, after any straight lead-in, with both routes continued to ports; every variant. */
export function turnoutConnections(ctx: SearchContext): Connection[] {
  const { rules } = ctx;
  const t = TURNOUT;
  const { radius, angle } = reverseCurve(t.length, t.shift);
  const all: Connection[] = [];
  for (const hand of ['L', 'R'] as const) {
    // Positive angles turn right; the left-hand turnout's diverging route turns left first, then back.
    const first = (hand === 'L' ? -1 : 1) * angle;
    for (const offset of offsets(rules)) {
      const start = startPose(rules, offset);
      for (const lead of leads(ctx)) {
        const p0 = advance(start, { kind: 'line', length: lead.length });
        const mainSegs: Segment[] = [{ kind: 'line', length: t.length }];
        const divSegs: Segment[] = [{ kind: 'arc', radius, angle: first }, { kind: 'arc', radius, angle: -first }];
        const main = mainSegs.reduce(advance, p0);
        const div = divSegs.reduce(advance, p0);
        const branches: Branch[] = [
          { start: p0, segs: mainSegs, routes: bestPerPort(routesFrom(ctx, main, 0, rules.maxBranchArcs, false), ROUTES_PER_PORT) },
          { start: p0, segs: divSegs, routes: bestPerPort(routesFrom(ctx, div, 0, rules.maxBranchArcs, false), ROUTES_PER_PORT) },
        ];
        all.push(
          ...combineBranches(ctx, `${t.name} ${hand}`, 'turnout', { edge: 3, offset }, leadTrack(start, line(lead.length)),
            addPieces(lead.pieces, { [`${t.code}${hand}`]: 1 }), radius, branches, Math.hypot(main.x - div.x, main.y - div.y)),
        );
      }
    }
  }
  return all;
}

/** A lead-in to a crossing: a straight run, then at most one stock curve, so the crossing can sit off the hex's axes. */
interface Lead {
  segs: Segment[];
  pieces: Pieces;
  /** Heading after the lead-in, whole degrees. */
  heading: number;
}

/** Straight lead-ins, and straight lead-ins followed by one stock curve of up to 30° either way. */
function crossingLeads(ctx: SearchContext): Lead[] {
  const straight = leads(ctx).map((r) => ({ segs: line(r.length), pieces: r.pieces, heading: 0 }));
  const curves = arcOptions(ctx.rules.maxPath).filter((a) => !a.sCurve && Math.abs(a.angle) <= 30 && Object.keys(a.pieces).length === 1 && Object.values(a.pieces)[0] === 1);
  return [
    ...straight,
    ...straight.flatMap((l) => curves.map((a) => ({ segs: [...l.segs, ...a.segs], pieces: addPieces(l.pieces, a.pieces), heading: a.angle }))),
  ];
}

/**
 * The 30° and 90° crossings, after any lead-in (which may end in a curve, to set the crossing at an angle to the hex),
 * with all four ends continued to ports; every variant.
 */
export function crossingConnections(ctx: SearchContext): Connection[] {
  const { rules } = ctx;
  const all: Connection[] = [];
  for (const x of CROSSINGS) {
    for (const offset of offsets(rules)) {
      const start = startPose(rules, offset);
      for (const lead of crossingLeads(ctx)) {
        const p0 = lead.segs.reduce(advance, start);
        const h = lead.heading;
        const leg: Segment = { kind: 'line', length: x.length };
        const main = advance(p0, leg);
        const half = x.length / 2;
        const centre = advance(p0, { kind: 'line', length: half });
        const a = h + x.angle;
        // The crossing track's ends: e1 ahead (heading a), e2 behind (heading back, a + 180).
        const e1: Pose = { x: centre.x + half * Math.cos(deg(a)), y: centre.y + half * Math.sin(deg(a)), heading: deg(a) };
        const e2: Pose = { x: centre.x - half * Math.cos(deg(a)), y: centre.y - half * Math.sin(deg(a)), heading: deg(a + 180) };
        const branches: Branch[] = [
          { start: p0, segs: [leg], routes: bestPerPort(routesFrom(ctx, main, h, rules.maxBranchArcs, false), ROUTES_PER_PORT) },
          { start: e2, segs: [], routes: bestPerPort(routesFrom(ctx, e2, a + 180, rules.maxBranchArcs, false), ROUTES_PER_PORT) },
          { start: { ...e2, heading: deg(a) }, segs: [leg], routes: bestPerPort(routesFrom(ctx, e1, a, rules.maxBranchArcs, false), ROUTES_PER_PORT) },
        ];
        const sep = Math.min(Math.hypot(main.x - e1.x, main.y - e1.y), Math.hypot(p0.x - e2.x, p0.y - e2.y));
        const leadRadius = Math.min(Infinity, ...lead.segs.map((s) => (s.kind === 'arc' ? s.radius : Infinity)));
        all.push(
          ...combineBranches(ctx, x.name, 'crossing', { edge: 3, offset }, leadTrack(start, lead.segs),
            addPieces(lead.pieces, { [x.code]: 1 }), leadRadius, branches, sep),
        );
      }
    }
  }
  return all;
}

/**
 * With `printedOnlyWhereNeeded`, the variants of a topology without printed curves, if it has any. Routes are checked
 * one by one, so a crossing whose gentler lead-in curve leaves its branches to printed curves can otherwise outscore the
 * all-stock version of the same crossing.
 */
function stockFirst(rules: Rules, all: Connection[]): Connection[] {
  if (!rules.printedOnlyWhereNeeded) return all;
  const stock = new Set(all.filter((c) => c.printed === 0).map((c) => topologyKey(c.kind, c.ports)));
  return all.filter((c) => c.printed === 0 || !stock.has(topologyKey(c.kind, c.ports)));
}

/** Every connection the search finds, by kind; `plainAll` keeps every plain variant, `plain` the best few per topology. */
export function allConnections(rules: Rules) {
  const ctx = makeContext(rules);
  const plainAll = stockFirst(rules, plainConnections(ctx));
  return {
    plain: keepBest(plainAll, VARIANTS_PER_TOPOLOGY),
    plainAll,
    turnouts: keepBest(stockFirst(rules, turnoutConnections(ctx)), VARIANTS_PER_TOPOLOGY),
    crossings: keepBest(stockFirst(rules, crossingConnections(ctx)), VARIANTS_PER_TOPOLOGY),
  };
}
