import { describe, expect, it } from 'vitest';
import {
  connectedPiece,
  groupPivot,
  isConnected,
  mirrorGroup,
  moveGroupToLevel,
  removeGroup,
  rotateGroup,
  toggledSelection,
} from './selection';
import { KATO_N } from '../testing/systems';
import { appSystem } from '../testing/appSystems';

const system = appSystem(KATO_N);

const tile = (id: string, q: number, r: number, typeId = 'curve-r216', rotation = 0, level = 0) => ({ id, typeId, q, r, rotation, level });
const at = (layout: { tiles: { id: string; q: number; r: number; rotation: number }[] }) =>
  Object.fromEntries(layout.tiles.map((t) => [t.id, [t.q, t.r, t.rotation]]));

describe('connected selections', () => {
  // a (0,0) and b (1,0) are neighbours (east); c (0,1) borders both (south-east of a, south-west of b);
  // far (3,0) borders nothing here.
  const layout = { tiles: [tile('a', 0, 0), tile('b', 1, 0), tile('c', 0, 1), tile('far', 3, 0)] };

  it('treats no tiles, one tile, and neighbours as connected, and separate tiles as not', () => {
    const at = (q: number, r: number, level = 0) => ({ q, r, level });
    expect(isConnected([])).toBe(true);
    expect(isConnected([at(5, 5)])).toBe(true);
    expect(isConnected([at(0, 0), at(1, -1)])).toBe(true); // north-east neighbour
    expect(isConnected([at(0, 0), at(2, 0)])).toBe(false); // one hex between them
    expect(isConnected([at(0, 0), at(1, 0), at(2, 0)])).toBe(true); // joined through the middle
  });

  it('selects neighbouring tiles on any level, so a run of track changing level can be selected', () => {
    // a on level 0; b on level 1 east of it, above c; d on level 1 east of b.
    const layout = { tiles: [tile('a', 0, 0), tile('b', 1, 0, 'straight', 0, 1), tile('c', 1, 0), tile('d', 2, 0, 'straight', 0, 1)] };
    expect(toggledSelection(layout, ['a'], 'b')).toEqual(['a', 'b']);
    expect(toggledSelection(layout, ['b'], 'c')).toEqual(['b', 'c']); // on the same hex
    expect(toggledSelection(layout, ['a'], 'd')).toBeNull(); // two hexes away
  });

  it('extends the selection with Ctrl+A across levels, but not to a tile straight above or below', () => {
    // a alone on level 0; b on level 1 over c on level 0 at (1,0); far on level 1 at (5,0).
    const layout = { tiles: [tile('a', 0, 0), tile('b', 1, 0, 'straight', 0, 1), tile('c', 1, 0), tile('far', 5, 0, 'straight', 0, 1)] };
    expect(connectedPiece(layout, ['a']).sort()).toEqual(['a', 'b', 'c']); // b and c both border a
    // From b: a borders it; c lies under b, so it isn't reached from b, only from a.
    expect(connectedPiece(layout, ['b'])).toEqual(['b', 'a', 'c']);
    const stacked = { tiles: [tile('lone', 0, 0), tile('over', 0, 0, 'straight', 0, 1)] };
    expect(connectedPiece(stacked, ['lone'])).toEqual(['lone']);
  });

  it('adds a tile that borders the selection, or starts a selection', () => {
    expect(toggledSelection(layout, ['a'], 'b')).toEqual(['a', 'b']);
    expect(toggledSelection(layout, [], 'far')).toEqual(['far']);
  });

  it("refuses a tile that doesn't border the selection", () => {
    expect(toggledSelection(layout, ['a', 'b'], 'far')).toBeNull();
  });

  it('takes a tile out, unless that splits the selection', () => {
    const row = { tiles: [tile('a', 0, 0), tile('b', 1, 0), tile('c', 2, 0)] };
    expect(toggledSelection(row, ['a', 'b', 'c'], 'c')).toEqual(['a', 'b']);
    expect(toggledSelection(row, ['a', 'b', 'c'], 'b')).toBeNull(); // a and c would be apart
    expect(toggledSelection(row, ['a'], 'a')).toEqual([]);
  });

  it('extends the selection to everything connected to it, and no further', () => {
    expect(connectedPiece(layout, ['c'])).toEqual(['c', expect.any(String), expect.any(String)]); // selection first
    expect(connectedPiece(layout, ['c']).sort()).toEqual(['a', 'b', 'c']);
    expect(connectedPiece(layout, ['far'])).toEqual(['far']);
    expect(connectedPiece(layout, [])).toEqual([]);
  });

  it('extends the selection to tiles stacked on its hexes and their neighbours', () => {
    // b lies on a; d lies on c, east of them.
    const stacked = { tiles: [tile('a', 0, 0), tile('b', 0, 0), tile('c', 1, 0), tile('d', 1, 0)] };
    expect(connectedPiece(stacked, ['a']).sort()).toEqual(['a', 'b', 'c', 'd']);
  });
});

