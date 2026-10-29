import { beforeEach, describe, expect, it } from 'vitest';
import { emptyDoc } from './document';
import { useEditor } from './editorStore';
import { handleShortcut } from './shortcuts';
import { emptyHistory } from './history';
import { DEFAULT_VIEW } from './view';
import { appSystem } from '../testing/appSystems';
import { KATO_N } from '../testing/systems';

const system = appSystem(KATO_N);

const s = () => useEditor.getState();
const press = (key: string, shift = false) => handleShortcut(key, { shift, ctrl: false }, s());
const ctrl = (key: string, shift = false) => handleShortcut(key, { shift, ctrl: true }, s());
const pointer = { x: 0, y: 0 };

function placeSelected(typeId: string) {
  s().startPaletteDrag(typeId, pointer);
  s().updateDrag(pointer, { q: 0, r: 0 });
  s().endDrag();
}

describe('keyboard shortcuts', () => {
  beforeEach(() => useEditor.setState({ doc: emptyDoc(system), selectedIds: [], clipboard: null, menu: null, drag: null, view: DEFAULT_VIEW, history: emptyHistory(), activeLevel: 0 }));

  it('rotates the selected tile with R, backwards with Shift+R, in either case', () => {
    placeSelected('turnout-compact-L');
    expect(press('r')).toBe(true);
    expect(s().doc.tiles[0].rotation).toBe(1);
    press('R');
    expect(s().doc.tiles[0].rotation).toBe(2);
    press('R', true);
    press('r', true);
    expect(s().doc.tiles[0].rotation).toBe(0);
  });

  it('switches the active level with L, and moves the selection up and down with Page Up and Page Down', () => {
    placeSelected('straight');
    expect(press('l')).toBe(true);
    expect(s().activeLevel).toBe(1);
    press('L');
    expect(s().activeLevel).toBe(0);
    expect(press('PageUp')).toBe(true);
    expect([s().doc.tiles[0].level, s().activeLevel]).toEqual([1, 1]);
    expect(press('PageDown')).toBe(true);
    expect([s().doc.tiles[0].level, s().activeLevel]).toEqual([0, 0]);
  });

  it('mirrors with F', () => {
    placeSelected('turnout-compact-L');
    press('f');
    expect(s().doc.tiles[0].typeId).toBe('turnout-compact-R');
  });

  it('deletes the selected tile with Delete or Backspace', () => {
    placeSelected('straight');
    expect(press('Delete')).toBe(true);
    expect(s().doc.tiles).toHaveLength(0);
    placeSelected('straight');
    press('Backspace');
    expect(s().doc.tiles).toHaveLength(0);
  });

  it('cancels a drag with Escape, or else clears the selection', () => {
    s().startPaletteDrag('straight', pointer);
    press('Escape');
    expect(s().drag).toBeNull();
    placeSelected('straight');
    press('Escape');
    expect(s().selectedIds).toEqual([]);
    expect(s().doc.tiles).toHaveLength(1);
  });

  it('undoes with Ctrl+Z and redoes with Ctrl+Shift+Z or Ctrl+Y', () => {
    placeSelected('straight');
    press('r');
    expect(ctrl('z')).toBe(true);
    expect(s().doc.tiles[0].rotation).toBe(0);
    ctrl('z');
    expect(s().doc.tiles).toHaveLength(0);
    ctrl('Z', true); // Shift turns the key into a capital
    expect(s().doc.tiles).toHaveLength(1);
    expect(ctrl('y')).toBe(true);
    expect(s().doc.tiles[0].rotation).toBe(1);
  });

  it('selects the connected tiles with Ctrl+A', () => {
    placeSelected('straight');
    s().startPaletteDrag('straight', pointer);
    s().updateDrag(pointer, { q: 1, r: 0 });
    s().endDrag();
    expect(ctrl('a')).toBe(true);
    expect([...s().selectedIds].sort()).toEqual(s().doc.tiles.map((t) => t.id).sort());
  });

  it('copies with Ctrl+C and pastes with Ctrl+V, and cuts with Ctrl+X', () => {
    placeSelected('straight');
    expect(ctrl('c')).toBe(true);
    expect(ctrl('v')).toBe(true);
    expect(s().drag?.tiles).toHaveLength(1);
    press('Escape');
    s().select([s().doc.tiles[0].id]);
    expect(ctrl('x')).toBe(true);
    expect(s().doc.tiles).toHaveLength(0);
  });

  it('leaves Ctrl+C, X and A to the browser with nothing selected, and Ctrl+V with nothing copied', () => {
    s().select([]);
    useEditor.setState({ clipboard: null });
    for (const key of ['c', 'x', 'a', 'v']) expect(ctrl(key)).toBe(false);
  });

  it('leaves other keys, and Ctrl with the editing keys, to the browser', () => {
    placeSelected('straight');
    for (const key of ['a', 'Enter', ' ', 'ArrowLeft']) expect(press(key)).toBe(false);
    for (const key of ['r', 'f', 'Delete']) expect(ctrl(key)).toBe(false);
    expect(s().doc.tiles).toEqual([expect.objectContaining({ rotation: 0, typeId: 'straight' })]);
  });
});
