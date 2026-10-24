import { describe, expect, it } from 'vitest';
import { checkConnections } from './connections';
import type { PlacedTile } from './layout';
import {
  chainEdges,
  chainOrder,
  conflictIds,
  curveDrag,
  DEFAULT_GRADE_LIMIT,
  makeRamp,
  rampConflictIds,
  rampLetter,
  rampStates,
  rampTilesById,
  removeRamp,
  reverseRamp,
  type RampLayout,
} from './ramps';

const tile = (id: string, q: number, r: number, typeId = 'straight', rotation = 0, level = 0): PlacedTile => ({
  id,
  typeId,
  q,
  r,
  rotation,
  level,
});
/** Straights running W to E along row 0, from q = 0: ids s0, s1, … */
const row = (n: number, level = 0) => Array.from({ length: n }, (_, i) => tile(`s${i}`, i, 0, 'straight', 0, level));
const layout = (tiles: PlacedTile[], ramps: RampLayout['ramps'] = [], gradeLimit = DEFAULT_GRADE_LIMIT): RampLayout => ({
  tiles,
  ramps,
  gradeLimit,
});
const ids = (tiles: PlacedTile[]) => tiles.map((t) => t.id);
const problemOf = (r: ReturnType<typeof chainEdges>) => ('problem' in r ? r.problem : null);

describe('curve drag', () => {
  it('adds 17.5 ÷ radius in inches, in percent: 1.8% on R249, 2.1% on R216, none on straight track', () => {
    // 249 mm = 9.803 in, 17.5 / 9.803 = 1.785%; 216 mm = 8.504 in, 17.5 / 8.504 = 2.058%.
    expect(curveDrag(249)).toBeCloseTo(0.01785, 5);
    expect(curveDrag(216)).toBeCloseTo(0.02058, 5);
    expect(curveDrag(Infinity)).toBe(0);
  });
});

describe('ordering a selection as a chain', () => {
  it('orders tiles from one end to the other, whatever order they were selected in', () => {
    const [a, b, c, d] = row(4);
    const order = ids(chainOrder([c, a, d, b])!);
    expect([order, [...order].reverse()]).toContainEqual(['s0', 's1', 's2', 's3']);
  });

  it('keeps a single tile, and refuses gaps and tiles the track does not reach', () => {
    const [a, b, c] = row(3);
    expect(ids(chainOrder([a])!)).toEqual(['s0']);
    expect(chainOrder([a, c])).toBeNull(); // a gap at (1,0)
    // Straights north and south of b border it, but their track runs past, not into it.
    expect(chainOrder([a, b, c, tile('x', 1, 1), tile('y', 1, -1)])).toBeNull();
  });

  it('follows the track, not which hexes touch: a chain may curl round a hex until its ends border each other', () => {
    // From the user's layout (2026-10-24): a straight, four R216 curves and a straight round the empty hex (−2,−2),
    // filling all six hexes around it, so the two straights border each other with no track between them.
    const loop = [
      tile('a', -2, -1),
      tile('c1', -3, -1, 'curve-r216', 1),
      tile('c2', -3, -2, 'curve-r216', 2),
      tile('c3', -2, -3, 'curve-r216', 3),
      tile('c4', -1, -3, 'curve-r216', 4),
      tile('b', -1, -2, 'straight', 1),
    ];
    const order = ids(chainOrder([loop[3], loop[0], loop[5], loop[1], loop[4], loop[2]])!);
    expect([order, [...order].reverse()]).toContainEqual(['a', 'c1', 'c2', 'c3', 'c4', 'b']);
    expect(problemOf(chainEdges(loop))).toBeNull();
  });

  it('refuses track that closes into a loop, which has no ends', () => {
    // Six R216 curves round (0,0): the curve in direction d is turned d − 1 (mod 6), as in the loop above.
    const ring = [0, 1, 2, 3, 4, 5].map((d) => {
      const dir = [
        [1, 0],
        [0, 1],
        [-1, 1],
        [-1, 0],
        [0, -1],
        [1, -1],
      ][d];
      return tile(`c${d}`, dir[0], dir[1], 'curve-r216', (d + 5) % 6);
    });
    expect(chainOrder(ring)).toBeNull();
    expect(chainOrder(ring.slice(0, 5))).not.toBeNull(); // open the loop and it's a chain
  });

  it('never links tiles on different levels', () => {
    expect(chainOrder([tile('a', 0, 0), tile('b', 1, 0, 'straight', 0, 1)])).toBeNull();
  });
});

