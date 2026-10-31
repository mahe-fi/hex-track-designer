import { describe, expect, it } from 'vitest';
import { DIRECTIONS, EDGES, hexCorners, hexKey, hexToPixel, hexToUnit, neighbor, oppositeEdge, pixelToHex, mirrorAcross, rotateAround, visibleHexes } from './hex';
import { hexSize } from './grid';
import { distance } from './pose';
import { TEST_SYSTEMS, gridOf } from '../testing/systems';

describe.each(TEST_SYSTEMS)('hex grid, $name', (sys) => {
  const g = gridOf(sys);
  it('has edges of across-flats ÷ √3, corner to corner', () => {
    expect(hexSize(g)).toBeCloseTo(sys.hexEdge, 2);
    const c = hexCorners(g);
    for (let i = 0; i < 6; i++) expect(distance(c[i], c[(i + 1) % 6])).toBeCloseTo(sys.hexEdge, 2);
  });

  it('places every neighbour one across-flats away, in the direction of its edge', () => {
    const origin = hexToPixel(g, { q: 0, r: 0 });
    for (const e of EDGES) {
      const p = hexToPixel(g, neighbor({ q: 0, r: 0 }, e));
      expect(distance(origin, p)).toBeCloseTo(sys.acrossFlats, 6);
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
        const c = hexToPixel(g, { q, r });
        expect(pixelToHex(g, c)).toEqual({ q, r });
        // A point well inside the hex (the apothem is half the across-flats), but off-centre.
        expect(pixelToHex(g, { x: c.x + 0.25 * sys.acrossFlats, y: c.y - 0.2 * sys.acrossFlats })).toEqual({ q, r });
      }
    }
  });
});

describe('hex units', () => {
  it('puts every neighbour one unit away, so shapes compare the same at any hex size', () => {
    const o = hexToUnit({ q: 0, r: 0 });
    for (const e of EDGES) expect(distance(o, hexToUnit(neighbor({ q: 0, r: 0 }, e)))).toBeCloseTo(1, 12);
    // (1, 1) is one hex east and one row down (half a hex further east): x = 1.5, y = √3/2 = 0.866.
    expect(hexToUnit({ q: 1, r: 1 }).x).toBeCloseTo(1.5, 12);
    expect(hexToUnit({ q: 1, r: 1 }).y).toBeCloseTo(0.866, 3);
  });
});

describe('rotating about a pivot', () => {
  it('moves the neighbour across edge e to edge e + 1 for one clockwise step', () => {
    // The direction table (E, SE, SW, W, NW, NE) is the hand-checked reference.
    for (const e of EDGES) {
      expect(rotateAround(DIRECTIONS[e], { q: 0, r: 0 }, 1)).toEqual(DIRECTIONS[(e + 1) % 6]);
      expect(rotateAround(DIRECTIONS[e], { q: 0, r: 0 }, -1)).toEqual(DIRECTIONS[(e + 5) % 6]);
    }
  });

  it('turns a hex two rings out about another pivot, keeping its distance', () => {
    // (2,0) from pivot (1,1) is offset (1,−1), the NE neighbour; clockwise that becomes E: (2,1).
    expect(rotateAround({ q: 2, r: 0 }, { q: 1, r: 1 }, 1)).toEqual({ q: 2, r: 1 });
    // Offset (2,0), two hexes east; three steps (180°) put it two hexes west.
    expect(rotateAround({ q: 3, r: 1 }, { q: 1, r: 1 }, 3)).toEqual({ q: -1, r: 1 });
  });

  it('comes back after six steps, and leaves the pivot where it is', () => {
    const h = { q: 3, r: -2 };
    expect(rotateAround(h, { q: 1, r: 1 }, 6)).toEqual(h);
    expect(rotateAround(h, { q: 1, r: 1 }, -12)).toEqual(h);
    expect(rotateAround({ q: 1, r: 1 }, { q: 1, r: 1 }, 2)).toEqual({ q: 1, r: 1 });
  });
});

describe('mirroring about a pivot', () => {
  const o = { q: 0, r: 0 };

  it('swaps north and south neighbours across the east-west axis, keeping east and west', () => {
    // Directions: 0 E, 1 SE, 2 SW, 3 W, 4 NW, 5 NE. Across the E-W line: SE ↔ NE, SW ↔ NW.
    expect(EDGES.map((e) => EDGES.findIndex((f) => {
      const m = mirrorAcross(DIRECTIONS[e], o, 0);
      return DIRECTIONS[f].q === m.q && DIRECTIONS[f].r === m.r;
    }))).toEqual([0, 5, 4, 3, 2, 1]);
  });

  it('sends the neighbour across edge e to edge 2k − e for the axis at k × 60°', () => {
    for (const axis of [0, 1, 2, 3, 4, 5]) {
      for (const e of EDGES) expect(mirrorAcross(DIRECTIONS[e], o, axis)).toEqual(DIRECTIONS[(((2 * axis - e) % 6) + 6) % 6]);
    }
  });

  it('mirrors a far hex about another pivot, and back again', () => {
    // From pivot (1,1), (3,0) is offset (2,−1): 1.5 hexes east, one row up. Across the E-W line: one row
    // down at the same x, offset (1, 1), so (2, 2).
    expect(mirrorAcross({ q: 3, r: 0 }, { q: 1, r: 1 }, 0)).toEqual({ q: 2, r: 2 });
    const h = { q: -2, r: 3 };
    expect(mirrorAcross(mirrorAcross(h, { q: 1, r: 1 }, 2), { q: 1, r: 1 }, 2)).toEqual(h);
  });
});

describe.each(TEST_SYSTEMS)('visible hexes, $name', (sys) => {
  const g = gridOf(sys);
  const bounds = { minX: -700, minY: -350, maxX: 1300, maxY: 900 };

  it('covers every point of the rectangle, each hex once', () => {
    const hexes = visibleHexes(g, bounds, 10_000);
    const keys = new Set(hexes.map(hexKey));
    expect(keys.size).toBe(hexes.length);
    for (let x = bounds.minX; x <= bounds.maxX; x += 25) {
      for (let y = bounds.minY; y <= bounds.maxY; y += 25) {
        expect(keys.has(hexKey(pixelToHex(g, { x, y }))), `${x},${y}`).toBe(true);
      }
    }
  });

  it("doesn't wander far outside the rectangle", () => {
    for (const h of visibleHexes(g, bounds, 10_000)) {
      const c = hexToPixel(g, h);
      expect(c.x).toBeGreaterThan(bounds.minX - 3 * sys.acrossFlats);
      expect(c.x).toBeLessThan(bounds.maxX + 3 * sys.acrossFlats);
      expect(c.y).toBeGreaterThan(bounds.minY - 3 * sys.acrossFlats);
      expect(c.y).toBeLessThan(bounds.maxY + 3 * sys.acrossFlats);
    }
  });

  it('gives up (no grid) when there would be more than the limit', () => {
    const count = visibleHexes(g, bounds, 10_000).length;
    expect(visibleHexes(g, bounds, count - 1)).toEqual([]);
    expect(visibleHexes(g, { minX: -1e6, minY: -1e6, maxX: 1e6, maxY: 1e6 }, 6000)).toEqual([]);
  });
});

