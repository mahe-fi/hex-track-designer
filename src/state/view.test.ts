import { describe, expect, it } from 'vitest';
import { DEFAULT_VIEW, fitView, MAX_SCALE, pan, screenToWorld, zoomAt } from './view';

const size = { width: 800, height: 600 };

describe('view', () => {
  it('maps the canvas centre to the view centre', () => {
    expect(screenToWorld({ cx: 100, cy: -50, scale: 0.5 }, size, { x: 400, y: 300 })).toEqual({ x: 100, y: -50 });
    expect(screenToWorld({ cx: 0, cy: 0, scale: 0.5 }, size, { x: 500, y: 300 })).toEqual({ x: 200, y: 0 });
  });

  it('pans with the pointer: content follows the drag', () => {
    const v = pan(DEFAULT_VIEW, 50, -20);
    const before = screenToWorld(DEFAULT_VIEW, size, { x: 400, y: 300 });
    expect(screenToWorld(v, size, { x: 450, y: 280 })).toEqual(before);
  });

  it('zooms around the pointer, keeping the point under it fixed', () => {
    const p = { x: 650, y: 120 };
    const before = screenToWorld(DEFAULT_VIEW, size, p);
    const v = zoomAt(DEFAULT_VIEW, size, p, 2);
    expect(v.scale).toBe(1);
    const after = screenToWorld(v, size, p);
    expect(after.x).toBeCloseTo(before.x, 9);
    expect(after.y).toBeCloseTo(before.y, 9);
  });

  it('clamps zoom', () => {
    expect(zoomAt(DEFAULT_VIEW, size, { x: 0, y: 0 }, 1000).scale).toBe(MAX_SCALE);
  });

  it('fits all tiles, centred, never zooming in past 1 px/mm', () => {
    const margin = 200;
    expect(fitView([], size, margin)).toEqual(DEFAULT_VIEW);
    const v = fitView([{ x: 0, y: 0 }, { x: 2000, y: 1000 }], size, margin);
    expect(v.cx).toBeCloseTo(1000, 9);
    expect(v.cy).toBeCloseTo(500, 9);
    expect(v.scale).toBeLessThan(1);
    expect(fitView([{ x: 0, y: 0 }], size, margin).scale).toBe(1);
  });
});
