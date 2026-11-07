import { describe, expect, it } from 'vitest';
import { endFits } from './endFit';
import { portKey } from '../geometry/ports';
import { KATO_N, TEST_SYSTEMS } from '../testing/systems';
import { appSystem } from '../testing/appSystems';

const kato = appSystem(KATO_N);
const misses = (typeId: string, rotation = 0) =>
  Object.fromEntries(endFits(kato, typeId, rotation).map((f) => [portKey(f.port), Math.hypot(f.error.x, f.error.y)]));

// The #6 tile's diverging route: R718 15° out, R249 15° back to parallel, (718 + 249) · sin 15° = 250.28 mm along the
// tile, against the straight route's 186 + 62 = 248 mm. Placed evenly, each of its three ends misses by half of 2.28.
const SIX_HALF = ((718 + 249) * Math.sin((15 * Math.PI) / 180) - 248) / 2;
// A 60° curve between two ports two edges apart ideally has radius 124 · √3 = 214.77 mm (124 being half the 248 mm hex).
// A 60° arc's ends are its radius apart, so R216's are 1.23 mm too far apart; placed evenly, each end is half that out.
const CURVE_HALF = (216 - 124 * Math.sqrt(3)) / 2; // 0.613 mm

describe('track ends placed evenly, Hex TRAK', () => {
  it('leaves a straight exact', () => {
    for (const miss of Object.values(misses('straight'))) expect(miss).toBeCloseTo(0, 9);
  });

  it('spreads the #6 turnout misfit over its three ends: about 1.14 mm each', () => {
    expect(SIX_HALF).toBeCloseTo(1.14, 2);
    const m = misses('turnout6-L');
    expect(Object.keys(m)).toHaveLength(3);
    for (const miss of Object.values(m)) expect(miss).toBeCloseTo(SIX_HALF, 1);
  });

  it('leaves the #6 straight exit short and the diverging exit too long, at any rotation', () => {
    for (const rotation of [0, 1, 4]) {
      const fits = endFits(kato, 'turnout6-L', rotation);
      // Along the outward direction of each end's own port: positive past the edge.
      const along = fits.map((f) => {
        const out = (f.port.edge * Math.PI) / 3;
        return f.error.x * Math.cos(out) + f.error.y * Math.sin(out);
      });
      // Ends: entry, straight exit, diverging exit (the primitive's order).
      expect(along[0]).toBeCloseTo(SIX_HALF, 1);
      expect(along[1]).toBeCloseTo(-SIX_HALF, 1);
      expect(along[2]).toBeCloseTo(SIX_HALF, 1);
    }
  });

  it('splits an R216 curve misfit between its two ends: about 0.61 mm each', () => {
    expect(CURVE_HALF).toBeCloseTo(0.613, 3);
    for (const miss of Object.values(misses('curve-r216'))) expect(miss).toBeCloseTo(CURVE_HALF, 2);
  });

  it('places each separate track on a tile on its own: two opposite-corner curves miss by a curve’s half each', () => {
    const m = misses('curve-opposite-r216');
    expect(Object.keys(m)).toHaveLength(4);
    for (const miss of Object.values(m)) expect(miss).toBeCloseTo(CURVE_HALF, 2);
  });
});

describe.each(TEST_SYSTEMS)('track ends placed evenly, $name', (sys) => {
  const system = appSystem(sys);

  it('gives every track end a port, within the snap tolerance of it', () => {
    for (const t of system.tiles) {
      for (const rotation of [0, 3]) {
        const fits = endFits(system, t.id, rotation);
        for (const f of fits) expect(Math.hypot(f.error.x, f.error.y)).toBeLessThanOrEqual(sys.snapTolerance);
      }
    }
  });
});
