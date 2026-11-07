import { describe, expect, it } from 'vitest';
import { billOfMaterials, bomText } from './aggregate';
import { rampParts, rampPartsText, rampTileText, spacerName, type RampParts } from './rampParts';
import { partsRows } from '../export/pages';
import { rampStates, type RampSpacer } from '../state/ramps';
import type { PlacedTile } from '../state/layout';
import { KATO_N } from '../testing/systems';
import { appSystem } from '../testing/appSystems';

const system = appSystem(KATO_N);

const tile = (id: string, q: number, typeId = 'straight', level = 0, rotation = 0): PlacedTile => ({ id, typeId, q, r: 0, rotation, level });
const spacer = (over: Partial<RampSpacer>): RampSpacer => ({
  shape: 'straight',
  radius: Infinity,
  hand: null,
  length: 248,
  baseHeight: 0,
  topHeight: 10,
  ...over,
});

/** Ground (level 0) at q = −1, two straights at 0 and 1 made a ramp, the level 1 straight at 2. */
const twoTileRamp = () => {
  const tiles = [tile('ground', -1), tile('a', 0), tile('b', 1), tile('upper', 2, 'straight', 1)];
  return rampParts(rampStates(system, { tiles, ramps: [{ id: 'r', tileIds: ['a', 'b'] }], gradeLimit: 5 }));
};

describe('spacer names, Hex TRAK', () => {
  it('names the shape, size and, for curves and S-tracks, which way it goes uphill', () => {
    expect(spacerName(spacer({}))).toBe('Straight 248 mm');
    expect(spacerName(spacer({ shape: 'curve', radius: 249, hand: 'left' }))).toBe('Curve R249, turns left');
    expect(spacerName(spacer({ shape: 's-track', radius: 481, hand: 'right' }))).toBe('S-track R481, shifts right');
    expect(spacerName(spacer({ shape: 'wide-s', radius: 249, hand: 'left' }))).toBe('Wide S R249, shifts left');
  });
});

describe('spacer names, Z Hex Track 220', () => {
  it('names a lane-change curve by its radius and which way it turns uphill', () => {
    expect(spacerName(spacer({ shape: 'lane-curve', radius: 165.5, hand: 'right', length: 216.6 }))).toBe(
      'Lane-change curve R165.5, turns right',
    );
  });
});

describe('ramp parts, Hex TRAK', () => {
  it('lists a base tile and a spacer for every ramp tile, low end first, with its heights', () => {
    // 60 mm over 2 × 248 mm: each straight rises 30 mm.
    const parts = twoTileRamp();
    expect(parts.baseTiles).toBe(2);
    expect(parts.spacers).toBe(2);
    expect(parts.ramps).toEqual([
      {
        letter: 'A',
        grade: 60 / 496,
        tiles: [
          [{ name: 'Straight 248 mm', baseHeight: 0, topHeight: 30 }],
          [{ name: 'Straight 248 mm', baseHeight: 30, topHeight: 60 }],
        ],
        shared: [undefined, undefined],
      },
    ]);
  });

  it("says why a ramp doesn't work, without counting its parts", () => {
    const tiles = [tile('a', 0), tile('b', 1)]; // nothing at either end
    const parts = rampParts(rampStates(system, { tiles, ramps: [{ id: 'r', tileIds: ['a', 'b'] }], gradeLimit: 5 }));
    expect(parts.baseTiles).toBe(0);
    expect(parts.ramps[0]).toMatchObject({ letter: 'A', problem: expect.stringContaining("doesn't run into another tile") });
  });

  it('writes the ramp parts as text, one line per tile', () => {
    expect(rampPartsText(twoTileRamp())).toEqual([
      'Ramp parts: 2 base tiles (scenery tiles) and 2 spacers, made to measure',
      'Ramp A, grade 12.1%:',
      '  A1  base tile + spacer Straight 248 mm: 0 mm to 30 mm',
      '  A2  base tile + spacer Straight 248 mm: 30 mm to 60 mm',
    ]);
    expect(rampPartsText({ ramps: [], baseTiles: 0, spacers: 0 })).toEqual([]);
  });

  it('adds the ramp parts to the copied parts list and the printed one', () => {
    const parts = twoTileRamp();
    const bom = billOfMaterials(system, [tile('a', 0), tile('b', 1)]);
    expect(bomText(bom, { ramps: parts })).toContain('\n\nRamp parts: 2 base tiles');
    const rows = partsRows(bom, {}, { ramps: parts });
    expect(rows.slice(-5)).toEqual([
      { kind: 'heading', text: 'Ramp parts' },
      { kind: 'note', text: '2 base tiles (scenery tiles) and 2 spacers, made to measure' },
      { kind: 'group', text: 'Ramp A, grade 12.1%' },
      { kind: 'note', text: 'A1  base tile + spacer Straight 248 mm: 0 mm to 30 mm' },
      { kind: 'note', text: 'A2  base tile + spacer Straight 248 mm: 30 mm to 60 mm' },
    ]);
    // The PDF's built-in fonts show Latin-1 only; anything else prints garbled.
    for (const row of rows) {
      for (const text of Object.values(row).filter((v) => typeof v === 'string')) expect(text).toMatch(/^[\x20-\x7E\xA0-\xFF]*$/);
    }
    const noRamps: RampParts = { ramps: [], baseTiles: 0, spacers: 0 };
    expect(partsRows(bom, {}, { ramps: noRamps }).some((r) => r.kind === 'heading' && r.text === 'Ramp parts')).toBe(false);
  });
});

describe('ramp parts with level track on the tile, Hex TRAK', () => {
  it('lists a flat spacer for level track on the upper level, and none for level track on the base', () => {
    // Double straight on one tile: lane 0 climbs from a level 0 straight to a level 1 double straight; lane +1 runs
    // from a level 1 offset straight to it, so it stays on level 1, 60 mm above the base.
    const tiles = [
      tile('g', -1),
      tile('u', -1, 'straight-offset', 1),
      tile('d', 0, 'straight-double'),
      tile('east', 1, 'straight-double', 1),
    ];
    const parts = rampParts(rampStates(system, { tiles, ramps: [{ id: 'r', tileIds: ['d'] }], gradeLimit: 5 }));
    expect(parts.spacers).toBe(2);
    const ramp = parts.ramps[0];
    expect(ramp.problem === undefined && rampTileText('A', 0, ramp.tiles[0])).toBe(
      'A1  base tile + 2 spacers Straight 248 mm: 0 mm to 60 mm; Straight 248 mm: flat, 60 mm',
    );
    // With lane +1 meeting nothing at either end (a level 1 single straight to the east), it lies on the base: no spacer.
    const single = [tile('g', -1), tile('d', 0, 'straight-double'), tile('east', 1, 'straight', 1)];
    const base = rampParts(rampStates(system, { tiles: single, ramps: [{ id: 'r', tileIds: ['d'] }], gradeLimit: 5 }));
    expect(base.spacers).toBe(1);
  });
});

describe('ramp tile text', () => {
  it("says a tile shared with an earlier ramp stands on that ramp's base tile", () => {
    const spacers = [{ name: 'Straight 220 mm', baseHeight: 0, topHeight: 9.5 }];
    expect(rampTileText('A', 0, spacers)).toBe('A1  base tile + spacer Straight 220 mm: 0 mm to 9.5 mm');
    expect(rampTileText('B', 0, spacers, 'A1')).toBe("B1  on A1's base tile + spacer Straight 220 mm: 0 mm to 9.5 mm");
  });
});
