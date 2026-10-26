import { describe, expect, it } from 'vitest';
import { HEX_SIZE, hexCorners } from './hex';
import { postCentres, POST_SIDE } from './supports';

describe('level support posts', () => {
  it('stand one post side in from each corner, towards the hex centre', () => {
    // Corner to centre is HEX_SIZE = 248 / √3 = 143.18 mm, so a post with 8 mm sides is centred 135.18 mm out.
    const centres = postCentres();
    expect(centres).toHaveLength(6);
    centres.forEach((c, i) => {
      expect(Math.hypot(c.x, c.y)).toBeCloseTo(HEX_SIZE - POST_SIDE, 6);
      const corner = hexCorners()[i];
      expect(Math.hypot(c.x - corner.x, c.y - corner.y)).toBeCloseTo(POST_SIDE, 6);
    });
  });
});
