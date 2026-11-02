import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { emptyDoc } from './document';
import { useEditor } from './editorStore';
import {
  FILE_FORMAT,
  fileSizeError,
  importLayout,
  layoutFileName,
  MAX_FILE_LENGTH,
  overlapWarning,
  parseDocText,
  restoreSaved,
  saveDoc,
  serializeDoc,
  startAutosave,
  STORAGE_KEY,
  type KeyValueStore,
} from './persistence';
import { DEFAULT_VIEW } from './view';
import { appSystem } from '../testing/appSystems';
import { KATO_N } from '../testing/systems';

const system = appSystem(KATO_N);

/** In-memory storage that can be told to refuse writes (as a full or blocked localStorage does). */
function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  let refuse = false;
  const storage: KeyValueStore & { refuseWrites(): void; data: Map<string, string> } = {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => {
      if (refuse) throw new Error('QuotaExceededError');
      data.set(k, v);
    },
    refuseWrites: () => {
      refuse = true;
    },
  };
  return storage;
}

const s = () => useEditor.getState();
const pointer = { x: 0, y: 0 };
const doc = {
  systemId: KATO_N.id,
  name: 'Kitchen loop',
  tiles: [{ id: 'a', typeId: 'curve-r216', q: 1, r: -1, rotation: 2, level: 1 }],
  ramps: [{ id: 'r1', tileIds: ['a'] }],
  bomPrefs: { S248: '2xS124' },
  gradeLimit: 4.5,
  trackFilter: 2 as const,
  flexTrack: false,
};

function dropNew(typeId: string, q: number, r: number) {
  s().startPaletteDrag(typeId, pointer);
  s().updateDrag(pointer, { q, r });
  s().endDrag();
}

beforeEach(() => useEditor.setState({ doc: emptyDoc(system), selectedIds: [], clipboard: null, menu: null, drag: null, view: DEFAULT_VIEW, notice: null, activeLevel: 0 }));

