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

let idCounter = 0;

/**
 * A new tile id, unique within the session and practically unique across sessions.
 * Doesn't use crypto.randomUUID, which browsers only provide on https or localhost.
 */
export function newTileId(): string {
  idCounter += 1;
  return `t${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}${idCounter.toString(36)}`;
}

/** True if no tile other than `ignoreId` occupies the hex. */
export function isFree(layout: Layout, hex: Axial, ignoreId?: string): boolean {
  return !layout.tiles.some((t) => t.id !== ignoreId && t.q === hex.q && t.r === hex.r);
}
