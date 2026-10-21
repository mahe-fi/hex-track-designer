import { describe, expect, it } from 'vitest';
import { HEX_SIZE, hexToPixel } from './hex';
import { gridPath } from './svg';

describe('grid path', () => {
  it('draws one closed outline per hex, starting at its top corner', () => {
    const hexes = [
      { q: 0, r: 0 },
      { q: 2, r: -1 },
    ];
    const d = gridPath(hexes);
    expect(d.match(/M/g)).toHaveLength(2);
    expect(d.match(/Z/g)).toHaveLength(2);
    // The top corner of a pointy-top hex is one circumradius above its centre.
    const c = hexToPixel(hexes[1]);
    expect(d).toContain(`M${c.x.toFixed(1)} ${(c.y - HEX_SIZE).toFixed(1)}`);
  });

  it('is empty for no hexes', () => {
    expect(gridPath([])).toBe('');
  });
});
