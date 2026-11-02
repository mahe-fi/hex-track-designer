import { describe, expect, it } from 'vitest';
import type { PlacedTile } from './layout';
import { canDrop, drop, dropOverlaps, onLevel, layoutDrag, mirrorDrag, movingIds, paletteDrag, rotateDrag, type DragState } from './drag';
import { KATO_N } from '../testing/systems';
import { appSystem } from '../testing/appSystems';

const system = appSystem(KATO_N);

const tile = (id: string, q: number, r: number, typeId = 'curve-r216', rotation = 0, level = 0) => ({ id, typeId, q, r, rotation, level });
const pointer = { x: 0, y: 0 };
const dragAt = (tiles: DragState['tiles'], q: number, r: number): DragState => ({ tiles, pointer, hex: { q, r } });

describe('dragging tiles', () => {
  it('drags a palette tile as one new tile at the pointer', () => {
    expect(paletteDrag('straight', 1)).toEqual([{ typeId: 'straight', rotation: 0, level: 1, offset: { q: 0, r: 0 } }]);
  });

  it('keeps a group in shape around the tile under the pointer, which comes first', () => {
    const a = tile('a', 2, 1);
    const b = tile('b', 3, 1, 'straight', 1, 1);
    expect(layoutDrag([b, a], a, false)).toEqual([
      { typeId: 'curve-r216', rotation: 0, level: 0, offset: { q: 0, r: 0 }, id: 'a' },
      { typeId: 'straight', rotation: 1, level: 1, offset: { q: 1, r: 0 }, id: 'b' },
    ]);
  });

  it('drags copies without ids, so nothing is marked as moving', () => {
    const a = tile('a', 0, 0);
    const copies = layoutDrag([a], a, true);
    expect(copies[0].id).toBeUndefined();
    expect(movingIds(dragAt(copies, 1, 0)).size).toBe(0);
  });

  it('turns a dragged group about the anchor, turning each tile', () => {
    const a = tile('a', 0, 0);
    const turned = rotateDrag(system, layoutDrag([a, tile('b', 1, 0)], a, false), 1);
    expect(turned.map((t) => [t.offset, t.rotation])).toEqual([
      [{ q: 0, r: 0 }, 1],
      [{ q: 0, r: 1 }, 1], // east → south-east
    ]);
  });

  it('mirrors dragged tiles that have a companion', () => {
    expect(mirrorDrag(system, [...paletteDrag('turnout4-L', 0), ...paletteDrag('wye', 0)]).map((t) => t.typeId)).toEqual(['turnout4-R', 'wye']);
  });
});

describe('dropping', () => {
  const layout = { tiles: [tile('a', 0, 0), tile('b', 1, 0), tile('x', 3, 0)] };
  const group = layoutDrag([layout.tiles[0], layout.tiles[1]], layout.tiles[0], false);

  it('is refused off the canvas', () => {
    expect(canDrop({ tiles: group, pointer, hex: null })).toBe(false);
    expect(drop(system, layout, null)).toBeNull();
  });

  it('moves a group one hex along, onto hexes it is leaving itself', () => {
    const result = drop(system, layout, dragAt(group, 1, 0))!;
    expect(dropOverlaps(layout, dragAt(group, 1, 0))).toBe(false);
    // The dropped tiles go to the end of the list, so they're drawn on top.
    expect(result.layout.tiles.map((t) => [t.id, t.q, t.r])).toEqual([
      ['x', 3, 0],
      ['a', 1, 0],
      ['b', 2, 0],
    ]);
    expect(result.ids).toEqual(['a', 'b']);
  });

  it('drops onto a tile outside the group, on top of it', () => {
    expect(dropOverlaps(layout, dragAt(group, 2, 0))).toBe(true); // b would land on x
    const result = drop(system, layout, dragAt(group, 2, 0))!;
    expect(result.layout.tiles.map((t) => [t.id, t.q, t.r])).toEqual([
      ['x', 3, 0],
      ['a', 2, 0],
      ['b', 3, 0],
    ]);
  });

  it('adds copies with new ids, leaving the originals', () => {
    const copies = layoutDrag([layout.tiles[0], layout.tiles[1]], layout.tiles[0], true);
    expect(dropOverlaps(layout, dragAt(copies, 1, 0))).toBe(true); // the originals are still there
    const result = drop(system, layout, dragAt(copies, 0, 1))!;
    expect(result.layout.tiles.map((t) => [t.q, t.r])).toEqual([
      [0, 0],
      [1, 0],
      [3, 0],
      [0, 1],
      [1, 1],
    ]);
    expect(result.ids).toEqual(result.layout.tiles.slice(3).map((t) => t.id));
    expect(new Set(result.layout.tiles.map((t) => t.id)).size).toBe(5);
  });

  it('keeps each tile on its level, and overlaps only tiles on the same level', () => {
    const upper = { tiles: [tile('u', 5, 0, 'straight', 0, 1)] };
    const ground = paletteDrag('straight', 0);
    expect(dropOverlaps(upper, dragAt(ground, 5, 0))).toBe(false); // under the level 1 tile
    expect(dropOverlaps(upper, dragAt(onLevel(ground, 1), 5, 0))).toBe(true);
    expect(drop(system, upper, dragAt(onLevel(ground, 1), 6, 0))!.layout.tiles[1].level).toBe(1);
  });

  it('copies a whole ramp as a new ramp, in its order, but not part of one', () => {
    const tiles = [tile('a', 0, 0, 'straight'), tile('b', 1, 0, 'straight'), tile('c', 2, 0, 'straight')];
    const ramps = [{ id: 'r', tileIds: ['b', 'a'] }];
    const whole = drop(system, { tiles }, dragAt(layoutDrag(tiles.slice(0, 2), tiles[0], true, ramps), 0, 2))!;
    expect(whole.ramps).toHaveLength(1);
    expect(whole.ramps[0].id).not.toBe('r');
    // b came second in the drag (a is the anchor), but is the ramp's low end, so it comes first.
    expect(whole.ramps[0].tileIds).toEqual([whole.ids[1], whole.ids[0]]);
    const part = drop(system, { tiles }, dragAt(layoutDrag(tiles.slice(1), tiles[1], true, ramps), 0, 2))!;
    expect(part.ramps).toEqual([]);
    const moved = drop(system, { tiles }, dragAt(layoutDrag(tiles.slice(0, 2), tiles[0], false, ramps), 0, 2))!;
    expect(moved.ramps).toEqual([]); // a moved ramp keeps its own record
  });

  it('copies two ramps sharing a tile as two new ramps sharing its copy', () => {
    const tiles = [tile('a', 0, 0, 'straight'), tile('b', 1, 0, 'straight'), tile('c', 2, 0, 'straight')];
    const ramps = [
      { id: 'r1', tileIds: ['a', 'b'] },
      { id: 'r2', tileIds: ['b', 'c'] },
    ];
    const copied = drop(system, { tiles }, dragAt(layoutDrag(tiles, tiles[0], true, ramps), 0, 2))!;
    const [a, b, c] = copied.ids;
    expect(copied.ramps.map((r) => r.tileIds)).toEqual([
      [a, b],
      [b, c],
    ]);
  });

  it('stores rotations in canonical form', () => {
    const straight = rotateDrag(system, rotateDrag(system, rotateDrag(system, paletteDrag('straight', 0), 1), 1), 1); // 180°
    expect(drop(system, { tiles: [] as PlacedTile[] }, dragAt(straight, 0, 0))!.layout.tiles[0].rotation).toBe(0);
  });
});