describe('layout files', () => {
  it('round-trips a layout through file text', () => {
    const parsed = parseDocText(serializeDoc(doc));
    expect('data' in parsed && s().loadDoc(parsed.data)).toEqual([]);
    expect(s().doc).toEqual(doc);
  });

  it('names exported files by local date', () => {
    expect(layoutFileName(new Date(2026, 0, 5, 23, 59))).toBe('hex-trak-layout-2026-01-05.json');
    expect(layoutFileName(new Date(2026, 11, 31, 0, 0), 'pdf')).toBe('hex-trak-layout-2026-12-31.pdf');
  });

  it('names files after the layout name, keeping only letters and digits', () => {
    const date = new Date(2026, 9, 21);
    expect(layoutFileName(date, 'json', 'Kitchen Loop')).toBe('kitchen-loop-2026-10-21.json');
    expect(layoutFileName(date, 'pdf', '  Shelf / Yard #2: v3. ')).toBe('shelf-yard-2-v3-2026-10-21.pdf');
    expect(layoutFileName(date, 'json', 'Pääradan Länsi')).toBe('pääradan-länsi-2026-10-21.json');
    expect(layoutFileName(date, 'json', '***')).toBe('hex-trak-layout-2026-10-21.json');
  });

  it('reads version 1 files, saved before names and levels, as unnamed with every tile on level 0', () => {
    const tiles = [{ id: 'a', typeId: 'curve-r216', q: 1, r: -1, rotation: 2 }];
    const parsed = parseDocText(JSON.stringify({ format: FILE_FORMAT, version: 1, tiles, bomPrefs: {} }));
    expect('data' in parsed && s().loadDoc(parsed.data)).toEqual([]);
    expect(s().doc.name).toBe('');
    expect(s().doc.tiles).toEqual([{ ...tiles[0], level: 0 }]);
  });

  it('labels the file with its format, version and track system', () => {
    expect(JSON.parse(serializeDoc(doc))).toMatchObject({ format: FILE_FORMAT, version: 3, system: 'kato-n' });
  });

  it('reads version 2 files, saved before track systems, as KATO N layouts', () => {
    const tiles = [{ id: 'a', typeId: 'curve-r216', q: 1, r: -1, rotation: 2, level: 0 }];
    const parsed = parseDocText(JSON.stringify({ format: FILE_FORMAT, version: 2, name: 'Old', tiles, bomPrefs: {} }));
    expect('data' in parsed && s().loadDoc(parsed.data)).toEqual([]);
    expect(s().doc).toMatchObject({ systemId: 'kato-n', name: 'Old', tiles });
  });

  it('refuses a layout for a track system this version does not know', () => {
    expect(parseDocText(JSON.stringify({ format: FILE_FORMAT, version: 3, system: 'marklin-z', tiles: [] }))).toEqual({
      error: 'This layout is for a track system this version doesn\'t know ("marklin-z").',
    });
    expect(parseDocText(JSON.stringify({ format: FILE_FORMAT, version: 3, system: 7, tiles: [] }))).toEqual({
      error: 'This layout is for a track system this version doesn\'t know ("7").',
    });
  });

  it('refuses text that is not a layout this version can read', () => {
    expect(parseDocText('{ tiles: [')).toEqual({ error: "This file isn't a layout file (it isn't valid JSON)." });
    expect(parseDocText('{"tiles": []}')).toEqual({ error: "This file isn't a HEX TRAK layout." });
    expect(parseDocText('null')).toEqual({ error: "This file isn't a HEX TRAK layout." });
    expect(parseDocText(JSON.stringify({ format: FILE_FORMAT, version: 4, tiles: [] }))).toEqual({
      error: 'This layout was saved by a newer version of the planner.',
    });
  });

  it('refuses text or a file over 5 MB before reading it, as no layout is that large', () => {
    const tooLarge = 'This file is too large to be a layout (over 5 MB).';
    expect(fileSizeError(5_000_000)).toBeNull();
    expect(fileSizeError(5_000_001)).toBe(tooLarge);
    const padded = JSON.stringify({ format: FILE_FORMAT, version: 3, tiles: [] }).padEnd(MAX_FILE_LENGTH + 1, ' ');
    expect(parseDocText(padded)).toEqual({ error: tooLarge });
    expect(parseDocText(padded.trimEnd())).toHaveProperty('data');
  });

  it('quotes at most 40 characters of an unknown track system', () => {
    expect(parseDocText(JSON.stringify({ format: FILE_FORMAT, version: 3, system: 'z'.repeat(500), tiles: [] }))).toEqual({
      error: `This layout is for a track system this version doesn't know ("${'z'.repeat(40)}…").`,
    });
  });
});

describe('warning about overlapping tiles when saving', () => {
  const straight = (id: string, q: number) => ({ id, typeId: 'straight', q, r: 0, rotation: 0, level: 0 });

  it('says nothing when no tiles overlap', () => {
    expect(overlapWarning({ ...emptyDoc(system), tiles: [straight('a', 0), straight('b', 1)] }, 'file')).toBeNull();
    expect(overlapWarning(emptyDoc(system), 'pdf')).toBeNull();
  });

  it('counts the tiles lying on top of others', () => {
    const tiles = [straight('a', 0), straight('b', 0), straight('c', 0), straight('d', 1)];
    const warning = overlapWarning({ ...emptyDoc(system), tiles }, 'file');
    expect(warning?.title).toBe('Saved with overlapping tiles');
    expect(warning?.lines[0]).toBe('2 tiles lie on top of other tiles, or above or below a ramp (drawn red).');
  });

  it('words a single tile, and a PDF, to match', () => {
    const warning = overlapWarning({ ...emptyDoc(system), tiles: [straight('a', 0), straight('b', 0)] }, 'pdf');
    expect(warning?.title).toBe('PDF made with overlapping tiles');
    expect(warning?.lines[0]).toBe('1 tile lies on top of other tiles, or above or below a ramp (drawn red).');
  });
});

