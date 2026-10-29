import { describe, expect, it } from 'vitest';
import { portPose, snapToPort } from '../../geometry/ports';
import { assemblyPorts } from '../../geometry/primitives';
import { curveRadius, primitiveAssembly, type KatoPrimitive } from './primitives';
import { distance } from '../../geometry/pose';
import { gridOf, KATO_N } from '../../testing/systems';

const g = gridOf(KATO_N);
const ports = (p: KatoPrimitive) => assemblyPorts(g, primitiveAssembly(p));

describe('primitives, KATO N', () => {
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
    expect(distance(a.endpoints[1], portPose(g, { edge: 5, offset: 0 }))).toBeLessThan(1.5);
  });

  it('puts the outer track of a double curve on R249, concentric with R216', () => {
    expect(curveRadius('L', -1)).toBe(249);
    expect(curveRadius('R', 1)).toBe(249);
    expect(ports({ kind: 'curve60', dir: 'L', offset: -1 })).toEqual([
      { edge: 3, offset: -1 },
      { edge: 5, offset: 1 },
    ]);
  });

  it('refuses R183 curves (phase 4)', () => {
    expect(() => primitiveAssembly({ kind: 'curve60', dir: 'L', offset: 1 })).toThrow(/radius 183/);
  });

  it('builds the compact turnout from S29 + EP150-45 + S62 + S33, diverging via R315-15', () => {
    const a = primitiveAssembly({ kind: 'compactTurnout', hand: 'L' });
    expect(a.pieces.map((p) => p.code)).toEqual(['S29', 'EP150-45L', 'R315-15', 'S62', 'S33']);
    // Endpoints: start, end of the straight route, end of the diverging route.
    expect(assemblyPorts(g, a)).toEqual([
      { edge: 3, offset: 0 },
      { edge: 0, offset: 0 },
      { edge: 5, offset: 0 },
    ]);
    // The straight route totals exactly 248 mm; the diverging one misses the port by ~2 mm (see PLAN.md §1).
    expect(distance(a.endpoints[1], portPose(g, { edge: 0, offset: 0 }))).toBeLessThan(1e-9);
    expect(distance(a.endpoints[2], portPose(g, { edge: 5, offset: 0 }))).toBeCloseTo(2.0, 0);
  });

  it('mirrors the right-hand compact turnout', () => {
    expect(ports({ kind: 'compactTurnout', hand: 'R' })).toEqual([
      { edge: 3, offset: 0 },
      { edge: 0, offset: 0 },
      { edge: 1, offset: 0 },
    ]);
  });

  it('shifts an S-track one track spacing with 2x R481-15', () => {
    const a = primitiveAssembly({ kind: 'sTrack', dir: 'L', offset: 0 });
    expect(a.pieces.map((p) => p.code)).toEqual(['R481-15', 'R481-15']);
    // North on the west edge is offset +1; on the east edge it is -1.
    expect(assemblyPorts(g, a)).toEqual([
      { edge: 3, offset: 0 },
      { edge: 0, offset: -1 },
    ]);
    // 249 mm long and 32.8 mm across instead of 248 and 33: about 1 mm off.
    expect(distance(a.endpoints[1], portPose(g, { edge: 0, offset: -1 }))).toBeLessThan(1.1);
    expect(ports({ kind: 'sTrack', dir: 'R', offset: 1 })).toEqual([
      { edge: 3, offset: 1 },
      { edge: 0, offset: 0 },
    ]);
  });

  it('refuses an S-track that would shift past the third track', () => {
    expect(() => ports({ kind: 'sTrack', dir: 'L', offset: 1 })).toThrow(/not on a port/);
  });

  it('builds the #4 turnout assembly of deck slide 11, diverging one track spacing', () => {
    const a = primitiveAssembly({ kind: 'turnout4', hand: 'L', offset: 0 });
    expect(a.pieces.map((p) => p.code)).toEqual(['EP481-15L', 'R481-15-4', 'S60L', 'S62']);
    // start, straight end (126 + 60 + 62 = 248 mm, exact), diverging end (~1 mm off, like the S-track)
    expect(assemblyPorts(g, a)).toEqual([
      { edge: 3, offset: 0 },
      { edge: 0, offset: 0 },
      { edge: 0, offset: -1 },
    ]);
    expect(distance(a.endpoints[1], portPose(g, { edge: 0, offset: 0 }))).toBeLessThan(1e-9);
    expect(ports({ kind: 'turnout4', hand: 'R', offset: 0 })[2]).toEqual({ edge: 0, offset: 1 });
    expect(() => ports({ kind: 'turnout4', hand: 'L', offset: 1 })).toThrow(/not on a port/);
  });

  it('splits a wye to both outer tracks', () => {
    const a = primitiveAssembly({ kind: 'wye' });
    expect(a.pieces.map((p) => p.code)).toEqual(['EP481-15Y', 'R481-15', 'R481-15']);
    expect(assemblyPorts(g, a)).toEqual([
      { edge: 3, offset: 0 },
      { edge: 0, offset: -1 },
      { edge: 0, offset: 1 },
    ]);
  });

  it('lays a crossover as one piece with both tracks exactly on ports', () => {
    const a = primitiveAssembly({ kind: 'crossover', hand: 'L', offset: 0 });
    expect(a.pieces.map((p) => p.code)).toEqual(['SX248L']);
    // first track start/end, second track end, second track start
    expect(assemblyPorts(g, a)).toEqual([
      { edge: 3, offset: 0 },
      { edge: 0, offset: 0 },
      { edge: 0, offset: -1 },
      { edge: 3, offset: 1 },
    ]);
    for (const [e, port] of a.endpoints.map((e, i) => [e, assemblyPorts(g, a)[i]] as const)) {
      expect(distance(e, portPose(g, port))).toBeLessThan(1e-9);
    }
    expect(ports({ kind: 'crossover', hand: 'R', offset: 0 })[3]).toEqual({ edge: 3, offset: -1 });
  });

  it('shifts a wide S-track two track spacings with 4x R249-15', () => {
    const a = primitiveAssembly({ kind: 'wideS', dir: 'L', offset: -1 });
    expect(a.pieces.map((p) => p.code)).toEqual(['R249-15', 'R249-15', 'R249-15', 'R249-15']);
    expect(assemblyPorts(g, a)).toEqual([
      { edge: 3, offset: -1 },
      { edge: 0, offset: -1 },
    ]);
    expect(distance(a.endpoints[1], portPose(g, { edge: 0, offset: -1 }))).toBeLessThan(1.3);
  });

  it('builds the #6 turnout from EP718-15 + S62, its diverging route brought parallel with R249-15', () => {
    const a = primitiveAssembly({ kind: 'turnout6', hand: 'L', offset: 0 });
    expect(a.pieces.map((p) => p.code)).toEqual(['EP718-15L', 'R249-15', 'S62']);
    expect(assemblyPorts(g, a)).toEqual([
      { edge: 3, offset: 0 },
      { edge: 0, offset: 0 },
      { edge: 0, offset: -1 },
    ]);
    // 186 + 62 mm straight route is exact; the diverging route ends 2.3 mm off (see docs/research).
    expect(distance(a.endpoints[1], portPose(g, { edge: 0, offset: 0 }))).toBeLessThan(1e-9);
    expect(distance(a.endpoints[2], portPose(g, { edge: 0, offset: -1 }))).toBeCloseTo(2.3, 1);
  });

  it('runs the wye legs into #4 turnouts on both outer tracks (deck slide 12)', () => {
    const a = primitiveAssembly({ kind: 'wyeLadder' });
    expect(a.pieces.map((p) => p.code).sort()).toEqual(
      ['EP481-15L', 'EP481-15R', 'EP481-15Y', 'S60L', 'S60R', 'S62', 'S62'].sort(),
    );
    expect(assemblyPorts(g, a).map((p) => `${p.edge}:${p.offset}`).sort()).toEqual(['0:-1', '0:1', '3:-1', '3:0', '3:1']);
    for (const e of a.endpoints) expect(distance(e, portPose(g, snapToPort(g, e)!))).toBeLessThan(1.1);
  });
});
