import type { EditorState } from './editorStore';
import { LEVELS } from './layout';
import { isRampSelected, rampLetter, rampOfSelection } from './ramps';

/** One entry in the canvas context menu. */
export interface MenuItem {
  label: string;
  /** The keyboard shortcut for the same action, shown beside the label; empty when there is none. */
  shortcut: string;
  enabled: boolean;
  /** Draw a divider above this item. */
  separatorBefore?: boolean;
  run(): void;
}

type MenuEditor = Pick<
  EditorState,
  | 'doc'
  | 'clipboard'
  | 'selectedIds'
  | 'copy'
  | 'cut'
  | 'paste'
  | 'rotate'
  | 'mirror'
  | 'moveSelectionLevel'
  | 'makeRamp'
  | 'removeRamp'
  | 'selectConnected'
  | 'deleteSelected'
>;

/**
 * The context menu's items. On a tile (which the editor has selected, with the rest of the selection if it was
 * part of it): clipboard, rotate, mirror, move up or down a level, make a ramp (or remove the one the selection is part
 * of), select connected and delete. On empty space: paste only.
 */
export function contextMenuItems(editor: MenuEditor, onTile: boolean): MenuItem[] {
  const paste: MenuItem = { label: 'Paste', shortcut: 'Ctrl+V', enabled: editor.clipboard !== null, run: editor.paste };
  if (!onTile) return [paste];
  const several = editor.selectedIds.length > 1;
  const level = editor.doc.tiles.find((t) => t.id === editor.selectedIds[0])?.level ?? 0;
  // Ramps may share tiles, so a selection with ramp tiles can still make another ramp, unless it is one already.
  const ramp = rampOfSelection(editor.doc, editor.selectedIds);
  const rampItems: MenuItem[] = [
    ...(isRampSelected(editor.doc, editor.selectedIds)
      ? []
      : [{ label: 'Make ramp', shortcut: '', enabled: true, run: editor.makeRamp }]),
    ...(ramp
      ? [{ label: `Remove ramp ${rampLetter(editor.doc.ramps.indexOf(ramp))}`, shortcut: '', enabled: true, run: editor.removeRamp }]
      : []),
  ];
  rampItems[0] = { ...rampItems[0], separatorBefore: true };
  return [
    { label: 'Cut', shortcut: 'Ctrl+X', enabled: true, run: editor.cut },
    { label: 'Copy', shortcut: 'Ctrl+C', enabled: true, run: editor.copy },
    paste,
    { label: 'Rotate clockwise', shortcut: 'R', enabled: true, separatorBefore: true, run: () => editor.rotate(1) },
    { label: 'Rotate anticlockwise', shortcut: 'Shift+R', enabled: true, run: () => editor.rotate(-1) },
    { label: several ? 'Mirror selection' : 'Mirror', shortcut: 'F', enabled: true, run: editor.mirror },
    {
      label: 'Up a level',
      shortcut: 'PgUp',
      enabled: level < LEVELS[LEVELS.length - 1],
      separatorBefore: true,
      run: () => editor.moveSelectionLevel(1),
    },
    { label: 'Down a level', shortcut: 'PgDn', enabled: level > LEVELS[0], run: () => editor.moveSelectionLevel(-1) },
    ...rampItems,
    { label: 'Select connected', shortcut: 'Ctrl+A', enabled: true, separatorBefore: true, run: editor.selectConnected },
    { label: several ? 'Delete selection' : 'Delete', shortcut: 'Del', enabled: true, run: editor.deleteSelected },
  ];
}
