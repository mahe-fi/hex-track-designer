import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useEditor } from './editorStore';
import { emptyDoc } from './document';
import { emptyHistory } from './history';
import { DEFAULT_VIEW, screenToWorld } from './view';
import { KATO_N, ROKUHAN_Z } from '../testing/systems';
import { appSystem } from '../testing/appSystems';

const system = appSystem(KATO_N);


const s = () => useEditor.getState();
const pointer = { x: 0, y: 0 };

/** Drag a tile type from the palette and drop it on a hex. */
function dropNew(typeId: string, q: number, r: number, rotateSteps = 0) {
  s().startPaletteDrag(typeId, pointer);
  for (let i = 0; i < rotateSteps; i++) s().rotate(1);
  s().updateDrag(pointer, { q, r });
  s().endDrag();
}

describe('editor store', () => {
  beforeEach(() => useEditor.setState({ doc: emptyDoc(system), selectedIds: [], clipboard: null, menu: null, drag: null, view: DEFAULT_VIEW, canvasSize: { width: 800, height: 600 }, history: emptyHistory(), notice: null, activeLevel: 0, targetHex: null }));

  describe('new layout', () => {
    it('keeps the build options and grade limit in the same layout system', () => {
      dropNew('straight', 0, 0);
      s().setName('Loop');
      s().setBomPref('S248', '4xS62');
      s().setGradeLimit(3);
      s().newLayout();
      expect(s().doc).toEqual({ ...emptyDoc(system), bomPrefs: { S248: '4xS62' }, gradeLimit: 3 });
      expect(s().selectedIds).toEqual([]);
    });

    it('starts another layout system with its own defaults, as one undo step', () => {
      const rokuhan = appSystem(ROKUHAN_Z);
      dropNew('straight', 0, 0);
      s().setBomPref('S248', '4xS62');
      s().setGradeLimit(3);
      s().newLayout(rokuhan);
      expect(s().doc).toEqual(emptyDoc(rokuhan));
      expect(s().doc.systemId).toBe(ROKUHAN_Z.id);
      dropNew('curve-r190', 0, 0);
      expect(s().doc.tiles.map((t) => t.typeId)).toEqual(['curve-r190']);
      s().undo();
      s().undo();
      expect(s().doc.systemId).toBe(KATO_N.id);
      expect(s().doc.tiles.map((t) => t.typeId)).toEqual(['straight']);
    });
  });

  describe('fits here', () => {
    it('picks an empty hex only when an open track end faces it on the active level', () => {
      dropNew('straight', 0, 0); // open ends on its west and east edges
      s().pickHex({ q: 1, r: 0 });
      expect(s().targetHex).toEqual({ q: 1, r: 0 });
      expect(s().selectedIds).toEqual([]);
      s().pickHex({ q: 3, r: 3 });
      expect(s().targetHex).toBeNull();
      s().pickHex({ q: 1, r: 0 });
      s().setActiveLevel(1);
      expect(s().targetHex).toBeNull();
    });

    it('puts a fitting tile on the picked hex as one undo step, selects it and drops the pick', () => {
      dropNew('straight', 0, 0);
      s().pickHex({ q: 1, r: 0 });
      s().placeFit({ typeId: 'curve-r216', rotation: 0 });
      const placed = s().doc.tiles[1];
      expect(placed).toMatchObject({ typeId: 'curve-r216', q: 1, r: 0, rotation: 0, level: 0 });
      expect(s().selectedIds).toEqual([placed.id]);
      expect(s().targetHex).toBeNull();
      s().undo();
      expect(s().doc.tiles).toHaveLength(1);
    });

    it('drops the pick when tiles are selected', () => {
      dropNew('straight', 0, 0);
      s().pickHex({ q: 1, r: 0 });
      s().select([s().doc.tiles[0].id]);
      expect(s().targetHex).toBeNull();
    });
  });

  it('places a dropped palette tile and selects it', () => {
    dropNew('curve-r216', 1, 2, 2);
    const [t] = s().doc.tiles;
    expect(t).toMatchObject({ typeId: 'curve-r216', q: 1, r: 2, rotation: 2 });
    expect(s().selectedIds).toEqual([t.id]);
    expect(s().drag).toBeNull();
  });

  describe('on a plain-http page (no crypto.randomUUID)', () => {
    afterEach(() => vi.unstubAllGlobals());

    it('still places tiles', () => {
      vi.stubGlobal('crypto', {});
      dropNew('straight', 0, 0);
      dropNew('straight', 1, 0);
      const ids = s().doc.tiles.map((t) => t.id);
      expect(ids).toHaveLength(2);
      expect(ids[0]).not.toBe(ids[1]);
    });
  });

  it('drops onto an occupied hex, on top of the tile there, selecting the dropped tile', () => {
    dropNew('straight', 0, 0);
    dropNew('curve-r216', 0, 0);
    expect(s().doc.tiles.map((t) => t.typeId)).toEqual(['straight', 'curve-r216']);
    expect(s().selectedIds).toEqual([s().doc.tiles[1].id]);
    expect(s().drag).toBeNull();
  });

  it('cancels a drop off the canvas', () => {
    s().startPaletteDrag('straight', pointer);
    s().updateDrag(pointer, null);
    s().endDrag();
    expect(s().doc.tiles).toHaveLength(0);
  });

  it('moves a placed tile, keeping its id', () => {
    dropNew('straight', 0, 0);
    const id = s().doc.tiles[0].id;
    s().startTileDrag(id, pointer, false);
    s().updateDrag(pointer, { q: 3, r: -1 });
    s().endDrag();
    expect(s().doc.tiles).toEqual([{ id, typeId: 'straight', q: 3, r: -1, rotation: 0, level: 0 }]);
  });

  it('moves a placed tile dragged without copying', () => {
    dropNew('curve-r216', 0, 0, 2);
    const id = s().doc.tiles[0].id;
    s().startTileDrag(id, pointer, false);
    s().updateDrag(pointer, { q: 1, r: 1 });
    s().endDrag();
    expect(s().doc.tiles).toEqual([{ id, typeId: 'curve-r216', q: 1, r: 1, rotation: 2, level: 0 }]);
  });

  it('copies a placed tile, with its rotation, leaving the original and selecting the copy', () => {
    dropNew('curve-r216', 0, 0, 2);
    const original = s().doc.tiles[0];
    s().startTileDrag(original.id, pointer, true);
    s().updateDrag(pointer, { q: 1, r: 0 });
    s().endDrag();
    const [first, copy] = s().doc.tiles;
    expect(first).toEqual(original);
    expect(copy).toMatchObject({ typeId: 'curve-r216', q: 1, r: 0, rotation: 2 });
    expect(copy.id).not.toBe(original.id);
    expect(s().selectedIds).toEqual([copy.id]);
  });

  it('drops a copy onto its own original, on top of it', () => {
    dropNew('straight', 0, 0);
    s().startTileDrag(s().doc.tiles[0].id, pointer, true);
    s().updateDrag(pointer, { q: 0, r: 0 });
    s().endDrag();
    expect(s().doc.tiles.map((t) => [t.q, t.r])).toEqual([
      [0, 0],
      [0, 0],
    ]);
  });

  it('ignores a drag of a tile that no longer exists', () => {
    s().startTileDrag('gone', pointer, false);
    expect(s().drag).toBeNull();
  });

  it('rotates through distinct rotations only', () => {
    dropNew('straight', 0, 0);
    const rotations = [1, 2, 3, 4].map(() => {
      s().rotate(1);
      return s().doc.tiles[0].rotation;
    });
    expect(rotations).toEqual([1, 2, 0, 1]);
    s().rotate(-1);
    expect(s().doc.tiles[0].rotation).toBe(0);
  });

  it('deletes the selected tile', () => {
    dropNew('straight', 0, 0);
    s().deleteSelected();
    expect(s().doc.tiles).toHaveLength(0);
    expect(s().selectedIds).toEqual([]);
  });

  it('mirrors the selected tile to its companion, keeping its place and rotation', () => {
    dropNew('turnout4-L', 2, 1, 3);
    const id = s().doc.tiles[0].id;
    s().mirror();
    expect(s().doc.tiles).toEqual([{ id, typeId: 'turnout4-R', q: 2, r: 1, rotation: 3, level: 0 }]);
    s().mirror();
    expect(s().doc.tiles[0].typeId).toBe('turnout4-L');
  });

  it('leaves tiles without a companion alone, and mirrors a tile while dragging', () => {
    dropNew('wye', 0, 0);
    const before = s().doc;
    s().mirror();
    expect(s().doc).toBe(before);
    s().startPaletteDrag('crossover-L', pointer);
    s().mirror();
    s().updateDrag(pointer, { q: 1, r: 0 });
    s().endDrag();
    expect(s().doc.tiles[1].typeId).toBe('crossover-R');
  });

  it('remembers a build option per piece without touching the others', () => {
    s().setBomPref('S248', '2xS124');
    s().setBomPref('R216-45', '3xR216-15');
    s().setBomPref('S248', '4xS62');
    expect(s().doc.bomPrefs).toEqual({ S248: '4xS62', 'R216-45': '3xR216-15' });
  });

  it('keeps build options when tiles change, and tiles when build options change', () => {
    dropNew('straight', 0, 0);
    s().setBomPref('S248', '2xS124');
    dropNew('curve-r216', 1, 0);
    s().deleteSelected();
    expect(s().doc.bomPrefs).toEqual({ S248: '2xS124' });
    expect(s().doc.tiles.map((t) => t.typeId)).toEqual(['straight']);
  });

  it('loads a document, clearing the selection and reporting what it dropped', () => {
    dropNew('straight', 0, 0);
    const dropped = s().loadDoc({
      tiles: [{ id: 'x', typeId: 'curve-r216', q: 2, r: 0, rotation: 1, level: 0 }, { id: 'y', typeId: 'nope', q: 0, r: 0, rotation: 0, level: 0 }],
      bomPrefs: { S248: '4xS62' },
    });
    expect(dropped).toEqual(['tile 2: unknown tile type "nope"']);
    expect(s().doc).toEqual({
      systemId: 'kato-n', // a document without a system is a Hex TRAK layout
      name: '',
      tiles: [{ id: 'x', typeId: 'curve-r216', q: 2, r: 0, rotation: 1, level: 0 }],
      ramps: [],
      bomPrefs: { S248: '4xS62' },
      gradeLimit: 5, // a file without one gets the default
      trackFilter: 'all',
      flexTrack: true,
    });
    expect(s().selectedIds).toEqual([]);
  });

  describe('selecting several tiles', () => {
    /** Three curves in a row at (0,0), (1,0), (2,0); returns their ids. */
    function row(): string[] {
      dropNew('curve-r216', 0, 0);
      dropNew('curve-r216', 1, 0);
      dropNew('curve-r216', 2, 0);
      return s().doc.tiles.map((t) => t.id);
    }
    const positions = () => s().doc.tiles.map((t) => [t.q, t.r, t.rotation]);

    it('adds and removes tiles with toggles, keeping the selection connected', () => {
      const [a, b, c] = row();
      s().select([a]);
      s().toggleSelected(c); // doesn't border a: ignored
      expect(s().selectedIds).toEqual([a]);
      s().toggleSelected(b);
      s().toggleSelected(c);
      expect(s().selectedIds).toEqual([a, b, c]);
      s().toggleSelected(b); // would split a from c: ignored
      expect(s().selectedIds).toEqual([a, b, c]);
      s().toggleSelected(a);
      expect(s().selectedIds).toEqual([b, c]);
    });

    it('selects every tile connected to the selection', () => {
      const [a, b, c] = row();
      dropNew('straight', 5, 5);
      s().select([b]);
      s().selectConnected();
      expect([...s().selectedIds].sort()).toEqual([a, b, c].sort());
    });

    it('drags the whole selection when a selected tile is dragged', () => {
      const [a, b, c] = row();
      s().select([a, b]);
      s().startTileDrag(b, pointer, false);
      s().updateDrag(pointer, { q: 2, r: 1 }); // b to (2,1), so a to (1,1)
      s().endDrag();
      // The dropped tiles go to the end of the list, b (the one under the pointer) first.
      expect(positions()).toEqual([
        [2, 0, 0],
        [2, 1, 0],
        [1, 1, 0],
      ]);
      expect(s().selectedIds).toEqual([b, a]);
      expect(s().doc.tiles[0].id).toBe(c);
    });

    it('drags only an unselected tile, selecting it instead', () => {
      const [a, b, c] = row();
      s().select([a, b]);
      s().startTileDrag(c, pointer, false);
      expect(s().selectedIds).toEqual([c]);
      expect(s().drag?.tiles).toHaveLength(1);
    });

    it('copies the selection with Alt, selecting the copies', () => {
      const [a, b] = row();
      s().select([a, b]);
      s().startTileDrag(a, pointer, true);
      s().updateDrag(pointer, { q: 0, r: 1 });
      s().endDrag();
      expect(s().doc.tiles).toHaveLength(5);
      expect(s().selectedIds).toEqual(s().doc.tiles.slice(3).map((t) => t.id));
      s().undo();
      expect(s().doc.tiles).toHaveLength(3);
    });

    it('rotates the selection about its middle tile as one undo step', () => {
      row();
      s().select(s().doc.tiles.map((t) => t.id));
      s().rotate(1);
      expect(positions()).toEqual([
        [1, -1, 1],
        [1, 0, 1],
        [1, 1, 1],
      ]);
      s().undo();
      expect(positions()).toEqual([
        [0, 0, 0],
        [1, 0, 0],
        [2, 0, 0],
      ]);
    });

    it('turns the selection onto other tiles, putting it on top', () => {
      const [a, b] = row();
      dropNew('straight', 0, 1); // b, east of a, turns to a's south-east neighbour (0, 1)
      s().select([a, b]);
      s().rotate(1);
      expect(s().doc.tiles.slice(-2).map((t) => [t.id, t.q, t.r])).toEqual([
        [a, 0, 0],
        [b, 0, 1],
      ]);
      expect(s().notice).toBeNull();
    });

    it('rotates a dragged group about the tile under the pointer', () => {
      const [a, b] = row();
      s().select([a, b]);
      s().startTileDrag(a, pointer, false);
      s().rotate(1);
      s().updateDrag(pointer, { q: 0, r: -2 });
      s().endDrag();
      expect(positions()).toEqual([
        [2, 0, 0],
        [0, -2, 1],
        [0, -1, 1], // was east of a, now south-east
      ]);
    });

    it('mirrors and deletes the whole selection', () => {
      dropNew('turnout4-L', 0, 0);
      dropNew('turnout4-L', 1, 0);
      dropNew('wye', 2, 0);
      s().select(s().doc.tiles.map((t) => t.id));
      s().mirror();
      expect(s().doc.tiles.map((t) => t.typeId)).toEqual(['turnout4-R', 'turnout4-R', 'wye']);
      s().select(s().doc.tiles.slice(1).map((t) => t.id));
      s().deleteSelected();
      expect(s().doc.tiles.map((t) => t.typeId)).toEqual(['turnout4-R']);
      expect(s().selectedIds).toEqual([]);
    });

    it('keeps the selected tiles that are still there after undo', () => {
      const [, b, c] = row();
      s().select([b, c]);
      s().undo(); // removes c
      expect(s().selectedIds).toEqual([b]);
    });

    it('clears the selection when undo would leave it in pieces', () => {
      dropNew('curve-r216', 0, 0);
      dropNew('curve-r216', 2, 0);
      dropNew('curve-r216', 1, 0); // the middle one, placed last
      s().select(s().doc.tiles.map((t) => t.id));
      s().undo();
      expect(s().selectedIds).toEqual([]);
    });

    it('mirrors a group as one piece, so the track still joins up, and back again', () => {
      // A straight, a #4 turnout east of it, and a curve south-east of the turnout.
      dropNew('straight', 0, 0);
      dropNew('turnout4-L', 1, 0);
      dropNew('curve-r216', 1, 1);
      const before = s().doc.tiles;
      s().select(before.map((t) => t.id));
      s().mirror();
      // Pivot: the turnout (nearest the middle), at rotation 0, so the east-west line through (1, 0).
      // The curve south-east of it, offset (0, 1), goes north-east, offset (1, −1): (2, −1).
      expect(s().doc.tiles.map((t) => [t.typeId, t.q, t.r])).toEqual([
        ['straight', 0, 0],
        ['turnout4-R', 1, 0],
        ['curve-r216', 2, -1],
      ]);
      s().mirror();
      expect(s().doc.tiles).toEqual(before);
    });

    it('mirrors the selection onto other tiles, putting it on top', () => {
      dropNew('turnout4-L', 0, 0);
      dropNew('straight', 0, 1); // south-east of the turnout
      dropNew('straight', 1, -1); // north-east: where (0, 1) mirrors to
      const [t, s1, x] = s().doc.tiles;
      s().select([t.id, s1.id]);
      s().mirror();
      expect(s().doc.tiles.map((tile) => [tile.id, tile.q, tile.r])).toEqual([
        [x.id, 1, -1],
        [t.id, 0, 0],
        [s1.id, 1, -1],
      ]);
      expect(s().notice).toBeNull();
    });
  });

  describe('levels', () => {
    it('puts new tiles on the active level, and switches levels in turn', () => {
      dropNew('straight', 0, 0);
      s().toggleActiveLevel();
      expect(s().activeLevel).toBe(1);
      dropNew('straight', 0, 0); // above the first, not on top of it
      expect(s().doc.tiles.map((t) => t.level)).toEqual([0, 1]);
      s().toggleActiveLevel();
      expect(s().activeLevel).toBe(0);
    });

    it('moves the selection up a level as one undo step, following it with the active level', () => {
      dropNew('straight', 0, 0);
      dropNew('straight', 1, 0);
      s().select(s().doc.tiles.map((t) => t.id));
      s().moveSelectionLevel(1);
      expect(s().doc.tiles.map((t) => t.level)).toEqual([1, 1]);
      expect(s().activeLevel).toBe(1);
      s().moveSelectionLevel(1); // already on the top level
      expect(s().doc.tiles.map((t) => t.level)).toEqual([1, 1]);
      s().undo();
      expect(s().doc.tiles.map((t) => t.level)).toEqual([0, 0]);
    });

    it('does nothing below the ground or with nothing selected', () => {
      dropNew('straight', 0, 0);
      const before = s().doc;
      s().moveSelectionLevel(-1);
      s().select([]);
      s().moveSelectionLevel(1);
      expect(s().doc).toBe(before);
    });

    it('pastes onto the active level', () => {
      dropNew('straight', 0, 0);
      s().copy();
      s().setActiveLevel(1);
      s().setHover({ pointer, hex: { q: 0, r: 0 } });
      s().paste();
      s().endDrag();
      expect(s().doc.tiles.map((t) => [t.q, t.r, t.level])).toEqual([
        [0, 0, 0],
        [0, 0, 1],
      ]);
    });
  });

  describe('ramps', () => {
    /** A level 0 straight, n straights to make the ramp (selected, returned), and a level 1 straight after them. */
    const chain = (n: number) => {
      dropNew('straight', -1, 0);
      for (let q = 0; q < n; q++) dropNew('straight', q, 0);
      s().setActiveLevel(1);
      dropNew('straight', n, 0);
      s().setActiveLevel(0);
      const ids = s().doc.tiles.slice(1, n + 1).map((t) => t.id);
      s().select(ids);
      return ids;
    };

    it('makes the selected run of track a ramp as one undo step, and removes it', () => {
      const ids = chain(3);
      s().makeRamp();
      expect(s().doc.ramps.map((r) => r.tileIds)).toEqual([ids]);
      s().removeRamp();
      expect(s().doc.ramps).toEqual([]);
      s().undo();
      expect(s().doc.ramps).toHaveLength(1);
      s().undo();
      expect(s().doc.ramps).toEqual([]);
      expect(s().doc.tiles).toHaveLength(5);
    });

    it('explains why a selection cannot be a ramp, changing nothing', () => {
      dropNew('straight', 0, 0);
      const before = s().doc;
      s().makeRamp();
      expect(s().doc).toBe(before);
      expect(s().notice).toEqual({
        title: "The selection can't be a ramp",
        lines: ["The track at one end of tile 1 (Straight) doesn't run into another tile. A ramp joins track on one level to track on another."],
      });
    });

    it('copies a whole ramp as a ramp when pasted', () => {
      chain(2);
      s().makeRamp();
      s().copy();
      s().setHover({ pointer, hex: { q: 0, r: 3 } });
      s().paste();
      s().endDrag();
      expect(s().doc.ramps).toHaveLength(2);
      expect(s().doc.ramps[1].tileIds).toEqual(s().selectedIds);
    });

    it('keeps a ramp whose tile was deleted, so undo or Remove ramp can fix it, until its last tile goes', () => {
      const [a, b] = chain(2);
      s().makeRamp();
      s().select([b]);
      s().deleteSelected();
      expect(s().doc.ramps).toHaveLength(1);
      s().select([a]);
      s().deleteSelected();
      expect(s().doc.ramps).toEqual([]);
      s().undo();
      expect(s().doc.ramps).toHaveLength(1); // back with its remaining tile
    });

    it('removes a ramp deleted as a whole', () => {
      chain(3);
      s().makeRamp();
      s().deleteSelected();
      expect(s().doc.ramps).toEqual([]);
    });

    it('sets the grade limit as an undo step, only when it changes', () => {
      s().setGradeLimit(5);
      expect(s().history.past).toHaveLength(0);
      s().setGradeLimit(4);
      expect(s().doc.gradeLimit).toBe(4);
      s().undo();
      expect(s().doc.gradeLimit).toBe(5);
    });
  });

  describe('copy and paste', () => {
    it('copies the selection and pastes it where the pointer is, keeping its shape', () => {
      dropNew('curve-r216', 0, 0, 1);
      dropNew('straight', 1, 0);
      const original = s().doc.tiles;
      s().select(original.map((t) => t.id));
      s().copy();
      s().setHover({ pointer: { x: 10, y: 20 }, hex: { q: 0, r: 2 } });
      s().paste();
      expect(s().drag?.hex).toEqual({ q: 0, r: 2 });
      s().endDrag(); // the click that drops it
      // The anchor is the first of the two (equally near the middle), the curve, placed where the pointer is.
      expect(s().doc.tiles.slice(2).map((t) => [t.typeId, t.q, t.r, t.rotation])).toEqual([
        ['curve-r216', 0, 2, 1],
        ['straight', 1, 2, 0],
      ]);
      expect(s().doc.tiles.slice(0, 2)).toEqual(original);
      expect(s().selectedIds).toEqual(s().doc.tiles.slice(2).map((t) => t.id));
    });

    it('pastes as often as wanted, each with new tile ids', () => {
      dropNew('straight', 0, 0);
      s().copy();
      for (const q of [2, 4]) {
        s().paste();
        s().updateDrag(pointer, { q, r: 0 });
        s().endDrag();
      }
      expect(new Set(s().doc.tiles.map((t) => t.id)).size).toBe(3);
    });

    it('cuts as one undo step', () => {
      dropNew('straight', 0, 0);
      s().cut();
      expect(s().doc.tiles).toHaveLength(0);
      expect(s().clipboard).toHaveLength(1);
      s().undo();
      expect(s().doc.tiles).toHaveLength(1);
    });

    it('has nothing to paste before anything is copied, and copies nothing without a selection', () => {
      s().paste();
      expect(s().drag).toBeNull();
      s().copy();
      expect(s().clipboard).toBeNull();
    });
  });

  describe('context menu', () => {
    it('selects the tile it opens on, unless it is part of the selection', () => {
      dropNew('straight', 0, 0);
      dropNew('straight', 1, 0);
      const [a, b] = s().doc.tiles.map((t) => t.id);
      s().select([a, b]);
      s().openMenu(5, 6, b);
      expect(s().selectedIds).toEqual([a, b]);
      expect(s().menu).toEqual({ x: 5, y: 6, tileId: b });
      s().select([a]);
      s().openMenu(5, 6, b);
      expect(s().selectedIds).toEqual([b]);
    });

    it('clears the selection when opened on empty space, and closes', () => {
      dropNew('straight', 0, 0);
      s().openMenu(1, 2, null);
      expect(s().selectedIds).toEqual([]);
      s().closeMenu();
      expect(s().menu).toBeNull();
    });
  });

  describe('undo and redo', () => {
    it('steps back through placing, rotating, mirroring, moving and deleting, then forward again', () => {
      dropNew('turnout4-L', 0, 0);
      const id = s().doc.tiles[0].id;
      s().rotate(1);
      s().mirror();
      s().startTileDrag(id, pointer, false);
      s().updateDrag(pointer, { q: 2, r: 0 });
      s().endDrag();
      s().deleteSelected();
      const states = [s().doc.tiles];
      for (let i = 0; i < 5; i++) {
        s().undo();
        states.push(s().doc.tiles);
      }
      expect(states).toEqual([
        [],
        [{ id, typeId: 'turnout4-R', q: 2, r: 0, rotation: 1, level: 0 }],
        [{ id, typeId: 'turnout4-R', q: 0, r: 0, rotation: 1, level: 0 }],
        [{ id, typeId: 'turnout4-L', q: 0, r: 0, rotation: 1, level: 0 }],
        [{ id, typeId: 'turnout4-L', q: 0, r: 0, rotation: 0, level: 0 }],
        [],
      ]);
      for (let i = 0; i < 5; i++) s().redo();
      expect(s().doc.tiles).toEqual([]);
      s().undo();
      expect(s().doc.tiles).toEqual(states[1]);
    });

    it('does nothing with nothing to undo or redo', () => {
      const before = s().doc;
      s().undo();
      s().redo();
      expect(s().doc).toBe(before);
    });

    it('makes no undo step for actions that change nothing', () => {
      dropNew('straight', 0, 0);
      s().startPaletteDrag('straight', pointer);
      s().endDrag(); // never over the canvas
      s().select([]);
      s().rotate(1); // nothing selected
      s().undo();
      expect(s().doc.tiles).toEqual([]);
    });

    it('undoes build option changes, loading and starting a new layout', () => {
      s().setBomPref('S248', '4xS62');
      s().undo();
      expect(s().doc.bomPrefs).toEqual({});
      dropNew('straight', 0, 0);
      s().newLayout();
      s().undo();
      expect(s().doc.tiles).toHaveLength(1);
      s().loadDoc({ tiles: [], bomPrefs: {} });
      s().undo();
      expect(s().doc.tiles).toHaveLength(1);
    });

    it('undoes a rename as one step, and makes none when the cleaned name is unchanged', () => {
      s().setName('Kitchen loop');
      s().setName('  Kitchen   loop ');
      expect(s().doc.name).toBe('Kitchen loop');
      s().undo();
      expect(s().doc.name).toBe('');
      expect(s().history.past).toHaveLength(0);
    });

    it('drops the undone steps after a new change', () => {
      dropNew('straight', 0, 0);
      dropNew('straight', 1, 0);
      s().undo();
      dropNew('curve-r216', 2, 0);
      s().redo();
      expect(s().doc.tiles.map((t) => t.typeId)).toEqual(['straight', 'curve-r216']);
    });

    it('keeps the selection when its tile is still there, and clears it when not', () => {
      dropNew('straight', 0, 0);
      const id = s().selectedIds[0];
      s().rotate(1);
      s().undo();
      expect(s().selectedIds).toEqual([id]);
      s().undo(); // removes the tile
      expect(s().selectedIds).toEqual([]);
    });

    it('cancels a drag in progress', () => {
      dropNew('straight', 0, 0);
      s().startPaletteDrag('straight', pointer);
      s().undo();
      expect(s().drag).toBeNull();
      expect(s().doc.tiles).toHaveLength(0);
    });

    it('forgets everything on clearHistory', () => {
      dropNew('straight', 0, 0);
      s().clearHistory();
      s().undo();
      expect(s().doc.tiles).toHaveLength(1);
    });
  });

  it('zooms around the canvas centre by default, or around a given point', () => {
    s().zoomBy(2);
    expect(s().view).toEqual({ cx: 0, cy: 0, scale: 1 });
    const at = { x: 700, y: 100 };
    const under = screenToWorld(s().view, s().canvasSize, at);
    s().zoomBy(0.5, at);
    const after = screenToWorld(s().view, s().canvasSize, at);
    expect(after.x).toBeCloseTo(under.x, 9);
    expect(after.y).toBeCloseTo(under.y, 9);
  });

  it('fits the view to the layout, using the canvas size', () => {
    s().fitToLayout();
    expect(s().view).toEqual(DEFAULT_VIEW);
    dropNew('straight', 0, 0);
    dropNew('straight', 2, 0); // hex centres at x = 0 and x = 2 × across-flats
    s().setCanvasSize({ width: 400, height: 300 });
    s().fitToLayout();
    expect(s().view.cx).toBeCloseTo(KATO_N.acrossFlats, 9); // halfway between them
    expect(s().view.cy).toBeCloseTo(0, 9);
    const narrow = s().view.scale;
    s().setCanvasSize({ width: 1600, height: 1200 });
    s().fitToLayout();
    expect(s().view.scale).toBeGreaterThan(narrow);
  });
});
