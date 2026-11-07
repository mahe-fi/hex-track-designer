import { describe, expect, it } from 'vitest';
import { checkConnections } from './connections';
import { rampParts } from '../bom/rampParts';
import { levelSupports } from '../bom/levelSupports';
import type { PlacedTile } from './layout';
import {
  chainOrder,
  chainRuns,
  conflictIds,
  curveDrag,
  makeRamp,
  rampConflictIds,
  rampLetter,
  rampStates,
  rampHeights,
  removeRamp,
  type RampLayout,
} from './ramps';
import { KATO_N, ROKUHAN_Z, ROKUHAN_Z_L } from '../testing/systems';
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
const problemOf = (r: ReturnType<typeof chainRuns>) => ('problem' in r ? r.problem : null);
/** The edges each run goes through, tile by tile, as [tile, from edge, to edge]. */
const runEdges = (r: ReturnType<typeof chainRuns>) => ('problem' in r ? r.problem : r.runs.map((run) => run.map((p) => [p.tile, p.from.edge, p.to.edge])));
/** The ramp's tile ids, low end first, after making it from `selected`; or the problem. */
const made = (tiles: PlacedTile[], selected: string[], ramps: RampLayout['ramps'] = []) => {
  const result = makeRamp(system, layout(tiles, ramps), selected);
  return 'layout' in result ? result.layout : result.problem;
};
const rampIds = (l: RampLayout | string) => (typeof l === 'string' ? l : l.ramps[l.ramps.length - 1].tileIds);

