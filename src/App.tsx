import { useEffect } from 'react';
import { useEditor } from './state/editorStore';
import { handleShortcut } from './state/shortcuts';
import { BomPanel } from './ui/BomPanel';
import { Canvas } from './ui/Canvas';
import { ContextMenu } from './ui/ContextMenu';
import { DragPreview } from './ui/DragPreview';
import { Notice } from './ui/Notice';
import { Palette } from './ui/Palette';
import { Toolbar } from './ui/Toolbar';
import { systemOf } from './state/document';

function useKeyboardShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target;
      if (t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t instanceof HTMLSelectElement) return;
      // Keys in a dialog (About) are the dialog's: Escape closes it, and nothing acts on the layout behind it.
      if (t instanceof Element && t.closest('dialog')) return;
      if (e.altKey) return;
      const modifiers = { shift: e.shiftKey, ctrl: e.ctrlKey || e.metaKey };
      if (handleShortcut(e.key, modifiers, useEditor.getState())) e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}

export default function App() {
  useKeyboardShortcuts();
  const dragging = useEditor((s) => s.drag !== null);
  const look = useEditor((s) => systemOf(s.doc).look);
  const trackLook = { '--bed-width': look.bedWidth, '--rail-width': look.railWidth } as React.CSSProperties;
  return (
    <div className={dragging ? 'app dragging' : 'app'} style={trackLook}>
      <Toolbar />
      <Palette />
      <Canvas />
      <BomPanel />
      <Notice />
      <ContextMenu />
      <DragPreview />
    </div>
  );
}
