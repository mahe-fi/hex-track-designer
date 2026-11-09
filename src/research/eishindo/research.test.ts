import { beforeAll, describe, expect, it } from 'vitest';
import { portPose, type Port } from '../../geometry/ports';
import { topologyKey } from '../shared/tileKey';
import { combine, placements, type Tile } from './combine';
import { allConnections, type Connection } from './connections';
import { reverseCurve } from './lineup';
import { flexLength } from './report';
import { FLEX_WHERE_NEEDED_RULES, isFlex, makeContext, PRINTED_RULES, routesFrom, STOCK_RULES, type Rules } from './search';

// Reference figures from issue #67 and the TGauge.com catalog, not from the code: a 180 mm hex (apothem 90 mm), lanes
// 12.5 mm apart, three lanes.
const GRID = { acrossFlats: 180, laneSpacing: 12.5, maxOffset: 1, snapTolerance: 2 };
const fromWest = (offset: number) => ({ ...portPose(GRID, { edge: 3, offset }), heading: 0 });

/** Routes from W at `offset` to `port`, under `rules`. */
function routesTo(rules: Rules, offset: number, port: Port) {
  const ctx = makeContext(rules);
  return routesFrom(ctx, fromWest(offset), 0, rules.maxArcs, true).filter((r) => r.port.edge === port.edge && r.port.offset === port.offset);
}

describe('pieces, Eishindo T gauge', () => {
  it('builds lengths from the fewest Eishindo straights', () => {
    const ctx = makeContext(STOCK_RULES);
    const run = (l: number) => ctx.runs.find((r) => Math.abs(r.length - l) < 1e-9)?.pieces;
    expect(run(180)).toEqual({ S120: 1, S60: 1 });
    expect(run(90)).toEqual({ S60: 1, S30: 1 });
    expect(run(150)).toEqual({ S120: 1, S30: 1 });
    expect(run(45)).toBeUndefined();
  });

  it('takes the S-curve and the turnout as two arcs of R165.1 and 15.8°, 90 mm long and 12.5 mm over', () => {
    // By hand: each arc moves the track 45 mm along and 6.25 mm over, and its chord points half its angle off the start
    // heading: θ / 2 = atan(6.25 / 45) = 7.907°, θ = 15.814°; R = 45 / sin 15.814° = 45 / 0.27254 = 165.12 mm.
    // Check: 2 · 165.12 · (1 − cos 15.814°) = 2 · 165.12 · 0.037855 = 12.50 mm over.
    const { radius, angle } = reverseCurve(90, 12.5);
    expect(angle).toBeCloseTo(15.814, 3);
    expect(radius).toBeCloseTo(165.12, 1);
  });
});

