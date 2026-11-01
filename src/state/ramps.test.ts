import { describe, expect, it } from 'vitest';
import { checkConnections } from './connections';
import type { PlacedTile } from './layout';
import {
  chainEdges,
  chainOrder,
  conflictIds,
  curveDrag,
  makeRamp,
  rampConflictIds,
  rampLetter,
  rampStates,
  rampTilesById,
  removeRamp,
  type RampLayout,
} from './ramps';
import { KATO_N, ROKUHAN_Z } from '../testing/systems';
import { appSystem } from '../testing/appSystems';

const system = appSystem(KATO_N);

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
/** A row of n straights with a level 0 straight west of it ('ground') and a level 1 straight east of it ('upper'). */
const joined = (n: number, level = 0) => [tile('ground', -1, 0), ...row(n, level), tile('upper', n, 0, 'straight', 0, 1)];
const layout = (tiles: PlacedTile[], ramps: RampLayout['ramps'] = [], gradeLimit = KATO_N.defaultGradeLimit): RampLayout => ({
  tiles,
  ramps,
  gradeLimit,
});
const ids = (tiles: PlacedTile[]) => tiles.map((t) => t.id);
const problemOf = (r: ReturnType<typeof chainEdges>) => ('problem' in r ? r.problem : null);
/** The ramp's tile ids, low end first, after making it from `selected`; or the problem. */
const made = (tiles: PlacedTile[], selected: string[], ramps: RampLayout['ramps'] = []) => {
  const result = makeRamp(system, layout(tiles, ramps), selected);
  return 'layout' in result ? result.layout : result.problem;
};
const rampIds = (l: RampLayout | string) => (typeof l === 'string' ? l : l.ramps[l.ramps.length - 1].tileIds);

describe('curve drag, KATO N', () => {
  it('adds 4.445 mm ÷ radius: 1.8% on R249, 2.1% on R216, none on straight track', () => {
    // 4.445 / 249 = 0.01785; 4.445 / 216 = 0.02058.
    expect(curveDrag(system, 249)).toBeCloseTo(0.01785, 5);
    expect(curveDrag(system, 216)).toBeCloseTo(0.02058, 5);
    expect(curveDrag(system, Infinity)).toBe(0);
  });
});

describe('ordering a selection as a run of track', () => {
  it('orders tiles from one end to the other, whatever order they were selected in', () => {
    const [a, b, c, d] = row(4);
    const order = ids(chainOrder(system, [c, a, d, b])!);
    expect([order, [...order].reverse()]).toContainEqual(['s0', 's1', 's2', 's3']);
  });

  it('keeps a single tile, and refuses gaps and tiles the track does not reach', () => {
    const [a, b, c] = row(3);
    expect(ids(chainOrder(system, [a])!)).toEqual(['s0']);
    expect(chainOrder(system, [a, c])).toBeNull(); // a gap at (1,0)
    // Straights north and south of b border it, but their track runs past, not into it.
    expect(chainOrder(system, [a, b, c, tile('x', 1, 1), tile('y', 1, -1)])).toBeNull();
  });

  it('follows the track across levels', () => {
    expect(ids(chainOrder(system, [tile('a', 0, 0), tile('b', 1, 0, 'straight', 0, 1)])!).sort()).toEqual(['a', 'b']);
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
    const order = ids(chainOrder(system, [loop[3], loop[0], loop[5], loop[1], loop[4], loop[2]])!);
    expect([order, [...order].reverse()]).toContainEqual(['a', 'c1', 'c2', 'c3', 'c4', 'b']);
    expect(problemOf(chainEdges(system, loop))).toBeNull();
  });

  it('refuses track that closes into a loop, which has no ends', () => {
    // Six R216 curves round (0,0): the curve in direction d is turned d − 1 (mod 6), as in the loop above.
    const steps = [
      [1, 0],
      [0, 1],
      [-1, 1],
      [-1, 0],
      [0, -1],
      [1, -1],
    ];
    const ring = steps.map(([q, r], d) => tile(`c${d}`, q, r, 'curve-r216', (d + 5) % 6));
    expect(chainOrder(system, ring)).toBeNull();
    expect(chainOrder(system, ring.slice(0, 5))).not.toBeNull(); // open the loop and it's a chain
  });
});

