import { NAME_MAX } from '../state/document';
import { useEditor } from '../state/editorStore';

/**
 * The layout's name, editable in place. Typing changes only the field; the name is stored (one undo step)
 * when the field loses focus or Enter is pressed. Escape puts back the stored name.
 */
export function LayoutName() {
  const name = useEditor((s) => s.doc.name);

  const save = (e: React.FocusEvent<HTMLInputElement>) => {
    useEditor.getState().setName(e.currentTarget.value);
    e.currentTarget.value = useEditor.getState().doc.name; // shows the cleaned-up name
  };
  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') e.currentTarget.value = name;
    if (e.key === 'Enter' || e.key === 'Escape') e.currentTarget.blur();
  };

  return (
    <input
      // A new key when the name changes elsewhere (undo, import, New), so the field shows it.
      key={name}
      className="layout-name"
      defaultValue={name}
      maxLength={NAME_MAX}
      placeholder="Untitled layout"
      aria-label="Layout name"
      title="Layout name (used in the PDF title and file names)"
      onBlur={save}
      onKeyDown={onKeyDown}
    />
  );
}
