import type { EditorState } from './editorStore';

/** The editor actions keyboard shortcuts use. */
type ShortcutTarget = Pick<
  EditorState,
  'drag' | 'rotate' | 'mirror' | 'deleteSelected' | 'cancelDrag' | 'select' | 'selectAll' | 'setTool' | 'undo' | 'redo'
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
 * V picks the select tool and H the pan (hand) tool, Ctrl+A selects all, Ctrl+Z undoes, Ctrl+Shift+Z or Ctrl+Y redoes.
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
    case 'delete':
    case 'backspace':
      editor.deleteSelected();
      return true;
    case 'escape':
      if (editor.drag) editor.cancelDrag();
      else editor.select([]);
      return true;
    case 'v':
      editor.setTool('select');
      return true;
    case 'h':
      editor.setTool('pan');
      return true;
    default:
      return false;
  }
}

/** The Ctrl (or Cmd) shortcuts; everything else, like Ctrl+C, is left to the browser. */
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
      editor.selectAll();
      return true;
    default:
      return false;
  }
}