describe('checking a chain as a ramp', () => {
  it('finds the edges the track runs through: W in, E out along a row of straights', () => {
    const result = chainEdges(row(3));
    expect('tiles' in result && result.tiles.map((t) => [t.entryEdge, t.exitEdge])).toEqual([
      [3, 0],
      [3, 0],
      [3, 0],
    ]);
  });

  it('follows the track round a curve', () => {
    // A straight at (0,0); a curve at (1,0) from W to NE (edges 3 → 5); then (2,-1), NE of the curve, a straight turned
    // twice to run SW–NE (edges 2 and 5).
    const result = chainEdges([tile('a', 0, 0), tile('b', 1, 0, 'curve-r216'), tile('c', 2, -1, 'straight', 2)]);
    expect('tiles' in result && result.tiles.map((t) => [t.entryEdge, t.exitEdge])).toEqual([
      [3, 0],
      [3, 5],
      [2, 5],
    ]);
  });

  it('takes double track through', () => {
    const double = [0, 1, 2].map((q) => tile(`d${q}`, q, 0, 'straight-double'));
    expect(problemOf(chainEdges(double))).toBeNull();
  });

  it('needs at least two tiles, all on one level', () => {
    expect(problemOf(chainEdges(row(1)))).toBe('A ramp needs at least 2 tiles.');
    expect(problemOf(chainEdges([tile('a', 0, 0), tile('b', 1, 0, 'straight', 0, 1)]))).toBe('The tiles are on different levels.');
  });

  it('refuses tiles that are not neighbours, or two on one hex', () => {
    expect(problemOf(chainEdges([tile('a', 0, 0), tile('b', 2, 0)]))).toBe(
      "tile 1 (Straight) and tile 2 (Straight) don't share an edge.",
    );
    expect(problemOf(chainEdges([tile('a', 0, 0), tile('b', 1, 0), tile('c', 0, 0)]))).toBe(
      'tile 1 (Straight) and tile 3 (Straight) are on the same hex.',
    );
  });

  it('refuses junctions', () => {
    expect(problemOf(chainEdges([tile('a', 0, 0), tile('t', 1, 0, 'turnout4-L')]))).toBe(
      "tile 2 (#4 turnout, left) has a turnout, crossover or wye; ramps can't.",
    );
  });

  it('refuses track leaving through a side edge', () => {
    // The curve at (1,0) leaves NE (edge 5), not E towards the third tile.
    expect(problemOf(chainEdges([tile('a', 0, 0), tile('b', 1, 0, 'curve-r216'), tile('c', 2, 0)]))).toBe(
      'Track leaves tile 2 (Curve R216) through a side edge; on a ramp all track runs along the chain.',
    );
    // A tile with track between other edges: a straight turned to run SW–NE in an east-west chain.
    expect(problemOf(chainEdges([tile('a', 0, 0), tile('b', 1, 0, 'straight', 2), tile('c', 2, 0)]))).toBe(
      'Track leaves tile 2 (Straight) through a side edge; on a ramp all track runs along the chain.',
    );
  });

  it('refuses track that changes lane at a joint', () => {
    // The plain straight leaves at E 0; the offset straight comes in at W +1, which meets E −1.
    expect(problemOf(chainEdges([tile('a', 0, 0), tile('b', 1, 0, 'straight-offset')]))).toBe(
      "The track doesn't line up between tile 1 (Straight) and tile 2 (Straight, offset).",
    );
  });
});

