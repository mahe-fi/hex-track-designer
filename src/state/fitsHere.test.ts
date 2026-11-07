import { describe, expect, it } from 'vitest';
import { entryFit, fitsFor, hexNeeds, picksForFits } from './fitsHere';
import type { PlacedTile } from './layout';
import { tilePorts, tileType } from '../catalog/tiles';
import { KATO_N, ROKUHAN_Z } from '../testing/systems';
import { appSystem } from '../testing/appSystems';

const kato = appSystem(KATO_N);
const tile = (id: string, typeId: string, q: number, r: number, rotation = 0, level = 0): PlacedTile => ({ id, typeId, q, r, rotation, level });
const layout = (...tiles: PlacedTile[]) => ({ tiles, ramps: [], gradeLimit: 5 });
// Edges are numbered clockwise from east: 0 E, 1 SE, 2 SW, 3 W, 4 NW, 5 NE. The hex east of (q, r) is (q + 1, r), the
// one to its north-east (q + 1, r − 1).

describe('fits here, Hex TRAK', () => {
  // A straight at (0, 0) ends open on its east edge, lane 0, facing the empty hex (1, 0).
  const straight = tile('a', 'straight', 0, 0);

  it("needs the open end's mate: a port on the west edge, lane 0, and nothing else there", () => {
    expect(hexNeeds(kato, layout(straight), { q: 1, r: 0 }, 0)).toEqual({ required: [{ edge: 3, offset: 0 }], closedEdges: [3] });
  });

  it('offers every tile with track at that port, in each fitting rotation and both hands', () => {
    const fits = fitsFor(kato, hexNeeds(kato, layout(straight), { q: 1, r: 0 }, 0));
    expect(fits).toContainEqual({ typeId: 'straight', rotation: 0 });
    expect(fits.filter((f) => f.typeId === 'curve-r216')).toHaveLength(2); // turning north-east or south-east
    expect(fits.map((f) => f.typeId)).toEqual(expect.arrayContaining(['turnout4-L', 'turnout4-R']));
    expect(fits.map((f) => f.typeId)).not.toContain('straight-offset'); // its west ports are lanes ±1
    expect(fits.map((f) => f.typeId)).not.toContain('scenery');
    for (const f of fits) {
      const west = tilePorts(kato, tileType(kato, f.typeId), f.rotation).filter((p) => p.edge === 3);
      expect(west, `${f.typeId} ${f.rotation}`).toEqual([{ edge: 3, offset: 0 }]);
    }
  });

  it('keeps track away from a neighbour that has none there', () => {
    // A scenery tile north-east of the hex: no curve may turn that way.
    const fits = fitsFor(kato, hexNeeds(kato, layout(straight, tile('s', 'scenery', 2, -1)), { q: 1, r: 0 }, 0));
    for (const f of fits) expect(tilePorts(kato, tileType(kato, f.typeId), f.rotation).some((p) => p.edge === 5), f.typeId).toBe(false);
    expect(fits.filter((f) => f.typeId === 'curve-r216')).toHaveLength(1);
  });

  it('offers nothing for a hex no open end faces, or for an end on another level', () => {
    expect(fitsFor(kato, hexNeeds(kato, layout(straight), { q: 3, r: 3 }, 0))).toEqual([]);
    expect(fitsFor(kato, hexNeeds(kato, layout(tile('a', 'straight', 0, 0, 0, 1)), { q: 1, r: 0 }, 0))).toEqual([]);
    expect(fitsFor(kato, hexNeeds(kato, layout(tile('a', 'straight', 0, 0, 0, 1)), { q: 1, r: 0 }, 1)).length).toBeGreaterThan(0);
  });

  it('fits a gap between two track ends only with tiles that join both', () => {
    // Straights at (0, 0) and (2, 0): the hex between needs W0 and E0, so only a straight-through tile fits.
    const fits = fitsFor(kato, hexNeeds(kato, layout(straight, tile('b', 'straight', 2, 0)), { q: 1, r: 0 }, 0));
    for (const f of fits) {
      const ports = tilePorts(kato, tileType(kato, f.typeId), f.rotation).filter((p) => p.edge === 0 || p.edge === 3);
      expect(ports, f.typeId).toEqual(expect.arrayContaining([{ edge: 3, offset: 0 }, { edge: 0, offset: 0 }]));
    }
    expect(fits).toContainEqual({ typeId: 'straight', rotation: 0 });
  });
});

