import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useEditor } from './editorStore';
import { emptyLayout } from './layout';
import { DEFAULT_VIEW } from '../ui/view';

const s = () => useEditor.getState();
const pointer = { x: 0, y: 0 };

/** Drag a tile type from the palette and drop it on a hex. */
function dropNew(typeId: string, q: number, r: number, rotateSteps = 0) {
  s().startDrag({ typeId, rotation: 0, pointer });
  for (let i = 0; i < rotateSteps; i++) s().rotate(1);
  s().updateDrag(pointer, { q, r });
  s().endDrag();
}

describe('editor store', () => {
  beforeEach(() => useEditor.setState({ layout: emptyLayout, selectedId: null, drag: null, view: DEFAULT_VIEW, bomPrefs: {} }));

  it('places a dropped palette tile and selects it', () => {
    dropNew('curve-r216', 1, 2, 2);
    const [t] = s().layout.tiles;
    expect(t).toMatchObject({ typeId: 'curve-r216', q: 1, r: 2, rotation: 2 });
    expect(s().selectedId).toBe(t.id);
    expect(s().drag).toBeNull();
  });

  describe('on a plain-http page (no crypto.randomUUID)', () => {
    afterEach(() => vi.unstubAllGlobals());

    it('still places tiles', () => {
      vi.stubGlobal('crypto', {});
      dropNew('straight', 0, 0);
      dropNew('straight', 1, 0);
      const ids = s().layout.tiles.map((t) => t.id);
      expect(ids).toHaveLength(2);
      expect(ids[0]).not.toBe(ids[1]);
    });
  });

  it('refuses to drop onto an occupied hex', () => {
    dropNew('straight', 0, 0);
    dropNew('curve-r216', 0, 0);
    expect(s().layout.tiles.map((t) => t.typeId)).toEqual(['straight']);
    expect(s().drag).toBeNull();
  });

  it('cancels a drop off the canvas', () => {
    s().startDrag({ typeId: 'straight', rotation: 0, pointer });
    s().updateDrag(pointer, null);
    s().endDrag();
    expect(s().layout.tiles).toHaveLength(0);
  });

  it('moves a placed tile, keeping its id', () => {
    dropNew('straight', 0, 0);
    const id = s().layout.tiles[0].id;
    s().startDrag({ typeId: 'straight', rotation: 0, movingId: id, pointer });
    s().updateDrag(pointer, { q: 3, r: -1 });
    s().endDrag();
    expect(s().layout.tiles).toEqual([{ id, typeId: 'straight', q: 3, r: -1, rotation: 0 }]);
  });

  it('rotates through distinct rotations only', () => {
    dropNew('straight', 0, 0);
    const rotations = [1, 2, 3, 4].map(() => {
      s().rotate(1);
      return s().layout.tiles[0].rotation;
    });
    expect(rotations).toEqual([1, 2, 0, 1]);
    s().rotate(-1);
    expect(s().layout.tiles[0].rotation).toBe(0);
  });

  it('deletes the selected tile', () => {
    dropNew('straight', 0, 0);
    s().deleteSelected();
    expect(s().layout.tiles).toHaveLength(0);
    expect(s().selectedId).toBeNull();
  });

  it('mirrors the selected tile to its companion, keeping its place and rotation', () => {
    dropNew('turnout4-L', 2, 1, 3);
    const id = s().layout.tiles[0].id;
    s().mirror();
    expect(s().layout.tiles).toEqual([{ id, typeId: 'turnout4-R', q: 2, r: 1, rotation: 3 }]);
    s().mirror();
    expect(s().layout.tiles[0].typeId).toBe('turnout4-L');
  });

  it('leaves tiles without a companion alone, and mirrors a tile while dragging', () => {
    dropNew('wye', 0, 0);
    const before = s().layout;
    s().mirror();
    expect(s().layout).toBe(before);
    s().startDrag({ typeId: 'crossover-L', rotation: 0, pointer });
    s().mirror();
    s().updateDrag(pointer, { q: 1, r: 0 });
    s().endDrag();
    expect(s().layout.tiles[1].typeId).toBe('crossover-R');
  });

  it('remembers a build option per piece without touching the others', () => {
    s().setBomPref('S248', '2xS124');
    s().setBomPref('R216-45', '3xR216-15');
    s().setBomPref('S248', '4xS62');
    expect(s().bomPrefs).toEqual({ S248: '4xS62', 'R216-45': '3xR216-15' });
  });
});
