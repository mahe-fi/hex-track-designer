import { beforeEach, describe, expect, it } from 'vitest';
import { contextMenuItems } from './contextMenu';
import { emptyDoc } from './document';
import { useEditor } from './editorStore';
import { emptyHistory } from './history';
import { appSystem } from '../testing/appSystems';
import { KATO_N } from '../testing/systems';

const system = appSystem(KATO_N);

const s = () => useEditor.getState();
const labels = (onTile: boolean) => contextMenuItems(s(), onTile).map((i) => i.label);

/** Place a straight on each hex, select them all. */
function place(...hexes: [number, number][]) {
  for (const [q, r] of hexes) {
    s().startPaletteDrag('straight', { x: 0, y: 0 });
    s().updateDrag({ x: 0, y: 0 }, { q, r });
    s().endDrag();
  }
  s().select(s().doc.tiles.map((t) => t.id));
}

describe('context menu items', () => {
  beforeEach(() => useEditor.setState({ doc: emptyDoc(system), history: emptyHistory(), selectedIds: [], clipboard: null, drag: null, activeLevel: 0 }));

  it('offers only paste on empty space, enabled once something is copied', () => {
    expect(labels(false)).toEqual(['Paste']);
    expect(contextMenuItems(s(), false)[0].enabled).toBe(false);
    place([0, 0]);
    s().copy();
    expect(contextMenuItems(s(), false)[0].enabled).toBe(true);
  });

  it('offers the editing actions on a tile, naming the selection when there are several', () => {
    place([0, 0]);
    expect(labels(true)).toEqual([
      'Cut',
      'Copy',
      'Paste',
      'Rotate clockwise',
      'Rotate anticlockwise',
      'Mirror',
      'Up a level',
      'Down a level',
      'Make ramp',
      'Select connected',
      'Delete',
    ]);
    place([1, 0]);
    expect(labels(true)).toContain('Mirror selection');
    expect(labels(true)).toContain('Delete selection');
  });

  it('runs the action it names', () => {
    place([0, 0], [1, 0]);
    const item = (label: string) => contextMenuItems(s(), true).find((i) => i.label === label)!;
    item('Rotate clockwise').run();
    expect(s().doc.tiles.map((t) => [t.q, t.r])).toEqual([
      [0, 0], // pivot: the first of two equally near the middle
      [0, 1], // east → south-east
    ]);
    item('Make ramp').run();
    expect(s().notice?.title).toBe("The selection can't be a ramp"); // nothing at its ends
    useEditor.setState({ doc: { ...s().doc, ramps: [{ id: 'r', tileIds: s().selectedIds }] } });
    expect(labels(true)).toContain('Remove ramp A');
    expect(labels(true)).not.toContain('Make ramp'); // the selection is that ramp
    item('Remove ramp A').run();
    expect(s().doc.ramps).toHaveLength(0);
    item('Up a level').run();
    expect(s().doc.tiles.map((t) => t.level)).toEqual([1, 1]);
    expect(item('Up a level').enabled).toBe(false); // already on the top level
    expect(item('Down a level').enabled).toBe(true);
    item('Copy').run();
    expect(s().clipboard).toHaveLength(2);
    item('Delete selection').run();
    expect(s().doc.tiles).toEqual([]);
  });
});
