import type { EditorState } from './editorStore';
import { LEVELS } from './layout';

/** One entry in the canvas context menu. */
export interface MenuItem {
  label: string;
  /** The keyboard shortcut for the same action, shown beside the label. */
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
  | 'selectConnected'
  | 'deleteSelected'
>;

/**
 * The context menu's items. On a tile (which the editor has selected, with the rest of the selection if it was
 * part of it): clipboard, rotate, mirror, move up or down a level, select connected and delete. On empty space: paste only.
 */
export function contextMenuItems(editor: MenuEditor, onTile: boolean): MenuItem[] {
  const paste: MenuItem = { label: 'Paste', shortcut: 'Ctrl+V', enabled: editor.clipboard !== null, run: editor.paste };
  if (!onTile) return [paste];
  const several = editor.selectedIds.length > 1;
  const level = editor.doc.tiles.find((t) => t.id === editor.selectedIds[0])?.level ?? 0;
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
    { label: 'Select connected', shortcut: 'Ctrl+A', enabled: true, separatorBefore: true, run: editor.selectConnected },
    { label: several ? 'Delete selection' : 'Delete', shortcut: 'Del', enabled: true, run: editor.deleteSelected },
  ];
}
