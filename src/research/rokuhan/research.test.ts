import { beforeAll, describe, expect, it } from 'vitest';
import { portPose, type Port } from '../../geometry/ports';
import { topologyKey } from '../shared/tileKey';
import { combine, placements, type Tile } from './combine';
import { allConnections, type Connection } from './connections';
import { connectionFeature, flexLength, mainFeature, trackBand, trackType } from './report';
import {
  isFlex,
  makeContext,
  OPTION_A_FLEX_THREE_LANE_RULES,
  OPTION_A_RULES,
  OPTION_A_THREE_LANE_RULES,
  OPTION_B_RULES,
  OPTION_B_THREE_LANE_RULES,
  routesFrom,
} from './search';

// Reference figures for option B, from docs/rokuhan-z-scale.md §4 and the Rokuhan lineup, not from the code:
// a 220 mm hex, lanes 25 mm apart, five lanes.
const GRID = { acrossFlats: 220, laneSpacing: 25, maxOffset: 2, snapTolerance: 1 };
const fromWest = (offset: number) => ({ ...portPose(GRID, { edge: 3, offset }), heading: 0 });

describe('straight runs, Rokuhan Z', () => {
  const ctx = makeContext(OPTION_B_RULES);
  const run = (l: number) => ctx.runs.find((r) => Math.abs(r.length - l) < 1e-9)?.pieces;

  it('builds lengths from the fewest Rokuhan straights, to 0.1 mm', () => {
    expect(run(220)).toEqual({ S220: 1 });
    expect(run(165)).toEqual({ S110: 1, S55: 1 });
    expect(run(80)).toEqual({ S55: 1, S25: 1 });
    expect(run(137.8)).toEqual({ 'S112.8': 1, S25: 1 });
    expect(run(30)).toBeUndefined();
  });
});

describe('route search, Rokuhan Z, option B, 220 mm hex', () => {
  const ctx = makeContext(OPTION_B_RULES);
  const routes = (offset: number) => routesFrom(ctx, fromWest(offset), 0, OPTION_B_RULES.maxArcs, true);
  const to = (offset: number, port: Port) => routes(offset).filter((r) => r.port.edge === port.edge && r.port.offset === port.offset);

  it('lays the 60° curve as a printed pure arc of R = 110 · √3 = 190.53 mm', () => {
    const best = to(0, { edge: 5, offset: 0 }).filter((r) => r.printed);
    expect(best.map((r) => r.pieces)).toContainEqual({ 'F(R190.5-60)': 1 });
    // Rounded to R190.5: the tangent is 190.5 · tan 30° = 109.985 mm, 0.015 mm short on each side.
    for (const r of best.filter((x) => x.pieces['F(R190.5-60)'])) expect(r.error).toBeLessThan(0.05);
  });

  it('lays concentric curves 25 mm apart: R165.5 inside, R215.5 and R240.5 outside, and nothing below R145', () => {
    // Turning left (to NE), the inside lanes are the north ones, W+1 and W+2; each keeps its lane, so it leaves on NE −offset.
    expect(to(1, { edge: 5, offset: -1 }).map((r) => r.pieces)).toContainEqual({ 'F(R165.5-60)': 1 });
    expect(to(-1, { edge: 5, offset: 1 }).map((r) => r.pieces)).toContainEqual({ 'F(R215.5-60)': 1 });
    expect(to(-2, { edge: 5, offset: 2 }).map((r) => r.pieces)).toContainEqual({ 'F(R240.5-60)': 1 });
    // R140.5 on W+2 is below R145.
    expect(to(2, { edge: 5, offset: -2 })).toEqual([]);
  });

  it('changes lane in a 60° curve with a flex straight before the arc', () => {
    // By hand: NE+1 lies at 110 · (cos −60°, sin −60°) + 25 · (cos 30°, sin 30°) = (76.65, −82.76), heading −60°. Its
    // track line meets the W0 track line (y = 0) 95.56 mm back from the port, at x = 28.87, i.e. 138.87 mm from W0.
    // The arc takes the shorter side: R = 95.56 / tan 30° = 165.5 mm, and 138.87 − 95.56 = 43.3 mm of flex straight.
    expect(to(0, { edge: 5, offset: 1 }).map((r) => r.pieces)).toContainEqual({ 'F(S43.3+R165.5-60)': 1 });
  });

  it('makes the S-curve from 2 × R490-13, 0.47 mm off', () => {
    // By hand, with sin 13° = 0.22495 and cos 13° = 0.97437: 2 · 490 · sin 13° = 220.452 mm long and
    // 2 · 490 · (1 − cos 13°) = 25.117 mm over, so the end misses by √(0.452² + 0.117²) = 0.467 mm.
    const s = to(0, { edge: 0, offset: -1 }).find((r) => r.pieces['R490-13'] === 2);
    expect(s?.pieces).toEqual({ 'R490-13': 2 });
    expect(s?.error).toBeCloseTo(0.467, 2);
  });

  it("can't make the 60° curve from stock R195, which misses its port by 4.5 mm", () => {
    for (const r of to(0, { edge: 5, offset: 0 })) expect(r.pieces).not.toHaveProperty('R195-30');
  });

  it('keeps every route within 1 mm of its port and every printed curve within one R016', () => {
    for (let offset = -2; offset <= 2; offset++) {
      for (const r of routes(offset)) {
        expect(r.error).toBeLessThanOrEqual(1);
        for (const code of Object.keys(r.pieces).filter(isFlex)) expect(flexLength(code)).toBeLessThanOrEqual(330);
      }
    }
  });
});

