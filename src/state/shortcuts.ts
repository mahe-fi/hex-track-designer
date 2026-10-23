import type { EditorState } from './editorStore';

/** The editor actions keyboard shortcuts use. */
type ShortcutTarget = Pick<
  EditorState,
  | 'drag'
  | 'selectedIds'
  | 'clipboard'
  | 'rotate'
  | 'mirror'
  | 'deleteSelected'
  | 'toggleActiveLevel'
  | 'moveSelectionLevel'
  | 'cancelDrag'
  | 'select'
  | 'selectConnected'
  | 'copy'
  | 'cut'
  | 'paste'
  | 'undo'
  | 'redo'
>;

/** Modifier keys held during a key press. `ctrl` means Ctrl, or Cmd on a Mac. */
export interface Modifiers {
  shift: boolean;
  ctrl: boolean;
}

/**
 * Run the editor action for a key press (`key` as in KeyboardEvent.key).
 * Returns false when the key isn't a shortcut, so the browser can handle it.
 * R / Shift+R rotate, F mirrors, Delete or Backspace deletes, Escape cancels a drag or clears the selection,
 * L switches the active level, Page Up / Page Down move the selection up or down a level,
 * Ctrl+A selects every tile connected to the selection, Ctrl+C / Ctrl+X / Ctrl+V copy, cut and paste,
 * Ctrl+Z undoes, Ctrl+Shift+Z or Ctrl+Y redoes.
 */
export function handleShortcut(key: string, { shift, ctrl }: Modifiers, editor: ShortcutTarget): boolean {
  if (ctrl) return handleCtrlShortcut(key, shift, editor);
  switch (key.toLowerCase()) {
    case 'r':
      editor.rotate(shift ? -1 : 1);
      return true;
    case 'f':
      editor.mirror();
      return true;
    case 'l':
      editor.toggleActiveLevel();
      return true;
    case 'pageup':
      editor.moveSelectionLevel(1);
      return true;
    case 'pagedown':
      editor.moveSelectionLevel(-1);
      return true;
    case 'delete':
    case 'backspace':
      editor.deleteSelected();
      return true;
    case 'escape':
      if (editor.drag) editor.cancelDrag();
      else editor.select([]);
      return true;
    default:
      return false;
  }
}

/**
 * The Ctrl (or Cmd) shortcuts; everything else is left to the browser. So are Ctrl+C and Ctrl+X with no tiles
 * selected, and Ctrl+V with nothing copied, so copying text from the parts list still works.
 */
function handleCtrlShortcut(key: string, shift: boolean, editor: ShortcutTarget): boolean {
  switch (key.toLowerCase()) {
    case 'z':
      if (shift) editor.redo();
      else editor.undo();
      return true;
    case 'y':
      editor.redo();
      return true;
    case 'a':
      if (editor.selectedIds.length === 0) return false;
      editor.selectConnected();
      return true;
    case 'c':
      if (editor.selectedIds.length === 0) return false;
      editor.copy();
      return true;
    case 'x':
      if (editor.selectedIds.length === 0) return false;
      editor.cut();
      return true;
    case 'v':
      if (!editor.clipboard) return false;
      editor.paste();
      return true;
    default:
      return false;
  }
}
