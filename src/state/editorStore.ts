import { create } from 'zustand';
import { canonicalRotation, nextRotation, tileType } from '../catalog/tiles';
import { hexToPixel, type Axial } from '../geometry/hex';
import type { Point } from '../geometry/pose';
import { DEFAULT_VIEW, fitView, zoomAt, type Size, type View } from './view';
import { cleanName, emptyDoc, readDoc, type LayoutDoc } from './document';
import { emptyHistory, record, redo, undo, type History } from './history';
import { addTile, isFree, moveTile, newTileId, removeTile, replaceType, setRotation, type Layout } from './layout';

/** A tile being dragged, from the palette or (with `movingId`) from the layout. */
export interface DragState {
  typeId: string;
  rotation: number;
  movingId?: string;
  /** Pointer position in client (window) pixels. */
  pointer: Point;
  /** Hex under the pointer, or null when the pointer is off the canvas. */
  hex: Axial | null;
}

/** A message for the user, shown until dismissed. */
export interface Notice {
  title: string;
  lines: string[];
}

export interface EditorState {
  /** The user's work: tiles and build options. Everything else here is screen state. */
  doc: LayoutDoc;
  /** Earlier and undone versions of `doc`. */
  history: History<LayoutDoc>;
  selectedId: string | null;
  drag: DragState | null;
  view: View;
  /** Size of the canvas on screen, in pixels (kept up to date by the canvas). */
  canvasSize: Size;
  /** Whether the parts list is shown on narrow screens (always shown on wide ones). */
  partsOpen: boolean;
  notice: Notice | null;

  select(id: string | null): void;
  startDrag(drag: Omit<DragState, 'hex'>): void;
  /** Start dragging a placed tile: it moves, or with `copy` a copy is dragged and the original stays put. */
  startTileDrag(id: string, pointer: Point, copy: boolean): void;
  updateDrag(pointer: Point, hex: Axial | null): void;
  /** Drop the dragged tile on its current hex, if that's allowed; otherwise just cancel. */
  endDrag(): void;
  cancelDrag(): void;
  /** Rotate the dragged tile, or else the selected one. */
  rotate(step: 1 | -1): void;
  /** Swap the dragged tile, or else the selected one, for its mirror-image companion (if it has one). */
  mirror(): void;
  deleteSelected(): void;
  setView(view: View): void;
  setCanvasSize(size: Size): void;
  /** Zoom by `factor`, keeping the layout point under canvas pixel `at` in place (default: the canvas centre). */
  zoomBy(factor: number, at?: Point): void;
  /** Show the whole layout (or the default view when it's empty). */
  fitToLayout(): void;
  setBomPref(code: string, optionId: string): void;
  /** Rename the layout (cleaned up as cleanName describes; empty for no name). */
  setName(name: string): void;
  /** Replace the document with saved or imported data; returns what had to be dropped (see readDoc). */
  loadDoc(data: unknown): string[];
  /** Start an empty, unnamed layout, keeping the build options (they're preferences rather than part of a design). */
  newLayout(): void;
  /** Go back to the document before the last change (cancels a drag in progress). */
  undo(): void;
  /** Bring back the change that was last undone. */
  redo(): void;
  /** Forget all undo steps, e.g. after restoring the autosaved layout at startup. */
  clearHistory(): void;
  showNotice(notice: Notice): void;
  dismissNotice(): void;
  toggleParts(): void;
}

export function canDrop(layout: Layout, drag: DragState | null): drag is DragState & { hex: Axial } {
  return !!drag?.hex && isFree(layout, drag.hex, drag.movingId);
}