describe('report wording, Rokuhan Z', () => {
  it('measures the flex track a printed curve takes', () => {
    // 190.5 · π / 3 = 199.49 mm; 43.3 + 165.5 · π / 3 = 43.3 + 173.31 = 216.61 mm.
    expect(flexLength('F(R190.5-60)')).toBeCloseTo(199.49, 2);
    expect(flexLength('F(S43.3+R165.5-60)')).toBeCloseTo(216.61, 2);
    expect(flexLength('F(R165.5-60+S43.3)')).toBeCloseTo(216.61, 2);
  });

  it('names tracks by their ports', () => {
    expect(trackType([{ edge: 3, offset: 0 }, { edge: 0, offset: 0 }])).toBe('straight');
    expect(trackType([{ edge: 3, offset: 1 }, { edge: 0, offset: -1 }])).toBe('straight');
    expect(trackType([{ edge: 3, offset: 0 }, { edge: 0, offset: -1 }])).toBe('S-curve, 1 lane');
    expect(trackType([{ edge: 3, offset: 1 }, { edge: 5, offset: -1 }])).toBe('60° curve');
    expect(trackType([{ edge: 3, offset: 0 }, { edge: 5, offset: 1 }])).toBe('60° curve, 1 lane over');
  });
});

describe('tile grouping by main feature, Rokuhan Z', () => {
  const W0 = { edge: 3, offset: 0 } as const;
  const track = (...ports: Port[]) => ({ kind: 'track', family: 'track' as const, ports });
  const straight = track(W0, { edge: 0, offset: 0 });
  const curve = track(W0, { edge: 5, offset: 0 });
  const sTrack = track(W0, { edge: 0, offset: -1 });
  const laneChangeCurve = track(W0, { edge: 5, offset: 1 });
  const turnout = { kind: 'turnout L', family: 'turnout' as const, ports: [W0, { edge: 0, offset: 0 }, { edge: 0, offset: -1 }] as Port[] };
  const crossover = { kind: 'double crossover', family: 'crossover' as const, ports: [W0, { edge: 0, offset: 0 }] as Port[] };
  const crossing = { kind: '90° crossing', family: 'crossing' as const, ports: [W0, { edge: 0, offset: 0 }] as Port[] };

  it('names what each connection does', () => {
    expect(connectionFeature(straight)).toBe('straight');
    expect(connectionFeature(curve)).toBe('curve');
    expect(connectionFeature(sTrack)).toBe('lane change');
    expect(connectionFeature(laneChangeCurve)).toBe('lane change');
    expect(connectionFeature(turnout)).toBe('turnout');
    expect(connectionFeature(crossover)).toBe('crossing');
    expect(connectionFeature(crossing)).toBe('crossing');
  });

  it('files a mixed tile under its strongest feature: crossing > turnout > lane change > curve > straight', () => {
    expect(mainFeature([straight, straight])).toBe('straight');
    expect(mainFeature([straight, curve])).toBe('curve');
    expect(mainFeature([curve, laneChangeCurve])).toBe('lane change');
    expect(mainFeature([sTrack, turnout])).toBe('turnout');
    expect(mainFeature([turnout, crossing])).toBe('crossing');
  });

  it('bands tiles by track count: 1, 2, 3 or more', () => {
    expect([1, 2, 3, 4, 6].map(trackBand)).toEqual(['1 track', '2 tracks', '3+ tracks', '3+ tracks', '3+ tracks']);
  });
});

