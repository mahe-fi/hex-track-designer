import { describe, expect, it } from 'vitest';
import { portPose } from '../../geometry/ports';
import { assemblyPorts } from '../../geometry/primitives';
import { distance } from '../../geometry/pose';
import type { RokuhanPrimitive } from '../rokuhan/primitives';
import { curvePiece, primitiveAssembly } from './primitives';
import { gridOf, ROKUHAN_Z_L } from '../../testing/systems';

const g = gridOf(ROKUHAN_Z_L);
const codes = (p: RokuhanPrimitive) => primitiveAssembly(p).pieces.map((x) => x.code);
const ports = (p: RokuhanPrimitive) => assemblyPorts(g, primitiveAssembly(p));
/** How far each track end misses the port it snaps to, in mm. */
const misses = (p: RokuhanPrimitive) => {
  const a = primitiveAssembly(p);
  return assemblyPorts(g, a).map((port, i) => distance(a.endpoints[i], portPose(g, port)));
};

describe('primitives, Z Hex Track 275', () => {
  it('runs a straight across the 275 mm hex as S220 + S55, exactly', () => {
    expect(codes({ kind: 'straight', offset: 1 })).toEqual(['S220', 'S55']);
    expect(ports({ kind: 'straight', offset: 1 })).toEqual([
      { edge: 3, offset: 1 },
      { edge: 0, offset: -1 },
    ]);
    for (const m of misses({ kind: 'straight', offset: 0 })) expect(m).toBeCloseTo(0, 9);
  });

  it('lays the 60° curve on lane 0 as S25 + 2 × R195-30° + S25, 0.14 mm off', () => {
    // By hand: the track lines through W0 and NE0 meet at the hex centre, 137.5 mm from each port. Each S25 + R195 · tan
    // 30° = 25 + 112.583 = 137.583 mm, 0.083 mm too long: the far end is off by 0.083 along 0° and along −60°,
    // (0.124, −0.072), 0.144 mm.
    const left: RokuhanPrimitive = { kind: 'curve60', dir: 'L', offset: 0 };
    expect(codes(left)).toEqual(['S25', 'R195-30', 'R195-30', 'S25']);
    expect(ports(left)).toEqual([
      { edge: 3, offset: 0 },
      { edge: 5, offset: 0 },
    ]);
    expect(misses(left)[1]).toBeCloseTo(0.144, 3);
  });

  it('lays the outer lane with R220-30°, as far off: 25 more radius, 25 · tan 30° more each way to the corner', () => {
    // The lines one lane out meet 137.5 + 25 · tan 30° = 151.934 mm from the ports; 25 + 220 · tan 30° = 152.017 mm.
    const outer: RokuhanPrimitive = { kind: 'curve60', dir: 'L', offset: -1 };
    expect(codes(outer)).toEqual(['S25', 'R220-30', 'R220-30', 'S25']);
    expect(ports(outer)).toEqual([
      { edge: 3, offset: -1 },
      { edge: 5, offset: 1 },
    ]);
    expect(misses(outer)[1]).toBeCloseTo(0.144, 3);
    expect(codes({ kind: 'curve60', dir: 'R', offset: 1 })).toEqual(['S25', 'R220-30', 'R220-30', 'S25']);
  });

  it('has no curve on the inside lane, which would need R170 in 30° pieces', () => {
    expect(() => curvePiece('L', 1)).toThrow(/inside lane/);
    expect(() => curvePiece('R', -1)).toThrow(/inside lane/);
    expect(() => primitiveAssembly({ kind: 'curve60', dir: 'L', offset: 1 })).toThrow(/inside lane/);
  });

  it('changes lane in a 60° curve from stock: S25 + S25, R195-30° and R220-30°, ending one lane out, 0.14 mm off', () => {
    // By hand (docs/research/rokuhan): from W0, 50 mm to (−87.5, 0); R195 30° left to (10, −26.125); R220 30° left to
    // (90.526, −106.651). NE+1 is at (90.401, −106.578): 0.144 mm off.
    const left: RokuhanPrimitive = { kind: 'laneCurve60', dir: 'L' };
    expect(codes(left)).toEqual(['S25', 'S25', 'R195-30', 'R220-30']);
    expect(ports(left)).toEqual([
      { edge: 3, offset: 0 },
      { edge: 5, offset: 1 },
    ]);
    expect(misses(left)[1]).toBeCloseTo(0.144, 2);
    expect(ports({ kind: 'laneCurve60', dir: 'R' })).toEqual([
      { edge: 3, offset: 0 },
      { edge: 1, offset: -1 },
    ]);
  });

  it('makes the S-track from 2 × R490-13° + S55, 0.47 mm off', () => {
    // 2 · 490 · sin 13° = 220.452 mm along and 2 · 490 · (1 − cos 13°) = 25.117 mm over, plus 55 mm: 275.452 mm, so
    // √(0.452² + 0.117²) = 0.467 mm.
    const s: RokuhanPrimitive = { kind: 'sTrack', dir: 'L', offset: 0 };
    expect(codes(s)).toEqual(['R490-13', 'R490-13', 'S55']);
    expect(ports(s)).toEqual([
      { edge: 3, offset: 0 },
      { edge: 0, offset: -1 },
    ]);
    expect(misses(s)[1]).toBeCloseTo(0.467, 2);
  });

  it('puts an S55 before the turnout: the straight route exact, the diverging one 0.47 mm off', () => {
    // Straight: 55 + 110 + 110 = 275. Diverging: 55 mm, then the turnout's R490-13° and the R490-13° back, as the S-track.
    const t: RokuhanPrimitive = { kind: 'turnout', hand: 'L', offset: 0 };
    expect(codes(t)).toEqual(['S55', 'EP490-13L', 'R490-13', 'S110C']);
    // Ends: the start, the straight route, then the diverging one, one lane north.
    expect(ports(t)).toEqual([
      { edge: 3, offset: 0 },
      { edge: 0, offset: 0 },
      { edge: 0, offset: -1 },
    ]);
    const [, straight, diverging] = misses(t);
    expect(straight).toBeCloseTo(0, 9);
    expect(diverging).toBeCloseTo(0.467, 2);
  });

  it('pads the double crossover with an S55 on each track, exactly: 220 + 55 = 275', () => {
    const x: RokuhanPrimitive = { kind: 'doubleCrossover', hand: 'R', offset: 0 };
    expect(codes(x)).toEqual(['DX220', 'S55', 'S55']);
    const sorted = ports(x)
      .map((p) => `${p.edge}:${p.offset}`)
      .sort();
    expect(sorted).toEqual(['0:0', '0:1', '3:-1', '3:0']);
    for (const m of misses(x)) expect(m).toBeCloseTo(0, 6);
  });
});