describe('checking a run of track', () => {
  it('finds the edges the track runs through: W in, E out along a row of straights', () => {
    const result = chainEdges(system, row(3));
    expect('tiles' in result && result.tiles.map((t) => [t.entryEdge, t.exitEdge])).toEqual([
      [3, 0],
      [3, 0],
      [3, 0],
    ]);
  });

  it('follows the track round a curve', () => {
    // A straight at (0,0); a curve at (1,0) from W to NE (edges 3 → 5); then (2,-1), NE of the curve, a straight turned
    // twice to run SW–NE (edges 2 and 5).
    const result = chainEdges(system, [tile('a', 0, 0), tile('b', 1, 0, 'curve-r216'), tile('c', 2, -1, 'straight', 2)]);
    expect('tiles' in result && result.tiles.map((t) => [t.entryEdge, t.exitEdge])).toEqual([
      [3, 0],
      [3, 5],
      [2, 5],
    ]);
  });

  it('takes double track, a single tile, and tiles on different levels', () => {
    const double = [0, 1, 2].map((q) => tile(`d${q}`, q, 0, 'straight-double'));
    expect(problemOf(chainEdges(system, double))).toBeNull();
    const single = chainEdges(system, [tile('a', 0, 0, 'curve-r216')]);
    expect('tiles' in single && [single.tiles[0].entryEdge, single.tiles[0].exitEdge]).toEqual([3, 5]);
    expect(problemOf(chainEdges(system, [tile('a', 0, 0), tile('b', 1, 0, 'straight', 0, 1)]))).toBeNull();
  });

  it('refuses tiles that are not neighbours, or two on one hex', () => {
    expect(problemOf(chainEdges(system, [tile('a', 0, 0), tile('b', 2, 0)]))).toBe(
      "tile 1 (Straight) and tile 2 (Straight) don't share an edge.",
    );
    expect(problemOf(chainEdges(system, [tile('a', 0, 0), tile('b', 1, 0), tile('c', 0, 0)]))).toBe(
      'tile 1 (Straight) and tile 3 (Straight) are on the same hex.',
    );
  });

  it('refuses junctions, and scenery tiles with no track', () => {
    expect(problemOf(chainEdges(system, [tile('a', 0, 0), tile('t', 1, 0, 'turnout4-L')]))).toBe(
      "tile 2 (#4 turnout, left) has a turnout, crossover or wye; ramps can't.",
    );
    expect(problemOf(chainEdges(system, [tile('a', 0, 0), tile('x', 1, 0, 'scenery')]))).toBe('tile 2 (Scenery) has no track.');
  });

  it('refuses track leaving through a side edge', () => {
    // The curve at (1,0) leaves NE (edge 5), not E towards the third tile.
    expect(problemOf(chainEdges(system, [tile('a', 0, 0), tile('b', 1, 0, 'curve-r216'), tile('c', 2, 0)]))).toBe(
      'Track leaves tile 2 (Curve R216) through a side edge; on a ramp all track runs along the chain.',
    );
    // A tile with track between other edges: a straight turned to run SW–NE in an east-west chain.
    expect(problemOf(chainEdges(system, [tile('a', 0, 0), tile('b', 1, 0, 'straight', 2), tile('c', 2, 0)]))).toBe(
      'Track leaves tile 2 (Straight) through a side edge; on a ramp all track runs along the chain.',
    );
  });

  it('refuses track that changes lane at a joint', () => {
    // The plain straight leaves at E 0; the offset straight comes in at W +1, which meets E −1.
    expect(problemOf(chainEdges(system, [tile('a', 0, 0), tile('b', 1, 0, 'straight-offset')]))).toBe(
      "The track doesn't line up between tile 1 (Straight) and tile 2 (Straight, offset).",
    );
  });
});