describe('full search, Rokuhan Z, option B, 220 mm hex', () => {
  let conns: ReturnType<typeof allConnections>;
  let tiles: Tile[];
  beforeAll(() => {
    conns = allConnections(OPTION_B_RULES);
    tiles = combine(placements([...conns.plain, ...conns.turnouts, ...conns.crossings, ...conns.crossovers]), OPTION_B_RULES, 6);
  }, 60_000);
  const find = (list: Connection[], key: string) => list.find((c) => topologyKey(c.kind, c.ports) === key);

  it('builds the turnout to the next lane from turnout + R490-13, with S110 on the straight route', () => {
    // On W, +1 is north; a left turnout from W0 diverges north, to the lane that leaves on E −1.
    // Its diverging route is the S-curve's two R490-13 arcs, so it misses by the same 0.467 mm.
    const t = find(conns.turnouts, 'turnout L|0:-1,0:0,3:0');
    expect(t?.pieces).toEqual({ 'EP490-13L': 1, S110: 1, 'R490-13': 1 });
    expect(t?.error).toBeCloseTo(0.467, 2);
  });

  it('finds no turnout branch that reaches a 60° edge, and no crossing that fits', () => {
    for (const t of conns.turnouts) for (const p of t.ports) expect([0, 3]).toContain(p.edge);
    expect(conns.crossings).toEqual([]);
  });

  it('fits the 220 mm double crossover on each pair of neighbouring lanes', () => {
    expect(conns.crossovers.map((c) => c.ports[0].offset)).toEqual([-2, -1, 0, 1]);
    for (const c of conns.crossovers) expect(c.pieces).toEqual({ DX220: 1 });
  });

  it('pairs every chiral tile with its mirror image', () => {
    const keys = new Set(tiles.map((t) => t.key));
    for (const t of tiles) expect(keys.has(t.mirrorKey)).toBe(true);
  });

  it('keeps every tile within 1 mm and its curves at R145 or more', () => {
    for (const t of tiles) {
      expect(t.error).toBeLessThanOrEqual(1);
      expect(t.minRadius).toBeGreaterThanOrEqual(145);
    }
  });

  it('builds the double and triple curves of option B: R165.5 / R190.5 / R215.5 in one tile', () => {
    const triple = tiles.find(
      (t) => t.placements.length === 3 && ['F(R165.5-60)', 'F(R190.5-60)', 'F(R215.5-60)'].every((code) => t.pieces[code] === 1),
    );
    expect(triple).toBeDefined();
  });
});

describe('three lanes, Rokuhan Z, option B', () => {
  it('uses only offsets −1 to +1', () => {
    const c = allConnections(OPTION_B_THREE_LANE_RULES);
    for (const conn of [...c.plain, ...c.turnouts, ...c.crossovers]) for (const p of conn.ports) expect(Math.abs(p.offset)).toBeLessThanOrEqual(1);
  });
});

// Reference figures for option A, from docs/rokuhan-z-scale.md §3: a 275 mm hex (apothem 137.5 mm), stock track only.
const GRID_A = { acrossFlats: 275, laneSpacing: 25, maxOffset: 2, snapTolerance: 1 };
const fromWestA = (offset: number) => ({ ...portPose(GRID_A, { edge: 3, offset }), heading: 0 });

