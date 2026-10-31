import { describe, expect, it } from 'vitest';
import { checkConnections, countEnds, type TrackEnd } from './connections';
import { KATO_N } from '../testing/systems';
import { appSystem } from '../testing/appSystems';

const system = appSystem(KATO_N);

const tile = (id: string, typeId: string, q: number, r: number, rotation = 0, level = 0) => ({ id, typeId, q, r, rotation, level });

/** "tileId edge:offset status" for each end, sorted, so expectations read like a table. */
const summary = (ends: TrackEnd[]) => ends.map((e) => `${e.tileId} ${e.port.edge}:${e.port.offset} ${e.status}`).sort();

describe('connection check', () => {
  it('connects two straights side by side, leaving the outer ends open', () => {
    // A straight runs W (edge 3) to E (edge 0); the hex east of (0,0) is (1,0).
    expect(summary(checkConnections(system, [tile('a', 'straight', 0, 0), tile('b', 'straight', 1, 0)]))).toEqual([
      'a 0:0 connected',
      'a 3:0 open',
      'b 0:0 open',
      'b 3:0 connected',
    ]);
  });

  it('flags track that meets its neighbour in another lane, from both sides', () => {
    // 'straight-offset' runs from W+1 to E-1, so its west end is one lane north of the plain straight's east end.
    expect(summary(checkConnections(system, [tile('a', 'straight', 0, 0), tile('b', 'straight-offset', 1, 0)]))).toEqual([
      'a 0:0 mismatch',
      'a 3:0 open',
      'b 0:-1 open',
      'b 3:1 mismatch',
    ]);
  });

  it('flags track that runs into a tile with no track on that edge', () => {
    // The curve turned once (edges 4 and 0) has nothing on its west edge, where the straight arrives.
    expect(summary(checkConnections(system, [tile('a', 'straight', 0, 0), tile('b', 'curve-r216', 1, 0, 1)]))).toEqual([
      'a 0:0 mismatch',
      'a 3:0 open',
      'b 0:0 open',
      'b 4:0 open',
    ]);
  });

  it('follows rotations: a curve leaving NE meets a straight turned to run SW-NE', () => {
    // The curve (W to NE) leaves (0,0) through edge 5 into (1,-1); a straight turned twice runs between edges 5 and 2.
    const ends = checkConnections(system, [tile('a', 'curve-r216', 0, 0), tile('b', 'straight', 1, -1, 2)]);
    expect(summary(ends)).toEqual(['a 3:0 open', 'a 5:0 connected', 'b 2:0 connected', 'b 5:0 open']);
    expect(countEnds(ends)).toEqual({ open: 2, mismatch: 0 });
  });

  it('counts each end of a junction tile', () => {
    // A compact turnout has three ends; with nothing around, all are open.
    expect(countEnds(checkConnections(system, [tile('a', 'turnout-compact-L', 0, 0)]))).toEqual({ open: 3, mismatch: 0 });
  });

  it('checks the tile underneath where tiles overlap, leaving out the one on top', () => {
    // b lies on a; c, east of them, meets a's straight. b's curve (W to NE) would leave its NE end open.
    const ends = checkConnections(system, [tile('a', 'straight', 0, 0), tile('b', 'curve-r216', 0, 0), tile('c', 'straight', 1, 0)]);
    expect(summary(ends)).toEqual(['a 0:0 connected', 'a 3:0 open', 'c 0:0 open', 'c 3:0 connected']);
  });

  it('connects tiles only on the same level: track facing a tile on another level is open', () => {
    // a and b side by side, b one level up; c above a on level 1, so b and c connect.
    const ends = checkConnections(system, [tile('a', 'straight', 0, 0), tile('b', 'straight', 1, 0, 0, 1), tile('c', 'straight', 0, 0, 0, 1)]);
    expect(summary(ends)).toEqual([
      'a 0:0 open',
      'a 3:0 open',
      'b 0:0 open',
      'b 3:0 connected',
      'c 0:0 connected',
      'c 3:0 open',
    ]);
  });

  it('has nothing to report for an empty layout', () => {
    expect(checkConnections(system, [])).toEqual([]);
    expect(countEnds([])).toEqual({ open: 0, mismatch: 0 });
  });
});
