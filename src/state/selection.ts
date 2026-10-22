import { canonicalRotation, mirrorAxis, mirroredTile, tileType } from '../catalog/tiles';
import { DIRECTIONS, hexKey, hexToPixel, mirrorAcross, rotateAround, type Axial } from '../geometry/hex';
import type { Layout, PlacedTile } from './layout';

// The selection is a connected group of tiles: each selected tile borders another selected tile (shares an edge),
// unless it's the only one. Operations here take the layout and the selected ids and return a new layout.

/** True when every hex can be reached from every other by stepping between neighbours in the set (or there's at most one). */
export function isConnected(hexes: Axial[]): boolean {
  if (hexes.length <= 1) return true;
  const all = new Set(hexes.map(hexKey));
  const seen = new Set([hexKey(hexes[0])]);
  const queue = [hexes[0]];
  while (queue.length) {
    const h = queue.pop()!;
    for (const d of DIRECTIONS) {
      const key = hexKey({ q: h.q + d.q, r: h.r + d.r });
      if (all.has(key) && !seen.has(key)) {
        seen.add(key);
        queue.push({ q: h.q + d.q, r: h.r + d.r });
      }
    }
  }
  return seen.size === all.size;
}

const selected = (layout: Layout, ids: string[]) => layout.tiles.filter((t) => ids.includes(t.id));

/**
 * The selection after a Shift-click on tile `id`: it's taken out if selected, otherwise added. Returns null when
 * that would break the selection into pieces, or add a tile that doesn't border it.
 */
export function toggledSelection(layout: Layout, ids: string[], id: string): string[] | null {
  const next = ids.includes(id) ? ids.filter((s) => s !== id) : [...ids, id];
  return isConnected(selected(layout, next)) ? next : null;
}

/** The ids of every tile connected to the selection through neighbouring tiles, the selection first. */
export function connectedPiece(layout: Layout, ids: string[]): string[] {
  const byHex = new Map(layout.tiles.map((t) => [hexKey(t), t]));
  const result = selected(layout, ids).map((t) => t.id);
  const queue = selected(layout, ids);
  while (queue.length) {
    const h = queue.pop()!;
    for (const d of DIRECTIONS) {
      const next = byHex.get(hexKey({ q: h.q + d.q, r: h.r + d.r }));
      if (next && !result.includes(next.id)) {
        result.push(next.id);
        queue.push(next);
      }
    }
  }
  return result;
}

/**
 * The tile a group turns and mirrors about: the one nearest the group's centre (the first such tile on a tie),
 * so the group stays roughly where it was. Undefined for an empty group.
 */
export function groupPivot(tiles: PlacedTile[]): PlacedTile | undefined {
  if (tiles.length === 0) return undefined;
  const centres = tiles.map(hexToPixel);
  const mid = {
    x: centres.reduce((sum, c) => sum + c.x, 0) / tiles.length,
    y: centres.reduce((sum, c) => sum + c.y, 0) / tiles.length,
  };
  const dist = (i: number) => Math.hypot(centres[i].x - mid.x, centres[i].y - mid.y);
  let best = 0;
  for (let i = 1; i < tiles.length; i++) if (dist(i) < dist(best) - 1e-6) best = i;
  return tiles[best];
}

/** A tile's rotation after turning it `step` × 60° clockwise, in canonical form. */
export function turnedRotation(typeId: string, rotation: number, step: number): number {
  return canonicalRotation(tileType(typeId), rotation + step);
}

/**
 * Replace the selected tiles with `change(tile)`, unless one would land on a hex held by a tile outside the group:
 * then return null. Returns the layout itself when nothing changes, so no empty undo step is made.
 */
function moveGroup<L extends Layout>(layout: L, ids: string[], change: (t: PlacedTile) => PlacedTile): L | null {
  const tiles = layout.tiles.map((t) => (ids.includes(t.id) ? change(t) : t));
  const same = (a: PlacedTile, b: PlacedTile) => a.typeId === b.typeId && a.q === b.q && a.r === b.r && a.rotation === b.rotation;
  if (tiles.every((t, i) => same(t, layout.tiles[i]))) return layout; // e.g. a straight mirrored in place
  const others = new Set(tiles.filter((t) => !ids.includes(t.id)).map(hexKey));
  if (tiles.some((t) => ids.includes(t.id) && others.has(hexKey(t)))) return null;
  return { ...layout, tiles };
}

/**
 * Turn the selected tiles together by one 60° step (1 clockwise, −1 anticlockwise) about the group's pivot:
 * each moves to its turned hex and turns with it. Returns null, leaving the layout alone, when a tile would
 * land on a hex held by a tile outside the group.
 */
export function rotateGroup<L extends Layout>(layout: L, ids: string[], step: 1 | -1): L | null {
  const pivot = groupPivot(selected(layout, ids));
  if (!pivot) return layout;
  return moveGroup(layout, ids, (t) => ({
    ...t,
    ...rotateAround(t, pivot, step),
    rotation: turnedRotation(t.typeId, t.rotation, step),
  }));
}

/**
 * Mirror the selected tiles as one piece, across the pivot tile's mirror axis (see mirrorAxis): positions are
 * mirrored and each tile becomes its mirror image, so mirroring twice gives back the original. For a single tile
 * that's its own mirror image, in place: a turnout swaps hands, a curve stays as it is.
 * Returns null, leaving the layout alone, when a tile would land on a hex held by a tile outside the group.
 */
export function mirrorGroup<L extends Layout>(layout: L, ids: string[]): L | null {
  const pivot = groupPivot(selected(layout, ids));
  if (!pivot) return layout;
  const axis = mirrorAxis(pivot.typeId, pivot.rotation);
  return moveGroup(layout, ids, (t) => ({
    ...t,
    ...mirrorAcross(t, pivot, axis),
    ...mirroredTile(t.typeId, t.rotation, axis),
  }));
}

/** Remove the selected tiles. */
export function removeGroup<L extends Layout>(layout: L, ids: string[]): L {
  if (!layout.tiles.some((t) => ids.includes(t.id))) return layout;
  return { ...layout, tiles: layout.tiles.filter((t) => !ids.includes(t.id)) };
}
