import { describe, expect, it } from 'vitest';
import { portPose } from './ports';
import { assemblyPorts, curveRadius, primitiveAssembly, type Primitive } from './primitives';
import { distance } from './pose';

const ports = (p: Primitive) => assemblyPorts(primitiveAssembly(p));

describe('primitives', () => {
  it('runs a straight across the hex, flipping the offset sign on the far edge', () => {
    expect(ports({ kind: 'straight', offset: 0 })).toEqual([
      { edge: 3, offset: 0 },
      { edge: 0, offset: 0 },
    ]);
    expect(ports({ kind: 'straight', offset: 1 })).toEqual([
      { edge: 3, offset: 1 },
      { edge: 0, offset: -1 },
    ]);
  });

  it('turns a 60° curve onto the edge next-but-one', () => {
    expect(ports({ kind: 'curve60', dir: 'L', offset: 0 })).toEqual([
      { edge: 3, offset: 0 },
      { edge: 5, offset: 0 },
    ]);
    expect(ports({ kind: 'curve60', dir: 'R', offset: 0 })).toEqual([
      { edge: 3, offset: 0 },
      { edge: 1, offset: 0 },
    ]);
  });

  it('builds a 60° R216 curve as 45° + 15°, landing exactly on the port', () => {
    const a = primitiveAssembly({ kind: 'curve60', dir: 'L', offset: 0 });
    expect(a.pieces.map((p) => p.code)).toEqual(['R216-45', 'R216-15']);
    // 216 mm vs. the ideal 214.8 mm radius: about 1 mm off.
    expect(distance(a.endpoints[1], portPose({ edge: 5, offset: 0 }))).toBeLessThan(1.5);
  });

  it('puts the outer track of a double curve on R249, concentric with R216', () => {
    expect(curveRadius('L', -1)).toBe(249);
    expect(curveRadius('R', 1)).toBe(249);
    expect(ports({ kind: 'curve60', dir: 'L', offset: -1 })).toEqual([
      { edge: 3, offset: -1 },
      { edge: 5, offset: 1 },
    ]);
  });

  it('refuses R183 curves (phase 2)', () => {
    expect(() => primitiveAssembly({ kind: 'curve60', dir: 'L', offset: 1 })).toThrow(/radius 183/);
  });

  it('builds the compact turnout from S29 + EP150-45 + S62 + S33, diverging via R315-15', () => {
    const a = primitiveAssembly({ kind: 'compactTurnout', hand: 'L' });
    expect(a.pieces.map((p) => p.code)).toEqual(['S29', 'EP150-45L', 'R315-15', 'S62', 'S33']);
    // Endpoints: start, end of the straight route, end of the diverging route.
    expect(assemblyPorts(a)).toEqual([
      { edge: 3, offset: 0 },
      { edge: 0, offset: 0 },
      { edge: 5, offset: 0 },
    ]);
    // The straight route totals exactly 248 mm; the diverging one misses the port by ~2 mm (see PLAN.md §1).
    expect(distance(a.endpoints[1], portPose({ edge: 0, offset: 0 }))).toBeLessThan(1e-9);
    expect(distance(a.endpoints[2], portPose({ edge: 5, offset: 0 }))).toBeCloseTo(2.0, 0);
  });

  it('mirrors the right-hand compact turnout', () => {
    expect(ports({ kind: 'compactTurnout', hand: 'R' })).toEqual([
      { edge: 3, offset: 0 },
      { edge: 0, offset: 0 },
      { edge: 1, offset: 0 },
    ]);
  });
});
