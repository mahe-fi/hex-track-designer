import { describe, expect, it } from 'vitest';
import { hexCorners } from './hex';
import { postCentres } from './supports';
import { TEST_SYSTEMS, gridOf, KATO_N } from '../testing/systems';

describe.each(TEST_SYSTEMS)('level support posts, $name', (sys) => {
  const g = gridOf(sys);
  it('stand one post side in from each corner, towards the hex centre', () => {
    const centres = postCentres(g, sys.postSide);
    expect(centres).toHaveLength(6);
    centres.forEach((c, i) => {
      expect(Math.hypot(c.x, c.y)).toBeCloseTo(sys.hexEdge - sys.postSide, 2);
      const corner = hexCorners(g)[i];
      expect(Math.hypot(c.x - corner.x, c.y - corner.y)).toBeCloseTo(sys.postSide, 6);
    });
  });
});

describe('level support posts, Hex TRAK', () => {
  const g = gridOf(KATO_N);
  it('stand 135.18 mm out from the centre', () => {
    // Corner to centre is 248 / √3 = 143.18 mm; a post with 8 mm sides is centred 8 mm in from the corner.
    const [c] = postCentres(g, 8);
    expect(Math.hypot(c.x, c.y)).toBeCloseTo(135.18, 2);
  });
});
