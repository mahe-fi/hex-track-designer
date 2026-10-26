import { describe, expect, it } from 'vitest';
import { layoutTextToRampParts, rampPartsFile } from './rampPartsFile';
import { emptyDoc, type LayoutDoc } from '../state/document';
import type { PlacedTile } from '../state/layout';
import type { Ramp } from '../state/ramps';

const tile = (id: string, q: number, r: number, typeId = 'straight', level = 0, rotation = 0): PlacedTile => ({
  id,
  typeId,
  q,
  r,
  rotation,
  level,
});
const layout = (tiles: PlacedTile[], ramps: Ramp[]): LayoutDoc => ({ ...emptyDoc, name: 'Test', tiles, ramps });

/** Row r = 0: ground at q = −1, straights at 0 and 1 made ramp A, the level 1 straight at 2. */
const twoStraights = [tile('g', -1, 0), tile('a1', 0, 0), tile('a2', 1, 0), tile('u', 2, 0, 'straight', 1)];
/** Row r = 2: ground at q = −1, three straights made ramp B, the level 1 straight at 3. */
const threeStraights = [
  tile('g2', -1, 2),
  tile('b1', 0, 2),
  tile('b2', 1, 2),
  tile('b3', 2, 2),
  tile('u2', 3, 2, 'straight', 1),
];

describe('ramp parts file', () => {
  it('lists every spacer of every ramp, numbered from the low end, with its own grade per ramp', () => {
    const doc = layout(
      [...twoStraights, ...threeStraights],
      [
        { id: 'A', tileIds: ['a1', 'a2'] },
        { id: 'B', tileIds: ['b3', 'b2', 'b1'] }, // stored high end first: the file still starts at the low end
      ],
    );
    const file = rampPartsFile(doc);
    expect(file).toMatchObject({ format: 'hex-trak-ramp-parts', version: 1, layoutName: 'Test', gradeLimit: 5 });
    // A: 60 mm over 2 × 248 mm, 30 mm a tile. B: 60 mm over 3 × 248 mm, 20 mm a tile.
    const straight = { name: 'Straight 248 mm', shape: 'straight', radius: null, hand: null, length: 248 };
    expect(file.ramps).toEqual([
      {
        letter: 'A',
        grade: 60 / 496,
        problem: null,
        spacers: [
          { part: 'A1', tileId: 'a1', ...straight, baseHeight: 0, topHeight: 30 },
          { part: 'A2', tileId: 'a2', ...straight, baseHeight: 30, topHeight: 60 },
        ],
      },
      {
        letter: 'B',
        grade: 60 / 744,
        problem: null,
        spacers: [
          { part: 'B1', tileId: 'b1', ...straight, baseHeight: 0, topHeight: 20 },
          { part: 'B2', tileId: 'b2', ...straight, baseHeight: 20, topHeight: 40 },
          { part: 'B3', tileId: 'b3', ...straight, baseHeight: 40, topHeight: 60 },
        ],
      },
    ]);
  });

  it('numbers the spacers of a double-track tile one by one', () => {
    const tiles = [
      tile('g', -1, 0, 'straight-double'),
      tile('a1', 0, 0, 'straight-double'),
      tile('u', 1, 0, 'straight-double', 1),
    ];
    const [ramp] = rampPartsFile(layout(tiles, [{ id: 'A', tileIds: ['a1'] }])).ramps;
    expect(ramp.spacers.map((s) => [s.part, s.baseHeight, s.topHeight])).toEqual([
      ['A1-1', 0, 60],
      ['A1-2', 0, 60],
    ]);
  });

  it('gives a curve its radius and the way it turns going uphill, which swaps when the ramp climbs the other way', () => {
    // An R249 curve from the west edge (lane −1) turning left to the north-east edge (lane +1): offset straights on the
    // ground to the west and on the neighbour across the north-east edge line up with it.
    const ground = (level: number) => tile('w', -1, 0, 'straight-offset', level, 3);
    const northEast = (level: number) => tile('ne', 1, -1, 'straight-offset', level, 2);
    const curve = tile('c', 0, 0, 'curve-r249');
    const ramps = [{ id: 'A', tileIds: ['c'] }];

    const up = rampPartsFile(layout([ground(0), curve, northEast(1)], ramps)).ramps[0];
    expect(up.problem).toBeNull();
    // Hand calculation: the arc is 249 × π/3 = 260.75 mm, and the one tile climbs the whole 60 mm.
    expect(up.spacers).toEqual([
      expect.objectContaining({ shape: 'curve', radius: 249, hand: 'L', baseHeight: 0, topHeight: 60 }),
    ]);
    expect(up.spacers[0].length).toBeCloseTo(260.75, 1);

    const down = rampPartsFile(layout([ground(1), curve, northEast(0)], ramps)).ramps[0];
    expect(down.spacers[0]).toMatchObject({ name: 'Curve R249, turns right', hand: 'R' });
  });

  it("keeps a ramp that doesn't work, with the reason and no spacers", () => {
    const [ramp] = rampPartsFile(layout([tile('a', 0, 0), tile('b', 1, 0)], [{ id: 'A', tileIds: ['a', 'b'] }])).ramps;
    expect(ramp).toMatchObject({ letter: 'A', grade: 0, spacers: [] });
    expect(ramp.problem).toContain("doesn't run into another tile");
  });

  it('reads an exported layout file, keeping what it can and saying what it dropped', () => {
    const text = JSON.stringify({
      format: 'hex-trak-layout',
      version: 2,
      name: 'Exported',
      tiles: [...twoStraights, { id: 'x', typeId: 'no-such-tile', q: 9, r: 9, rotation: 0 }],
      ramps: [{ id: 'A', tileIds: ['a1', 'a2'] }],
      gradeLimit: 4,
    });
    const result = layoutTextToRampParts(text);
    if ('error' in result) throw new Error(result.error);
    expect(result.parts.layoutName).toBe('Exported');
    expect(result.parts.gradeLimit).toBe(4);
    expect(result.parts.ramps[0].spacers.map((s) => s.part)).toEqual(['A1', 'A2']);
    expect(result.dropped).toEqual(['tile 5: unknown tile type "no-such-tile"']);
  });

  it("refuses text that isn't a layout file", () => {
    expect(layoutTextToRampParts('not json')).toEqual({ error: expect.stringContaining("isn't valid JSON") });
    expect(layoutTextToRampParts('{"format": "something-else"}')).toEqual({ error: "This file isn't a HEX TRAK layout." });
  });
});
