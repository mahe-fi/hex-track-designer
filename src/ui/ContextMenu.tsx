import { useEffect, useRef } from 'react';
import { contextMenuItems } from '../state/contextMenu';
import { useEditor } from '../state/editorStore';

/** Rough menu size (px), to keep it on screen near the edges. */
const MENU_WIDTH = 230;
const ITEM_HEIGHT = 32;

/**
 * The canvas context menu (right-click, or long press on touch screens). Closes on Escape, a click elsewhere,
 * or once an item is chosen. Up and Down move between items.
 */
export function ContextMenu() {
  const menu = useEditor((s) => s.menu);
  // Re-render when what the items show changes; the items read it (and their actions) from the store.
  useEditor((s) => s.clipboard);
  useEditor((s) => s.selectedIds);
  const editor = useEditor.getState();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menu) return;
    ref.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus();
    const close = (e: Event) => {
      if (!ref.current?.contains(e.target as Node)) useEditor.getState().closeMenu();
    };
    const closeNow = () => useEditor.getState().closeMenu();
    window.addEventListener('pointerdown', close);
    window.addEventListener('wheel', closeNow);
    window.addEventListener('resize', closeNow);
    return () => {
      window.removeEventListener('pointerdown', close);
      window.removeEventListener('wheel', closeNow);
      window.removeEventListener('resize', closeNow);
    };
  }, [menu]);

  if (!menu) return null;
  const items = contextMenuItems(editor, menu.tileId !== null);
  const left = Math.max(0, Math.min(menu.x, window.innerWidth - MENU_WIDTH));
  const top = Math.max(0, Math.min(menu.y, window.innerHeight - ITEM_HEIGHT * items.length - 16));

  const onKeyDown = (e: React.KeyboardEvent) => {
    // Kept from the window's shortcut handler, so Escape doesn't also clear the selection.
    e.stopPropagation();
    if (e.key === 'Escape') editor.closeMenu();
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const buttons = [...(ref.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? [])];
      const i = buttons.indexOf(document.activeElement as HTMLButtonElement);
      const next = e.key === 'ArrowDown' ? i + 1 : i - 1 + buttons.length;
      buttons[next % buttons.length]?.focus();
    }
  };

  return (
    <div ref={ref} className="context-menu" role="menu" aria-label="Tile actions" style={{ left, top }} onKeyDown={onKeyDown}>
      {items.map((item) => (
        <button
          key={item.label}
          role="menuitem"
          className={item.separatorBefore ? 'separated' : undefined}
          disabled={!item.enabled}
          onClick={() => {
            editor.closeMenu();
            item.run();
          }}
        >
          <span>{item.label}</span>
          <kbd>{item.shortcut}</kbd>
        </button>
      ))}
    </div>
  );
}