describe('route search, Eishindo T gauge, stock track, 180 mm hex', () => {
  const to = (offset: number, port: Port) => routesTo(STOCK_RULES, offset, port);

  it('lays the straight from S120 + S60, exactly', () => {
    const r = to(0, { edge: 0, offset: 0 });
    expect(r.map((x) => x.pieces)).toContainEqual({ S120: 1, S60: 1 });
    expect(Math.min(...r.map((x) => x.error))).toBeCloseTo(0, 6);
  });

  it('lays the 60° curve from 2 × R157.5-30, its end 1.62 mm off', () => {
    // By hand: R157.5 · tan 30° = 90.933 mm, 0.933 mm more than the apothem. Laid from the W port, the arc starts
    // 0.933 mm too far in and ends 0.933 mm past the port: (u0 + uk) · 0.933, where u0 and uk are 60° apart, so
    // 0.933 · 2 · cos 30° = 1.616 mm. Centred on the tile, each end is 0.93 mm past its edge, along the track.
    const r = to(0, { edge: 5, offset: 0 }).find((x) => x.pieces['R157.5-30'] === 2);
    expect(r?.pieces).toEqual({ 'R157.5-30': 2 });
    expect(r?.error).toBeCloseTo(1.616, 2);
  });

  it('lays the inner lane from 2 × R145-30, as far off as lane 0', () => {
    // Turning left (to NE), W+1 is the inner lane and leaves on NE−1. Its track lines meet 90 − 12.5 / √3 = 82.783 mm
    // from the ports; R145 · tan 30° = 83.716 mm, again 0.933 mm too long at each end: 1.616 mm.
    const r = to(1, { edge: 5, offset: -1 }).find((x) => x.pieces['R145-30'] === 2);
    expect(r?.pieces).toEqual({ 'R145-30': 2 });
    expect(r?.error).toBeCloseTo(1.616, 2);
  });

  it('has no stock curve of R170 for the outer lane', () => {
    // W−1 turning to NE is the outer lane: a concentric curve would be 2 × R170-30, which Eishindo doesn't make.
    for (const r of to(-1, { edge: 5, offset: 1 })) expect(r.pieces).not.toHaveProperty('R170-30');
  });

  it('changes lane with the S-curve + S60 + S30, exactly', () => {
    // 90 + 60 + 30 = 180 mm along, 12.5 mm over. W0 to E−1 is the lane to the north, on the left: SC90L.
    const r = to(0, { edge: 0, offset: -1 }).find((x) => x.pieces.SC90L === 1);
    expect(r?.pieces).toEqual({ SC90L: 1, S60: 1, S30: 1 });
    expect(r?.error).toBeCloseTo(0, 6);
  });

  it('moves two lanes over with two S-curves, exactly', () => {
    // 2 × 90 = 180 mm along, 2 × 12.5 = 25 mm over: W−1 to E−1 (on W, −1 is south; E−1 is north).
    const r = to(-1, { edge: 0, offset: -1 });
    expect(r.map((x) => x.pieces)).toContainEqual({ SC90L: 2 });
  });

  it('keeps every route within 2 mm of its port', () => {
    const ctx = makeContext(STOCK_RULES);
    for (let offset = -1; offset <= 1; offset++) {
      for (const r of routesFrom(ctx, fromWest(offset), 0, STOCK_RULES.maxArcs, true)) {
        expect(r.error).toBeLessThanOrEqual(2);
        expect(r.printed).toBe(0);
      }
    }
  });
});

describe('route search, Eishindo T gauge, printed curves, 180 mm hex', () => {
  const to = (offset: number, port: Port) => routesTo(PRINTED_RULES, offset, port);

  it('lays all three lanes of a 60° curve as exact pure arcs: R143.4, R155.9 and R168.4', () => {
    // R = 90 · √3 = 155.88 mm on lane 0, ± 12.5 mm on the inner and outer lanes.
    expect(to(0, { edge: 5, offset: 0 }).map((r) => r.pieces)).toContainEqual({ 'F(R155.9-60)': 1 });
    expect(to(1, { edge: 5, offset: -1 }).map((r) => r.pieces)).toContainEqual({ 'F(R143.4-60)': 1 });
    expect(to(-1, { edge: 5, offset: 1 }).map((r) => r.pieces)).toContainEqual({ 'F(R168.4-60)': 1 });
  });

  it('measures the flex track a printed curve takes, within one 200 mm piece', () => {
    // 155.9 · π / 3 = 163.26 mm; the outer lane, 168.4 · π / 3 = 176.35 mm.
    expect(flexLength('F(R155.9-60)')).toBeCloseTo(163.26, 2);
    expect(flexLength('F(R168.4-60)')).toBeCloseTo(176.35, 2);
    const ctx = makeContext(PRINTED_RULES);
    for (let offset = -1; offset <= 1; offset++) {
      for (const r of routesFrom(ctx, fromWest(offset), 0, PRINTED_RULES.maxArcs, true)) {
        for (const code of Object.keys(r.pieces).filter(isFlex)) expect(flexLength(code)).toBeLessThanOrEqual(200);
      }
    }
  });
});

