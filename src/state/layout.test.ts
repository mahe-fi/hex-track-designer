import { describe, expect, it } from 'vitest';
import { isFree, newTileId } from './layout';

const tile = (id: string, q: number, r: number) => ({ id, typeId: 'straight', q, r, rotation: 0 });

describe('layout', () => {
  it('treats a hex as taken by a tile on it, but free for that tile itself', () => {
    const l = { tiles: [tile('a', 2, -1)] };
    expect(isFree(l, { q: 2, r: -1 })).toBe(false);
    expect(isFree(l, { q: 2, r: -1 }, 'a')).toBe(true);
    expect(isFree(l, { q: -1, r: 2 })).toBe(true);
  });

  it('makes distinct tile ids, even many in the same millisecond', () => {
    const ids = Array.from({ length: 1000 }, newTileId);
    expect(new Set(ids).size).toBe(1000);
  });
});
