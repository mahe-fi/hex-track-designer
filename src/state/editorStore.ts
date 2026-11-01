import { create } from 'zustand';
import { hexSize } from '../geometry/grid';
import { hexToPixel, type Axial } from '../geometry/hex';
import { KATO_N } from '../systems/katoN';
import type { TrackSystem } from '../systems/types';
import type { TrackFilter } from '../catalog/palette';
import { hexNeeds, type Fit } from './fitsHere';
import type { Point } from '../geometry/pose';
import { DEFAULT_VIEW, fitView, zoomAt, type Size, type View } from './view';
import { cleanName, emptyDoc, readDoc, systemOf, type LayoutDoc } from './document';
import { drop, layoutDrag, mirrorDrag, onLevel, paletteDrag, rotateDrag, type DraggedTile, type DragState } from './drag';
import { emptyHistory, record, redo, undo, type History } from './history';
import { LEVELS } from './layout';
import { makeRamp, rampOf, removeRamp, withoutEmptyRamps } from './ramps';
import {
  connectedPiece,
  groupPivot,
  isConnected,
  mirrorGroup,
  moveGroupToLevel,
  removeGroup,
  rotateGroup,
  toggledSelection,
} from './selection';

/** A message for the user, shown until dismissed. */
export interface Notice {
  title: string;
  lines: string[];
}

/** Where the pointer is over the canvas: client (window) pixels and the hex under it. */
export interface Hover {
  pointer: Point;
  hex: Axial;
}

/** An open context menu: where (client pixels), and the tile it was opened on, if any. */
export interface ContextMenu {
  x: number;
  y: number;
  tileId: string | null;
}

export interface EditorState {
  /** The user's work: name, tiles and build options. Everything else here is screen state. */
  doc: LayoutDoc;
  /** Earlier and undone versions of `doc`. */
  history: History<LayoutDoc>;
  /** Ids of the selected tiles, in the order they were selected. Always a connected group (see selection.ts). */
  selectedIds: string[];
  /** An empty hex the user picked to see the tiles that fit there ("fits here"); null when none. */
  targetHex: Axial | null;
  drag: DragState | null;
  /** The level new tiles land on, and the one a click prefers where both levels have a tile (see tileAt). */
  activeLevel: number;
  /** Copied tiles, anchored on the group's pivot tile; null until something is copied. */
  clipboard: DraggedTile[] | null;
  /** The pointer over the canvas, or null when it's elsewhere (kept up to date by the canvas). */
  hover: Hover | null;
  menu: ContextMenu | null;
  view: View;
  /** Size of the canvas on screen, in pixels (kept up to date by the canvas). */
  canvasSize: Size;
  /** Whether the parts list is shown on narrow screens (always shown on wide ones). */
  partsOpen: boolean;
  notice: Notice | null;

