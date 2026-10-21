import type { EditorState } from './editorStore';

/** The editor actions keyboard shortcuts use. */
type ShortcutTarget = Pick<EditorState, 'drag' | 'rotate' | 'mirror' | 'deleteSelected' | 'cancelDrag' | 'select'>;

/**
 * Run the editor action for a key press (`key` as in KeyboardEvent.key).
 * Returns false when the key isn't a shortcut, so the browser can handle it.
 * R / Shift+R rotate, F mirrors, Delete or Backspace deletes, Escape cancels a drag or clears the selection.
 */
export function handleShortcut(key: string, shift: boolean, editor: ShortcutTarget): boolean {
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
      else editor.select(null);
      return true;
    default:
      return false;
  }
}
