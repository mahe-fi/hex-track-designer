import { canonicalRotation, mirrorAxis, mirroredTile, tileType } from '../catalog/tiles';
import { mirrorAcross, rotateAround, type Axial } from '../geometry/hex';
import type { Point } from '../geometry/pose';
import { newTileId, placeKey, type Layout, type PlacedTile } from './layout';
import { newRampId, type Ramp } from './ramps';
import { turnedRotation } from './selection';
import type { LayoutSystem } from '../systems/types';

/** One tile in a drag, placed relative to the tile under the pointer (the anchor, offset 0,0). */
export interface DraggedTile {
  typeId: string;
  rotation: number;
  level: number;
  offset: Axial;
  /** The placed tile being moved; absent for new tiles (from the palette, or copies). */
  id?: string;
  /**
   * For a copy of whole ramps: per ramp (the original's id), this tile's place in it and its tile count. A tile two
   * ramps share is in both.
   */
  ramps?: { key: string; index: number; size: number }[];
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

/** A new tile from the palette, as a drag onto `level`. */
export function paletteDrag(typeId: string, level: number): DraggedTile[] {
  return [{ typeId, rotation: 0, level, offset: ORIGIN }];
}

/** Dragged tiles all moved to `level` (a paste lands on the active level). */
export function onLevel(tiles: DraggedTile[], level: number): DraggedTile[] {
  return tiles.map((t) => ({ ...t, level }));
}

/**
 * Placed tiles as a drag, anchored on `anchor` (one of them). They're moved when dropped, or copied with `copy`.
 * The anchor comes first. Copies of every tile of one of `ramps` are marked, so the copy becomes a ramp too.
 */
export function layoutDrag(tiles: PlacedTile[], anchor: PlacedTile, copy: boolean, ramps: Ramp[] = []): DraggedTile[] {
  const ordered = [anchor, ...tiles.filter((t) => t.id !== anchor.id)];
  const ids = new Set(tiles.map((t) => t.id));
  const whole = ramps.filter((r) => r.tileIds.every((id) => ids.has(id)));
  return ordered.map((t) => {
    const inRamps = whole.filter((r) => r.tileIds.includes(t.id));
    return {
      typeId: t.typeId,
      rotation: t.rotation,
      level: t.level,
      offset: { q: t.q - anchor.q, r: t.r - anchor.r },
      ...(copy ? {} : { id: t.id }),
      ...(copy && inRamps.length > 0
        ? { ramps: inRamps.map((r) => ({ key: r.id, index: r.tileIds.indexOf(t.id), size: r.tileIds.length })) }
        : {}),
    };
  });
}

/** Where a dragged tile lands when the anchor is on `hex`. */
export function landing(tile: DraggedTile, hex: Axial): Axial {
  return { q: hex.q + tile.offset.q, r: hex.r + tile.offset.r };
}

/** The ids of placed tiles being moved by a drag (they're drawn at the pointer, not where they were). */
export function movingIds(drag: DragState | null): Set<string> {
  return new Set(drag?.tiles.flatMap((t) => (t.id ? [t.id] : [])));
}

/** True when the drag is over the canvas, so it can be dropped. Tiles may land on other tiles (see overlappingIds). */
export function canDrop(drag: DragState | null): drag is DragState & { hex: Axial } {
  return drag?.hex != null;
}

/** True when dropping now would put a dragged tile on a tile on the same level that stays where it is. */
export function dropOverlaps(layout: Layout, drag: DragState | null): boolean {
  if (!canDrop(drag)) return false;
  const moving = movingIds(drag);
  const staying = new Set(layout.tiles.filter((t) => !moving.has(t.id)).map(placeKey));
  return drag.tiles.some((t) => staying.has(placeKey({ ...landing(t, drag.hex), level: t.level })));
}

/** Turn dragged tiles one 60° step about the anchor (1 clockwise, −1 anticlockwise). */
export function rotateDrag(system: LayoutSystem, tiles: DraggedTile[], step: 1 | -1): DraggedTile[] {
  return tiles.map((t) => ({
    ...t,
    offset: rotateAround(t.offset, ORIGIN, step),
    rotation: turnedRotation(system, t.typeId, t.rotation, step),
  }));
}

/**
 * Mirror dragged tiles as one piece across the mirror axis of the anchor tile (the one under the pointer):
 * offsets are mirrored and each tile becomes its mirror image, as mirrorGroup does on the layout.
 */
export function mirrorDrag(system: LayoutSystem, tiles: DraggedTile[]): DraggedTile[] {
  if (tiles.length === 0) return tiles;
  const axis = mirrorAxis(system, tiles[0].typeId, tiles[0].rotation);
  return tiles.map((t) => ({
    ...t,
    offset: mirrorAcross(t.offset, ORIGIN, axis),
    ...mirroredTile(system, t.typeId, t.rotation, axis),
  }));
}

/**
 * Drop the drag onto the layout: moved tiles go to their new hexes, new tiles are added with fresh ids. The dropped
 * tiles go to the end of the list, so they're drawn on top of any tiles they land on.
 * Returns the new layout, the ids of the dropped tiles and new ramps for copied whole ramps (moved ramps keep theirs),
 * or null when the drag is off the canvas.
 */
export function drop<L extends Layout>(system: LayoutSystem, layout: L, drag: DragState | null): { layout: L; ids: string[]; ramps: Ramp[] } | null {
  if (!canDrop(drag)) return null;
  const placed = drag.tiles.map((t) => ({
    id: t.id ?? newTileId(),
    typeId: t.typeId,
    ...landing(t, drag.hex),
    rotation: canonicalRotation(system, tileType(system, t.typeId), t.rotation),
    level: t.level,
  }));
  const moving = movingIds(drag);
  const tiles = [...layout.tiles.filter((t) => !moving.has(t.id)), ...placed];
  const copiedRamps = new Map<string, string[]>();
  drag.tiles.forEach((t, i) => {
    for (const ramp of t.ramps ?? []) {
      const ids = copiedRamps.get(ramp.key) ?? Array.from({ length: ramp.size }, () => '');
      ids[ramp.index] = placed[i].id;
      copiedRamps.set(ramp.key, ids);
    }
  });
  const ramps = [...copiedRamps.values()].filter((ids) => ids.every(Boolean)).map((tileIds) => ({ id: newRampId(), tileIds }));
  return { layout: { ...layout, tiles }, ids: placed.map((t) => t.id), ramps };
}