  /** Select exactly these tiles (none for an empty list). */
  select(ids: string[]): void;
  /**
   * Click on an empty hex: clears the selection, and picks the hex for "fits here" when open track ends on the active
   * level face it (otherwise picks nothing). Null clears the pick.
   */
  pickHex(hex: Axial | null): void;
  /** Put a tile that fits on the picked hex, on the active level, and select it. */
  placeFit(fit: Fit): void;
  /**
   * Add a tile to the selection, or take it out if it's already in (Shift-click). Ignored when the selection would
   * stop being connected: a tile that doesn't border it, or one whose removal would split it.
   */
  toggleSelected(id: string): void;
  /** Extend the selection to every tile connected to it. */
  selectConnected(): void;
  /** Copy the selection to the clipboard. */
  copy(): void;
  /** Copy the selection to the clipboard and delete it. */
  cut(): void;
  /** Start dragging a copy of the clipboard from the pointer, on the active level; the next click drops it. */
  paste(): void;
  setHover(hover: Hover | null): void;
  /** Open the context menu at client pixels (x, y), on a tile (selecting it, unless it's already selected) or on empty space. */
  openMenu(x: number, y: number, tileId: string | null): void;
  closeMenu(): void;
  /** Make `level` the active level. */
  setActiveLevel(level: number): void;
  /** Switch the active level to the next one up, or from the top back to the ground. */
  toggleActiveLevel(): void;
  /**
   * Move the selection one level up (1) or down (−1), keeping its hexes, and make that level active so the tiles stay
   * the ones a click picks. Does nothing past the top or bottom level.
   */
  moveSelectionLevel(step: 1 | -1): void;
  /** Start dragging a new tile from the palette, onto the active level. */
  startPaletteDrag(typeId: string, pointer: Point, rotation?: number): void;
  /**
   * Start dragging a placed tile. If it's selected, the whole selection comes along; otherwise it alone is
   * selected and dragged. The tiles move, or with `copy` copies are dragged and the originals stay put.
   */
  startTileDrag(id: string, pointer: Point, copy: boolean): void;
  updateDrag(pointer: Point, hex: Axial | null): void;
  /**
   * Drop the dragged tiles where they are, selecting them, even onto other tiles (they're drawn on top, in red);
   * off the canvas, just cancel.
   */
  endDrag(): void;
  cancelDrag(): void;
  /** Rotate the dragged tiles about the one under the pointer, or else the selection about its middle tile. */
  rotate(step: 1 | -1): void;
  /** Mirror the dragged tiles, or else the selection, as one piece (see mirrorGroup). */
  mirror(): void;
  deleteSelected(): void;
  /** Make the selected run of track a ramp (see makeRamp); a notice says why when it can't be one. */
  makeRamp(): void;
  /** Turn the ramp the selection is part of back into plain tiles. */
  removeRamp(): void;
  /** Set the ramp grade limit, in percent. */
  setGradeLimit(percent: number): void;
  /** Show palette tiles with this many tracks; saved with the layout. */
  setTrackFilter(filter: TrackFilter): void;
  /** Show or hide palette tiles that use flex track; saved with the layout. */
  setFlexTrack(on: boolean): void;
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
  /**
   * Start an empty, unnamed layout in `system` (the current layout's system if none is given). In the same system it
   * keeps the build options and grade limit (they're preferences rather than part of a design); another system starts
   * with its own defaults.
   */
  newLayout(system?: TrackSystem): void;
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

export const useEditor = create<EditorState>((set, get) => {
  /** Every change to the document goes through here, so each one becomes an undo step and autosave sees it. */
  const commit = (doc: LayoutDoc, rest: Partial<EditorState> = {}) => {
    const previous = get();
    if (doc === previous.doc) set(rest);
    else set({ ...rest, doc, history: record(previous.history, previous.doc) });
  };

  /** The ramp the first selected ramp tile belongs to, if any. */
  const rampOfSelection = () => {
    const { doc, selectedIds } = get();
    return selectedIds.map((id) => rampOf(doc, id)).find(Boolean);
  };

  /** Show a document from the history, keeping the selected tiles that are still there. */
  const restore = (step: { value: LayoutDoc; history: History<LayoutDoc> } | null) => {
    if (!step) return;
    const ids = new Set(step.value.tiles.map((t) => t.id));
    const kept = get().selectedIds.filter((id) => ids.has(id));
    const selectedIds = isConnected(step.value.tiles.filter((t) => kept.includes(t.id))) ? kept : [];
    set({ doc: step.value, history: step.history, drag: null, selectedIds });
  };

  return {
    // The app opens on KATO N (HEX TRAK) until a layout is restored or another system is chosen.
    doc: emptyDoc(KATO_N),
    history: emptyHistory(),
    selectedIds: [],
    targetHex: null,
    drag: null,
    activeLevel: 0,
    clipboard: null,
    hover: null,
    menu: null,
    view: DEFAULT_VIEW,
    canvasSize: { width: 800, height: 600 },
    partsOpen: false,
    notice: null,

    select: (ids) => set({ selectedIds: ids, targetHex: null }),

    pickHex: (hex) => {
      const { doc, activeLevel } = get();
      const open = hex && hexNeeds(systemOf(doc), doc, hex, activeLevel).required.length > 0;
      set({ selectedIds: [], targetHex: open ? hex : null });
    },

    placeFit: ({ typeId, rotation }) => {
      const { doc, targetHex, activeLevel } = get();
      if (!targetHex) return;
      const tiles = paletteDrag(typeId, activeLevel).map((t) => ({ ...t, rotation }));
      const dropped = drop(systemOf(doc), doc, { tiles, pointer: { x: 0, y: 0 }, hex: targetHex });
      if (dropped) commit(dropped.layout, { selectedIds: dropped.ids, targetHex: null });
    },

    toggleSelected: (id) => {
      const next = toggledSelection(get().doc, get().selectedIds, id);
      if (next) set({ selectedIds: next });
    },

    selectConnected: () => set({ selectedIds: connectedPiece(get().doc, get().selectedIds) }),

    copy: () => {
      const { doc, selectedIds } = get();
      const group = doc.tiles.filter((t) => selectedIds.includes(t.id));
      const pivot = groupPivot(group);
      if (pivot) set({ clipboard: layoutDrag(group, pivot, true, doc.ramps) });
    },

    cut: () => {
      get().copy();
      get().deleteSelected();
    },

    paste: () => {
      const { clipboard, hover } = get();
      if (!clipboard) return;
      set({
        drag: { tiles: onLevel(clipboard, get().activeLevel), pointer: hover?.pointer ?? { x: 0, y: 0 }, hex: hover?.hex ?? null },
        selectedIds: [],
        menu: null,
      });
    },

    setHover: (hover) => set({ hover }),

    openMenu: (x, y, tileId) => {
      const { selectedIds } = get();
      const ids = tileId === null ? [] : selectedIds.includes(tileId) ? selectedIds : [tileId];
      set({ menu: { x, y, tileId }, selectedIds: ids });
    },

    closeMenu: () => set({ menu: null }),

    // What fits a hex depends on the level, so a pick doesn't carry over.
    setActiveLevel: (activeLevel) => set({ activeLevel, targetHex: null }),

    toggleActiveLevel: () => set({ activeLevel: (get().activeLevel + 1) % LEVELS.length, targetHex: null }),

    moveSelectionLevel: (step) => {
      const { doc, selectedIds } = get();
      const current = doc.tiles.find((t) => t.id === selectedIds[0])?.level;
      if (current === undefined) return;
      const level = current + step;
      if (!LEVELS.includes(level as never)) return;
      commit(moveGroupToLevel(doc, selectedIds, level), { activeLevel: level });
    },

    startPaletteDrag: (typeId, pointer, rotation = 0) =>
      set({
        drag: { tiles: paletteDrag(typeId, get().activeLevel).map((t) => ({ ...t, rotation })), pointer, hex: null },
        selectedIds: [],
      }),

    startTileDrag: (id, pointer, copy) => {
      const { doc, selectedIds } = get();
      const anchor = doc.tiles.find((t) => t.id === id);
      if (!anchor) return;
      const ids = selectedIds.includes(id) ? selectedIds : [id];
      const group = doc.tiles.filter((t) => ids.includes(t.id));
      set({ drag: { tiles: layoutDrag(group, anchor, copy, doc.ramps), pointer, hex: null }, selectedIds: ids, targetHex: null });
    },

    updateDrag: (pointer, hex) => {
      const { drag } = get();
      if (drag) set({ drag: { ...drag, pointer, hex } });
    },

    endDrag: () => {
      const dropped = drop(systemOf(get().doc), get().doc, get().drag);
      if (dropped) {
        const { layout, ids, ramps } = dropped;
        commit({ ...layout, ramps: [...layout.ramps, ...ramps] }, { drag: null, selectedIds: ids, targetHex: null });
      } else set({ drag: null });
    },

    cancelDrag: () => set({ drag: null }),

    rotate: (step) => {
      const { drag, selectedIds, doc } = get();
      if (drag) {
        set({ drag: { ...drag, tiles: rotateDrag(systemOf(get().doc), drag.tiles, step) } });
        return;
      }
      commit(rotateGroup(systemOf(get().doc), doc, selectedIds, step));
    },

    mirror: () => {
      const { drag, selectedIds, doc } = get();
      if (drag) {
        set({ drag: { ...drag, tiles: mirrorDrag(systemOf(get().doc), drag.tiles) } });
        return;
      }
      commit(mirrorGroup(systemOf(get().doc), doc, selectedIds));
    },

    deleteSelected: () => {
      const { selectedIds, doc } = get();
      commit(withoutEmptyRamps(removeGroup(doc, selectedIds)), { selectedIds: [] });
    },

    setView: (view) => set({ view }),

    setCanvasSize: (canvasSize) => set({ canvasSize }),

    zoomBy: (factor, at) => {
      const { view, canvasSize } = get();
      set({ view: zoomAt(view, canvasSize, at ?? { x: canvasSize.width / 2, y: canvasSize.height / 2 }, factor) });
    },

    fitToLayout: () => {
      const { doc, canvasSize } = get();
      const { grid } = systemOf(get().doc);
      set({ view: fitView(doc.tiles.map((t) => hexToPixel(grid, t)), canvasSize, 1.5 * hexSize(grid)) });
    },

    makeRamp: () => {
      const result = makeRamp(systemOf(get().doc), get().doc, get().selectedIds);
      if ('layout' in result) commit(result.layout);
      else set({ notice: { title: "The selection can't be a ramp", lines: [result.problem] } });
    },

    removeRamp: () => {
      const ramp = rampOfSelection();
      if (ramp) commit(removeRamp(get().doc, ramp.id));
    },

    setTrackFilter: (trackFilter) => {
      const { doc } = get();
      if (trackFilter !== doc.trackFilter) commit({ ...doc, trackFilter });
    },

    setFlexTrack: (flexTrack) => {
      const { doc } = get();
      if (flexTrack !== doc.flexTrack) commit({ ...doc, flexTrack });
    },

    setGradeLimit: (gradeLimit) => {
      const { doc } = get();
      if (gradeLimit !== doc.gradeLimit) commit({ ...doc, gradeLimit });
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
      commit(doc, { selectedIds: [], targetHex: null, drag: null });
      return dropped;
    },

    newLayout: (system) => {
      const { doc } = get();
      const fresh = !system || system.id === doc.systemId ? { ...doc, name: '', tiles: [], ramps: [] } : emptyDoc(system);
      commit(fresh, { selectedIds: [], targetHex: null, drag: null });
    },

    undo: () => restore(undo(get().history, get().doc)),

    redo: () => restore(redo(get().history, get().doc)),

    clearHistory: () => set({ history: emptyHistory() }),

    showNotice: (notice) => set({ notice }),

    dismissNotice: () => set({ notice: null }),

    toggleParts: () => set({ partsOpen: !get().partsOpen }),
  };
});
