/**
 * Milestone 1.4, step 1 (continued): connections. A connection is one piece of trackwork inside a tile, normalised to
 * start at the west edge (edge 3): a plain route, or a route through one turnout, wye, crossing or crossover with
 * every branch continued on to a port.
 */
import { advance, deg, type Point, type Pose, type Segment } from '../../geometry/pose';
import { portKey, portPose, type Port } from '../../geometry/ports';
import { KATO_N_GRID } from '../../systems/katoN';

const MAX_OFFSET = KATO_N_GRID.maxOffset;
import { sampleRoute } from '../../geometry/track';
import { CROSSINGS, CROSSOVER, TURNOUTS, WYE } from './lineup';
import {
  addPieces,
  makeContext,
  pieceCount,
  routesFrom,
  SAMPLE_STEP,
  type Pieces,
  type Route,
  type Rules,
  type SearchContext,
} from './search';

export interface Track {
  start: Pose;
  segs: Segment[];
}

export type Family = 'track' | 'turnout' | 'wye' | 'crossing' | 'crossover';

export interface Connection {
  /** e.g. 'track', 'compact turnout L', '#4 turnout R', 'wye', 'X15L', 'crossover L'. */
  kind: string;
  family: Family;
  ports: Port[];
  tracks: Track[];
  pieces: Pieces;
  /** Worst distance (mm) between a track end and its port. */
  error: number;
  minRadius: number;
  /** Tightest curve added around the junction (excluding the turnout's own diverging curve); = minRadius for plain track. */
  curveRadius: number;
  expansion: boolean;
}

/** Lower is better: plain pieces, large radii, few pieces, small misfit. */
export function score(c: Pick<Connection, 'expansion' | 'minRadius' | 'pieces' | 'error'>): number {
  return (c.expansion ? 1e6 : 0) + (isFinite(c.minRadius) ? 1e5 / c.minRadius : 0) + pieceCount(c.pieces) * 10 + c.error * 5;
}

export function topologyKey(kind: string, ports: Port[]): string {
  return `${kind}|${ports.map(portKey).sort().join(',')}`;
}

