import { describe, expect, it } from 'vitest';
import { rotationFromWheel, wheelAction, wheelPixels } from './wheel';

const layout = { tiles: [{ id: 'a', typeId: 'straight', q: 1, r: 0, rotation: 0, level: 0 }] };
const drag = { tiles: [{ typeId: 'straight', rotation: 0, level: 0, offset: { q: 0, r: 0 } }], pointer: { x: 0, y: 0 }, hex: null };

/** Feed wheel deltas (px) one by one, collecting the rotation steps they produce. */
function steps(deltas: number[]): number[] {
  let collected = 0;
  return deltas.map((d) => {
    const result = rotationFromWheel(collected, d);
    collected = result.collected;
    return result.step;
  });
}

describe('mouse wheel', () => {
  it('converts lines and pages to pixels', () => {
    expect(wheelPixels(100, 0)).toBe(100);
    expect(wheelPixels(3, 1)).toBe(60); // Firefox: 3 lines per notch
    expect(wheelPixels(-1, 2)).toBe(-800);
  });

  it('rotates the selection when the pointer is over a selected tile, and zooms anywhere else', () => {
    expect(wheelAction(layout, null, ['a'], { q: 1, r: 0 }, 0)).toBe('rotate');
    expect(wheelAction(layout, null, ['b', 'a'], { q: 1, r: 0 }, 0)).toBe('rotate');
    expect(wheelAction(layout, null, ['a'], { q: 0, r: 0 }, 0)).toBe('zoom');
    expect(wheelAction(layout, null, ['a'], null, 0)).toBe('zoom');
    expect(wheelAction(layout, null, [], { q: 1, r: 0 }, 0)).toBe('zoom'); // over a tile that isn't selected
    expect(wheelAction(layout, null, ['deleted'], { q: 1, r: 0 }, 0)).toBe('zoom');
  });

  it('rotates tiles being dragged, wherever the pointer is', () => {
    expect(wheelAction(layout, drag, [], null, 0)).toBe('rotate');
    expect(wheelAction(layout, drag, [], { q: 5, r: 5 }, 0)).toBe('rotate');
  });

  it('turns one mouse notch into one step: down clockwise, up anticlockwise', () => {
    expect(steps([100])).toEqual([1]);
    expect(steps([-60])).toEqual([-1]);
  });

  it('collects small touchpad movements until they add up to a step, then starts again', () => {
    expect(steps([10, 10, 10, 10, 10, 10, 10, 10])).toEqual([0, 0, 0, 1, 0, 0, 0, 1]);
  });

  it('takes at most one step per event', () => {
    expect(steps([500, 500])).toEqual([1, 1]);
  });

  it('starts counting again when the direction changes', () => {
    expect(steps([30, -30, -9, 39])).toEqual([0, 0, 0, 0]);
    expect(steps([30, -40])).toEqual([0, -1]);
  });
});