describe('making a ramp', () => {
  it('makes a run of track from one level to another a ramp, low end first, whatever the selection order', () => {
    expect(rampIds(made(joined(3), ['s2', 's0', 's1']))).toEqual(['s0', 's1', 's2']);
  });

  it('takes the low end from where the track leads, and puts the tiles on the lower level', () => {
    // Built on level 1, with the level 1 tile to the west and the level 0 tile to the east: low end s2.
    const tiles = [tile('upper', -1, 0, 'straight', 0, 1), ...row(3, 1), tile('ground', 3, 0)];
    const result = made(tiles, ['s0', 's1', 's2']) as RampLayout;
    expect(rampIds(result)).toEqual(['s2', 's1', 's0']);
    expect(result.tiles.filter((t) => t.id.startsWith('s')).map((t) => t.level)).toEqual([0, 0, 0]);
  });

  it('takes a run whose tiles are on different levels', () => {
    const tiles = joined(3).map((t) => (t.id === 's2' ? { ...t, level: 1 } : t));
    const result = made(tiles, ['s0', 's1', 's2']) as RampLayout;
    expect(rampIds(result)).toEqual(['s0', 's1', 's2']);
    expect(result.tiles.find((t) => t.id === 's2')!.level).toBe(0);
  });

  it('makes a single tile a ramp', () => {
    expect(rampIds(made(joined(1), ['s0']))).toEqual(['s0']);
  });

  it("makes the user's curling loop a ramp from the level 0 tile up to the level 1 tile above it", () => {
    // The layout of 2026-10-24: ground straight at (−1,−1) on level 0 → a → four curves → b → the level 1 straight at
    // (−1,−1), above the ground one, so the ramp climbs over its own start. Both ends face (−1,−1); only the tile each
    // end's track lines up with counts.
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
    const l = made(tiles, ['b', 'c4', 'c3', 'c2', 'c1', 'a']) as RampLayout;
    expect(rampIds(l)).toEqual(['a', 'c1', 'c2', 'c3', 'c4', 'b']);
    const ends = checkConnections(system, l.tiles, rampTilesById(rampStates(system, l)));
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

  it('needs the track to run into a tile at both ends, on different levels', () => {
    const rule = 'A ramp joins track on one level to track on another.';
    expect(made(row(3), ['s0', 's1', 's2'])).toBe(`The track at the end of tile 1 (Straight) doesn't run into another tile. ${rule}`);
    expect(made([...row(3), tile('ground', -1, 0), tile('more', 3, 0)], ['s0', 's1', 's2'])).toBe(
      `Both ends of the track meet level 0. ${rule}`,
    );
    // A tile beside the end whose track doesn't line up (a straight turned to run SW–NE) doesn't count.
    expect(made([...row(2), tile('ground', -1, 0), tile('across', 2, 0, 'straight', 2, 1)], ['s0', 's1'])).toBe(
      `The track at the end of tile 2 (Straight) doesn't run into another tile. ${rule}`,
    );
  });

  it("can't tell the low end when each end meets track on both levels", () => {
    const tiles = [...row(2), tile('g1', -1, 0), tile('u1', -1, 0, 'straight', 0, 1), tile('g2', 2, 0), tile('u2', 2, 0, 'straight', 0, 1)];
    expect(made(tiles, ['s0', 's1'])).toBe("Each end meets track on both levels, so it isn't clear which end is low.");
  });

  it('ignores tiles parked on top of others, and the tiles of other ramps, at its ends', () => {
    // A level 1 straight parked on the ground straight doesn't make the west end level 1 as well.
    const parked = [...joined(2), tile('parked', -1, 0)].map((t) => (t.id === 'parked' ? { ...t, level: 0 } : t));
    expect(rampIds(made(parked, ['s0', 's1']))).toEqual(['s0', 's1']);
    // With s0 already a ramp, s1 meets nothing at its west end that counts.
    expect(made(joined(2), ['s1'], [{ id: 'r', tileIds: ['s0'] }])).toBe(
      "The track at one end of tile 1 (Straight) doesn't run into another tile. A ramp joins track on one level to track on another.",
    );
  });

  it('says why when the selection is no run of track or is part of a ramp already', () => {
    const tiles = [...joined(3), tile('x', 5, 5)];
    expect(made(tiles, ['s0', 's1', 'x'])).toBe(
      "The tiles don't form one run of track: it must run through them all, from one end to the other, without branching or closing into a loop.",
    );
    expect(made(tiles, ['s1', 's2'], [{ id: 'r', tileIds: ['s0', 's1'] }])).toBe('Some of the tiles are already part of ramp A.');
  });

  it('removes a ramp, leaving the tiles alone', () => {
    const l = layout(row(2), [{ id: 'r', tileIds: ['s0', 's1'] }]);
    const removed = removeRamp(l, 'r');
    expect(removed.ramps).toEqual([]);
    expect(removed.tiles).toBe(l.tiles);
  });
});

describe('ramp heights and grades, KATO N', () => {
  it('climbs 60 mm at an even grade: 6 straights rise 10 mm each, 60 ÷ (6 × 248) = 4.03%', () => {
    const [state] = rampStates(system, layout(joined(6), [{ id: 'r', tileIds: ids(row(6)) }]));
    expect(state.problem).toBeNull();
    expect(state.grade).toBeCloseTo(0.0403, 4);
    expect(state.tiles.map((t) => [t.entryHeight, t.exitHeight].map((h) => +h.toFixed(6)))).toEqual([
      [0, 10],
      [10, 20],
      [20, 30],
      [30, 40],
      [40, 50],
      [50, 60],
    ]);
    expect(state.tiles[0].grade).toBeCloseTo(0.0403, 4);
    expect(state.tiles[0].effectiveGrade).toBeCloseTo(0.0403, 4);
    expect(state.tiles.some((t) => t.steep)).toBe(false);
  });

  it('marks tiles steeper than the limit: 4 straights climb 15 ÷ 248 = 6.05%', () => {
    const ramp = [{ id: 'r', tileIds: ids(row(4)) }];
    const [steep] = rampStates(system, layout(joined(4), ramp));
    expect(steep.tiles[0].effectiveGrade).toBeCloseTo(0.0605, 4);
    expect(steep.tiles.every((t) => t.steep)).toBe(true);
    const [allowed] = rampStates(system, layout(joined(4), ramp, 6.1));
    expect(allowed.tiles.some((t) => t.steep)).toBe(false);
  });

  it('shares the rise by track length, and adds curve drag on curves', () => {
    // A straight on the south lane (straight-offset turned 180°: W −1 to E +1), then an R249 curve from W −1 to NE +1,
    // between a level 0 straight on that lane to the west and a level 1 straight on it to the NE.
    // Track: 248 + 249·π/3 (260.75) = 508.75 mm, so the grade is 60 ÷ 508.75 = 11.79% all along: the straight rises
    // 248 × 0.1179 = 29.25 mm, the curve 30.75 mm. With 4.445 ÷ 249 = 1.79% drag, the curve's effective grade is 13.58%.
    const tiles = [
      tile('in', -1, 0, 'straight-offset', 3),
      tile('a', 0, 0, 'straight-offset', 3),
      tile('b', 1, 0, 'curve-r249'),
      tile('out', 2, -1, 'straight-offset', 2, 1),
    ];
    const [state] = rampStates(system, layout(tiles, [{ id: 'r', tileIds: ['a', 'b'] }], 13.5));
    expect(state.problem).toBeNull();
    expect(state.grade).toBeCloseTo(0.1179, 4);
    const [straight, curve] = state.tiles;
    expect(straight.exitHeight).toBeCloseTo(29.25, 2);
    expect(straight.effectiveGrade).toBeCloseTo(0.1179, 4);
    expect(curve.grade).toBeCloseTo(0.1179, 4);
    expect(curve.effectiveGrade).toBeCloseTo(0.1358, 4);
    expect([straight.steep, curve.steep]).toEqual([false, true]);
    // A spacer under each track, shaped like it, from the tile's lower height to its upper one.
    expect(straight.spacers).toEqual([{ shape: 'straight', radius: Infinity, hand: null, length: 248, baseHeight: 0, topHeight: straight.exitHeight }]);
    expect(curve.spacers).toMatchObject([{ shape: 'curve', radius: 249, hand: 'left', baseHeight: straight.exitHeight, topHeight: 60 }]);
  });

  it('names which way a spacer turns or shifts going uphill: a curve flips when the ramp climbs the other way', () => {
    // An R249 curve from W −1 to NE +1 between a straight on each end; it turns left going from W to NE.
    const tiles = [tile('w', -1, 0, 'straight-offset', 3), tile('c', 0, 0, 'curve-r249'), tile('ne', 1, -1, 'straight-offset', 2, 1)];
    const hand = (ts: PlacedTile[]) => rampStates(system, layout(ts, [{ id: 'r', tileIds: ['c'] }]))[0].tiles[0].spacers[0].hand;
    const swap = (ts: PlacedTile[], a: string, b: string) =>
      ts.map((t) => (t.id === a ? { ...t, level: 1 } : t.id === b ? { ...t, level: 0 } : t));
    expect(hand(tiles)).toBe('left');
    expect(hand(swap(tiles, 'w', 'ne'))).toBe('right'); // climbing from NE to W
    // An S-track (left) from W 0 to E −1, the north lane: turned end for end it's the same shape, so the same spacer.
    const s = [tile('ground', -1, 0), tile('s', 0, 0, 's-track-L'), tile('upper', 1, 0, 'straight-offset', 0, 1)];
    const sHand = (ts: PlacedTile[]) => rampStates(system, layout(ts, [{ id: 'r', tileIds: ['s'] }]))[0].tiles[0].spacers[0];
    expect(sHand(s)).toMatchObject({ shape: 's-track', radius: 481, hand: 'left' });
    expect(sHand(swap(s, 'ground', 'upper'))).toMatchObject({ shape: 's-track', hand: 'left' });
  });

  it('puts a spacer under each track of double track, both between the same heights', () => {
    const tiles = [tile('ground', -1, 0), tile('d0', 0, 0, 'straight-double'), tile('d1', 1, 0, 'straight-double'), tile('upper', 2, 0, 'straight', 0, 1)];
    const [state] = rampStates(system, layout(tiles, [{ id: 'r', tileIds: ['d0', 'd1'] }]));
    expect(state.tiles.map((t) => t.spacers.map((s) => [s.shape, s.baseHeight, s.topHeight]))).toEqual([
      [
        ['straight', 0, 30],
        ['straight', 0, 30],
      ],
      [
        ['straight', 30, 60],
        ['straight', 30, 60],
      ],
    ]);
  });

  it('has no direction of its own: the heights follow the levels at its ends', () => {
    const ramp = [{ id: 'r', tileIds: ['s1', 's0'] }]; // stored either way round
    const [up] = rampStates(system, layout(joined(2), ramp));
    expect(up.tiles.map((t) => [t.tileId, t.entryEdge, t.exitEdge, t.entryHeight, t.exitHeight])).toEqual([
      ['s0', 3, 0, 0, 30],
      ['s1', 3, 0, 30, 60],
    ]);
    // Swap the levels at the ends and the ramp climbs the other way.
    const swapped = joined(2).map((t) => (t.id === 'ground' ? { ...t, level: 1 } : t.id === 'upper' ? { ...t, level: 0 } : t));
    const [down] = rampStates(system, layout(swapped, ramp));
    expect(down.tiles.map((t) => [t.tileId, t.entryEdge, t.exitEdge, t.entryHeight, t.exitHeight])).toEqual([
      ['s1', 0, 3, 0, 30],
      ['s0', 0, 3, 30, 60],
    ]);
    // A single tile too: it climbs from whichever edge meets the lower level.
    const one = (ts: PlacedTile[]) => rampStates(system, layout(ts, [{ id: 'r', tileIds: ['s0'] }]))[0].tiles[0];
    const single = joined(1);
    expect(one(single)).toMatchObject({ entryEdge: 3, exitEdge: 0, entryHeight: 0, exitHeight: 60 });
    const flipped = single.map((t) => (t.id === 'ground' ? { ...t, level: 1 } : t.id === 'upper' ? { ...t, level: 0 } : t));
    expect(one(flipped)).toMatchObject({ entryEdge: 0, exitEdge: 3, entryHeight: 0, exitHeight: 60 });
  });

  it('shows why a ramp no longer works, keeping it', () => {
    const ramps = [
      { id: 'gone', tileIds: ['s0', 'deleted'] },
      { id: 'turned', tileIds: ['s1', 's2'] },
      { id: 'loose', tileIds: ['s4'] },
    ];
    const tiles = [...row(5)].map((t) => (t.id === 's2' ? { ...t, rotation: 1 } : t));
    const states = rampStates(system, layout(tiles, ramps));
    expect(states.map((s) => [s.letter, s.problem, s.tiles.length])).toEqual([
      ['A', 'A tile of the ramp was deleted.', 0],
      ['B', 'Track leaves tile 2 (Straight) through a side edge; on a ramp all track runs along the chain.', 0],
      ['C', "The track at one end of tile 1 (Straight) doesn't run into another tile. A ramp joins track on one level to track on another.", 0],
    ]);
  });

  it('letters ramps A to Z, then numbers them', () => {
    expect([0, 1, 25, 26].map(rampLetter)).toEqual(['A', 'B', 'Z', '27']);
  });
});

describe('ramp heights and grades, Rokuhan Z', () => {
  const rokuhan = appSystem(ROKUHAN_Z);
  const zLayout = (tiles: PlacedTile[], ramps: RampLayout['ramps']) => ({ tiles, ramps, gradeLimit: ROKUHAN_Z.defaultGradeLimit });

  it('climbs 50 mm: 6 straights at 50 ÷ (6 × 220) = 3.79%, within the 4% limit; 5 at 50 ÷ 1100 = 4.55%, steep', () => {
    const [six] = rampStates(rokuhan, zLayout(joined(6), [{ id: 'r', tileIds: ids(row(6)) }]));
    expect(six.problem).toBeNull();
    expect(six.grade).toBeCloseTo(0.0379, 4);
    expect(six.tiles[5].exitHeight).toBeCloseTo(50, 6);
    expect(six.tiles.some((t) => t.steep)).toBe(false);
    const [five] = rampStates(rokuhan, zLayout(joined(5), [{ id: 'r', tileIds: ids(row(5)) }]));
    expect(five.grade).toBeCloseTo(0.0455, 4);
    expect(five.tiles.every((t) => t.steep)).toBe(true);
  });

  it('puts a lane-change curve spacer under a lane-change curve, adding 3.2 ÷ 165.5 = 1.93% curve drag', () => {
    // The curve runs from W0 to NE+1 (turning left), between a level 0 straight to the west and a level 1 offset
    // straight to the NE. One tile climbs 50 mm over its 43.3 + 165.5·π/3 = 216.6 mm: 23.08%, 25.02% with drag.
    const tiles = [tile('in', -1, 0), tile('c', 0, 0, 'lane-curve-L'), tile('out', 1, -1, 'straight-offset', 2, 1)];
    const [state] = rampStates(rokuhan, zLayout(tiles, [{ id: 'r', tileIds: ['c'] }]));
    expect(state.problem).toBeNull();
    const [curve] = state.tiles;
    expect(curve.grade).toBeCloseTo(0.2308, 4);
    expect(curve.effectiveGrade).toBeCloseTo(0.2502, 4);
    expect(curve.spacers).toMatchObject([{ shape: 'lane-curve', radius: 165.5, hand: 'left', baseHeight: 0, topHeight: 50 }]);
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
    const tiles = joined(2);
    const l = layout(tiles, [{ id: 'r', tileIds: ['s0', 's1'] }]);
    const ends = checkConnections(system, tiles, rampTilesById(rampStates(system, l)));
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
});
