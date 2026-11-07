import { describe, expect, it } from 'vitest';
import { billOfMaterials, bomText } from './aggregate';
import { moduleCount, moduleText } from './modules';
import { partsRows } from '../export/pages';
import type { PlacedTile } from '../state/layout';
import { KATO_N, TEST_SYSTEMS } from '../testing/systems';
import { appSystem } from '../testing/appSystems';

const system = appSystem(KATO_N);

const tile = (id: string, q: number, level = 0, typeId = 'straight', rotation = 0): PlacedTile => ({
  id,
  typeId,
  q,
  r: 0,
  rotation,
  level,
});

describe('ready-made modules, Hex TRAK', () => {
  it("offers Train Trax UK's MDF modules, Standard Modules in packs of 3", () => {
    // traintrax.co.uk: "Standard Hex-TRAK Modules (pack 3)"; Double-Height and Embankment Modules "Supplied singly".
    expect(system.modules).toMatchObject({
      maker: 'Train Trax UK',
      material: 'MDF',
      standard: { name: 'Standard Modules', perPack: 3 },
      doubleHeight: { name: 'Double-Height Module' },
      embankment: { name: 'Embankment Module' },
    });
  });

  it("lists only tile types of the system's catalog as fitting an Embankment Module", () => {
    const ids = new Set(system.tiles.map((t) => t.id));
    for (const id of system.modules!.embankment.tileTypes) expect(ids.has(id)).toBe(true);
  });

  it('counts a Standard Module for every level 0 tile, rounded up to packs of 3', () => {
    // 4 tiles: 2 packs of 3 hold 6, so 2 are spare.
    const c = moduleCount(system, { tiles: [tile('a', 0), tile('b', 1), tile('c', 2), tile('d', 3)], ramps: [] });
    expect(c).toMatchObject({ standard: 4, standardPacks: 2, spareStandard: 2, doubleHeight: 0, rampTiles: 0 });
  });

  it('needs exactly whole packs when the count is a multiple of 3', () => {
    const c = moduleCount(system, { tiles: [tile('a', 0), tile('b', 1), tile('c', 2)], ramps: [] });
    expect(c).toMatchObject({ standard: 3, standardPacks: 1, spareStandard: 0 });
  });

  it('makes a raised tile one Double-Height Module, whose lower deck takes the place of the tile under it', () => {
    // a is under up: both are the Double-Height Module. b stays a Standard Module.
    const c = moduleCount(system, { tiles: [tile('a', 0), tile('b', 1), tile('up', 0, 1)], ramps: [] });
    expect(c).toMatchObject({ standard: 1, doubleHeight: 1 });
  });

  it('makes a raised tile with nothing under it a Double-Height Module too, as it has its own lower deck', () => {
    const c = moduleCount(system, { tiles: [tile('a', 0), tile('alone', 4, 1)], ramps: [] });
    expect(c).toMatchObject({ standard: 1, doubleHeight: 1 });
  });

  it('makes every ramp tile a Standard Module, whatever its level, and a tile in two ramps one module', () => {
    // r1 (level 0) and r2 (level 1) climb; r2 is in both ramps. g lies under r2, which is a ramp tile, not a
    // Double-Height Module, so g stays a Standard Module: g, r1, r2 and r3 are 4.
    const tiles = [tile('g', 2), tile('r1', 1), tile('r2', 2, 1), tile('r3', 3, 1)];
    const ramps = [
      { id: 'A', tileIds: ['r1', 'r2'] },
      { id: 'B', tileIds: ['r2', 'r3'] },
    ];
    expect(moduleCount(system, { tiles, ramps })).toMatchObject({ standard: 4, rampTiles: 3, doubleHeight: 0 });
  });

  it('leaves out tiles parked on top of others', () => {
    // 'over' lies on a's hex and level, after it: parked. 'over-up' likewise on up's.
    const tiles = [tile('a', 0), tile('over', 0), tile('up', 0, 1), tile('over-up', 0, 1)];
    expect(moduleCount(system, { tiles, ramps: [] })).toMatchObject({ standard: 0, doubleHeight: 1 });
  });

  it('counts raised single straights and R216 curves, at any rotation, as fitting an Embankment Module', () => {
    const tiles = [
      tile('s', 0, 1, 'straight', 2),
      tile('c', 1, 1, 'curve-r216', 5),
      tile('wide', 2, 1, 'curve-r249'),
      tile('double', 3, 1, 'straight-double'),
      tile('ground', 4, 0, 'straight'),
    ];
    expect(moduleCount(system, { tiles, ramps: [] })).toMatchObject({ doubleHeight: 4, embankmentFits: 2, standard: 1 });
  });

  it('gives nothing for an empty layout', () => {
    expect(moduleCount(system, { tiles: [], ramps: [] })).toBeNull();
  });

  it('writes the modules as text for the copied parts list', () => {
    // 2 ground tiles + 1 ramp tile = 3 Standard Modules, 1 pack; 2 raised tiles on hexes of their own, one a straight.
    const tiles = [tile('a', 0), tile('b', 1), tile('ramp', 2), tile('up', 3, 1), tile('up2', 4, 1, 'curve-r249')];
    const c = moduleCount(system, { tiles, ramps: [{ id: 'A', tileIds: ['ramp'] }] });
    expect(moduleText(c)).toEqual([
      'Train Trax UK MDF modules, instead of printed tiles:',
      'Standard Modules: 1 pack of 3 for 3; 1 of them is a ramp tile, with the printed spacers on top.',
      'Double-Height Modules: 2, one per raised tile, each with its own lower deck in place of the tile under it. ' +
        'No posts needed. 1 of them carries a single track and could be an Embankment Module instead.',
    ]);
  });

  it('adds the modules to the copied parts list and the printed one', () => {
    const tiles = [tile('a', 0), tile('b', 1), tile('c', 2), tile('d', 3), tile('up', 0, 1, 'curve-r249')]; // a is under up
    const modules = moduleCount(system, { tiles, ramps: [] });
    const bom = billOfMaterials(system, tiles);
    const text = bomText(bom, { modules });
    expect(text).toContain('\n\nTrain Trax UK MDF modules, instead of printed tiles:\n');
    expect(text).toContain('Standard Modules: 1 pack of 3 for 3.');
    expect(text).toContain('Double-Height Modules: 1, one per raised tile');
    expect(text).not.toContain('Embankment');
    const rows = partsRows(bom, {}, { modules });
    const heading = rows.findIndex((r) => r.kind === 'heading' && r.text === 'Train Trax UK MDF modules, instead of printed tiles');
    expect(heading).toBeGreaterThan(-1);
    expect(rows.slice(heading + 1)).toEqual([
      { kind: 'note', text: 'Standard Modules: 1 pack of 3 for 3.' },
      {
        kind: 'note',
        text: 'Double-Height Modules: 1, one per raised tile, each with its own lower deck in place of the tile under it. No posts needed.',
      },
    ]);
  });

  it('says how many raised tiles could be Embankment Modules, in the plural for more than one', () => {
    const tiles = [tile('up', 0, 1), tile('up2', 1, 1, 'curve-r216')];
    expect(moduleText(moduleCount(system, { tiles, ramps: [] }))[1]).toBe(
      'Double-Height Modules: 2, one per raised tile, each with its own lower deck in place of the tile under it. ' +
        'No posts needed. 2 of them carry a single track and could be Embankment Modules instead.',
    );
  });
});

describe.each(TEST_SYSTEMS.filter((s) => s.name !== KATO_N.name))('ready-made modules, $name', (sys) => {
  it('offers none: no maker sells modules for this system', () => {
    const c = moduleCount(appSystem(sys), { tiles: [tile('a', 0, 0, appSystem(sys).tiles[0].id)], ramps: [] });
    expect(c).toBeNull();
    expect(moduleText(c)).toEqual([]);
  });
});