describe('curve drag, Hex TRAK', () => {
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
    expect(problemOf(chainRuns(system, loop))).toBeNull();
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

describe('following the track through a chain', () => {
  it('follows the track W to E along a row of straights, as one run', () => {
    expect(runEdges(chainRuns(system, row(3)))).toEqual([
      [
        [0, 3, 0],
        [1, 3, 0],
        [2, 3, 0],
      ],
    ]);
  });

  it('follows the track round a curve', () => {
    // A straight at (0,0); a curve at (1,0) from W to NE (edges 3 → 5); then (2,-1), NE of the curve, a straight turned
    // twice to run SW–NE (edges 2 and 5).
    expect(runEdges(chainRuns(system, [tile('a', 0, 0), tile('b', 1, 0, 'curve-r216'), tile('c', 2, -1, 'straight', 2)]))).toEqual([
      [
        [0, 3, 0],
        [1, 3, 5],
        [2, 2, 5],
      ],
    ]);
  });

  it('finds a run per track of double track, and takes a single tile and tiles on different levels', () => {
    const double = chainRuns(system, [0, 1, 2].map((q) => tile(`d${q}`, q, 0, 'straight-double')));
    expect('runs' in double && double.runs.map((run) => run.length)).toEqual([3, 3]);
    expect(runEdges(chainRuns(system, [tile('a', 0, 0, 'curve-r216')]))).toEqual([[[0, 3, 5]]]);
    expect(problemOf(chainRuns(system, [tile('a', 0, 0), tile('b', 1, 0, 'straight', 0, 1)]))).toBeNull();
  });

  it('ends a run where its track leaves through a side edge, and starts another', () => {
    // The curve at (1,0) leaves NE (edge 5), not E towards the third tile: runs straight + curve, then the third straight.
    expect(runEdges(chainRuns(system, [tile('a', 0, 0), tile('b', 1, 0, 'curve-r216'), tile('c', 2, 0)]))).toEqual([
      [
        [0, 3, 0],
        [1, 3, 5],
      ],
      [[2, 3, 0]],
    ]);
  });

  it('refuses tiles that are not neighbours, or two on one hex', () => {
    expect(problemOf(chainRuns(system, [tile('a', 0, 0), tile('b', 2, 0)]))).toBe(
      "tile 1 (Straight) and tile 2 (Straight) don't share an edge.",
    );
    expect(problemOf(chainRuns(system, [tile('a', 0, 0), tile('b', 1, 0), tile('c', 0, 0)]))).toBe(
      'tile 1 (Straight) and tile 3 (Straight) are on the same hex.',
    );
  });

  it('refuses tiles with only a junction, and scenery tiles with no track', () => {
    expect(problemOf(chainRuns(system, [tile('a', 0, 0), tile('t', 1, 0, 'turnout4-L')]))).toBe(
      "tile 2 (#4 turnout, left) has only a turnout, crossover or wye, and those can't climb.",
    );
    expect(problemOf(chainRuns(system, [tile('a', 0, 0), tile('x', 1, 0, 'scenery')]))).toBe('tile 2 (Scenery) has no track.');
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
    const ends = checkConnections(system, l.tiles, rampHeights(system, l, rampStates(system, l)));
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

  it('needs track through the whole run: none may leave through a side edge or change lane at a joint', () => {
    // The curve at (1,0) leaves NE (edge 5), not E towards the third tile: as a selection, no run of track; as a ramp
    // whose middle tile was swapped for the curve, broken.
    const tiles = [tile('ground', -1, 0), tile('a', 0, 0), tile('b', 1, 0, 'curve-r216'), tile('c', 2, 0), tile('upper', 3, 0, 'straight', 0, 1)];
    expect(made(tiles, ['a', 'b', 'c'])).toMatch(/^The tiles don't form one run of track/);
    expect(rampStates(system, layout(tiles, [{ id: 'r', tileIds: ['a', 'b', 'c'] }]))[0].problem).toBe(
      'No track runs through the whole ramp: it leaves tile 2 (Curve R216) through a side edge.',
    );
    // The plain straight leaves at E 0; the offset straight comes in at W +1, which meets E −1.
    const shifted = [tile('ground', -1, 0), tile('a', 0, 0), tile('b', 1, 0, 'straight-offset'), tile('upper', 2, 0, 'straight', 0, 1)];
    expect(rampStates(system, layout(shifted, [{ id: 'r', tileIds: ['a', 'b'] }]))[0].problem).toBe(
      "The track doesn't line up between tile 1 (Straight) and tile 2 (Straight, offset).",
    );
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

  it('ignores tiles parked on top of others at its ends, and follows the track on through the tiles of other ramps', () => {
    // A level 1 straight parked on the ground straight doesn't make the west end level 1 as well.
    const parked = [...joined(2), tile('parked', -1, 0)].map((t) => (t.id === 'parked' ? { ...t, level: 0 } : t));
    expect(rampIds(made(parked, ['s0', 's1']))).toEqual(['s0', 's1']);
    // With s0 already a ramp (broken: both its ends meet level 0), the track from the ground straight through s0 and s1
    // to the level 1 straight runs through all of that ramp, so it climbs there, not in a ramp of s1.
    expect(made(joined(2), ['s1'], [{ id: 'r', tileIds: ['s0'] }])).toBe('Track on tile 1 (Straight) already climbs in ramp A.');
  });

  it('says why when the selection is no run of track or is a ramp already', () => {
    const tiles = [...joined(3), tile('x', 5, 5)];
    expect(made(tiles, ['s0', 's1', 'x'])).toBe(
      "The tiles don't form one run of track: it must run through them all, from one end to the other, without branching or closing into a loop.",
    );
    expect(made(tiles, ['s2', 's1', 's0'], [{ id: 'r', tileIds: ['s0', 's1', 's2'] }])).toBe('These tiles are a ramp already.');
  });

  it('refuses a longer ramp over the track another ramp climbs, which keeps working', () => {
    // Ramp A climbs s0 and s1 from the ground straight to the level 1 straight. A longer run from a level 0 straight
    // further west, through the ground straight, is the same track: it climbs in A, the first ramp it runs through.
    const tiles = [tile('far', -2, 0), ...joined(2)];
    expect(made(tiles, ['ground', 's0', 's1'], [{ id: 'a', tileIds: ['s0', 's1'] }])).toBe(
      'Track on tile 2 (Straight) already climbs in ramp A.',
    );
  });

  it('lets a track climb in one ramp only: a second ramp climbing it is broken', () => {
    const [a, b] = rampStates(system, layout(joined(2), [{ id: 'a', tileIds: ['s0', 's1'] }, { id: 'b', tileIds: ['s1', 's0'] }]));
    expect([a.problem, b.problem]).toEqual([null, 'Track on tile 1 (Straight) already climbs in ramp A.']);
  });

  it('removes a ramp, leaving the tiles alone', () => {
    const l = layout(row(2), [{ id: 'r', tileIds: ['s0', 's1'] }]);
    const removed = removeRamp(l, 'r');
    expect(removed.ramps).toEqual([]);
    expect(removed.tiles).toBe(l.tiles);
  });
});

describe('ramp heights and grades, Hex TRAK', () => {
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
    // Both tracks run from level 0 to level 1, so both climb (see the level track tests below for one that doesn't).
    const tiles = [
      tile('ground', -1, 0, 'straight-double'),
      tile('d0', 0, 0, 'straight-double'),
      tile('d1', 1, 0, 'straight-double'),
      tile('upper', 2, 0, 'straight-double', 0, 1),
    ];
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
      ['B', "The track doesn't line up between tile 1 (Straight) and tile 2 (Straight).", 0],
      ['C', "The track at one end of tile 1 (Straight) doesn't run into another tile. A ramp joins track on one level to track on another.", 0],
    ]);
  });

  it('letters ramps A to Z, then numbers them', () => {
    expect([0, 1, 25, 26].map(rampLetter)).toEqual(['A', 'B', 'Z', '27']);
  });
});

describe('ramp heights and grades, Z Hex Track 220', () => {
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

describe('ramp heights and grades, Z Hex Track 275', () => {
  const zl = appSystem(ROKUHAN_Z_L);
  const zlLayout = (tiles: PlacedTile[], ramps: RampLayout['ramps']) => ({ tiles, ramps, gradeLimit: ROKUHAN_Z_L.defaultGradeLimit });

  it('climbs 50 mm: 5 straights at 50 ÷ (5 × 275) = 3.64%, within the 4% limit; 4 at 50 ÷ 1100 = 4.55%, steep', () => {
    const [five] = rampStates(zl, zlLayout(joined(5), [{ id: 'r', tileIds: ids(row(5)) }]));
    expect(five.problem).toBeNull();
    expect(five.grade).toBeCloseTo(0.0364, 4);
    expect(five.tiles.some((t) => t.steep)).toBe(false);
    expect(five.tiles[0].spacers).toMatchObject([{ shape: 'straight', length: 275 }]);
    const [four] = rampStates(zl, zlLayout(joined(4), [{ id: 'r', tileIds: ids(row(4)) }]));
    expect(four.grade).toBeCloseTo(0.0455, 4);
    expect(four.tiles.every((t) => t.steep)).toBe(true);
  });

  it('puts a curve spacer under the curve, S25 lead-ins and all, adding 3.2 ÷ 195 = 1.64% curve drag', () => {
    // The curve runs from W0 to NE0 (turning left), between a level 0 straight to the west and a level 1 straight to the
    // NE. One tile climbs 50 mm over its 25 + 195 · π/3 + 25 = 254.20 mm: 19.67%, 21.31% with drag.
    const tiles = [tile('in', -1, 0), tile('c', 0, 0, 'curve-r195'), tile('out', 1, -1, 'straight', 2, 1)];
    const [state] = rampStates(zl, zlLayout(tiles, [{ id: 'r', tileIds: ['c'] }]));
    expect(state.problem).toBeNull();
    const [curve] = state.tiles;
    expect(curve.grade).toBeCloseTo(0.1967, 4);
    expect(curve.effectiveGrade).toBeCloseTo(0.2131, 4);
    expect(curve.spacers).toHaveLength(1);
    expect(curve.spacers[0]).toMatchObject({ shape: 'curve', radius: 195, hand: 'left', baseHeight: 0, topHeight: 50 });
    expect(curve.spacers[0].length).toBeCloseTo(254.2, 1);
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
    const ends = checkConnections(system, tiles, rampHeights(system, l, rampStates(system, l)));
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

describe('ramp tiles with level track beside the climbing track, Hex TRAK', () => {
  const statusOf = (l: RampLayout, id: string, edge: number, offset: number) =>
    checkConnections(system, l.tiles, rampHeights(system, l, rampStates(system, l))).find(
      (e) => e.tileId === id && e.port.edge === edge && e.port.offset === offset,
    )?.status;

  it('climbs the straight of a straight + curve tile and keeps its curve level', () => {
    // The tile at (0,0): a curve W0 → NE0 and a straight W−1 → E+1. To the west, a level 0 double straight turned
    // round (E ports 0 and +1) meets both; to the east a level 1 straight on the outer lanes meets the straight only.
    const tiles = [
      tile('west', -1, 0, 'straight-double', 3),
      tile('x', 0, 0, 'curve-r216-outer-straight-L'),
      tile('east', 1, 0, 'straight-outer-lanes', 0, 1),
    ];
    const l = made(tiles, ['x']) as RampLayout;
    const [state] = rampStates(system, l);
    expect(state.problem).toBeNull();
    const [x] = state.tiles;
    // Track order: the curve, then the straight. Only the straight climbs, and gets a spacer, 0 to 60 mm.
    expect(x.rising).toEqual([false, true]);
    expect(x.spacers.map((sp) => [sp.shape, sp.baseHeight, sp.topHeight])).toEqual([['straight', 0, 60]]);
    // The grade is the straight's alone: 60 ÷ 248.
    expect(state.grade).toBeCloseTo(60 / 248, 6);
    // The curve meets the west tile on level 0; the straight meets it at 0 mm and the east tile at 60 mm.
    expect([statusOf(l, 'x', 3, 0), statusOf(l, 'x', 3, -1), statusOf(l, 'x', 0, 1)]).toEqual(['connected', 'connected', 'connected']);
    // The curve's NE end leads nowhere: open.
    expect(statusOf(l, 'x', 5, 0)).toBe('open');
  });

  describe('a turnout beside the climbing curve', () => {
    // The user's layout of 2026-11-05: a #4 turnout + curve tile turned by 2, its curve running W0 → NW0 and its turnout
    // W−1 → E0 / E+1. West, a level 0 double S-track meets the curve and the turnout; the curve climbs on through two
    // R216 curves to a level 1 straight.
    const tiles = [
      tile('west', -2, -2, 's-track-double-R'),
      tile('x', -1, -2, 'turnout4-curve-L', 2),
      tile('c1', 0, -3, 'curve-r216', 3),
      tile('c2', 1, -3, 'curve-r216', 4),
      tile('upper', 1, -2, 'straight', 1, 1),
    ];

    it('climbs the curve and keeps the turnout on the low level, with no spacer', () => {
      const l = made(tiles, ['x', 'c1', 'c2']) as RampLayout;
      const [state] = rampStates(system, l);
      expect(state.problem).toBeNull();
      expect(state.tiles.map((t) => [t.tileId, t.rising])).toEqual([
        ['x', [true]],
        ['c1', [true]],
        ['c2', [true]],
      ]);
      // Three R216 curves: 60 mm over 3 · 216·π/3 = 216·π mm. One spacer per tile, under the curve.
      expect(state.grade).toBeCloseTo(60 / (216 * Math.PI), 6);
      expect(state.tiles.map((t) => t.spacers.map((sp) => sp.shape))).toEqual([['curve'], ['curve'], ['curve']]);
      // The turnout meets the S-track on level 0; its E ends lead nowhere.
      expect([statusOf(l, 'x', 3, -1), statusOf(l, 'x', 3, 0), statusOf(l, 'x', 0, 0), statusOf(l, 'x', 0, 1)]).toEqual([
        'connected',
        'connected',
        'open',
        'open',
      ]);
    });

    it('joins the turnout to level 0 track beyond it', () => {
      const l = made([...tiles, tile('east', 0, -2)], ['x', 'c1', 'c2']) as RampLayout;
      expect(rampStates(system, l)[0].problem).toBeNull();
      expect(statusOf(l, 'x', 0, 0)).toBe('connected');
    });

    it('refuses a turnout that meets track on another level', () => {
      expect(made([...tiles, tile('east', 0, -2, 'straight', 0, 1)], ['x', 'c1', 'c2'])).toBe(
        "The junction on tile 1 (#4 turnout + curve, left) meets track on another level; on a ramp tile it must stay on the ramp's low level.",
      );
    });
  });

  it('keeps level track on the upper level on a flat spacer the full level height', () => {
    // Double straight (W0 → E0, W+1 → E−1) on two tiles. West: lane 0 meets a level 0 straight, lane +1 a level 1
    // offset straight on the same hex. East: a level 1 double straight meets both. Lane 0 climbs; lane +1 stays on level 1.
    const tiles = [
      tile('g', -1, 0),
      tile('u', -1, 0, 'straight-offset', 0, 1),
      tile('d0', 0, 0, 'straight-double'),
      tile('d1', 1, 0, 'straight-double'),
      tile('east', 2, 0, 'straight-double', 0, 1),
    ];
    const l = made(tiles, ['d0', 'd1']) as RampLayout;
    const [state] = rampStates(system, l);
    expect(state.problem).toBeNull();
    expect(state.tiles.map((t) => t.rising)).toEqual([
      [true, false],
      [true, false],
    ]);
    // 60 mm over two straights: 30 mm each; the level track's spacers are flat at 60 mm.
    expect(state.tiles.map((t) => t.spacers.map((sp) => [sp.baseHeight, sp.topHeight, sp.hand]))).toEqual([
      [
        [0, 30, null],
        [60, 60, null],
      ],
      [
        [30, 60, null],
        [60, 60, null],
      ],
    ]);
    expect([statusOf(l, 'd0', 3, 0), statusOf(l, 'd0', 3, 1), statusOf(l, 'd1', 0, 0), statusOf(l, 'd1', 0, -1)]).toEqual([
      'connected',
      'connected',
      'connected',
      'connected',
    ]);
    // Between the two ramp tiles, the climbing track meets at 30 mm and the level track at 60 mm.
    expect([statusOf(l, 'd0', 0, 0), statusOf(l, 'd0', 0, -1)]).toEqual(['connected', 'connected']);
  });

  it('climbs one of two parallel straights onto a level 1 tile lying over the level 0 track the other keeps to', () => {
    // From level 0 track to the west, a double straight (W0 → E0, W+1 → E−1). East, on one hex: a level 0 straight
    // carrying lane 0 on, and above it a level 1 offset straight (W+1) that only lane +1's end meets.
    const tiles = [
      tile('west', -1, 0, 'straight-double'),
      tile('d', 0, 0, 'straight-double'),
      tile('below', 1, 0),
      tile('above', 1, 0, 'straight-offset', 0, 1),
    ];
    const l = made(tiles, ['d']) as RampLayout;
    const [state] = rampStates(system, l);
    expect(state.problem).toBeNull();
    expect(state.tiles[0].rising).toEqual([false, true]);
    expect(state.tiles[0].spacers.map((sp) => [sp.baseHeight, sp.topHeight])).toEqual([[0, 60]]);
    // Lane 0 meets the level 0 straight at 0 mm, lane +1 the level 1 tile at 60 mm, and both meet the west tile at 0.
    expect([statusOf(l, 'd', 0, 0), statusOf(l, 'd', 0, -1), statusOf(l, 'below', 3, 0), statusOf(l, 'above', 3, 1)]).toEqual([
      'connected',
      'connected',
      'connected',
      'connected',
    ]);
    expect([statusOf(l, 'd', 3, 0), statusOf(l, 'd', 3, 1)]).toEqual(['connected', 'connected']);
    // Levels crossing on the east hex is fine: it isn't a ramp hex. The level 1 tile stands on the level 0 one.
    expect(conflictIds(l).size).toBe(0);
    expect(levelSupports(system, l).unsupported).toEqual([]);
  });

  it('refuses tracks that climb opposite ways', () => {
    // West: lane 0 on level 0, lane +1 on level 1; east the other way round.
    const tiles = [
      tile('g', -1, 0),
      tile('u', -1, 0, 'straight-offset', 0, 1),
      tile('d0', 0, 0, 'straight-double'),
      tile('e1', 1, 0, 'straight', 0, 1),
      tile('e0', 1, 0, 'straight-offset'), // W+1 meets the double straight's E−1
    ];
    expect(made(tiles, ['d0'])).toBe("The ramp's tracks climb different ways.");
  });

  it('still makes double track climb together when both tracks join the two levels', () => {
    const tiles = [tile('g', -1, 0, 'straight-double'), tile('d0', 0, 0, 'straight-double'), tile('u', 1, 0, 'straight-double', 0, 1)];
    const [state] = rampStates(system, made(tiles, ['d0']) as RampLayout);
    expect(state.tiles[0].rising).toEqual([true, true]);
    expect(state.tiles[0].spacers).toHaveLength(2);
  });
});

describe('a ramp whose track runs on through another ramp, Hex TRAK', () => {
  // The user's layout of 2026-11-05. Ramp A starts on a double curve at (−4,−1) and climbs its outer lane east, over a
  // second double curve, a double S-track, the curve of a #4 turnout + curve tile and two R216 curves, to a level 1
  // straight. Ramp B comes back down from level 1 to the same double curve: it climbs its inner lane the other way,
  // from A's level inner lane, over a double curve at (−4,0) and three double straights to a level 1 R216 curve. The
  // other lane of B's tiles is level 0 track, joining A's low end to a level 0 offset straight; A's level inner lane
  // ends at the turnout, on level 0.
  const tiles = [
    tile('d1', -4, 0, 'curve-double', 1),
    tile('a1', -4, -1, 'curve-double', 2),
    tile('a2', -3, -2, 'curve-double', 3),
    tile('a3', -2, -2, 's-track-double-R'),
    tile('a4', -1, -2, 'turnout4-curve-L', 2),
    tile('a5', 0, -3, 'curve-r216', 3),
    tile('a6', 1, -3, 'curve-r216', 4),
    tile('top', 1, -2, 'straight', 1, 1),
    tile('top2', 1, -1, 'curve-r216', 5, 1),
    tile('top3', 0, 0, 'curve-r216', 0, 1),
    tile('d2', -3, 0, 'straight-double', 3),
    tile('d3', -2, 0, 'straight-double', 3),
    tile('d4', -1, 0, 'straight-double', 3),
    tile('low', 0, 0, 'straight-offset', 3),
  ];
  const rampA = { id: 'a', tileIds: ['a1', 'a2', 'a3', 'a4', 'a5', 'a6'] };

  it('makes the way back down a second ramp, climbing the double curve\'s other lane the other way', () => {
    const l = made(tiles, ['a1', 'd1', 'd2', 'd3', 'd4'], [rampA]) as RampLayout;
    expect(typeof l).toBe('object');
    const [a, b] = rampStates(system, l);
    expect([a.problem, b.problem]).toEqual([null, null]);
    // B's low end is on the double curve A starts on, where it meets A's level inner lane.
    expect(b.ramp.tileIds).toEqual(['a1', 'd1', 'd2', 'd3', 'd4']);
    // Track order on a double curve: inner R216, then outer R249. A climbs the outer lane, B the inner one.
    expect(a.tiles[0].rising).toEqual([false, true]);
    expect(b.tiles.map((t) => t.rising)).toEqual([
      [true, false],
      [true, false],
      [true, false],
      [true, false],
      [true, false],
    ]);
    // B: two R216 arcs and three straights, 2 · 216·π/3 + 3 · 248 = 1196.4 mm for 60 mm: 5.01%.
    expect(b.grade).toBeCloseTo(60 / ((2 * 216 * Math.PI) / 3 + 3 * 248), 6);
    // Opposite ways over the shared tile: A's outer lane rises from its W end, B's inner lane from its E end.
    expect(a.tiles[0].entryEdge).not.toBe(b.tiles[0].entryEdge);
    // Every track end that meets another meets it at the same height. Open: the turnout's two E ends and the offset
    // straight's E end, where the layout isn't finished.
    const ends = checkConnections(system, l.tiles, rampHeights(system, l, [a, b]));
    expect(ends.filter((e) => e.status === 'mismatch')).toEqual([]);
    expect(ends.filter((e) => e.status === 'open').map((e) => e.tileId).sort()).toEqual(['a4', 'a4', 'low']);
  });

  it('also ends the way back down on the double curve next to it, running on over A\'s level lane to the turnout', () => {
    const l = made(tiles, ['d1', 'd2', 'd3', 'd4'], [rampA]) as RampLayout;
    expect(typeof l).toBe('object');
    expect(rampStates(system, l).map((s) => s.problem)).toEqual([null, null]);
  });
});

describe('two ramps sharing tiles, Z Hex Track 220', () => {
  const rokuhan = appSystem(ROKUHAN_Z);
  // The user's layout of 2026-11-01, a U-turn whose bottom is on level 1: double track on the outer lanes runs east
  // from a level 0 straight at (−3,0) over a straight at (−2,0) to a tile at (−1,0) where its lanes part (two R165.5
  // curves). The lower lane turns south-east and climbs (ramp A) to the level 1 U-turn; the upper lane turns
  // north-east and comes back down from it. The second ramp, B, shares the first two tiles with A.
  const t = (id: string, typeId: string, q: number, r: number, rotation: number, level: number): PlacedTile => ({ id, typeId, q, r, rotation, level });
  const tiles = [
    t('start', 'straight-outer-lanes', -3, 0, 0, 0),
    t('both', 'straight-outer-lanes', -2, 0, 0, 0),
    t('split', 'z023', -1, 0, 0, 0),
    t('up1', 'curve-r215', 0, -1, 3, 0),
    t('low1', 'curve-r215', -1, 1, 1, 0),
    t('low2', 'straight-offset', 0, 1, 3, 0),
    t('up2', 'straight-offset', 1, -1, 0, 0),
    t('up3', 'straight-offset', 2, -1, 0, 0),
    t('low3', 'straight-offset', 1, 1, 3, 0),
    t('u1', 'curve-r215', 2, 1, 0, 1),
    t('u2', 'curve-r215', 3, -1, 4, 1),
    t('u3', 'curve-r215', 3, 0, 5, 1),
  ];
  const rampA = { id: 'a', tileIds: ['both', 'split', 'low1', 'low2', 'low3'] };
  const make = (l: RampLayout, ids: string[]) => {
    const result = makeRamp(rokuhan, l, ids);
    return 'layout' in result ? result.layout : result.problem;
  };

  it('makes the way back down a second ramp over the tiles the first one starts on', () => {
    const l = make({ tiles, ramps: [rampA], gradeLimit: 4 }, ['both', 'split', 'up1', 'up2', 'up3']) as RampLayout;
    expect(typeof l).toBe('object');
    const [a, b] = rampStates(rokuhan, l);
    expect([a.problem, b.problem]).toEqual([null, null]);
    expect(b.ramp.tileIds).toEqual(['both', 'split', 'up1', 'up2', 'up3']);
    // On the shared tiles each ramp climbs its own lane, and lists only that lane's spacer; B's tiles say where their
    // base tile is counted.
    expect(a.tiles.slice(0, 2).map((rt) => [rt.rising, rt.spacers.length, rt.sharedWith])).toEqual([
      [[true, false], 1, undefined],
      [[true, false], 1, undefined],
    ]);
    expect(b.tiles.slice(0, 2).map((rt) => [rt.rising, rt.spacers.length, rt.sharedWith])).toEqual([
      [[false, true], 1, 'A1'],
      [[false, true], 1, 'A2'],
    ]);
    // Every track end on the shared tiles joins: both lanes at 0 mm from the start straight, then each at its own ramp's
    // height. Only the start straight's far ends are open; nothing mismatches.
    const ends = checkConnections(rokuhan, l.tiles, rampHeights(rokuhan, l, [a, b]));
    expect(ends.filter((e) => e.status === 'mismatch')).toEqual([]);
    expect(ends.filter((e) => e.status === 'open').map((e) => e.tileId)).toEqual(['start', 'start']);
  });

  it('counts a shared tile\'s base tile once in the ramp parts', () => {
    const l = make({ tiles, ramps: [rampA], gradeLimit: 4 }, ['both', 'split', 'up1', 'up2', 'up3']) as RampLayout;
    const parts = rampParts(rampStates(rokuhan, l));
    expect(parts.baseTiles).toBe(8); // 5 tiles in A, 3 more in B
    expect(parts.spacers).toBe(10); // one climbing spacer per ramp tile
  });
});