describe('route search, Rokuhan Z, option A, 275 mm hex', () => {
  const ctx = makeContext(OPTION_A_RULES);
  const routes = (offset: number) => routesFrom(ctx, fromWestA(offset), 0, OPTION_A_RULES.maxArcs, true);
  const to = (offset: number, port: Port) => routes(offset).filter((r) => r.port.edge === port.edge && r.port.offset === port.offset);

  it('lays the straight from S220 + S55, exactly', () => {
    const r = to(0, { edge: 0, offset: 0 });
    expect(r.map((x) => x.pieces)).toEqual([{ S220: 1, S55: 1 }]);
    expect(r[0].error).toBeCloseTo(0, 6);
  });

  it('lays the 60° curve as S25 + 2 × R195-30 + S25, 0.14 mm off', () => {
    // By hand: R195 · tan 30° = 112.583 mm, so each straight should be 137.5 − 112.583 = 24.917 mm; S25 is 0.083 mm
    // too long at both ends. The end moves 0.083 along 0° and 0.083 along −60°: (0.124, −0.072), 0.144 mm.
    const r = to(0, { edge: 5, offset: 0 });
    expect(r.map((x) => x.pieces)).toEqual([{ S25: 2, 'R195-30': 2 }]);
    expect(r[0].error).toBeCloseTo(0.144, 3);
  });

  it('lays concentric curves with the same S25s: R220 one lane out, R245 two out, and no R170 inside', () => {
    // Turning left (to NE), the outside lanes are the south ones, W−1 and W−2; each leaves on NE −offset.
    expect(to(-1, { edge: 5, offset: 1 }).map((r) => r.pieces)).toContainEqual({ S25: 2, 'R220-30': 2 });
    expect(to(-2, { edge: 5, offset: 2 }).map((r) => r.pieces)).toContainEqual({ S25: 2, 'R245-30': 2 });
    // The inside lane would need R170, which Rokuhan makes in 45° pieces only, and no other stock route fits.
    expect(to(1, { edge: 5, offset: -1 })).toEqual([]);
  });

  it('changes lane in a 60° curve from stock: S25 + S25 + R195-30 + R220-30, 0.14 mm off', () => {
    // By hand, from W0 at (−137.5, 0) heading 0°: 50 mm straight to (−87.5, 0); R195 30° left moves
    // (195 · sin 30°, −195 · (1 − cos 30°)) = (97.5, −26.125) to (10, −26.125), heading −30°; R220 30° left moves
    // (110, −29.474) turned by −30°, (80.526, −80.526), to (90.526, −106.651), heading −60°. NE+1 is at
    // 137.5 · (cos −60°, sin −60°) + 25 · (cos 30°, sin 30°) = (90.401, −106.578): (0.125, −0.073) off, 0.144 mm.
    const r = to(0, { edge: 5, offset: 1 }).find((x) => x.pieces['R195-30'] === 1 && x.pieces['R220-30'] === 1);
    expect(r?.pieces).toEqual({ S25: 2, 'R195-30': 1, 'R220-30': 1 });
    expect(r?.error).toBeCloseTo(0.144, 2);
  });

  it('makes the S-curve from 2 × R490-13 + S55, 0.47 mm off', () => {
    // 220.452 mm long and 25.117 mm over (see option B), plus 55 mm: 275.452 mm, so again √(0.452² + 0.117²) = 0.467 mm.
    const s = to(0, { edge: 0, offset: -1 });
    expect(s.map((r) => r.pieces)).toEqual([{ 'R490-13': 2, S55: 1 }]);
    expect(s[0].error).toBeCloseTo(0.467, 2);
  });

  it('uses no printed curve', () => {
    for (let offset = -2; offset <= 2; offset++) for (const r of routes(offset)) expect(r.printed).toBe(0);
  });
});

describe('full search, Rokuhan Z, option A, 275 mm hex', () => {
  let conns: ReturnType<typeof allConnections>;
  let tiles: Tile[];
  beforeAll(() => {
    conns = allConnections(OPTION_A_RULES);
    tiles = combine(placements([...conns.plain, ...conns.turnouts, ...conns.crossings, ...conns.crossovers]), OPTION_A_RULES, 6);
  }, 60_000);
  const find = (list: Connection[], key: string) => list.find((c) => topologyKey(c.kind, c.ports) === key);

  it('builds the turnout to the next lane from turnout + S110 + S55, and R490-13 + S55 on the branch', () => {
    // 110 + 110 + 55 = 275 mm on the straight route; the branch is the S-curve's arcs plus S55, 0.467 mm off.
    const t = find(conns.turnouts, 'turnout L|0:-1,0:0,3:0');
    expect(t?.pieces).toEqual({ 'EP490-13L': 1, S110: 1, 'R490-13': 1, S55: 1 });
    expect(t?.error).toBeCloseTo(0.467, 2);
  });

  it('finds no turnout branch that reaches a 60° edge, and no crossing that fits', () => {
    for (const t of conns.turnouts) for (const p of t.ports) expect([0, 3]).toContain(p.edge);
    expect(conns.crossings).toEqual([]);
  });

  it('fits the 220 mm double crossover with S55 on both tracks', () => {
    expect(conns.crossovers.map((c) => c.ports[0].offset)).toEqual([-2, -1, 0, 1]);
    for (const c of conns.crossovers) expect(c.pieces).toEqual({ DX220: 1, S55: 2 });
  });

  it('builds the triple curve R195 / R220 / R245 from stock', () => {
    const triple = tiles.find(
      (t) => t.placements.length === 3 && t.pieces.S25 === 6 && ['R195-30', 'R220-30', 'R245-30'].every((code) => t.pieces[code] === 2),
    );
    expect(triple).toBeDefined();
  });

  it('pairs every chiral tile with its mirror image, within 1 mm and with no curve below R195', () => {
    const keys = new Set(tiles.map((t) => t.key));
    for (const t of tiles) {
      expect(keys.has(t.mirrorKey)).toBe(true);
      expect(t.error).toBeLessThanOrEqual(1);
      expect(t.minRadius).toBeGreaterThanOrEqual(195);
      expect(t.printed).toBe(0);
    }
  });
});

