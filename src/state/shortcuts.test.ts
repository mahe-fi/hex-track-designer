import { beforeEach, describe, expect, it } from 'vitest';
import { emptyDoc } from './document';
import { useEditor } from './editorStore';
import { handleShortcut } from './shortcuts';
import { emptyHistory } from './history';
import { DEFAULT_VIEW } from './view';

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
  beforeEach(() => useEditor.setState({ doc: emptyDoc, selectedIds: [], tool: 'pan', drag: null, view: DEFAULT_VIEW, history: emptyHistory() }));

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

  it('picks the select tool with V and the pan tool with H', () => {
    expect(press('v')).toBe(true);
    expect(s().tool).toBe('select');
    expect(press('H')).toBe(true);
    expect(s().tool).toBe('pan');
  });

  it('selects every tile with Ctrl+A', () => {
    placeSelected('straight');
    s().startPaletteDrag('straight', pointer);
    s().updateDrag(pointer, { q: 1, r: 0 });
    s().endDrag();
    expect(ctrl('a')).toBe(true);
    expect(s().selectedIds).toEqual(s().doc.tiles.map((t) => t.id));
  });

  it('leaves other keys, and Ctrl with the editing keys, to the browser', () => {
    placeSelected('straight');
    for (const key of ['a', 'Enter', ' ', 'ArrowLeft']) expect(press(key)).toBe(false);
    for (const key of ['r', 'f', 'c', 'v', 'Delete']) expect(ctrl(key)).toBe(false);
    expect(s().doc.tiles).toEqual([expect.objectContaining({ rotation: 0, typeId: 'straight' })]);
  });
});