describe('making a ramp', () => {
  it('stores the chain low end first, the end selected first when nothing else decides', () => {
    const tiles = row(3);
    const made = makeRamp(layout(tiles), ['s2', 's1', 's0']);
    expect('layout' in made && made.layout.ramps.map((r) => r.tileIds)).toEqual([['s2', 's1', 's0']]);
  });

  it('puts the low end where the chain meets its own level', () => {
    const tiles = [...row(3), tile('ground', -1, 0)];
    const made = makeRamp(layout(tiles), ['s2', 's1', 's0']);
    expect('layout' in made && made.layout.ramps[0].tileIds).toEqual(['s0', 's1', 's2']);
  });

  it('puts the high end where the chain meets the level above', () => {
    const tiles = [...row(3), tile('upper', 3, 0, 'straight', 0, 1)];
    const made = makeRamp(layout(tiles), ['s2', 's1', 's0']);
    expect('layout' in made && made.layout.ramps[0].tileIds).toEqual(['s0', 's1', 's2']);
  });

  it('says why when the selection is no chain, fails a check, or is part of a ramp already', () => {
    const tiles = [...row(3), tile('x', 5, 5)];
    expect(makeRamp(layout(tiles), ['s0', 's1', 'x'])).toEqual({
      problem: "The tiles don't form one chain: the track must run through them all, from one end to the other, without branching or closing into a loop.",
    });
    expect(makeRamp(layout(tiles), ['s0'])).toEqual({ problem: 'A ramp needs at least 2 tiles.' });
    const withRamp = layout(tiles, [{ id: 'r', tileIds: ['s0', 's1'] }]);
    expect(makeRamp(withRamp, ['s1', 's2'])).toEqual({ problem: 'Some of the tiles are already part of ramp A.' });
  });

  it("makes the user's curling loop a ramp from the level 0 tile up to the level 1 tile above it", () => {
    // The whole layout from 2026-10-24: ground straight at (−1,−1) on level 0 → a → four curves → b → the level 1
    // straight at (−1,−1), above the ground one, so the ramp climbs over its own start.
    const tiles = [
      tile('a', -2, -1),
      tile('c1', -3, -1, 'curve-r216', 1),
      tile('c2', -3, -2, 'curve-r216', 2),
      tile('c3', -2, -3, 'curve-r216', 3),
      tile('c4', -1, -3, 'curve-r216', 4),
      tile('b', -1, -2, 'straight', 1),
      tile('ground', -1, -1),
      tile('upper', -1, -1, 'straight', 1, 1),
    ];
    const made = makeRamp(layout(tiles), ['b', 'c4', 'c3', 'c2', 'c1', 'a']);
    expect('layout' in made && made.layout.ramps[0].tileIds).toEqual(['a', 'c1', 'c2', 'c3', 'c4', 'b']);
    const l = (made as { layout: RampLayout }).layout;
    const ends = checkConnections(tiles, rampTilesById(rampStates(l)));
    const status = (id: string, edge: number) => ends.find((e) => e.tileId === id && e.port.edge === edge)?.status;
    // ground's W end runs into a's E end (the low end, 0 mm); b's SE end at 60 mm runs into upper's NW end.
    expect([status('ground', 3), status('a', 0), status('b', 1), status('upper', 4)]).toEqual([
      'connected',
      'connected',
      'connected',
      'connected',
    ]);
    expect(conflictIds(l).size).toBe(0); // nothing above or below the ramp tiles themselves
  });

  it('makes a chain on the top level a ramp down to the level below, low end where it meets that level', () => {
    // Level 1: upper (−1,0) → s0, s1, s2 → ground (3,0) on level 0. Selected from the upper end, but that end is high.
    const tiles = [tile('upper', -1, 0, 'straight', 0, 1), ...row(3, 1), tile('ground', 3, 0)];
    const made = makeRamp(layout(tiles), ['s0', 's1', 's2']);
    expect('layout' in made && made.layout.ramps[0].tileIds).toEqual(['s2', 's1', 's0']);
    const l = (made as { layout: RampLayout }).layout;
    const [state] = rampStates(l);
    expect(state.tiles.map((t) => [t.tileId, t.entryHeight, t.exitHeight])).toEqual([
      ['s2', 0, 20],
      ['s1', 20, 40],
      ['s0', 40, 60],
    ]);
    const ends = checkConnections(tiles, rampTilesById([state]));
    const status = (id: string, edge: number) => ends.find((e) => e.tileId === id && e.port.edge === edge)?.status;
    expect([status('ground', 3), status('s2', 0), status('s0', 3), status('upper', 0)]).toEqual([
      'connected',
      'connected',
      'connected',
      'connected',
    ]);
    // A tile on level 0 under the level 1 ramp tiles is a conflict, as one above a level 0 ramp would be.
    expect([...rampConflictIds({ ...l, tiles: [...tiles, tile('below', 1, 0)] })]).toEqual(['below']);
  });

  it('reverses and removes a ramp, leaving the tiles alone', () => {
    const l = layout(row(2), [{ id: 'r', tileIds: ['s0', 's1'] }]);
    expect(reverseRamp(l, 'r').ramps[0].tileIds).toEqual(['s1', 's0']);
    const removed = removeRamp(l, 'r');
    expect(removed.ramps).toEqual([]);
    expect(removed.tiles).toBe(l.tiles);
  });
});

