import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useEditor } from './editorStore';
import { emptyDoc } from './document';
import { emptyHistory } from './history';
import { DEFAULT_VIEW, screenToWorld } from './view';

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
  beforeEach(() => useEditor.setState({ doc: emptyDoc, selectedIds: [], tool: 'pan', drag: null, view: DEFAULT_VIEW, canvasSize: { width: 800, height: 600 }, history: emptyHistory() }));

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

  it('refuses to drop onto an occupied hex', () => {
    dropNew('straight', 0, 0);
    dropNew('curve-r216', 0, 0);
    expect(s().doc.tiles.map((t) => t.typeId)).toEqual(['straight']);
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
    expect(s().doc.tiles).toEqual([{ id, typeId: 'straight', q: 3, r: -1, rotation: 0 }]);
  });

  it('moves a placed tile dragged without copying', () => {
    dropNew('curve-r216', 0, 0, 2);
    const id = s().doc.tiles[0].id;
    s().startTileDrag(id, pointer, false);
    s().updateDrag(pointer, { q: 1, r: 1 });
    s().endDrag();
    expect(s().doc.tiles).toEqual([{ id, typeId: 'curve-r216', q: 1, r: 1, rotation: 2 }]);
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

  it('refuses to drop a copy onto its own original', () => {
    dropNew('straight', 0, 0);
    s().startTileDrag(s().doc.tiles[0].id, pointer, true);
    s().updateDrag(pointer, { q: 0, r: 0 });
    s().endDrag();
    expect(s().doc.tiles).toHaveLength(1);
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
    expect(s().doc.tiles).toEqual([{ id, typeId: 'turnout4-R', q: 2, r: 1, rotation: 3 }]);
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
      tiles: [{ id: 'x', typeId: 'curve-r216', q: 2, r: 0, rotation: 1 }, { id: 'y', typeId: 'nope', q: 0, r: 0, rotation: 0 }],
      bomPrefs: { S248: '4xS62' },
    });
    expect(dropped).toEqual(['tile 2: unknown tile type "nope"']);
    expect(s().doc).toEqual({ name: '', tiles: [{ id: 'x', typeId: 'curve-r216', q: 2, r: 0, rotation: 1 }], bomPrefs: { S248: '4xS62' } });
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

    it('selects, adds, toggles and selects all', () => {
      const [a, b, c] = row();
      s().select([a]);
      s().addToSelection([b, a]);
      expect(s().selectedIds).toEqual([a, b]);
      s().toggleSelected(a);
      expect(s().selectedIds).toEqual([b]);
      s().toggleSelected(c);
      expect(s().selectedIds).toEqual([b, c]);
      s().selectAll();
      expect(s().selectedIds).toEqual([a, b, c]);
    });

    it('drags the whole selection when a selected tile is dragged', () => {
      const [a, b, c] = row();
      s().select([a, b]);
      s().startTileDrag(b, pointer, false);
      s().updateDrag(pointer, { q: 2, r: 1 }); // b to (2,1), so a to (1,1)
      s().endDrag();
      expect(positions()).toEqual([
        [1, 1, 0],
        [2, 1, 0],
        [2, 0, 0],
      ]);
      expect(s().selectedIds).toEqual([b, a]);
      expect(s().doc.tiles[2].id).toBe(c);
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
      s().selectAll();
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

    it('explains, and changes nothing, when the selection has no room to turn', () => {
      const [a, b] = row();
      dropNew('straight', 0, 1); // b, east of a, turns to a's south-east neighbour (0, 1)
      s().select([a, b]);
      const before = s().doc;
      s().rotate(1);
      expect(s().doc).toBe(before);
      expect(s().notice?.title).toBe("The selection can't turn here");
    });

    it('rotates a dragged group about the tile under the pointer', () => {
      const [a, b] = row();
      s().select([a, b]);
      s().startTileDrag(a, pointer, false);
      s().rotate(1);
      s().updateDrag(pointer, { q: 0, r: -2 });
      s().endDrag();
      expect(positions()).toEqual([
        [0, -2, 1],
        [0, -1, 1], // was east of a, now south-east
        [2, 0, 0],
      ]);
    });

    it('mirrors and deletes the whole selection', () => {
      dropNew('turnout4-L', 0, 0);
      dropNew('turnout4-L', 1, 0);
      dropNew('wye', 2, 0);
      s().selectAll();
      s().mirror();
      expect(s().doc.tiles.map((t) => t.typeId)).toEqual(['turnout4-R', 'turnout4-R', 'wye']);
      s().select(s().doc.tiles.slice(1).map((t) => t.id));
      s().deleteSelected();
      expect(s().doc.tiles.map((t) => t.typeId)).toEqual(['turnout4-R']);
      expect(s().selectedIds).toEqual([]);
    });

    it('keeps the selected tiles that are still there after undo', () => {
      const [a, b, c] = row();
      s().select([a, c]);
      s().undo(); // removes c
      expect(s().selectedIds).toEqual([a]);
      expect(b).toBeTruthy();
    });

    it('switches between the select and pan tools', () => {
      expect(s().tool).toBe('pan');
      s().setTool('select');
      expect(s().tool).toBe('select');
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
        [{ id, typeId: 'turnout4-R', q: 2, r: 0, rotation: 1 }],
        [{ id, typeId: 'turnout4-R', q: 0, r: 0, rotation: 1 }],
        [{ id, typeId: 'turnout4-L', q: 0, r: 0, rotation: 1 }],
        [{ id, typeId: 'turnout4-L', q: 0, r: 0, rotation: 0 }],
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
      dropNew('straight', 0, 0); // occupied, refused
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
    dropNew('straight', 2, 0); // hex centres at x = 0 and x = 2 x 248 mm
    s().setCanvasSize({ width: 400, height: 300 });
    s().fitToLayout();
    expect(s().view.cx).toBeCloseTo(248, 9);
    expect(s().view.cy).toBeCloseTo(0, 9);
    const narrow = s().view.scale;
    s().setCanvasSize({ width: 1600, height: 1200 });
    s().fitToLayout();
    expect(s().view.scale).toBeGreaterThan(narrow);
  });
});