describe('autosave', () => {
  let stop = () => {};
  afterEach(() => stop());

  it('saves every change to the layout, and nothing else', () => {
    const storage = memoryStorage();
    stop = startAutosave(useEditor, storage);
    s().select([]);
    expect(storage.data.has(STORAGE_KEY)).toBe(false);
    dropNew('straight', 0, 0);
    s().setBomPref('S248', '4xS62');
    const saved = JSON.parse(storage.data.get(STORAGE_KEY)!);
    expect(saved.tiles).toHaveLength(1);
    expect(saved.bomPrefs).toEqual({ S248: '4xS62' });
  });

  it('warns once when the browser refuses to store the layout', () => {
    const storage = memoryStorage();
    storage.refuseWrites();
    stop = startAutosave(useEditor, storage);
    dropNew('straight', 0, 0);
    expect(s().notice?.title).toBe("Autosave isn't working");
    s().dismissNotice();
    dropNew('straight', 1, 0);
    expect(s().notice).toBeNull();
    expect(s().doc.tiles).toHaveLength(2);
  });

  it('reports a failed save without throwing', () => {
    const storage = memoryStorage();
    storage.refuseWrites();
    expect(saveDoc(storage, doc)).toBe(false);
  });
});

describe('restoring the saved layout', () => {
  it('loads what was saved', () => {
    restoreSaved(memoryStorage({ [STORAGE_KEY]: serializeDoc(doc) }), s());
    expect(s().doc).toEqual(doc);
    expect(s().notice).toBeNull();
  });

  it('does nothing when nothing was saved, or the storage is unreadable', () => {
    restoreSaved(memoryStorage(), s());
    const broken: KeyValueStore = {
      getItem: () => {
        throw new Error('SecurityError');
      },
      setItem: () => {},
    };
    restoreSaved(broken, s());
    expect(s().doc).toEqual(emptyDoc(system));
    expect(s().notice).toBeNull();
  });

  it('says so when the save is unreadable, or parts of it were dropped', () => {
    restoreSaved(memoryStorage({ [STORAGE_KEY]: 'garbage' }), s());
    expect(s().notice?.title).toBe("The saved layout couldn't be loaded");
    const partly = { ...JSON.parse(serializeDoc(doc)), tiles: [...doc.tiles, { id: 'x', typeId: 'gone', q: 0, r: 0, rotation: 0 }] };
    restoreSaved(memoryStorage({ [STORAGE_KEY]: JSON.stringify(partly) }), s());
    expect(s().notice).toEqual({ title: 'Parts of the saved layout were dropped', lines: ['tile 2: unknown tile type "gone"'] });
    expect(s().doc.tiles).toEqual(doc.tiles);
  });
});

describe('importing a file', () => {
  const file = serializeDoc(doc);

  it('loads into an empty layout without asking', () => {
    let asked = false;
    expect(importLayout(file, s(), () => (asked = true))).toBe(true);
    expect(asked).toBe(false);
    expect(s().doc).toEqual(doc);
  });

  it('asks before replacing tiles, and keeps them if the answer is no', () => {
    dropNew('straight', 5, 5);
    const before = s().doc;
    expect(importLayout(file, s(), () => false)).toBe(false);
    expect(s().doc).toBe(before);
    expect(importLayout(file, s(), () => true)).toBe(true);
    expect(s().doc).toEqual(doc);
  });

  it('reports a file it cannot read, leaving the layout alone', () => {
    dropNew('straight', 0, 0);
    const before = s().doc;
    expect(importLayout('{"format": "something-else"}', s(), () => true)).toBe(false);
    expect(s().doc).toBe(before);
    expect(s().notice).toEqual({ title: "This file couldn't be imported", lines: ["This file isn't a HEX TRAK layout."] });
  });
});

describe('new layout', () => {
  it('clears the tiles, ramps and name but keeps the track system, build options, grade limit and palette filters', () => {
    dropNew('straight', 0, 0);
    useEditor.setState({ doc: { ...s().doc, ramps: [{ id: 'r', tileIds: [s().doc.tiles[0].id] }] } });
    s().setBomPref('S248', '2xS124');
    s().setGradeLimit(4);
    s().setName('Kitchen loop');
    s().setTrackFilter(2);
    s().newLayout();
    expect(s().doc).toEqual({
      systemId: 'kato-n',
      name: '',
      tiles: [],
      ramps: [],
      bomPrefs: { S248: '2xS124' },
      gradeLimit: 4,
      trackFilter: 2,
      flexTrack: true,
    });
    expect(s().selectedIds).toEqual([]);
  });
});
