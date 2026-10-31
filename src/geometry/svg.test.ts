import { describe, expect, it } from 'vitest';
import { hexToPixel } from './hex';
import { gridPath } from './svg';
import { TEST_SYSTEMS, gridOf } from '../testing/systems';

describe.each(TEST_SYSTEMS)('grid path, $name', (sys) => {
  const g = gridOf(sys);
  it('draws one closed outline per hex, starting at its top corner', () => {
    const hexes = [
      { q: 0, r: 0 },
      { q: 2, r: -1 },
    ];
    const d = gridPath(g, hexes);
    expect(d.match(/M/g)).toHaveLength(2);
    expect(d.match(/Z/g)).toHaveLength(2);
    // The top corner of a pointy-top hex is one circumradius (the edge length) above its centre.
    const c = hexToPixel(g, hexes[1]);
    const starts = [...d.matchAll(/M(-?[\d.]+) (-?[\d.]+)/g)].map((m) => ({ x: Number(m[1]), y: Number(m[2]) }));
    // The path is written to 0.1 mm.
    expect(Math.abs(starts[1].x - c.x)).toBeLessThan(0.1);
    expect(Math.abs(starts[1].y - (c.y - sys.hexEdge))).toBeLessThan(0.1);
  });

  it('is empty for no hexes', () => {
    expect(gridPath(g, [])).toBe('');
  });
});
