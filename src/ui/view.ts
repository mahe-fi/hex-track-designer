import { HEX_SIZE } from '../geometry/hex';
import type { Point } from '../geometry/pose';

/** What part of the layout is on screen: the mm point at the canvas centre, and pixels per mm. */
export interface View {
  cx: number;
  cy: number;
  scale: number;
}

export interface Size {
  width: number;
  height: number;
}

export const MIN_SCALE = 0.05;
export const MAX_SCALE = 3;
export const DEFAULT_VIEW: View = { cx: 0, cy: 0, scale: 0.5 };

const clampScale = (s: number) => Math.min(MAX_SCALE, Math.max(MIN_SCALE, s));

/** Canvas pixel position (relative to its top-left) to layout mm. */
export function screenToWorld(view: View, size: Size, p: Point): Point {
  return {
    x: view.cx + (p.x - size.width / 2) / view.scale,
    y: view.cy + (p.y - size.height / 2) / view.scale,
  };
}

export function viewBox(view: View, size: Size): string {
  const w = size.width / view.scale;
  const h = size.height / view.scale;
  return `${view.cx - w / 2} ${view.cy - h / 2} ${w} ${h}`;
}

/** Shift the view by a screen-pixel drag. */
export function pan(view: View, dx: number, dy: number): View {
  return { ...view, cx: view.cx - dx / view.scale, cy: view.cy - dy / view.scale };
}

/** Zoom by `factor`, keeping the layout point under screen position `p` in place. */
export function zoomAt(view: View, size: Size, p: Point, factor: number): View {
  const scale = clampScale(view.scale * factor);
  const before = screenToWorld(view, size, p);
  const zoomed = { ...view, scale };
  const after = screenToWorld(zoomed, size, p);
  return { scale, cx: view.cx + before.x - after.x, cy: view.cy + before.y - after.y };
}

/** A view showing all the given hex centres with a margin; the default view if there are none. */
export function fitView(centres: Point[], size: Size): View {
  if (centres.length === 0) return DEFAULT_VIEW;
  const margin = HEX_SIZE * 1.5;
  const xs = centres.map((c) => c.x);
  const ys = centres.map((c) => c.y);
  const minX = Math.min(...xs) - margin;
  const maxX = Math.max(...xs) + margin;
  const minY = Math.min(...ys) - margin;
  const maxY = Math.max(...ys) + margin;
  const scale = clampScale(Math.min(size.width / (maxX - minX), size.height / (maxY - minY), 1));
  return { cx: (minX + maxX) / 2, cy: (minY + maxY) / 2, scale };
}
