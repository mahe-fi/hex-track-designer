import type { Axial } from '../geometry/hex';
import type { DragState } from './drag';
import { tileAt, type Layout } from './layout';

/** Wheel travel (px) for one 60° rotation step: about one notch of a mouse wheel, several touchpad events. */
export const ROTATE_THRESHOLD = 40;
/** WheelEvent.deltaMode values, and roughly how many pixels a line or page is. */
const LINE_MODE = 1;
const PAGE_MODE = 2;
const LINE_PX = 20;
const PAGE_PX = 800;

/** A wheel event's vertical travel in pixels, whatever unit the browser reported it in. */
export function wheelPixels(deltaY: number, deltaMode: number): number {
  if (deltaMode === LINE_MODE) return deltaY * LINE_PX;
  if (deltaMode === PAGE_MODE) return deltaY * PAGE_PX;
  return deltaY;
}

/**
 * What the wheel does: rotate the tiles being dragged, or the selection when the pointer is over a selected tile;
 * otherwise zoom. Where tiles overlap, the one a click would pick counts (see tileAt). Only selected tiles turn, so the wheel still zooms over a crowded layout.
 */
export function wheelAction(
  layout: Layout,
  drag: DragState | null,
  selectedIds: string[],
  hex: Axial | null,
  activeLevel: number,
): 'rotate' | 'zoom' {
  if (drag) return 'rotate';
  const under = hex && tileAt(layout, hex, activeLevel);
  return under && selectedIds.includes(under.id) ? 'rotate' : 'zoom';
}

/**
 * Add one wheel event (px, positive = down) to the travel collected so far and turn it into rotation steps:
 * +1 (clockwise, wheel down), −1 (anticlockwise) or 0. At most one step per event, so a fast flick of a
 * touchpad doesn't spin the tile; turning the other way starts the count again.
 */
export function rotationFromWheel(collected: number, delta: number): { step: 1 | -1 | 0; collected: number } {
  const total = Math.sign(collected) === -Math.sign(delta) ? delta : collected + delta;
  if (total >= ROTATE_THRESHOLD) return { step: 1, collected: 0 };
  if (total <= -ROTATE_THRESHOLD) return { step: -1, collected: 0 };
  return { step: 0, collected: total };
}
