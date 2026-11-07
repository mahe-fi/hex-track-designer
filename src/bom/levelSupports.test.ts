import { describe, expect, it } from 'vitest';
import { billOfMaterials, bomText } from './aggregate';
import { levelSupports, levelSupportsText } from './levelSupports';
import { partsRows } from '../export/pages';
import type { PlacedTile } from '../state/layout';
import { KATO_N } from '../testing/systems';
import { appSystem } from '../testing/appSystems';

const system = appSystem(KATO_N);

const tile = (id: string, q: number, level = 0, typeId = 'straight'): PlacedTile => ({ id, typeId, q, r: 0, rotation: 0, level });

describe('level supports', () => {
  it('finds raised tiles with nothing under them', () => {
    const s = levelSupports(system, { tiles: [tile('a', 0), tile('up', 0, 1), tile('alone', 3, 1)], ramps: [] });
    expect(s.unsupported).toEqual(['alone']);
    expect(s.posts).toBe(12); // it still needs its posts
  });

  it('leaves out ramp tiles and tiles parked on top of others', () => {
    const tiles = [tile('a', 0), tile('up', 0, 1), tile('parked', 0, 1), tile('ramp', 5, 1)];
    expect(levelSupports(system, { tiles, ramps: [{ id: 'r', tileIds: ['ramp'] }] })).toMatchObject({ posts: 6, unsupported: [] });
  });
});

describe('level supports, Hex TRAK', () => {
  it('counts six posts, 48 mm high, for every raised tile', () => {
    // Levels are 60 mm apart and tiles 12 mm thick: 60 − 12 = 48 mm between them.
    const s = levelSupports(system, { tiles: [tile('a', 0), tile('b', 1), tile('up', 0, 1), tile('up2', 1, 1)], ramps: [] });
    expect(s).toEqual({ posts: 12, postHeight: 48, postSide: 8, unsupported: [] });
  });

  it('adds the supports to the copied parts list and the printed one', () => {
    const supports = levelSupports(system, { tiles: [tile('a', 0), tile('up', 0, 1)], ramps: [] });
    const bom = billOfMaterials(system, [tile('a', 0), tile('up', 0, 1)]);
    expect(bomText(bom, { supports }).split('\n').slice(-2)).toEqual([
      '',
      'Level supports: 6 hexagonal posts, 48 mm high with 8 mm sides (6 per raised tile, in its corner sockets)',
    ]);
    expect(partsRows(bom, {}, { supports }).slice(-2)).toEqual([
      { kind: 'heading', text: 'Level supports' },
      { kind: 'note', text: '6 hexagonal posts, 48 mm high with 8 mm sides (6 per raised tile, in its corner sockets)' },
    ]);
  });

  it('writes the supports as text, with a line about tiles that need one under them', () => {
    expect(levelSupportsText(levelSupports(system, { tiles: [tile('a', 0)], ramps: [] }))).toEqual([]);
    expect(levelSupportsText(levelSupports(system, { tiles: [tile('up', 0, 1)], ramps: [] }))).toEqual([
      'Level supports: 6 hexagonal posts, 48 mm high with 8 mm sides (6 per raised tile, in its corner sockets)',
      '1 raised tile has no tile under it: put one there (a scenery tile if nothing else).',
    ]);
  });
});
