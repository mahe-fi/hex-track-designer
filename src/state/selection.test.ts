import { describe, expect, it } from 'vitest';
import { groupPivot, mirrorGroup, removeGroup, rotateGroup, tilesInBox } from './selection';

const tile = (id: string, q: number, r: number, typeId = 'curve-r216', rotation = 0) => ({ id, typeId, q, r, rotation });
const at = (layout: { tiles: { id: string; q: number; r: number; rotation: number }[] }) =>
  Object.fromEntries(layout.tiles.map((t) => [t.id, [t.q, t.r, t.rotation]]));

describe('selecting with a box', () => {
  // Hex centres: (q, r) is at x = 248 (q + r/2), y ≈ 214.8 r mm.
  const tiles = [tile('a', 0, 0), tile('b', 1, 0), tile('c', 0, 1), tile('d', -2, 0)];

  it('picks the tiles whose centre is inside the box', () => {
    // From just left of a's centre to just past b's (x 248) and c's (x 124, y 214.8).
    expect(tilesInBox(tiles, { minX: -10, minY: -10, maxX: 250, maxY: 220 })).toEqual(['a', 'b', 'c']);
  });

  it("leaves out tiles the box only overlaps, short of their centre", () => {
    expect(tilesInBox(tiles, { minX: 10, minY: -100, maxX: 240, maxY: 100 })).toEqual([]);
  });

  it('includes a centre on the edge of the box', () => {
    expect(tilesInBox(tiles, { minX: 0, minY: 0, maxX: 100, maxY: 100 })).toEqual(['a']); // a's centre is (0, 0)
  });
});

describe('the pivot of a group', () => {
  it('is the tile itself for one tile', () => {
    expect(groupPivot([tile('a', 3, -1)])).toEqual({ q: 3, r: -1 });
  });

  it('is the middle tile of a row', () => {
    expect(groupPivot([tile('a', 0, 0), tile('b', 2, 0), tile('c', 1, 0)])).toEqual({ q: 1, r: 0 });
  });

  it('is the first of two tiles equally near the middle', () => {
    expect(groupPivot([tile('a', 5, 0), tile('b', 4, 0)])).toEqual({ q: 5, r: 0 });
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
    expect(at(rotateGroup(layout, ['a', 'b', 'c'], 1)!)).toEqual({ a: [1, -1, 1], b: [1, 0, 1], c: [1, 1, 1] });
    expect(at(rotateGroup(layout, ['a', 'b', 'c'], -1)!)).toEqual({ a: [0, 1, 5], b: [1, 0, 5], c: [2, -1, 5] });
  });

  it('turns a single tile in place, keeping symmetric tiles in canonical form', () => {
    const layout = { tiles: [tile('s', 0, 0, 'straight', 2)] };
    expect(at(rotateGroup(layout, ['s'], 1)!)).toEqual({ s: [0, 0, 0] }); // 180° looks like 0°
  });

  it('leaves unselected tiles alone', () => {
    const layout = { tiles: [tile('a', 0, 0), tile('b', 1, 0), tile('x', 5, 5)] };
    expect(at(rotateGroup(layout, ['a', 'b'], 1)!).x).toEqual([5, 5, 0]);
  });

  it('refuses when a tile would land on an unselected tile', () => {
    // Pivot a (first of the two equally near the middle); b east of it goes to the south-east, (0, 1), where x is.
    const layout = { tiles: [tile('a', 0, 0), tile('b', 1, 0), tile('x', 0, 1)] };
    expect(rotateGroup(layout, ['a', 'b'], 1)).toBeNull();
  });

  it('lets group tiles move onto hexes other group tiles are leaving', () => {
    const ring = { tiles: [tile('m', 0, 0), tile('e', 1, 0), tile('se', 0, 1), tile('sw', -1, 1)] };
    expect(rotateGroup(ring, ['m', 'e', 'se', 'sw'], 1)).not.toBeNull();
  });

  it('returns the layout unchanged for an empty selection', () => {
    const layout = { tiles: [tile('a', 0, 0)] };
    expect(rotateGroup(layout, [], 1)).toBe(layout);
  });
});

describe('mirroring and removing a group', () => {
  it('swaps the selected tiles that have a companion, in place', () => {
    const layout = { tiles: [tile('l', 0, 0, 'turnout4-L', 3), tile('w', 1, 0, 'wye'), tile('o', 2, 0, 'turnout4-L')] };
    const mirrored = mirrorGroup(layout, ['l', 'w']);
    expect(mirrored.tiles.map((t) => t.typeId)).toEqual(['turnout4-R', 'wye', 'turnout4-L']);
    expect(mirrored.tiles[0]).toMatchObject({ q: 0, r: 0, rotation: 3 });
  });

  it('returns the same layout when nothing selected can be mirrored', () => {
    const layout = { tiles: [tile('w', 0, 0, 'wye')] };
    expect(mirrorGroup(layout, ['w'])).toBe(layout);
  });

  it('removes the selected tiles only', () => {
    const layout = { tiles: [tile('a', 0, 0), tile('b', 1, 0), tile('c', 2, 0)] };
    expect(removeGroup(layout, ['a', 'c']).tiles.map((t) => t.id)).toEqual(['b']);
    expect(removeGroup(layout, ['gone'])).toBe(layout);
  });
});