describe('full search, Eishindo T gauge, stock track, 180 mm hex', () => {
  let conns: ReturnType<typeof allConnections>;
  let tiles: Tile[];
  beforeAll(() => {
    conns = allConnections(STOCK_RULES);
    tiles = combine(placements([...conns.plain, ...conns.turnouts, ...conns.crossings]), STOCK_RULES, 6);
  }, 60_000);
  const find = (list: Connection[], key: string) => list.find((c) => topologyKey(c.kind, c.ports) === key);

  it('builds the turnout to the next lane from the turnout + S60 + S30, exactly', () => {
    // A left turnout from W0 diverges north, to the lane that leaves on E−1; both routes are 90 mm, plus 90 mm of straights.
    const t = find(conns.turnouts, 'turnout L|0:-1,0:0,3:0');
    expect(t?.pieces).toEqual({ T90L: 1, S60: 1, S30: 1 });
    expect(t?.error).toBeCloseTo(0, 6);
  });

  it('finds no turnout branch that reaches a 60° edge', () => {
    // The diverging route ends parallel at the hex centre, 90 mm in, too close to any 60° edge for a curve.
    for (const t of conns.turnouts) for (const p of t.ports) expect([0, 3]).toContain(p.edge);
  });

  it('swaps the outer lanes on the 30° crossing, with R120-15 curves, 1.3 mm off', () => {
    // By hand, per track: 30 + R120-15 + a 60 mm leg at 15° + R120-15 + 30. Over: 2 · 120 · (1 − cos 15°) + 60 · sin 15°
    // = 8.178 + 15.529 = 23.707 mm, 1.293 short of the 25 mm between the outer lanes. Along: 30 + 2 · 120 · sin 15° +
    // 60 · cos 15° + 30 = 30 + 62.117 + 57.956 + 30 = 180.07 mm. The end misses by √(1.293² + 0.07²) = 1.295 mm.
    const swap = find(conns.crossings, '30° crossing|0:-1,0:1,3:-1,3:1');
    expect(swap?.pieces).toMatchObject({ X30: 1, 'R120-15': 4 });
    expect(swap?.error).toBeCloseTo(1.295, 1);
  });

  it('crosses tracks on two hex axes with the 30° and the 90° crossing, both as far off as the lane swap', () => {
    // Each leg bent 15° towards the other (30°) or away from it (90°), outer lane to outer lane (issue #67).
    const x30 = conns.crossings.filter((c) => c.pieces.X30 && c.ports.some((p) => p.edge !== 0 && p.edge !== 3));
    const x90 = conns.crossings.filter((c) => c.pieces.X90);
    expect(x30.length).toBeGreaterThan(0);
    expect(x90.length).toBeGreaterThan(0);
    for (const c of [...x30, ...x90]) {
      expect(c.pieces['R120-15']).toBe(4);
      expect(c.error).toBeCloseTo(1.295, 1);
    }
  });

  it('pairs every chiral tile with its mirror image, within 2 mm and with no curve below R120', () => {
    const keys = new Set(tiles.map((t) => t.key));
    for (const t of tiles) {
      expect(keys.has(t.mirrorKey)).toBe(true);
      expect(t.error).toBeLessThanOrEqual(2);
      expect(t.minRadius).toBeGreaterThanOrEqual(120);
      expect(t.printed).toBe(0);
    }
  });

  it('uses only offsets −1 to +1', () => {
    for (const c of [...conns.plain, ...conns.turnouts, ...conns.crossings]) for (const p of c.ports) expect(Math.abs(p.offset)).toBeLessThanOrEqual(1);
  });
});

describe('printed curves where stock track fails, Eishindo T gauge, 180 mm hex', () => {
  it('keeps the stock curves and adds a printed one only where no stock route reaches', () => {
    const lane0 = routesTo(FLEX_WHERE_NEEDED_RULES, 0, { edge: 5, offset: 0 });
    expect(lane0.every((r) => r.printed === 0)).toBe(true);
    expect(lane0.map((r) => r.pieces)).toContainEqual({ 'R157.5-30': 2 });
  });

  it('keeps every stock tile, still with no printed curve', () => {
    const stock = allConnections(STOCK_RULES);
    const stockTiles = combine(placements([...stock.plain, ...stock.turnouts, ...stock.crossings]), STOCK_RULES, 6);
    const flex = allConnections(FLEX_WHERE_NEEDED_RULES);
    const byKey = new Map(combine(placements([...flex.plain, ...flex.turnouts, ...flex.crossings]), FLEX_WHERE_NEEDED_RULES, 6).map((t) => [t.key, t]));
    for (const t of stockTiles) expect(byKey.get(t.key)?.printed).toBe(0);
  }, 60_000);
});
