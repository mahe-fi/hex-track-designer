import { describe, expect, it } from 'vitest';
import { cleanName, emptyDoc, NAME_MAX, readDoc } from './document';
import { KATO_N } from '../testing/systems';
import { appSystem } from '../testing/appSystems';

const system = appSystem(KATO_N);

const tile = (over: Record<string, unknown> = {}) => ({ id: 'a', typeId: 'straight', q: 0, r: 0, rotation: 0, level: 0, ...over });

describe('reading a layout document', () => {
  it('keeps a valid document as it is, with the track system the file names', () => {
    const layout = {
      name: 'Kitchen loop',
      tiles: [tile(), tile({ id: 'b', typeId: 'curve-r216', q: 1, r: -1, rotation: 4, level: 1 })],
      ramps: [{ id: 'r', tileIds: ['a', 'b'] }],
      bomPrefs: { S248: '2xS124' },
      gradeLimit: 4.5,
      trackFilter: 3 as const,
      flexTrack: false,
    };
    expect(readDoc({ system: 'kato-n', ...layout })).toEqual({ doc: { systemId: 'kato-n', ...layout }, dropped: [] });
  });

  it('shows every tile in the palette for a file without palette filters, or with ones it cannot use', () => {
    expect(readDoc({ name: '', tiles: [] }).doc).toMatchObject({ trackFilter: 'all', flexTrack: true });
    const { doc, dropped } = readDoc({ name: '', tiles: [], trackFilter: 4, flexTrack: 'no' });
    expect(doc).toMatchObject({ trackFilter: 'all', flexTrack: true });
    expect(dropped).toEqual([]);
  });

  it('reads a document without a track system (saved before there were any) as KATO N', () => {
    expect(readDoc({ name: '', tiles: [tile()] }).doc.systemId).toBe('kato-n');
  });

  it('leaves nothing of a document for an unknown track system, saying why', () => {
    const { doc, dropped } = readDoc({ system: 'marklin-z', name: 'Z', tiles: [tile()] });
    expect(doc.tiles).toEqual([]);
    expect(dropped).toEqual(['unknown track system "marklin-z"']);
  });

  it('turns anything that is not a document into an empty one', () => {
    for (const bad of [null, 'tiles', 42, []]) {
      expect(readDoc(bad)).toEqual({ doc: emptyDoc(system), dropped: ['not a layout document'] });
    }
    expect(readDoc({})).toEqual({ doc: emptyDoc(system), dropped: ['no tile list'] });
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

  it('keeps ramps, even ones with tiles missing or sharing tiles, but drops ones with none left and malformed ones', () => {
    const { doc, dropped } = readDoc({
      tiles: [tile(), tile({ id: 'b', q: 1 }), tile({ id: 'c', q: 2 })],
      ramps: [
        { id: 'r1', tileIds: ['a', 'b'] },
        { id: 'r2', tileIds: ['c', 'gone'] },
        { id: 'r5', tileIds: ['lost', 'also-lost'] },
        { id: 'r3', tileIds: ['b', 'x'] },
        { id: 'r1', tileIds: ['y'] },
        { id: 'r4', tileIds: [] },
        { tileIds: ['z'] },
      ],
    });
    // Two ramps may share tiles (each climbs its own track, docs/multi-level.md §2.2).
    expect(doc.ramps).toEqual([
      { id: 'r1', tileIds: ['a', 'b'] },
      { id: 'r2', tileIds: ['c', 'gone'] },
      { id: 'r3', tileIds: ['b', 'x'] },
    ]);
    expect(dropped).toEqual([
      'ramp 3: none of its tiles are in the layout',
      'ramp 5: duplicate id "r1"',
      'ramp 6: bad tile list',
      'ramp 7: missing id',
    ]);
  });

  it('uses the default grade limit when a file has none, or one that is no use', () => {
    expect(readDoc({ tiles: [] }).doc.gradeLimit).toBe(5);
    expect(readDoc({ tiles: [], gradeLimit: 3.5 }).doc.gradeLimit).toBe(3.5);
    for (const bad of [0, -2, 25, '4']) {
      const { doc, dropped } = readDoc({ tiles: [], gradeLimit: bad });
      expect(doc.gradeLimit).toBe(5);
      expect(dropped).toEqual([`grade limit "${bad}" isn't a usable percentage; using 5%`]);
    }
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