describe('the pivot of a group', () => {
  it('is the tile itself for one tile', () => {
    expect(groupPivot([tile('a', 3, -1)])?.id).toBe('a');
  });

  it('is the middle tile of a row', () => {
    expect(groupPivot([tile('a', 0, 0), tile('b', 2, 0), tile('c', 1, 0)])?.id).toBe('c');
  });

  it('is the first of two tiles equally near the middle', () => {
    expect(groupPivot([tile('a', 5, 0), tile('b', 4, 0)])?.id).toBe('a');
  });

  it('is undefined for no tiles', () => {
    expect(groupPivot([])).toBeUndefined();
  });
});

describe('rotating a group', () => {
  it('turns a row of three about its middle tile, turning each tile too', () => {
    const layout = { tiles: [tile('a', 0, 0), tile('b', 1, 0), tile('c', 2, 0)] };
    // Clockwise, the west neighbour (offset −1, 0) of the pivot (1, 0) goes to the north-west, offset (0, −1);
    // the east neighbour goes to the south-east, offset (0, +1).
    expect(at(rotateGroup(system, layout, ['a', 'b', 'c'], 1)!)).toEqual({ a: [1, -1, 1], b: [1, 0, 1], c: [1, 1, 1] });
    expect(at(rotateGroup(system, layout, ['a', 'b', 'c'], -1)!)).toEqual({ a: [0, 1, 5], b: [1, 0, 5], c: [2, -1, 5] });
  });

  it('turns a single tile in place, keeping symmetric tiles in canonical form', () => {
    const layout = { tiles: [tile('s', 0, 0, 'straight', 2)] };
    expect(at(rotateGroup(system, layout, ['s'], 1)!)).toEqual({ s: [0, 0, 0] }); // 180° looks like 0°
  });

  it('leaves unselected tiles alone', () => {
    const layout = { tiles: [tile('a', 0, 0), tile('b', 1, 0), tile('x', 5, 5)] };
    expect(at(rotateGroup(system, layout, ['a', 'b'], 1)!).x).toEqual([5, 5, 0]);
  });

  it('turns onto an unselected tile, putting the group on top of it', () => {
    // Pivot a (first of the two equally near the middle); b east of it goes to the south-east, (0, 1), where x is.
    const layout = { tiles: [tile('a', 0, 0), tile('b', 1, 0), tile('x', 0, 1)] };
    expect(rotateGroup(system, layout, ['a', 'b'], 1).tiles.map((t) => [t.id, t.q, t.r])).toEqual([
      ['x', 0, 1],
      ['a', 0, 0],
      ['b', 0, 1],
    ]);
  });

  it('lets group tiles move onto hexes other group tiles are leaving', () => {
    const ring = { tiles: [tile('m', 0, 0), tile('e', 1, 0), tile('se', 0, 1), tile('sw', -1, 1)] };
    const turned = rotateGroup(system, ring, ['m', 'e', 'se', 'sw'], 1);
    expect(new Set(turned.tiles.map((t) => `${t.q},${t.r}`)).size).toBe(4);
  });

  it('returns the layout unchanged for an empty selection', () => {
    const layout = { tiles: [tile('a', 0, 0)] };
    expect(rotateGroup(system, layout, [], 1)).toBe(layout);
  });
});

