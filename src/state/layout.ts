import type { Axial } from '../geometry/hex';

/**
 * A tile on the layout grid. `rotation` is in 60° steps clockwise (0..5). `level` is 0 for the ground and 1 for the upper
 * level, LEVEL_SPACING mm higher.
 */
export interface PlacedTile {
  id: string;
  typeId: string;
  q: number;
  r: number;
  rotation: number;
  level: number;
}

/** The levels a tile can be on, lowest first. */
export const LEVELS = [0, 1] as const;
/** Height between levels, tile top to tile top, in mm (see docs/multi-level.md). */
export const LEVEL_SPACING = 60;
/** Thickness of a tile, in mm. */
export const TILE_THICKNESS = 10;
/** Height of the posts a tile on the level above stands on: the gap between two levels' tiles, in mm. */
export const POST_HEIGHT = LEVEL_SPACING - TILE_THICKNESS;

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

// Tiles may overlap: a dropped, turned or mirrored tile can land on a hex that already has one on the same level.
// Level 1 is drawn above level 0, and within a level the tile list is the drawing order, so the later tile is on top.
// Overlapping tiles are drawn red and mark work in progress; the parts list still counts them, and saving warns about
// them. A level 1 tile above a level 0 tile is not an overlap: that's how the levels cross.

/** A key for a hex on a level, for telling which tiles share a place. */
export const placeKey = (t: Axial & { level: number }) => `${t.q},${t.r},${t.level}`;

/** The tiles in drawing order: level by level from the ground up, and in list order within a level. */
export function drawingOrder<T extends { level: number }>(tiles: readonly T[]): T[] {
  return [...tiles].sort((a, b) => a.level - b.level); // sort is stable, so list order is kept within a level
}

/**
 * The tile a click on a hex picks: the topmost tile there on `preferLevel` when it has one, otherwise the topmost on any
 * level (see drawingOrder). Undefined when the hex is empty.
 */
export function tileAt(layout: Layout, hex: Axial, preferLevel?: number): PlacedTile | undefined {
  const here = drawingOrder(layout.tiles.filter((t) => t.q === hex.q && t.r === hex.r));
  const preferred = here.filter((t) => t.level === preferLevel);
  return preferred[preferred.length - 1] ?? here[here.length - 1];
}

/**
 * The ids of tiles lying on top of another tile: on a hex and level that a tile earlier in the list already holds.
 */
export function overlappingIds(tiles: readonly PlacedTile[]): Set<string> {
  const taken = new Set<string>();
  const over = new Set<string>();
  for (const t of tiles) {
    const key = placeKey(t);
    if (taken.has(key)) over.add(t.id);
    else taken.add(key);
  }
  return over;
}

/**
 * The ids of tiles above another tile: on a hex that has a tile on a lower level. They're drawn with a see-through base,
 * so the track below shows.
 */
export function aboveIds(tiles: readonly PlacedTile[]): Set<string> {
  return new Set(tiles.filter((t) => tiles.some((u) => u.level < t.level && u.q === t.q && u.r === t.r)).map((t) => t.id));
}
