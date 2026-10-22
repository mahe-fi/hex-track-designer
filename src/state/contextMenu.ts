import type { EditorState } from './editorStore';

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
  'clipboard' | 'selectedIds' | 'copy' | 'cut' | 'paste' | 'rotate' | 'mirror' | 'selectConnected' | 'deleteSelected'
>;

/**
 * The context menu's items. On a tile (which the editor has selected, with the rest of the selection if it was
 * part of it): clipboard, rotate, mirror, select connected and delete. On empty space: paste only.
 */
export function contextMenuItems(editor: MenuEditor, onTile: boolean): MenuItem[] {
  const paste: MenuItem = { label: 'Paste', shortcut: 'Ctrl+V', enabled: editor.clipboard !== null, run: editor.paste };
  if (!onTile) return [paste];
  const several = editor.selectedIds.length > 1;
  return [
    { label: 'Cut', shortcut: 'Ctrl+X', enabled: true, run: editor.cut },
    { label: 'Copy', shortcut: 'Ctrl+C', enabled: true, run: editor.copy },
    paste,
    { label: 'Rotate clockwise', shortcut: 'R', enabled: true, separatorBefore: true, run: () => editor.rotate(1) },
    { label: 'Rotate anticlockwise', shortcut: 'Shift+R', enabled: true, run: () => editor.rotate(-1) },
    { label: several ? 'Mirror selection' : 'Mirror', shortcut: 'F', enabled: true, run: editor.mirror },
    { label: 'Select connected', shortcut: 'Ctrl+A', enabled: true, separatorBefore: true, run: editor.selectConnected },
    { label: several ? 'Delete selection' : 'Delete', shortcut: 'Del', enabled: true, run: editor.deleteSelected },
  ];
}
