import { useEditor } from '../state/editorStore';

/** The current notice (problems loading, importing or saving), until the user dismisses it. */
export function Notice() {
  const notice = useEditor((s) => s.notice);
  const dismiss = useEditor((s) => s.dismissNotice);
  if (!notice) return null;
  return (
    <div className="notice" role="alert">
      <div className="notice-text">
        <strong>{notice.title}</strong>
        {notice.lines.length > 0 && (
          <ul>
            {notice.lines.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
        )}
      </div>
      <button onClick={dismiss} aria-label="Dismiss">
        ×
      </button>
    </div>
  );
}
