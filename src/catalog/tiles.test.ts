import { describe, expect, it } from 'vitest';
import { billOfMaterials, TILE_TYPES, tilePorts, tileType } from './tiles';
import { portKey } from '../geometry/ports';

describe('tile catalog', () => {
  it.each(TILE_TYPES.map((t) => [t.id, t]))('%s: every track end meets a port in all 6 rotations', (_id, t) => {
    for (let r = 0; r < 6; r++) {
      const keys = tilePorts(t, r).map(portKey);
      expect(new Set(keys).size).toBe(keys.length);
    }
  });

  it('names companions that point back to each other', () => {
    for (const t of TILE_TYPES.filter((x) => x.companionId)) {
      expect(tileType(t.companionId!).companionId).toBe(t.id);
    }
  });

  it('rotating a tile rotates its ports', () => {
    expect(tilePorts(tileType('curve-r216'), 2)).toEqual([
      { edge: 5, offset: 0 },
      { edge: 1, offset: 0 },
    ]);
  });
});

describe('bill of materials', () => {
  it('counts individual KATO pieces across tiles', () => {
    const bom = billOfMaterials(['straight', 'straight-double', 'curve-double', 'turnout-compact-L'].map(tileType));
    expect(bom).toEqual([
      { code: 'S248', item: '20-000', description: 'Straight 248 mm', qty: 3 },
      { code: 'R216-45', item: '20-170', description: 'Curve R216 45°', qty: 1 },
      { code: 'R216-15', item: '20-171', description: 'Curve R216 15°', qty: 1 },
      { code: 'R249-45', item: '20-100', description: 'Curve R249 45°', qty: 1 },
      { code: 'R249-15', item: '20-101', description: 'Curve R249 15°', qty: 1 },
      { code: 'S29', item: '20-091', description: 'Straight 29 mm (assortment)', qty: 1 },
      { code: 'EP150-45L', item: '20-240', description: 'Compact turnout left R150 45°', qty: 1 },
      { code: 'R315-15', item: '20-121', description: 'Curve R315 15°', qty: 1 },
      { code: 'S62', item: '20-040', description: 'Straight 62 mm', qty: 1 },
      { code: 'S33', item: '20-092', description: 'Straight 33 mm (assortment B)', qty: 1 },
    ]);
  });
});
