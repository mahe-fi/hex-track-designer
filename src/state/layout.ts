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

// Tiles may overlap: a dropped, turned or mirrored tile can land on a hex that already has one. The tile list is the
// drawing order, so the later tile is on top. Overlapping tiles are drawn red and mark work in progress; the parts list
// still counts them, and saving warns about them.

/** The topmost tile on a hex (the last in the list), or undefined when the hex is empty. */
export function tileAt(layout: Layout, hex: Axial): PlacedTile | undefined {
  for (let i = layout.tiles.length - 1; i >= 0; i--) {
    const t = layout.tiles[i];
    if (t.q === hex.q && t.r === hex.r) return t;
  }
  return undefined;
}

/** The ids of tiles lying on top of another tile: on a hex that a tile earlier in the list already holds. */
export function overlappingIds(tiles: readonly PlacedTile[]): Set<string> {
  const taken = new Set<string>();
  const over = new Set<string>();
  for (const t of tiles) {
    const key = `${t.q},${t.r}`;
    if (taken.has(key)) over.add(t.id);
    else taken.add(key);
  }
  return over;
}
