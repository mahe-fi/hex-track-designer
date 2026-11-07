import { describe, expect, it } from 'vitest';
import { jointLines, offJoints } from './jointFit';
import type { PlacedTile } from './layout';
import { KATO_N, TEST_SYSTEMS } from '../testing/systems';
import { appSystem } from '../testing/appSystems';

const kato = appSystem(KATO_N);
const tile = (id: string, typeId: string, q: number, rotation = 0, level = 0): PlacedTile => ({ id, typeId, q, r: 0, rotation, level });

// Each #6 end misses by half of (718 + 249) · sin 15° − 248 = 2.28 mm (see catalog/endFit.test.ts): 1.14 mm.
const SIX_HALF = ((718 + 249) * Math.sin((15 * Math.PI) / 180) - 248) / 2;

// Two #6 turnouts side by side, the second turned round to face the first (a passing loop with no straight between):
// a left #6 on (0,0) leaves east on lane 0 (straight) and lane −1 (diverging); a right #6 on (1,0), turned 3, leaves west
// on lane 0 (straight) and lane +1 (diverging), which is the first one's lane −1 seen from the other side.
const passingLoop = [tile('a', 'turnout6-L', 0), tile('b', 'turnout6-R', 1, 3)];

describe('joints more than 2 mm off, Hex TRAK', () => {
  it('finds both joints of two #6 turnouts facing each other: the diverging ends overlap, the straight ones gap', () => {
    const joints = offJoints(kato, passingLoop);
    expect(joints).toHaveLength(2);
    const [long, short] = [...joints].sort((x, y) => y.along - x.along);
    expect(long.along).toBeCloseTo(2 * SIX_HALF, 1); // both diverging ends stick out 1.14 mm
    expect(short.along).toBeCloseTo(-2 * SIX_HALF, 1); // both straight ends fall 1.14 mm short
    for (const j of joints) {
      expect(j.apart).toBeCloseTo(2 * SIX_HALF, 1);
      expect(j.sideways).toBeLessThan(0.1);
      expect([j.a, j.b].sort()).toEqual(['a', 'b']);
    }
  });

  it('lists each joint once, from whichever side', () => {
    expect(offJoints(kato, [...passingLoop].reverse())).toHaveLength(2);
  });

  it('leaves a #6 turnout next to plain straights alone: 1.14 mm is within the 2 mm', () => {
    const tiles = [tile('s', 'straight', -1), tile('six', 'turnout6-L', 0), tile('t', 'straight', 1), tile('u', 'straight-offset', 1)];
    expect(offJoints(kato, tiles)).toEqual([]);
  });

  it('only checks joints where the track connects: a #6 on another level is no neighbour', () => {
    expect(offJoints(kato, [tile('a', 'turnout6-L', 0), tile('b', 'turnout6-R', 1, 3, 1)])).toEqual([]);
  });

  it('writes the joints as text, naming both tiles', () => {
    const [first, ...joints] = jointLines(kato, passingLoop, offJoints(kato, passingLoop));
    expect(first).toBe(
      "2 joints have track ends more than 2 mm apart, even with each tile's track placed to spread its misfit evenly. " +
        'Check they join before fixing anything down.',
    );
    // Equally far off, so in either order.
    expect(joints.sort()).toEqual([
      '#6 turnout, left and #6 turnout, right: track ends 2.3 mm apart (2.3 mm short)',
      '#6 turnout, left and #6 turnout, right: track ends 2.3 mm apart (2.3 mm too long)',
    ]);
  });

  it('writes nothing when every joint is within the tolerance', () => {
    expect(jointLines(kato, [], [])).toEqual([]);
  });
});

describe.each(TEST_SYSTEMS)('joints more than the tolerance off, $name', (sys) => {
  const system = appSystem(sys);

  it('finds nothing where two straights meet: their track is exact', () => {
    expect(offJoints(system, [tile('a', 'straight', 0), tile('b', 'straight', 1)])).toEqual([]);
  });
});
