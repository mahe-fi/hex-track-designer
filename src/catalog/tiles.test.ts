import { describe, expect, it } from 'vitest';
import { billOfMaterials, canonicalRotation, distinctRotations, nextRotation, TILE_TYPES, tilePorts, tileType } from './tiles';
import { portKey } from '../geometry/ports';
import { edge } from '../geometry/hex';
import { distance, deg } from '../geometry/pose';
import { primitiveAssembly } from '../geometry/primitives';
import { rotateAssembly, samplePoints } from '../geometry/track';

/** Tracks of different primitives on one tile must stay this far apart (centre to centre). */
const MIN_CLEARANCE = 30;

describe('tile catalog', () => {
  it.each(TILE_TYPES.map((t) => [t.id, t]))('%s: every track end meets a port in all 6 rotations', (_id, t) => {
    for (let r = 0; r < 6; r++) {
      const keys = tilePorts(t, r).map(portKey);
      expect(new Set(keys).size).toBe(keys.length);
    }
  });

  it.each(TILE_TYPES.filter((t) => t.primitives.length > 1).map((t) => [t.id, t]))(
    '%s: separate tracks never cross or crowd each other',
    (_id, t) => {
      const tracks = t.primitives.map(({ prim, rotation }) =>
        samplePoints(rotateAssembly(primitiveAssembly(prim), deg(60 * rotation))),
      );
      for (let i = 0; i < tracks.length; i++) {
        for (let j = i + 1; j < tracks.length; j++) {
          const closest = Math.min(...tracks[i].flatMap((a) => tracks[j].map((b) => distance(a, b))));
          expect(closest).toBeGreaterThan(MIN_CLEARANCE);
        }
      }
    },
  );

  it('names companions that point back to each other', () => {
    for (const t of TILE_TYPES.filter((x) => x.companionId)) {
      expect(tileType(t.companionId!).companionId).toBe(t.id);
    }
  });

  it.each(TILE_TYPES.filter((t) => t.companionId).map((t) => [t.id, t]))(
    '%s: its companion is its mirror image across the tile axis (edges 0-3)',
    (_id, t) => {
      // Mirroring across the east-west axis swaps edges 1<->5 and 2<->4 and reverses the offset direction.
      const mirrored = tilePorts(t).map((p) => portKey({ edge: edge(6 - p.edge), offset: -p.offset + 0 }));
      expect(tilePorts(tileType(t.companionId!)).map(portKey).sort()).toEqual(mirrored.sort());
    },
  );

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

describe('rotations', () => {
  it('lists only rotations that look different', () => {
    expect(distinctRotations(tileType('straight'))).toEqual([0, 1, 2]);
    expect(distinctRotations(tileType('straight-offset'))).toEqual([0, 1, 2, 3, 4, 5]);
    expect(distinctRotations(tileType('straight-triple'))).toEqual([0, 1, 2]);
    expect(distinctRotations(tileType('s-track-double-L'))).toEqual([0, 1, 2]);
    expect(distinctRotations(tileType('turnout-compact-L'))).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it('maps equivalent rotations to the first one and steps between distinct ones', () => {
    const straight = tileType('straight');
    expect(canonicalRotation(straight, 4)).toBe(1);
    expect(nextRotation(straight, 2)).toBe(0);
    expect(nextRotation(straight, 0, -1)).toBe(2);
    expect(nextRotation(straight, 5)).toBe(0); // 5 looks like 2
  });
});