describe('mirroring a group', () => {
  it('mirrors a single tile in place, as its own mirror image', () => {
    const layout = { tiles: [tile('l', 2, 1, 'turnout4-L', 3)] };
    expect(mirrorGroup(system, layout, ['l'])!.tiles).toEqual([tile('l', 2, 1, 'turnout4-R', 3)]);
  });

  it('mirrors about a curve pivot across the line the curve is symmetric about', () => {
    // The curve at rotation 0 runs from edge 3 to edge 5 and is symmetric about the line through edges 4 and 1
    // (at 1 × 60°). Its east neighbour (edge 0) mirrors to edge 2·1 − 0 = 2, the south-west neighbour (−1, 1).
    const layout = { tiles: [tile('c', 0, 0), tile('s', 1, 0, 'straight')] };
    expect(at(mirrorGroup(system, layout, ['c', 's'])!)).toEqual({ c: [0, 0, 0], s: [-1, 1, 2] });
  });

  it('mirrors positions across the pivot tile axis, so the group is its mirror image', () => {
    // Pivot b (middle of three) at rotation 0: the axis runs east-west through (1, 0).
    // a at (1, −1) is north-east of... no: offset (0, −1) from b is its north-west neighbour, which mirrors to
    // the south-west neighbour, offset (−1, +1): (0, 1). c at (2, 0), due east, stays on the axis.
    const layout = { tiles: [tile('a', 1, -1, 'turnout4-L', 1), tile('b', 1, 0, 'straight'), tile('c', 2, 0, 'curve-r216')] };
    const mirrored = mirrorGroup(system, layout, ['a', 'b', 'c'])!;
    expect(mirrored.tiles.map((t) => [t.id, t.q, t.r])).toEqual([
      ['a', 0, 1],
      ['b', 1, 0],
      ['c', 2, 0],
    ]);
    // Across the axis at 0°, a tile at rotation t becomes its mirror image at rotation −t: turnout L at 1 → R at 5.
    expect(mirrored.tiles[0]).toMatchObject({ typeId: 'turnout4-R', rotation: 5 });
    // The curve (edges 3 and 5) mirrors to edges 3 and 1: the same curve turned 4 steps.
    expect(mirrored.tiles[2]).toMatchObject({ typeId: 'curve-r216', rotation: 4 });
  });

  it('uses the pivot tile axis when the pivot is turned', () => {
    // Pivot b at rotation 1: the axis runs from edge 4 (north-west) to edge 1 (south-east) through b.
    // a, b's east neighbour (edge 0), mirrors to edge 2·1 − 0 = 2, the south-west neighbour: (0, 1) from (1, 0).
    const layout = { tiles: [tile('b', 1, 0, 'straight', 1), tile('a', 2, 0, 'straight')] };
    expect(at(mirrorGroup(system, layout, ['b', 'a'])!)).toEqual({ b: [1, 0, 1], a: [0, 1, 2] });
  });

  it('gives back the original when mirrored twice', () => {
    const layout = { tiles: [tile('a', 0, 0, 'turnout4-L', 2), tile('b', 1, 0, 'curve-r249', 3), tile('c', 1, 1, 'wye', 5)] };
    const twice = mirrorGroup(system, mirrorGroup(system, layout, ['a', 'b', 'c'])!, ['a', 'b', 'c'])!;
    expect(twice.tiles).toEqual(layout.tiles);
  });

  it('mirrors onto an unselected tile, putting the group on top of it', () => {
    const layout = { tiles: [tile('a', 0, 0, 'straight'), tile('b', 1, -1), tile('x', 0, 1)] };
    // Pivot a, a straight at rotation 0, so the east-west axis; b, north-east of a, mirrors to the south-east,
    // (0, 1), where x is.
    expect(mirrorGroup(system, layout, ['a', 'b']).tiles.map((t) => [t.id, t.q, t.r])).toEqual([
      ['x', 0, 1],
      ['a', 0, 0],
      ['b', 0, 1],
    ]);
  });

  it('returns the same layout when the mirror image is identical, so no undo step is made', () => {
    const layout = { tiles: [tile('s', 0, 0, 'straight', 1)] };
    expect(mirrorGroup(system, layout, ['s'])).toBe(layout);
  });
});

describe('moving a group to another level', () => {
  it('keeps the hexes and puts the group on top of the tiles on that level', () => {
    const layout = { tiles: [tile('a', 0, 0), tile('b', 1, 0), tile('x', 0, 0, 'straight', 0, 1)] };
    expect(moveGroupToLevel(layout, ['a', 'b'], 1).tiles.map((t) => [t.id, t.q, t.r, t.level])).toEqual([
      ['x', 0, 0, 1],
      ['a', 0, 0, 1],
      ['b', 1, 0, 1],
    ]);
  });

  it('returns the same layout when the group is already there, so no undo step is made', () => {
    const layout = { tiles: [tile('a', 0, 0, 'straight', 0, 1)] };
    expect(moveGroupToLevel(layout, ['a'], 1)).toBe(layout);
  });
});

describe('removing a group', () => {
  it('removes the selected tiles only', () => {
    const layout = { tiles: [tile('a', 0, 0), tile('b', 1, 0), tile('c', 2, 0)] };
    expect(removeGroup(layout, ['a', 'c']).tiles.map((t) => t.id)).toEqual(['b']);
    expect(removeGroup(layout, ['gone'])).toBe(layout);
  });
});
