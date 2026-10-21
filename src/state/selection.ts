import { canonicalRotation, tileType } from '../catalog/tiles';
import { hexKey, hexToPixel, rotateAround, type Axial, type Bounds } from '../geometry/hex';
import type { Layout, PlacedTile } from './layout';

// Operations on a group of selected tiles. Each takes the layout and the selected ids and returns a new layout.

/** The ids of tiles whose hex centre lies inside a rectangle (mm, layout coordinates). */
export function tilesInBox(tiles: PlacedTile[], box: Bounds): string[] {
  return tiles
    .filter((t) => {
      const c = hexToPixel(t);
      return c.x >= box.minX && c.x <= box.maxX && c.y >= box.minY && c.y <= box.maxY;
    })
    .map((t) => t.id);
}

/**
 * The hex a group turns about: the tile nearest the group's centre (the first such tile on a tie),
 * so the group stays roughly where it was. Undefined for an empty group.
 */
export function groupPivot(tiles: PlacedTile[]): Axial | undefined {
  if (tiles.length === 0) return undefined;
  const centres = tiles.map(hexToPixel);
  const mid = {
    x: centres.reduce((sum, c) => sum + c.x, 0) / tiles.length,
    y: centres.reduce((sum, c) => sum + c.y, 0) / tiles.length,
  };
  const dist = (i: number) => Math.hypot(centres[i].x - mid.x, centres[i].y - mid.y);
  let best = 0;
  for (let i = 1; i < tiles.length; i++) if (dist(i) < dist(best) - 1e-6) best = i;
  return { q: tiles[best].q, r: tiles[best].r };
}

/** A tile's rotation after turning it `step` × 60° clockwise, in canonical form. */
export function turnedRotation(typeId: string, rotation: number, step: number): number {
  return canonicalRotation(tileType(typeId), rotation + step);
}

/**
 * Turn the selected tiles together by one 60° step (1 clockwise, −1 anticlockwise) about the group's pivot:
 * each moves to its turned hex and turns with it. Returns null, leaving the layout alone, when a tile would
 * land on a hex held by a tile outside the group.
 */
export function rotateGroup<L extends Layout>(layout: L, ids: string[], step: 1 | -1): L | null {
  const group = new Set(ids);
  const pivot = groupPivot(layout.tiles.filter((t) => group.has(t.id)));
  if (!pivot) return layout;
  const tiles = layout.tiles.map((t) =>
    group.has(t.id) ? { ...t, ...rotateAround(t, pivot, step), rotation: turnedRotation(t.typeId, t.rotation, step) } : t,
  );
  const others = new Set(tiles.filter((t) => !group.has(t.id)).map(hexKey));
  if (tiles.some((t) => group.has(t.id) && others.has(hexKey(t)))) return null;
  return { ...layout, tiles };
}

/** Swap each selected tile that has a mirror-image companion for it, in place (tiles without one stay as they are). */
export function mirrorGroup<L extends Layout>(layout: L, ids: string[]): L {
  const group = new Set(ids);
  let changed = false;
  const tiles = layout.tiles.map((t) => {
    const companion = group.has(t.id) && tileType(t.typeId).companionId;
    if (!companion) return t;
    changed = true;
    return { ...t, typeId: companion, rotation: canonicalRotation(tileType(companion), t.rotation) };
  });
  return changed ? { ...layout, tiles } : layout;
}

/** Remove the selected tiles. */
export function removeGroup<L extends Layout>(layout: L, ids: string[]): L {
  const group = new Set(ids);
  if (!layout.tiles.some((t) => group.has(t.id))) return layout;
  return { ...layout, tiles: layout.tiles.filter((t) => !group.has(t.id)) };
}
