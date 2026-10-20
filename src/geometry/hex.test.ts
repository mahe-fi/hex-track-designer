import { describe, expect, it } from 'vitest';
import { ACROSS_FLATS, EDGES, HEX_SIZE, hexCorners, hexToPixel, neighbor, oppositeEdge, pixelToHex } from './hex';
import { distance } from './pose';

describe('hex grid', () => {
  it('has a 143.2 mm edge for a 248 mm across-flats module', () => {
    expect(HEX_SIZE).toBeCloseTo(143.2, 1);
    const c = hexCorners();
    expect(distance(c[0], c[1])).toBeCloseTo(HEX_SIZE, 6);
  });

  it('places every neighbour one S248 away, in the direction of its edge', () => {
    const origin = hexToPixel({ q: 0, r: 0 });
    for (const e of EDGES) {
      const p = hexToPixel(neighbor({ q: 0, r: 0 }, e));
      expect(distance(origin, p)).toBeCloseTo(ACROSS_FLATS, 6);
      expect(Math.atan2(p.y, p.x)).toBeCloseTo(Math.atan2(Math.sin((e * Math.PI) / 3), Math.cos((e * Math.PI) / 3)), 6);
    }
  });

  it('pairs each edge with its opposite', () => {
    for (const e of EDGES) {
      const back = neighbor(neighbor({ q: 2, r: -1 }, e), oppositeEdge(e));
      expect(back).toEqual({ q: 2, r: -1 });
    }
  });

  it('maps pixels back to the hex they fall in', () => {
    for (let q = -3; q <= 3; q++) {
      for (let r = -3; r <= 3; r++) {
        const c = hexToPixel({ q, r });
        expect(pixelToHex(c)).toEqual({ q, r });
        // A point well inside the hex, but off-centre.
        expect(pixelToHex({ x: c.x + 60, y: c.y - 50 })).toEqual({ q, r });
      }
    }
  });
});
