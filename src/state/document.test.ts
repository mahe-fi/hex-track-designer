import { describe, expect, it } from 'vitest';
import { cleanName, emptyDoc, NAME_MAX, readDoc } from './document';

const tile = (over: Record<string, unknown> = {}) => ({ id: 'a', typeId: 'straight', q: 0, r: 0, rotation: 0, level: 0, ...over });

describe('reading a layout document', () => {
  it('keeps a valid document as it is', () => {
    const data = {
      name: 'Kitchen loop',
      tiles: [tile(), tile({ id: 'b', typeId: 'curve-r216', q: 1, r: -1, rotation: 4, level: 1 })],
      bomPrefs: { S248: '2xS124' },
    };
    expect(readDoc(data)).toEqual({ doc: data, dropped: [] });
  });

  it('turns anything that is not a document into an empty one', () => {
    for (const bad of [null, 'tiles', 42, []]) {
      expect(readDoc(bad)).toEqual({ doc: emptyDoc, dropped: ['not a layout document'] });
    }
    expect(readDoc({})).toEqual({ doc: emptyDoc, dropped: ['no tile list'] });
  });

  it('drops tiles it cannot place, saying which and why', () => {
    const { doc, dropped } = readDoc({
      tiles: [
        tile(),
        tile({ id: 'b', typeId: 'monorail' }),
        tile({ id: 'c', q: 1.5 }),
        tile({ id: 'd', q: 2, rotation: 6 }),
        tile({ id: '' }),
        tile({ q: 3 }),
        'tile',
      ],
    });
    expect(doc.tiles.map((t) => t.id)).toEqual(['a']);
    expect(dropped).toEqual([
      'tile 2: unknown tile type "monorail"',
      'tile 3: bad position',
      'tile 4: bad rotation',
      'tile 5: missing id',
      'tile 6: duplicate id "a"',
      'tile 7: not a tile',
    ]);
  });

  it('keeps tiles on the same hex, in file order, so overlapping work in progress survives saving', () => {
    const { doc, dropped } = readDoc({ tiles: [tile(), tile({ id: 'e', typeId: 'curve-r216' })] });
    expect(doc.tiles.map((t) => [t.id, t.q, t.r])).toEqual([
      ['a', 0, 0],
      ['e', 0, 0],
    ]);
    expect(dropped).toEqual([]);
  });

  it('puts tiles from files without levels on level 0, and drops tiles on a level that does not exist', () => {
    const noLevel = { id: 'a', typeId: 'straight', q: 0, r: 0, rotation: 0 };
    const { doc, dropped } = readDoc({ tiles: [noLevel, tile({ id: 'b', level: 2 }), tile({ id: 'c', level: -1 }), tile({ id: 'd', level: 0.5 })] });
    expect(doc.tiles.map((t) => [t.id, t.level])).toEqual([['a', 0]]);
    expect(dropped).toEqual(['tile 2: bad level', 'tile 3: bad level', 'tile 4: bad level']);
  });

  it('reads a missing or non-text name as no name, and tidies a text one', () => {
    expect(readDoc({ tiles: [] }).doc.name).toBe('');
    expect(readDoc({ tiles: [], name: 42 }).doc.name).toBe('');
    expect(readDoc({ tiles: [], name: '  Kitchen\n loop ' }).doc.name).toBe('Kitchen loop');
  });

  it('stores rotations in their canonical form (a straight turned 180° is the same straight)', () => {
    expect(readDoc({ tiles: [tile({ rotation: 4 })] }).doc.tiles[0].rotation).toBe(1);
  });

  it('keeps only build options that still exist', () => {
    const { doc, dropped } = readDoc({
      tiles: [],
      bomPrefs: { S248: '4xS62', 'R216-45': 'gold-plated', R999: 'x' },
    });
    expect(doc.bomPrefs).toEqual({ S248: '4xS62' });
    expect(dropped).toEqual([
      'build option "R216-45: gold-plated" no longer exists',
      'build option "R999: x" no longer exists',
    ]);
  });
});

describe('cleaning a layout name', () => {
  it('trims and collapses white space', () => {
    expect(cleanName('  Shelf\t layout \n')).toBe('Shelf layout');
    expect(cleanName('   ')).toBe('');
  });

  it(`cuts names longer than ${NAME_MAX} characters, without leaving a space at the end`, () => {
    const long = 'x'.repeat(NAME_MAX - 1) + ' tail';
    expect(cleanName(long)).toBe('x'.repeat(NAME_MAX - 1));
    expect(cleanName('y'.repeat(NAME_MAX + 10))).toHaveLength(NAME_MAX);
  });
});
