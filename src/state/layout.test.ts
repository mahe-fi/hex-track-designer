import { describe, expect, it } from 'vitest';
import { aboveIds, drawingOrder, newTileId, overlappingIds, tileAt } from './layout';

const tile = (id: string, q: number, r: number, level = 0) => ({ id, typeId: 'straight', q, r, rotation: 0, level });

describe('layout', () => {
  it('finds the topmost tile on a hex: the last one in the list', () => {
    const l = { tiles: [tile('a', 2, -1), tile('b', 0, 0), tile('c', 2, -1)] };
    expect(tileAt(l, { q: 2, r: -1 })?.id).toBe('c');
    expect(tileAt(l, { q: 0, r: 0 })?.id).toBe('b');
    expect(tileAt(l, { q: -1, r: 2 })).toBeUndefined();
  });

  it('picks the tile on the preferred level where both levels have one, else the topmost on any level', () => {
    // a on level 0 and b on level 1 share (0,0); c is alone on level 0 at (1,0); d alone on level 1 at (2,0).
    const l = { tiles: [tile('b', 0, 0, 1), tile('a', 0, 0), tile('c', 1, 0), tile('d', 2, 0, 1)] };
    expect(tileAt(l, { q: 0, r: 0 }, 0)?.id).toBe('a');
    expect(tileAt(l, { q: 0, r: 0 }, 1)?.id).toBe('b');
    expect(tileAt(l, { q: 0, r: 0 })?.id).toBe('b'); // level 1 is drawn on top
    expect(tileAt(l, { q: 1, r: 0 }, 1)?.id).toBe('c');
    expect(tileAt(l, { q: 2, r: 0 }, 0)?.id).toBe('d');
  });

  it('draws level by level from the ground up, keeping list order within a level', () => {
    const tiles = [tile('a', 0, 0, 1), tile('b', 1, 0), tile('c', 2, 0, 1), tile('d', 3, 0)];
    expect(drawingOrder(tiles).map((t) => t.id)).toEqual(['b', 'd', 'a', 'c']);
  });

  it('finds the tiles that have a tile on a lower level under them', () => {
    // c and d on level 1 above a; e on level 1 alone; b on level 0 alone.
    const tiles = [tile('a', 0, 0), tile('b', 1, 0), tile('c', 0, 0, 1), tile('d', 0, 0, 1), tile('e', 2, 0, 1)];
    expect([...aboveIds(tiles)]).toEqual(['c', 'd']);
  });

  it('counts tiles as overlapping only on the same level', () => {
    // a and b on level 0 at (0,0) overlap; c above them on level 1 doesn't, d on c does.
    const tiles = [tile('a', 0, 0), tile('c', 0, 0, 1), tile('b', 0, 0), tile('d', 0, 0, 1)];
    expect([...overlappingIds(tiles)]).toEqual(['b', 'd']);
  });

  it('marks every tile but the first on a hex as overlapping', () => {
    const tiles = [tile('a', 0, 0), tile('b', 1, 0), tile('c', 0, 0), tile('d', 0, 0), tile('e', 1, 1)];
    expect([...overlappingIds(tiles)]).toEqual(['c', 'd']);
    expect(overlappingIds([]).size).toBe(0);
  });

  it('makes distinct tile ids, even many in the same millisecond', () => {
    const ids = Array.from({ length: 1000 }, newTileId);
    expect(new Set(ids).size).toBe(1000);
  });
});
