import { describe, expect, it } from 'vitest';
import { newTileId, overlappingIds, tileAt } from './layout';

const tile = (id: string, q: number, r: number) => ({ id, typeId: 'straight', q, r, rotation: 0 });

describe('layout', () => {
  it('finds the topmost tile on a hex: the last one in the list', () => {
    const l = { tiles: [tile('a', 2, -1), tile('b', 0, 0), tile('c', 2, -1)] };
    expect(tileAt(l, { q: 2, r: -1 })?.id).toBe('c');
    expect(tileAt(l, { q: 0, r: 0 })?.id).toBe('b');
    expect(tileAt(l, { q: -1, r: 2 })).toBeUndefined();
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
