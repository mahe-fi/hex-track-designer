import { describe, expect, it } from 'vitest';
import { addTile, emptyLayout, isFree, moveTile, newTileId, removeTile, replaceType, setRotation, tileAt } from './layout';

const tile = (id: string, q: number, r: number) => ({ id, typeId: 'straight', q, r, rotation: 0 });

describe('layout', () => {
  it('places one tile per hex', () => {
    const a = addTile(emptyLayout, tile('a', 0, 0));
    expect(tileAt(a, { q: 0, r: 0 })?.id).toBe('a');
    expect(addTile(a, tile('b', 0, 0))).toBe(a);
    expect(addTile(a, tile('b', 1, 0)).tiles).toHaveLength(2);
  });

  it('moves a tile to a free hex, or onto its own hex with a new rotation', () => {
    const l = addTile(addTile(emptyLayout, tile('a', 0, 0)), tile('b', 1, 0));
    expect(moveTile(l, 'a', { q: 1, r: 0 }, 0)).toBe(l);
    expect(tileAt(moveTile(l, 'a', { q: 0, r: 1 }, 2), { q: 0, r: 1 })).toMatchObject({ id: 'a', rotation: 2 });
    expect(tileAt(moveTile(l, 'a', { q: 0, r: 0 }, 4), { q: 0, r: 0 })?.rotation).toBe(4);
  });

  it('treats a hex as free for the tile already on it', () => {
    const l = addTile(emptyLayout, tile('a', 2, -1));
    expect(isFree(l, { q: 2, r: -1 })).toBe(false);
    expect(isFree(l, { q: 2, r: -1 }, 'a')).toBe(true);
  });

  it('rotates and removes tiles by id', () => {
    const l = addTile(addTile(emptyLayout, tile('a', 0, 0)), tile('b', 1, 0));
    expect(setRotation(l, 'b', 3).tiles.map((t) => t.rotation)).toEqual([0, 3]);
    expect(removeTile(l, 'a').tiles.map((t) => t.id)).toEqual(['b']);
    expect(replaceType(l, 'a', 'curve-r216', 2).tiles[0]).toEqual({ id: 'a', typeId: 'curve-r216', q: 0, r: 0, rotation: 2 });
  });

  it('makes distinct tile ids, even many in the same millisecond', () => {
    const ids = Array.from({ length: 1000 }, newTileId);
    expect(new Set(ids).size).toBe(1000);
  });
});
