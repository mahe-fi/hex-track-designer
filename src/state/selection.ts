import { canonicalRotation, mirrorAxis, mirroredTile, tileType } from '../catalog/tiles';
import { DIRECTIONS, hexKey, hexToUnit, mirrorAcross, rotateAround, type Axial } from '../geometry/hex';
import type { Layout, PlacedTile } from './layout';
import type { LayoutSystem } from '../systems/types';

// The selection is a connected group of tiles: each selected tile borders another selected tile (shares an edge, on any
// level, or lies on the same hex), unless it's the only one. So a run of track that changes level, like a ramp being
// built, can be selected. Operations here take the layout and the selected ids and return a new layout.


/**
 * True when every hex can be reached from every other by stepping between neighbouring hexes within the set, or there's
 * at most one. Levels don't matter: tiles on the same hex count as one place, neighbours on any levels as neighbours.
 */
export function isConnected(hexes: Axial[]): boolean {
  if (hexes.length <= 1) return true;
  const all = new Set(hexes.map(hexKey));
  const seen = new Set([hexKey(hexes[0])]);
  const queue = [hexes[0]];
  while (queue.length) {
    const h = queue.pop()!;
    for (const d of DIRECTIONS) {
      const next = { q: h.q + d.q, r: h.r + d.r };
      if (all.has(hexKey(next)) && !seen.has(hexKey(next))) {
        seen.add(hexKey(next));
        queue.push(next);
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

/**
 * The ids of every tile connected to the selection through neighbouring tiles, the selection first. Levels don't
 * matter, except on a tile's own hex: tiles parked on it (same level) come along, but not a tile above or below it.
 */
export function connectedPiece(layout: Layout, ids: string[]): string[] {
  const byHex = new Map<string, PlacedTile[]>();
  for (const t of layout.tiles) byHex.set(hexKey(t), [...(byHex.get(hexKey(t)) ?? []), t]);
  const result = selected(layout, ids).map((t) => t.id);
  const queue = selected(layout, ids);
  while (queue.length) {
    const h = queue.pop()!;
    const here = (byHex.get(hexKey(h)) ?? []).filter((t) => t.level === h.level);
    const around = DIRECTIONS.flatMap((d) => byHex.get(hexKey({ q: h.q + d.q, r: h.r + d.r })) ?? []);
    for (const next of [...here, ...around]) {
      if (!result.includes(next.id)) {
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
  // Positions in hex units: which tile is nearest the middle doesn't depend on the hex size.
  const centres = tiles.map(hexToUnit);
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
export function turnedRotation(system: LayoutSystem, typeId: string, rotation: number, step: number): number {
  return canonicalRotation(system, tileType(system, typeId), rotation + step);
}

/**
 * Replace the selected tiles with `change(tile)` and move them to the end of the list, so they're drawn on top of
 * any tiles they now overlap. Returns the layout itself when nothing changes, so no empty undo step is made.
 */
function moveGroup<L extends Layout>(layout: L, ids: string[], change: (t: PlacedTile) => PlacedTile): L {
  const group = selected(layout, ids);
  const changed = group.map(change);
  const same = (a: PlacedTile, b: PlacedTile) => a.typeId === b.typeId && a.q === b.q && a.r === b.r && a.rotation === b.rotation;
  if (changed.every((t, i) => same(t, group[i]))) return layout; // e.g. a straight mirrored in place
  return { ...layout, tiles: [...layout.tiles.filter((t) => !ids.includes(t.id)), ...changed] };
}

/**
 * Turn the selected tiles together by one 60° step (1 clockwise, −1 anticlockwise) about the group's pivot:
 * each moves to its turned hex and turns with it. Tiles may end up on top of other tiles (see overlappingIds).
 */
export function rotateGroup<L extends Layout>(system: LayoutSystem, layout: L, ids: string[], step: 1 | -1): L {
  const pivot = groupPivot(selected(layout, ids));
  if (!pivot) return layout;
  return moveGroup(layout, ids, (t) => ({
    ...t,
    ...rotateAround(t, pivot, step),
    rotation: turnedRotation(system, t.typeId, t.rotation, step),
  }));
}

/**
 * Mirror the selected tiles as one piece, across the pivot tile's mirror axis (see mirrorAxis): positions are
 * mirrored and each tile becomes its mirror image, so mirroring twice gives back the original. For a single tile
 * that's its own mirror image, in place: a turnout swaps hands, a curve stays as it is.
 * Tiles may end up on top of other tiles (see overlappingIds).
 */
export function mirrorGroup<L extends Layout>(system: LayoutSystem, layout: L, ids: string[]): L {
  const pivot = groupPivot(selected(layout, ids));
  if (!pivot) return layout;
  const axis = mirrorAxis(system, pivot.typeId, pivot.rotation);
  return moveGroup(layout, ids, (t) => ({
    ...t,
    ...mirrorAcross(t, pivot, axis),
    ...mirroredTile(system, t.typeId, t.rotation, axis),
  }));
}

/**
 * Move the selected tiles to `level`, keeping their hexes, and to the end of the list, so they're drawn on top of any
 * tiles already on that level. Returns the layout itself when they're all there already.
 */
export function moveGroupToLevel<L extends Layout>(layout: L, ids: string[], level: number): L {
  const group = selected(layout, ids);
  if (group.every((t) => t.level === level)) return layout;
  return { ...layout, tiles: [...layout.tiles.filter((t) => !ids.includes(t.id)), ...group.map((t) => ({ ...t, level }))] };
}

/** Remove the selected tiles. */
export function removeGroup<L extends Layout>(layout: L, ids: string[]): L {
  if (!layout.tiles.some((t) => ids.includes(t.id))) return layout;
  return { ...layout, tiles: layout.tiles.filter((t) => !ids.includes(t.id)) };
}