describe('ramp heights and grades', () => {
  it('climbs 60 mm in equal steps: 6 straights rise 10 mm each, 10 ÷ 248 = 4.03%', () => {
    const [state] = rampStates(layout(row(6), [{ id: 'r', tileIds: ids(row(6)) }]));
    expect(state.problem).toBeNull();
    expect(state.step).toBe(10);
    expect(state.tiles.map((t) => [t.entryHeight, t.exitHeight, t.spacer])).toEqual([
      [0, 10, 0],
      [10, 20, 10],
      [20, 30, 20],
      [30, 40, 30],
      [40, 50, 40],
      [50, 60, 50],
    ]);
    expect(state.tiles[0].grade).toBeCloseTo(0.0403, 4);
    expect(state.tiles[0].effectiveGrade).toBeCloseTo(0.0403, 4);
    expect(state.tiles.some((t) => t.steep)).toBe(false);
  });

  it('marks tiles steeper than the limit: 4 straights climb 15 ÷ 248 = 6.05%', () => {
    const tiles = row(4);
    const [steep] = rampStates(layout(tiles, [{ id: 'r', tileIds: ids(tiles) }]));
    expect(steep.tiles[0].effectiveGrade).toBeCloseTo(0.0605, 4);
    expect(steep.tiles.every((t) => t.steep)).toBe(true);
    const [allowed] = rampStates(layout(tiles, [{ id: 'r', tileIds: ids(tiles) }], 6.1));
    expect(allowed.tiles.some((t) => t.steep)).toBe(false);
  });

  it('adds curve drag on curves, measured along the arc', () => {
    // A straight on the south lane (straight-offset turned 180°: W −1 to E +1), then an R249 curve from W −1 to NE.
    // Two tiles rise 30 mm each. Curve: 30 ÷ (249·π/3 = 260.75) = 11.51%, + 1.79% drag = 13.29%. Straight: 30 ÷ 248 = 12.10%.
    const tiles = [tile('a', 0, 0, 'straight-offset', 3), tile('b', 1, 0, 'curve-r249')];
    const [state] = rampStates(layout(tiles, [{ id: 'r', tileIds: ['a', 'b'] }], 13.25));
    expect(state.problem).toBeNull();
    const [straight, curve] = state.tiles;
    expect(straight.effectiveGrade).toBeCloseTo(0.121, 3);
    expect(curve.grade).toBeCloseTo(0.1151, 4);
    expect(curve.effectiveGrade).toBeCloseTo(0.1329, 4);
    expect([straight.steep, curve.steep]).toEqual([false, true]);
  });

  it('starts a ramp at its level: one on level 0 runs from 0 to 60 mm', () => {
    const [state] = rampStates(layout(row(2), [{ id: 'r', tileIds: ['s1', 's0'] }]));
    // Reversed: the low end is s1, so the track enters from the east.
    expect(state.tiles.map((t) => [t.tileId, t.entryEdge, t.exitEdge, t.entryHeight, t.exitHeight])).toEqual([
      ['s1', 0, 3, 0, 30],
      ['s0', 0, 3, 30, 60],
    ]);
  });

  it('keeps a ramp whose tiles changed, as broken, saying why', () => {
    const tiles = row(3);
    const ramps = [
      { id: 'gone', tileIds: ['s0', 'deleted'] },
      { id: 'turned', tileIds: ['s1', 's2'] },
    ];
    const turned = tiles.map((t) => (t.id === 's2' ? { ...t, rotation: 1 } : t));
    const states = rampStates(layout(turned, ramps));
    expect(states.map((s) => [s.letter, s.problem, s.tiles.length])).toEqual([
      ['A', 'A tile of the ramp was deleted.', 0],
      ['B', 'Track leaves tile 2 (Straight) through a side edge; on a ramp all track runs along the chain.', 0],
    ]);
  });

  it('letters ramps A to Z, then numbers them', () => {
    expect([0, 1, 25, 26].map(rampLetter)).toEqual(['A', 'B', 'Z', '27']);
  });
});