function startPose(offset: number): Pose {
  const p = portPose(KATO_N_GRID, { edge: 3, offset });
  return { ...p, heading: 0 };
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
function bestPerPort(routes: Route[], n: number): Map<string, Route[]> {
  const byPort = new Map<string, Route[]>();
  for (const r of routes) {
    const k = portKey(r.port);
    byPort.set(k, [...(byPort.get(k) ?? []), r]);
  }
  for (const [k, list] of byPort) byPort.set(k, list.sort((a, b) => score(a) - score(b)).slice(0, n));
  return byPort;
}

const OFFSETS = Array.from({ length: 2 * MAX_OFFSET + 1 }, (_, i) => i - MAX_OFFSET);

export function plainConnections(ctx: SearchContext): Connection[] {
  const all: Connection[] = [];
  for (const offset of OFFSETS) {
    const start = startPose(offset);
    for (const r of routesFrom(ctx, start, 0, ctx.rules.maxArcs, true)) {
      all.push({
        kind: 'track',
        family: 'track',
        ports: [{ edge: 3, offset }, r.port],
        tracks: [{ start, segs: r.segs }],
        pieces: r.pieces,
        error: r.error,
        minRadius: r.minRadius,
        curveRadius: r.minRadius,
        expansion: r.expansion,
      });
    }
  }
  return all;
}

/** Lead-in runs from the start port to a junction: none, or any buildable length up to `max`. */
const leads = (ctx: SearchContext, max: number) => ctx.runs.filter((r) => r.length <= max);

interface Branch {
  /** Track drawn from `start` (the junction's own piece of this branch, if any, plus the continuation). */
  start: Pose;
  segs: Segment[];
  routes: Map<string, Route[]>;
}

/**
 * Combine one continuation per branch into connections: every branch on a different port (and not the start port),
 * branches kept apart after the junction.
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
  const choose = (i: number, picked: Route[]) => {
    if (i === branches.length) {
      const ports = [startPort, ...picked.map((r) => r.port)];
      if (new Set(ports.map(portKey)).size !== ports.length) return;
      const tracks: Track[] = branches.map((b, j) => ({ start: b.start, segs: [...b.segs, ...picked[j].segs] }));
      const contPoints = picked.map((r) => sampleRoute(r.start, r.segs, SAMPLE_STEP));
      const leadPoints = sampleRoute(lead.start, lead.segs, SAMPLE_STEP);
      const limit = Math.min(ctx.rules.clearance, separation) - 2;
      // The junction piece itself is KATO's; check what we add: continuations against each other and the lead-in.
      for (let a = 0; a < picked.length; a++) {
        for (let b = a + 1; b < picked.length; b++) if (minDistance(contPoints[a], contPoints[b]) < limit) return;
        if (leadPoints.length > 1 && minDistance(contPoints[a], leadPoints.slice(0, -1)) < limit) return;
      }
      out.push({
        kind,
        family,
        ports,
        tracks: [lead, ...tracks],
        pieces: addPieces(junctionPieces, ...picked.map((r) => r.pieces)),
        error: Math.max(...picked.map((r) => r.error)),
        minRadius: Math.min(junctionRadius, ...picked.map((r) => r.minRadius)),
        curveRadius: Math.min(...picked.map((r) => r.minRadius)),
        expansion: picked.some((r) => r.expansion),
      });
      return;
    }
    for (const list of branches[i].routes.values()) for (const r of list) choose(i + 1, [...picked, r]);
  };
  choose(0, []);
  return out;
}

const VARIANTS_PER_TOPOLOGY = 3;
const ROUTES_PER_PORT = 2;
const MAX_LEAD = 130;

export function turnoutConnections(rules: Rules, ctx: SearchContext): Connection[] {
  const all: Connection[] = [];
  for (const t of TURNOUTS) {
    const tctx = t.includes ? makeContext(rules, t.includes) : ctx;
    for (const hand of ['L', 'R'] as const) {
      const sign = hand === 'L' ? -1 : 1;
      for (const offset of OFFSETS) {
        const start = startPose(offset);
        for (const lead of leads(tctx, MAX_LEAD)) {
          const p0 = advance(start, { kind: 'line', length: lead.length });
          const main = advance(p0, { kind: 'line', length: t.straight });
          const div = advance(p0, { kind: 'arc', radius: t.radius, angle: sign * t.angle });
          const branches: Branch[] = [
            { start: p0, segs: [{ kind: 'line', length: t.straight }], routes: bestPerPort(routesFrom(tctx, main, 0, rules.maxBranchArcs, false), ROUTES_PER_PORT) },
            { start: p0, segs: [{ kind: 'arc', radius: t.radius, angle: sign * t.angle }], routes: bestPerPort(routesFrom(tctx, div, sign * t.angle, rules.maxBranchArcs, false), ROUTES_PER_PORT) },
          ];
          const leadTrack: Track = { start, segs: lead.length ? [{ kind: 'line', length: lead.length }] : [] };
          all.push(
            ...combineBranches(tctx, `${t.name} ${hand}`, 'turnout', { edge: 3, offset }, leadTrack,
              addPieces(lead.pieces, { [`${t.code}${hand}`]: 1 }), t.radius, branches, Math.hypot(main.x - div.x, main.y - div.y)),
          );
        }
      }
    }
  }
  return keepBest(all, VARIANTS_PER_TOPOLOGY);
}

export function wyeConnections(rules: Rules, ctx: SearchContext): Connection[] {
  const all: Connection[] = [];
  for (const offset of OFFSETS) {
    const start = startPose(offset);
    for (const lead of leads(ctx, MAX_LEAD)) {
      const p0 = advance(start, { kind: 'line', length: lead.length });
      const legs = [-1, 1].map((sign) => {
        const seg: Segment = { kind: 'arc', radius: WYE.radius, angle: sign * WYE.angle };
        const end = advance(p0, seg);
        return { end, branch: { start: p0, segs: [seg], routes: bestPerPort(routesFrom(ctx, end, sign * WYE.angle, rules.maxBranchArcs, false), ROUTES_PER_PORT) } };
      });
      const leadTrack: Track = { start, segs: lead.length ? [{ kind: 'line', length: lead.length }] : [] };
      all.push(
        ...combineBranches(ctx, 'wye', 'wye', { edge: 3, offset }, leadTrack, addPieces(lead.pieces, { [WYE.code]: 1 }), WYE.radius,
          legs.map((l) => l.branch), Math.hypot(legs[0].end.x - legs[1].end.x, legs[0].end.y - legs[1].end.y)),
      );
    }
  }
  return keepBest(all, VARIANTS_PER_TOPOLOGY);
}

export function crossingConnections(rules: Rules, ctx: SearchContext): Connection[] {
  const all: Connection[] = [];
  for (const x of CROSSINGS) {
    for (const offset of OFFSETS) {
      const start = startPose(offset);
      for (const lead of leads(ctx, MAX_LEAD)) {
        const p0 = advance(start, { kind: 'line', length: lead.length });
        const main = advance(p0, { kind: 'line', length: x.length });
        const centre = advance(p0, { kind: 'line', length: x.length / 2 });
        const half = x.length / 2;
        const a = x.angle;
        const e1: Pose = { x: centre.x + half * Math.cos(deg(a)), y: centre.y + half * Math.sin(deg(a)), heading: deg(a) };
        const e2: Pose = { x: centre.x - half * Math.cos(deg(a)), y: centre.y - half * Math.sin(deg(a)), heading: deg(a + 180) };
        const branches: Branch[] = [
          { start: p0, segs: [{ kind: 'line', length: x.length }], routes: bestPerPort(routesFrom(ctx, main, 0, rules.maxBranchArcs, false), ROUTES_PER_PORT) },
          { start: e2, segs: [], routes: bestPerPort(routesFrom(ctx, { ...e2 }, a + 180, rules.maxBranchArcs, false), ROUTES_PER_PORT) },
          { start: { ...e2, heading: deg(a) }, segs: [{ kind: 'line', length: x.length }], routes: bestPerPort(routesFrom(ctx, e1, a, rules.maxBranchArcs, false), ROUTES_PER_PORT) },
        ];
        const leadTrack: Track = { start, segs: lead.length ? [{ kind: 'line', length: lead.length }] : [] };
        const sep = Math.min(Math.hypot(main.x - e1.x, main.y - e1.y), Math.hypot(p0.x - e2.x, p0.y - e2.y));
        all.push(
          ...combineBranches(ctx, x.code, 'crossing', { edge: 3, offset }, leadTrack, addPieces(lead.pieces, { [x.code]: 1 }), Infinity, branches, sep),
        );
      }
    }
  }
  return keepBest(all, VARIANTS_PER_TOPOLOGY);
}

/** SX248 single crossovers: a fixed 248 mm double-track piece, so no search is needed. */
export function crossoverConnections(): Connection[] {
  const out: Connection[] = [];
  for (const offset of OFFSETS.filter((o) => o + 1 <= MAX_OFFSET)) {
    const south = startPose(offset);
    const north = startPose(offset + 1);
    for (const hand of ['L', 'R'] as const) {
      // L: the crossover rises to the left (north) going east; R: it falls to the right.
      const [from, to] = hand === 'L' ? [south, north] : [north, south];
      const a: Point = { x: -62, y: from.y };
      const b: Point = { x: 62, y: to.y };
      const diag: Track = {
        start: { ...a, heading: Math.atan2(b.y - a.y, b.x - a.x) },
        segs: [{ kind: 'line', length: Math.hypot(b.x - a.x, b.y - a.y) }],
      };
      out.push({
        kind: `crossover ${hand}`,
        family: 'crossover',
        ports: [{ edge: 3, offset }, { edge: 0, offset: -offset }, { edge: 3, offset: offset + 1 }, { edge: 0, offset: -(offset + 1) }],
        tracks: [{ start: south, segs: [{ kind: 'line', length: CROSSOVER.length }] }, { start: north, segs: [{ kind: 'line', length: CROSSOVER.length }] }, diag],
        pieces: { [`${CROSSOVER.code}${hand}`]: 1 },
        error: 0,
        minRadius: Infinity,
        curveRadius: Infinity,
        expansion: false,
      });
    }
  }
  return out;
}

export function allConnections(rules: Rules) {
  const ctx = makeContext(rules);
  return {
    plain: keepBest(plainConnections(ctx), VARIANTS_PER_TOPOLOGY),
    plainAll: plainConnections(ctx),
    turnouts: turnoutConnections(rules, ctx),
    wyes: wyeConnections(rules, ctx),
    crossings: crossingConnections(rules, ctx),
    crossovers: crossoverConnections(),
  };
}
