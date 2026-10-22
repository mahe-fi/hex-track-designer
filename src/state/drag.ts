import { canonicalRotation, mirrorAxis, mirroredTile, tileType } from '../catalog/tiles';
import { hexKey, mirrorAcross, rotateAround, type Axial } from '../geometry/hex';
import type { Point } from '../geometry/pose';
import { isFree, newTileId, type Layout, type PlacedTile } from './layout';
import { turnedRotation } from './selection';

/** One tile in a drag, placed relative to the tile under the pointer (the anchor, offset 0,0). */
export interface DraggedTile {
  typeId: string;
  rotation: number;
  offset: Axial;
  /** The placed tile being moved; absent for new tiles (from the palette, or copies). */
  id?: string;
}

/** Tiles being dragged: one from the palette, or a group from the layout (moved, or copied with Alt). */
export interface DragState {
  tiles: DraggedTile[];
  /** Pointer position in client (window) pixels. */
  pointer: Point;
  /** Hex under the pointer, where the anchor tile would land, or null when the pointer is off the canvas. */
  hex: Axial | null;
}

const ORIGIN: Axial = { q: 0, r: 0 };

/** A new tile from the palette, as a drag. */
export function paletteDrag(typeId: string): DraggedTile[] {
  return [{ typeId, rotation: 0, offset: ORIGIN }];
}

/**
 * Placed tiles as a drag, anchored on `anchor` (one of them). They're moved when dropped, or copied with `copy`.
 * The anchor comes first.
 */
export function layoutDrag(tiles: PlacedTile[], anchor: PlacedTile, copy: boolean): DraggedTile[] {
  const ordered = [anchor, ...tiles.filter((t) => t.id !== anchor.id)];
  return ordered.map((t) => ({
    typeId: t.typeId,
    rotation: t.rotation,
    offset: { q: t.q - anchor.q, r: t.r - anchor.r },
    ...(copy ? {} : { id: t.id }),
  }));
}

/** Where a dragged tile lands when the anchor is on `hex`. */
export function landing(tile: DraggedTile, hex: Axial): Axial {
  return { q: hex.q + tile.offset.q, r: hex.r + tile.offset.r };
}

/** The ids of placed tiles being moved by a drag (they're drawn at the pointer, not where they were). */
export function movingIds(drag: DragState | null): Set<string> {
  return new Set(drag?.tiles.flatMap((t) => (t.id ? [t.id] : [])));
}

/** True when the drag is over the canvas and every tile would land on a hex that's free (or being vacated). */
export function canDrop(layout: Layout, drag: DragState | null): drag is DragState & { hex: Axial } {
  if (!drag?.hex) return false;
  const moving = movingIds(drag);
  const staying: Layout = { tiles: layout.tiles.filter((t) => !moving.has(t.id)) };
  const targets = drag.tiles.map((t) => landing(t, drag.hex!));
  return targets.every((h) => isFree(staying, h)) && new Set(targets.map(hexKey)).size === targets.length;
}

/** Turn dragged tiles one 60° step about the anchor (1 clockwise, −1 anticlockwise). */
export function rotateDrag(tiles: DraggedTile[], step: 1 | -1): DraggedTile[] {
  return tiles.map((t) => ({
    ...t,
    offset: rotateAround(t.offset, ORIGIN, step),
    rotation: turnedRotation(t.typeId, t.rotation, step),
  }));
}

/**
 * Mirror dragged tiles as one piece across the mirror axis of the anchor tile (the one under the pointer):
 * offsets are mirrored and each tile becomes its mirror image, as mirrorGroup does on the layout.
 */
export function mirrorDrag(tiles: DraggedTile[]): DraggedTile[] {
  if (tiles.length === 0) return tiles;
  const axis = mirrorAxis(tiles[0].typeId, tiles[0].rotation);
  return tiles.map((t) => ({
    ...t,
    offset: mirrorAcross(t.offset, ORIGIN, axis),
    ...mirroredTile(t.typeId, t.rotation, axis),
  }));
}

/**
 * Drop the drag onto the layout: moved tiles go to their new hexes, new tiles are added with fresh ids.
 * Returns the new layout and the ids of the dropped tiles, or null when the drop isn't allowed (see canDrop).
 */
export function drop<L extends Layout>(layout: L, drag: DragState | null): { layout: L; ids: string[] } | null {
  if (!canDrop(layout, drag)) return null;
  const placed = drag.tiles.map((t) => ({
    id: t.id ?? newTileId(),
    typeId: t.typeId,
    ...landing(t, drag.hex),
    rotation: canonicalRotation(tileType(t.typeId), t.rotation),
  }));
  const moved = new Map(placed.filter((_, i) => drag.tiles[i].id).map((t) => [t.id, t]));
  const added = placed.filter((_, i) => !drag.tiles[i].id);
  const tiles = [...layout.tiles.map((t) => moved.get(t.id) ?? t), ...added];
  return { layout: { ...layout, tiles }, ids: placed.map((t) => t.id) };
}