describe('fits here on the active level, Hex TRAK', () => {
  // A level 1 straight at (0, 0) ends open on its east edge; the hex east of it, (1, 0), has a level 0 straight only.
  const upper = tile('u', 'straight', 0, 0, 0, 1);
  const lower = tile('l', 'straight', 1, 0);

  it('picks a hex with a tile on another level only, when open ends on the active level face it', () => {
    expect(picksForFits(kato, layout(upper, lower), { q: 1, r: 0 }, 1)).toBe(true);
  });

  it("doesn't pick a hex that has a tile on the active level, or where no open end on that level faces it", () => {
    expect(picksForFits(kato, layout(upper, lower), { q: 1, r: 0 }, 0)).toBe(false); // the level 0 straight is there
    expect(picksForFits(kato, layout(upper, lower, tile('v', 'straight', 1, 0, 0, 1)), { q: 1, r: 0 }, 1)).toBe(false);
    expect(picksForFits(kato, layout(lower), { q: 1, r: 0 }, 1)).toBe(false); // nothing open on level 1
  });

  it('offers the tiles that join the level 1 end, as on an empty hex', () => {
    const fits = fitsFor(kato, hexNeeds(kato, layout(upper, lower), { q: 1, r: 0 }, 1));
    expect(fits).toContainEqual({ typeId: 'straight', rotation: 0 });
  });
});

describe('fits here, palette entries, Hex TRAK', () => {
  // The palette shows a left/right pair as its original; its entry uses whichever hand fits.
  const left = tileType(kato, 'turnout4-L');
  const right = tileType(kato, 'turnout4-R');

  it('uses the tile itself when it fits, else its mirror image', () => {
    expect(right.companionId).toBe('turnout4-L');
    const both = [{ typeId: 'turnout4-R', rotation: 3 }, { typeId: 'turnout4-L', rotation: 1 }];
    expect(entryFit(both, left)).toEqual({ typeId: 'turnout4-L', rotation: 1 });
    expect(entryFit([{ typeId: 'turnout4-R', rotation: 3 }], left)).toEqual({ typeId: 'turnout4-R', rotation: 3 });
    expect(entryFit([{ typeId: 'straight', rotation: 0 }], left)).toBeUndefined();
  });
});

describe('fits here, Z Hex Track 220', () => {
  const rokuhan = appSystem(ROKUHAN_Z);

  it('offers the lane-change curves for an end on an outer lane', () => {
    // An offset straight (W+1 to E−1) at (0, 0): its east end, lane −1, needs a west port on lane +1 at (1, 0).
    const needs = hexNeeds(rokuhan, layout(tile('a', 'straight-offset', 0, 0)), { q: 1, r: 0 }, 0);
    expect(needs.required).toEqual([{ edge: 3, offset: 1 }]);
    const ids = fitsFor(rokuhan, needs).map((f) => f.typeId);
    // The left lane-change curve ends on lane +1 (research Z053: W0 to NE+1), so turned to put that end on the west
    // edge it fits; the right one ends on lane −1 and doesn't. Likewise the S-track and the turnout from an outer lane.
    expect(ids).toEqual(expect.arrayContaining(['straight-offset', 'lane-curve-L', 's-track-R', 'turnout-outer-R']));
    expect(ids).not.toContain('lane-curve-R');
    expect(ids).not.toContain('straight');
  });
});
