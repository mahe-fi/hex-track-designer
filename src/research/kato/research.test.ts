import { beforeAll, describe, expect, it } from 'vitest';
import { portPose } from '../../geometry/ports';
import { combine, placements, type Tile } from './combine';
import { allConnections } from './connections';
import { STRAIGHTS } from './lineup';
import { catalogKeys } from './report';
import { makeContext, PHASE1_RULES, routesFrom } from './search';
import { runTable } from '../shared/runs';
import { topologyKey } from '../shared/tileKey';
import { gridOf, KATO_N } from '../../testing/systems';

const fromWest = (offset: number) => ({ ...portPose(gridOf(KATO_N), { edge: 3, offset }), heading: 0 });

describe('straight runs, KATO N', () => {
  const table = runTable(STRAIGHTS, 300, 2);
  const run = (l: number) => table.find((r) => r.length === l)?.pieces;

  it('builds every length from the fewest KATO straights', () => {
    expect(run(0)).toEqual({});
    expect(run(248)).toEqual({ S248: 1 });
    expect(run(95)).toEqual({ S62: 1, S33: 1 });
    expect(run(74.5)).toEqual({ 'S45.5': 1, S29: 1 });
    expect(run(30)).toBeUndefined();
  });
});

describe('route search, KATO N', () => {
  const ctx = makeContext(PHASE1_RULES);
  const routes = routesFrom(ctx, fromWest(0), 0, PHASE1_RULES.maxArcs, true);
  const to = (edge: number, offset: number) => routes.filter((r) => r.port.edge === edge && r.port.offset === offset);

  it("finds the deck's R216 curve and S-track", () => {
    expect(to(5, 0).map((r) => r.pieces)).toContainEqual({ 'R216-45': 1, 'R216-15': 1 });
    expect(to(0, -1).map((r) => r.pieces)).toContainEqual({ 'R481-15': 2 });
  });

  it('keeps every route within the snap tolerance and away from left-out pieces', () => {
    for (const r of routes) {
      expect(r.error).toBeLessThanOrEqual(PHASE1_RULES.tolerance);
      for (const code of PHASE1_RULES.excluded) expect(r.pieces).not.toHaveProperty(code);
      expect(r.pieces).not.toHaveProperty('S78S');
    }
  });
});

/**
 * Catalog tiles the search can't produce: chained junctions (a turnout on another junction's branch) aren't searched,
 * and the scenery tile has no track at all.
 */
const OUTSIDE_SEARCH = ['wye-ladder', 'scenery'];

describe('full search, KATO N', () => {
  let conns: ReturnType<typeof allConnections>;
  let tiles: Tile[];
  beforeAll(() => {
    conns = allConnections(PHASE1_RULES);
    tiles = combine(placements([...conns.plain, ...conns.turnouts, ...conns.wyes, ...conns.crossings, ...conns.crossovers]), PHASE1_RULES, 6);
  }, 120_000);

  it('builds the compact turnout tile from the pieces the deck lists', () => {
    const t = conns.turnouts.find((c) => topologyKey(c.kind, c.ports) === 'compact turnout L|0:0,3:0,5:0');
    expect(t?.pieces).toEqual({ S29: 1, 'EP150-45L': 1, 'R315-15': 1, S62: 1, S33: 1 });
  });

  it('finds every tile already in the catalog, except hand-made chained junctions and scenery', () => {
    const keys = new Set(tiles.map((t) => t.key));
    for (const [key, id] of catalogKeys()) expect(keys.has(key), id).toBe(!OUTSIDE_SEARCH.includes(id));
  });

  it('finds no crossing that fits, and pairs every chiral tile with its mirror image', () => {
    expect(conns.crossings).toEqual([]);
    const keys = new Set(tiles.map((t) => t.key));
    for (const t of tiles) expect(keys.has(t.mirrorKey)).toBe(true);
  });

  it('uses no left-out piece anywhere', () => {
    for (const t of tiles) for (const code of [...PHASE1_RULES.excluded, 'S78S']) expect(t.pieces).not.toHaveProperty(code);
  });
});