export const useEditor = create<EditorState>((set, get) => {
  /** Every change to the document goes through here, so each one becomes an undo step and autosave sees it. */
  const commit = (doc: LayoutDoc, rest: Partial<EditorState> = {}) => {
    const previous = get();
    if (doc === previous.doc) set(rest);
    else set({ ...rest, doc, history: record(previous.history, previous.doc) });
  };

  /** Show a document from the history, keeping the selection if its tile is still there. */
  const restore = (step: { value: LayoutDoc; history: History<LayoutDoc> } | null) => {
    if (!step) return;
    const { selectedId } = get();
    const stillThere = step.value.tiles.some((t) => t.id === selectedId);
    set({ doc: step.value, history: step.history, drag: null, selectedId: stillThere ? selectedId : null });
  };

  return {
    doc: emptyDoc,
    history: emptyHistory(),
    selectedId: null,
    drag: null,
    view: DEFAULT_VIEW,
    canvasSize: { width: 800, height: 600 },
    partsOpen: false,
    notice: null,

    select: (id) => set({ selectedId: id }),

    startDrag: (drag) => set({ drag: { ...drag, hex: null }, selectedId: drag.movingId ?? null }),

    startTileDrag: (id, pointer, copy) => {
      const tile = get().doc.tiles.find((t) => t.id === id);
      if (!tile) return;
      get().startDrag({ typeId: tile.typeId, rotation: tile.rotation, movingId: copy ? undefined : id, pointer });
    },

    updateDrag: (pointer, hex) => {
      const { drag } = get();
      if (drag) set({ drag: { ...drag, pointer, hex } });
    },

    endDrag: () => {
      const { doc, drag } = get();
      if (!canDrop(doc, drag)) {
        set({ drag: null });
        return;
      }
      const rotation = canonicalRotation(tileType(drag.typeId), drag.rotation);
      if (drag.movingId) {
        commit(moveTile(doc, drag.movingId, drag.hex, rotation), { drag: null });
      } else {
        const id = newTileId();
        commit(addTile(doc, { id, typeId: drag.typeId, ...drag.hex, rotation }), { drag: null, selectedId: id });
      }
    },

    cancelDrag: () => set({ drag: null }),

    rotate: (step) => {
      const { drag, selectedId, doc } = get();
      if (drag) {
        set({ drag: { ...drag, rotation: nextRotation(tileType(drag.typeId), drag.rotation, step) } });
        return;
      }
      const tile = doc.tiles.find((t) => t.id === selectedId);
      if (tile) commit(setRotation(doc, tile.id, nextRotation(tileType(tile.typeId), tile.rotation, step)));
    },

    mirror: () => {
      const { drag, selectedId, doc } = get();
      if (drag) {
        const companion = tileType(drag.typeId).companionId;
        if (companion) set({ drag: { ...drag, typeId: companion, rotation: canonicalRotation(tileType(companion), drag.rotation) } });
        return;
      }
      const tile = doc.tiles.find((t) => t.id === selectedId);
      const companion = tile && tileType(tile.typeId).companionId;
      if (tile && companion) {
        commit(replaceType(doc, tile.id, companion, canonicalRotation(tileType(companion), tile.rotation)));
      }
    },

    deleteSelected: () => {
      const { selectedId, doc } = get();
      if (selectedId) commit(removeTile(doc, selectedId), { selectedId: null });
    },

    setView: (view) => set({ view }),

    setCanvasSize: (canvasSize) => set({ canvasSize }),

    zoomBy: (factor, at) => {
      const { view, canvasSize } = get();
      set({ view: zoomAt(view, canvasSize, at ?? { x: canvasSize.width / 2, y: canvasSize.height / 2 }, factor) });
    },

    fitToLayout: () => {
      const { doc, canvasSize } = get();
      set({ view: fitView(doc.tiles.map(hexToPixel), canvasSize) });
    },

    setBomPref: (code, optionId) => {
      const { doc } = get();
      commit({ ...doc, bomPrefs: { ...doc.bomPrefs, [code]: optionId } });
    },

    setName: (name) => {
      const { doc } = get();
      const cleaned = cleanName(name);
      if (cleaned !== doc.name) commit({ ...doc, name: cleaned });
    },

    loadDoc: (data) => {
      const { doc, dropped } = readDoc(data);
      commit(doc, { selectedId: null, drag: null });
      return dropped;
    },

    newLayout: () => commit({ ...get().doc, name: '', tiles: [] }, { selectedId: null, drag: null }),

    undo: () => restore(undo(get().history, get().doc)),

    redo: () => restore(redo(get().history, get().doc)),

    clearHistory: () => set({ history: emptyHistory() }),

    showNotice: (notice) => set({ notice }),

    dismissNotice: () => set({ notice: null }),

    toggleParts: () => set({ partsOpen: !get().partsOpen }),
  };
});