describe('tiles in conflict with a ramp', () => {
  it('marks tiles on another level above a ramp, not parked tiles on its own level or tiles elsewhere', () => {
    const tiles = [...row(2), tile('above', 1, 0, 'straight', 0, 1), tile('parked', 0, 0), tile('beside', 5, 0, 'straight', 0, 1)];
    const l = layout(tiles, [{ id: 'r', tileIds: ['s0', 's1'] }]);
    expect([...rampConflictIds(l)]).toEqual(['above']);
    expect([...conflictIds(l)].sort()).toEqual(['above', 'parked']); // the parked tile overlaps s0
  });
});

describe('connections on ramps', () => {
  it('joins the low end to its level and the high end to the level above', () => {
    // ground (−1,0) on level 0 → ramp s0, s1 → upper (2,0) on level 1.
    const tiles = [tile('ground', -1, 0), ...row(2), tile('upper', 2, 0, 'straight', 0, 1)];
    const l = layout(tiles, [{ id: 'r', tileIds: ['s0', 's1'] }]);
    const ends = checkConnections(tiles, rampTilesById(rampStates(l)));
    const status = (id: string, edge: number) => ends.find((e) => e.tileId === id && e.port.edge === edge)?.status;
    expect([status('ground', 0), status('s0', 3), status('s0', 0), status('s1', 3), status('s1', 0), status('upper', 3)]).toEqual([
      'connected',
      'connected',
      'connected',
      'connected',
      'connected',
      'connected',
    ]);
  });

  it('leaves the top of a ramp open beside a tile on the lower level', () => {
    const tiles = [...row(2), tile('low', 2, 0)];
    const l = layout(tiles, [{ id: 'r', tileIds: ['s0', 's1'] }]);
    const ends = checkConnections(tiles, rampTilesById(rampStates(l)));
    expect(ends.find((e) => e.tileId === 's1' && e.port.edge === 0)?.status).toBe('open');
    expect(ends.find((e) => e.tileId === 'low' && e.port.edge === 3)?.status).toBe('open');
  });
});
