import type { Axial } from '../geometry/hex';

/** A tile on the layout grid. `rotation` is in 60° steps clockwise (0..5). */
export interface PlacedTile {
  id: string;
  typeId: string;
  q: number;
  r: number;
  rotation: number;
}

export interface Layout {
  tiles: PlacedTile[];
}

export const emptyLayout: Layout = { tiles: [] };

let idCounter = 0;

/**
 * A new tile id, unique within the session and practically unique across sessions.
 * Doesn't use crypto.randomUUID, which browsers only provide on https or localhost.
 */
export function newTileId(): string {
  idCounter += 1;
  return `t${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}${idCounter.toString(36)}`;
}

const sameHex = (t: PlacedTile, h: Axial) => t.q === h.q && t.r === h.r;

/** The tile on a hex, if any. */
export function tileAt(layout: Layout, hex: Axial): PlacedTile | undefined {
  return layout.tiles.find((t) => sameHex(t, hex));
}

/** True if no tile other than `ignoreId` occupies the hex. */
export function isFree(layout: Layout, hex: Axial, ignoreId?: string): boolean {
  return !layout.tiles.some((t) => t.id !== ignoreId && sameHex(t, hex));
}

/** Add a tile; returns the layout unchanged if the hex is taken. */
export function addTile<L extends Layout>(layout: L, tile: PlacedTile): L {
  if (!isFree(layout, tile)) return layout;
  return { ...layout, tiles: [...layout.tiles, tile] };
}

/** Move a tile to another hex (and rotation); unchanged if the target is taken by another tile. */
export function moveTile<L extends Layout>(layout: L, id: string, hex: Axial, rotation: number): L {
  if (!isFree(layout, hex, id)) return layout;
  return { ...layout, tiles: layout.tiles.map((t) => (t.id === id ? { ...t, q: hex.q, r: hex.r, rotation } : t)) };
}

/** Set one tile's rotation (0..5). */
export function setRotation<L extends Layout>(layout: L, id: string, rotation: number): L {
  return { ...layout, tiles: layout.tiles.map((t) => (t.id === id ? { ...t, rotation } : t)) };
}

/** Swap a tile for another type in place, e.g. its mirror-image companion. */
export function replaceType<L extends Layout>(layout: L, id: string, typeId: string, rotation: number): L {
  return { ...layout, tiles: layout.tiles.map((t) => (t.id === id ? { ...t, typeId, rotation } : t)) };
}

/** Remove one tile by id. */
export function removeTile<L extends Layout>(layout: L, id: string): L {
  return { ...layout, tiles: layout.tiles.filter((t) => t.id !== id) };
}
