import { describe, expect, it } from 'vitest';
import { jointsLines, jointsText, tileJoints } from './joints';
import type { PlacedTile } from '../state/layout';
import { KATO_N, ROKUHAN_Z, ROKUHAN_Z_L } from '../testing/systems';
import { appSystem } from '../testing/appSystems';

const rokuhan = appSystem(ROKUHAN_Z);
const tile = (id: string, typeId: string, q: number, r: number, rotation = 0): PlacedTile => ({ id, typeId, q, r, rotation, level: 0 });
const layout = (...tiles: PlacedTile[]) => ({ tiles, ramps: [], gradeLimit: 5 });

describe('tile joints, Z Hex Track 220', () => {
  it('counts one joint where two straights meet, and none at open ends', () => {
    // Two straights side by side along the east-west axis: one joint between them, two open ends.
    expect(tileJoints(rokuhan, layout(tile('a', 'straight', 0, 0), tile('b', 'straight', 1, 0)))?.joints).toBe(1);
  });

  it('counts each track that crosses the edge, not each pair of tiles', () => {
    // A double crossover's east end has track on lanes 0 and the southern one. A straight meets one of them; facing
    // turnouts, with track on all three lanes at the west edge, meet both.
    const crossover = tile('x', 'double-crossover', 0, 0);
    expect(tileJoints(rokuhan, layout(crossover, tile('a', 'straight', 1, 0)))?.joints).toBe(1);
    expect(tileJoints(rokuhan, layout(crossover, tile('a', 'turnouts-facing-L', 1, 0)))?.joints).toBe(2);
  });

  it('counts no joint where the next tile has no track at that point', () => {
    // An offset straight (lanes ±1) next to a centred one: a mismatch, not a joint.
    expect(tileJoints(rokuhan, layout(tile('a', 'straight-offset', 0, 0), tile('b', 'straight', 1, 0)))?.joints).toBe(0);
  });

  it('describes what each joint takes, and says nothing without joints', () => {
    const two = tileJoints(rokuhan, layout(tile('a', 'straight', 0, 0), tile('b', 'straight', 1, 0), tile('c', 'straight', 2, 0)))!;
    expect(jointsText(two)).toEqual([
      'Tile joints: 2 joints between tiles, each with 2 metal rail joiners and 1 plastic roadbed joiner. The joiners taken ' +
        "off the tiles' track ends can be used; spares: Rokuhan A012, 10 metal + 10 plastic joiners.",
    ]);
    expect(jointsLines(tileJoints(rokuhan, layout(tile('a', 'straight', 0, 0)))!)).toEqual([]);
  });
});

describe('tile joints, Z Hex Track 275', () => {
  const zl = appSystem(ROKUHAN_Z_L);

  it('counts the tile joints as Z Hex Track 220 does: one where a straight meets a curve, loose joiners at each', () => {
    const two = tileJoints(zl, layout(tile('a', 'straight', 0, 0), tile('b', 'curve-r195', 1, 0)))!;
    expect(two.joints).toBe(1);
    expect(jointsText(two)[0]).toContain('1 joint between tiles, each with 2 metal rail joiners and 1 plastic roadbed joiner');
  });
});

describe('tile joints, Hex TRAK', () => {
  it('has no loose joint parts: Unijoiners on the track join the tiles', () => {
    const kato = appSystem(KATO_N);
    expect(tileJoints(kato, layout(tile('a', 'straight', 0, 0), tile('b', 'straight', 1, 0)))).toBeUndefined();
  });
});
