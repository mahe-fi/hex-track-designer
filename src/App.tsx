import { useEffect } from 'react';
import { useEditor } from './state/editorStore';
import { BomPanel } from './ui/BomPanel';
import { Canvas } from './ui/Canvas';
import { DragPreview } from './ui/DragPreview';
import { Palette } from './ui/Palette';
import { Toolbar } from './ui/Toolbar';

function useKeyboardShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target;
      if (t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t instanceof HTMLSelectElement) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const s = useEditor.getState();
      switch (e.key) {
        case 'r':
        case 'R':
          s.rotate(e.shiftKey ? -1 : 1);
          break;
        case 'f':
        case 'F':
          s.mirror();
          break;
        case 'Delete':
        case 'Backspace':
          s.deleteSelected();
          break;
        case 'Escape':
          if (s.drag) s.cancelDrag();
          else s.select(null);
          break;
        default:
          return;
      }
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}

export default function App() {
  useKeyboardShortcuts();
  const dragging = useEditor((s) => s.drag !== null);
  return (
    <div className={dragging ? 'app dragging' : 'app'}>
      <Toolbar />
      <Palette />
      <Canvas />
      <BomPanel />
      <DragPreview />
    </div>
  );
}
