import { create } from 'zustand';
import type { BomPrefs } from '../bom/recipes';
import { canonicalRotation, nextRotation, tileType } from '../catalog/tiles';
import type { Axial } from '../geometry/hex';
import type { Point } from '../geometry/pose';
import { DEFAULT_VIEW, type View } from '../ui/view';
import { addTile, emptyLayout, isFree, moveTile, newTileId, removeTile, replaceType, setRotation, type Layout } from './layout';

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

interface EditorState {
  layout: Layout;
  selectedId: string | null;
  drag: DragState | null;
  view: View;
  /** Chosen recipe option per piece code (see bom/recipes). */
  bomPrefs: BomPrefs;
  /** Whether the parts list is shown on narrow screens (always shown on wide ones). */
  partsOpen: boolean;

  select(id: string | null): void;
  startDrag(drag: Omit<DragState, 'hex'>): void;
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
  setBomPref(code: string, optionId: string): void;
  toggleParts(): void;
}

export function canDrop(layout: Layout, drag: DragState | null): drag is DragState & { hex: Axial } {
  return !!drag?.hex && isFree(layout, drag.hex, drag.movingId);
}

export const useEditor = create<EditorState>((set, get) => ({
  layout: emptyLayout,
  selectedId: null,
  drag: null,
  view: DEFAULT_VIEW,
  bomPrefs: {},
  partsOpen: false,

  select: (id) => set({ selectedId: id }),

  startDrag: (drag) => set({ drag: { ...drag, hex: null }, selectedId: drag.movingId ?? null }),

  updateDrag: (pointer, hex) => {
    const { drag } = get();
    if (drag) set({ drag: { ...drag, pointer, hex } });
  },

  endDrag: () => {
    const { layout, drag } = get();
    if (!canDrop(layout, drag)) {
      set({ drag: null });
      return;
    }
    const rotation = canonicalRotation(tileType(drag.typeId), drag.rotation);
    if (drag.movingId) {
      set({ layout: moveTile(layout, drag.movingId, drag.hex, rotation), drag: null });
    } else {
      const id = newTileId();
      set({
        layout: addTile(layout, { id, typeId: drag.typeId, ...drag.hex, rotation }),
        drag: null,
        selectedId: id,
      });
    }
  },

  cancelDrag: () => set({ drag: null }),

  rotate: (step) => {
    const { drag, selectedId, layout } = get();
    if (drag) {
      set({ drag: { ...drag, rotation: nextRotation(tileType(drag.typeId), drag.rotation, step) } });
      return;
    }
    const tile = layout.tiles.find((t) => t.id === selectedId);
    if (tile) set({ layout: setRotation(layout, tile.id, nextRotation(tileType(tile.typeId), tile.rotation, step)) });
  },

  mirror: () => {
    const { drag, selectedId, layout } = get();
    if (drag) {
      const companion = tileType(drag.typeId).companionId;
      if (companion) set({ drag: { ...drag, typeId: companion, rotation: canonicalRotation(tileType(companion), drag.rotation) } });
      return;
    }
    const tile = layout.tiles.find((t) => t.id === selectedId);
    const companion = tile && tileType(tile.typeId).companionId;
    if (tile && companion) {
      set({ layout: replaceType(layout, tile.id, companion, canonicalRotation(tileType(companion), tile.rotation)) });
    }
  },

  deleteSelected: () => {
    const { selectedId, layout } = get();
    if (selectedId) set({ layout: removeTile(layout, selectedId), selectedId: null });
  },

  setView: (view) => set({ view }),

  setBomPref: (code, optionId) => set({ bomPrefs: { ...get().bomPrefs, [code]: optionId } }),

  toggleParts: () => set({ partsOpen: !get().partsOpen }),
}));