describe('three lanes, Rokuhan Z, option A', () => {
  it('uses only offsets −1 to +1', () => {
    const c = allConnections(OPTION_A_THREE_LANE_RULES);
    for (const conn of [...c.plain, ...c.turnouts, ...c.crossovers]) for (const p of conn.ports) expect(Math.abs(p.offset)).toBeLessThanOrEqual(1);
  });
});

describe('option A with printed curves where stock track fails, Rokuhan Z, 275 mm hex, three lanes', () => {
  const rules = OPTION_A_FLEX_THREE_LANE_RULES;
  const ctx = makeContext(rules);
  const to = (offset: number, port: Port) =>
    routesFrom(ctx, fromWestA(offset), 0, rules.maxArcs, true).filter((r) => r.port.edge === port.edge && r.port.offset === port.offset);
  let conns: ReturnType<typeof allConnections>;
  let tiles: Tile[];
  let stockTiles: Tile[];
  beforeAll(() => {
    conns = allConnections(rules);
    tiles = combine(placements([...conns.plain, ...conns.turnouts, ...conns.crossings, ...conns.crossovers]), rules, 6);
    const s = allConnections(OPTION_A_THREE_LANE_RULES);
    stockTiles = combine(placements([...s.plain, ...s.turnouts, ...s.crossings, ...s.crossovers]), OPTION_A_THREE_LANE_RULES, 6);
  }, 60_000);

  it('keeps the stock curve on lane 0 and adds no printed one there', () => {
    expect(to(0, { edge: 5, offset: 0 }).map((r) => r.pieces)).toEqual([{ S25: 2, 'R195-30': 2 }]);
  });

  it('lays the inside lane, which stock track cannot, as a printed pure arc of R = 137.5 · √3 − 25 = 213.16 mm', () => {
    // Turning left (to NE), W+1 is the inside lane and leaves on NE−1. Stock would need R170 in 30° pieces.
    expect(to(1, { edge: 5, offset: -1 }).map((r) => r.pieces)).toContainEqual({ 'F(R213.2-60)': 1 });
  });

  it('turns a turnout branch to a 60° edge with a printed 47° curve (60° − the turnout\'s 13°)', () => {
    const t = conns.turnouts.filter((c) => c.ports.some((p) => p.edge !== 0 && p.edge !== 3));
    expect(t.length).toBeGreaterThan(0);
    for (const c of t) expect(Object.keys(c.pieces).some((code) => isFlex(code) && /R[\d.]+-47\b/.test(code))).toBe(true);
  });

  it('fits the 90° crossing, with printed curves on its branches', () => {
    expect(conns.crossings.length).toBeGreaterThan(0);
    for (const c of conns.crossings) {
      expect(c.pieces.X90).toBe(1);
      expect(c.printed).toBeGreaterThan(0);
    }
  });

  it('keeps every stock-only tile of option A, still with no printed curve', () => {
    const byKey = new Map(tiles.map((t) => [t.key, t]));
    for (const t of stockTiles) expect(byKey.get(t.key)?.printed).toBe(0);
  });

  it('keeps every tile within 1 mm and at R145 or more, and pairs mirror images', () => {
    const keys = new Set(tiles.map((t) => t.key));
    for (const t of tiles) {
      expect(keys.has(t.mirrorKey)).toBe(true);
      expect(t.error).toBeLessThanOrEqual(1);
      expect(t.minRadius).toBeGreaterThanOrEqual(145);
    }
  });
});
