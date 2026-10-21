import { beforeEach, describe, expect, it } from 'vitest';
import { emptyDoc } from './document';
import { useEditor } from './editorStore';
import { handleShortcut } from './shortcuts';
import { DEFAULT_VIEW } from './view';

const s = () => useEditor.getState();
const press = (key: string, shift = false) => handleShortcut(key, shift, s());
const pointer = { x: 0, y: 0 };

function placeSelected(typeId: string) {
  s().startDrag({ typeId, rotation: 0, pointer });
  s().updateDrag(pointer, { q: 0, r: 0 });
  s().endDrag();
}

describe('keyboard shortcuts', () => {
  beforeEach(() => useEditor.setState({ doc: emptyDoc, selectedId: null, drag: null, view: DEFAULT_VIEW }));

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
    s().startDrag({ typeId: 'straight', rotation: 0, pointer });
    press('Escape');
    expect(s().drag).toBeNull();
    placeSelected('straight');
    press('Escape');
    expect(s().selectedId).toBeNull();
    expect(s().doc.tiles).toHaveLength(1);
  });

  it('leaves other keys to the browser', () => {
    placeSelected('straight');
    for (const key of ['a', 'Enter', ' ', 'ArrowLeft']) expect(press(key)).toBe(false);
    expect(s().doc.tiles).toEqual([expect.objectContaining({ rotation: 0, typeId: 'straight' })]);
  });
});
