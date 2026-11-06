import { useEffect, useRef, useState } from 'react';
import { useEditor } from '../state/editorStore';
import { SYSTEMS } from '../systems';
import type { LayoutSystem } from '../systems/types';

/**
 * The New button: a menu of the layout systems (hex system and track) to start an empty layout in. Asks first when the current layout has
 * tiles. Closes on a choice, Escape or a click elsewhere.
 */
export function NewLayoutMenu() {
  const count = useEditor((s) => s.doc.tiles.length);
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('pointerdown', outside);
    window.addEventListener('keydown', escape);
    return () => {
      window.removeEventListener('pointerdown', outside);
      window.removeEventListener('keydown', escape);
    };
  }, [open]);

  const start = (system: LayoutSystem) => {
    setOpen(false);
    if (count > 0 && !window.confirm('Start a new layout? The current tiles will be removed.')) return;
    useEditor.getState().newLayout(system);
  };

  return (
    <div className="new-layout" ref={root}>
      <button aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)} title="Start a new, empty layout">
        New
      </button>
      {open && (
        <div className="context-menu new-layout-menu" role="menu" aria-label="New layout">
          {SYSTEMS.map((system) => (
            <button key={system.id} role="menuitem" onClick={() => start(system)}>
              <span>{system.hex.name}</span>
              <span className="menu-note">
                {system.hex.scale} scale · {system.track.name}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
