import { describe, expect, it } from 'vitest';
import { portPose } from '../../geometry/ports';
import { assemblyPorts } from '../../geometry/primitives';
import { distance } from '../../geometry/pose';
import { primitiveAssembly, type EishindoTPrimitive } from './primitives';
import { EISHINDO_T, gridOf } from '../../testing/systems';

const g = gridOf(EISHINDO_T);
const codes = (p: EishindoTPrimitive) => primitiveAssembly(p).pieces.map((x) => x.code);
const ports = (p: EishindoTPrimitive) => assemblyPorts(g, primitiveAssembly(p));
/** How far each track end misses the port it snaps to, in mm. */
const misses = (p: EishindoTPrimitive) => {
  const a = primitiveAssembly(p);
  return assemblyPorts(g, a).map((port, i) => distance(a.endpoints[i], portPose(g, port)));
};
const worst = (p: EishindoTPrimitive) => Math.max(...misses(p));

// Expected misfits were worked out separately by laying each piece sequence with plain trigonometry from the west port
// and measuring to the target port (the lines through the ports meet as the hex's 60° corner geometry gives).

describe('primitives, T Hex Track 180', () => {
  it('runs a straight across the 180 mm hex as S120 + S60, exactly', () => {
    expect(codes({ kind: 'straight', offset: 1 })).toEqual(['S120', 'S60']);
    expect(ports({ kind: 'straight', offset: 1 })).toEqual([
      { edge: 3, offset: 1 },
      { edge: 0, offset: -1 },
    ]);
    expect(worst({ kind: 'straight', offset: 0 })).toBeCloseTo(0, 9);
  });

  it('lays the 60° curve on lane 0 as 2 × R157.5-30°, 1.62 mm off', () => {
    // The lines through W0 and NE0 meet at the hex centre, 90 mm from each port; R157.5 · tan 30° = 90.93 mm, 0.93 mm
    // too long each way, so laid from W0 the far end misses NE0 by 0.933 · √3 = 1.616 mm.
    const left: EishindoTPrimitive = { kind: 'curve60', dir: 'L', offset: 0 };
    expect(codes(left)).toEqual(['R157.5-30', 'R157.5-30']);
    expect(ports(left)).toEqual([
      { edge: 3, offset: 0 },
      { edge: 5, offset: 0 },
    ]);
    expect(misses(left)[1]).toBeCloseTo(1.615, 2);
  });

  it('lays the inner lane with R145-30°, as far off: 12.5 mm less radius, 12.5 · tan 30° less each way to the corner', () => {
    const inner: EishindoTPrimitive = { kind: 'curve60', dir: 'L', offset: 1 };
    expect(codes(inner)).toEqual(['R145-30', 'R145-30']);
    expect(ports(inner)).toEqual([
      { edge: 3, offset: 1 },
      { edge: 5, offset: -1 },
    ]);
    expect(misses(inner)[1]).toBeCloseTo(1.615, 2);
  });

  it('lays the outer lane with R132.5-30° + S30 + R145-30°, 1.71 mm off', () => {
    const outer: EishindoTPrimitive = { kind: 'curve60', dir: 'R', offset: 1 };
    expect(codes(outer)).toEqual(['R132.5-30', 'S30', 'R145-30']);
    expect(ports(outer)).toEqual([
      { edge: 3, offset: 1 },
      { edge: 1, offset: -1 },
    ]);
    expect(misses(outer)[1]).toBeCloseTo(1.714, 2);
  });

  it('lays the split curve on lane 0 as R157.5-15° + R145-15° + R157.5-30°, 1.67 mm off', () => {
    const split: EishindoTPrimitive = { kind: 'curve60Split', dir: 'L' };
    expect(codes(split)).toEqual(['R157.5-15', 'R145-15', 'R157.5-30']);
    expect(ports(split)[1]).toEqual({ edge: 5, offset: 0 });
    expect(misses(split)[1]).toBeCloseTo(1.675, 2);
  });

  it('changes lane in a 60° curve, inwards and outwards, 0.58 mm off', () => {
    const inwards: EishindoTPrimitive = { kind: 'laneCurveIn', dir: 'L' };
    expect(codes(inwards)).toEqual(['R145-15', 'R157.5-15', 'R120-30', 'S30']);
    expect(ports(inwards)).toEqual([
      { edge: 3, offset: -1 },
      { edge: 5, offset: 0 },
    ]);
    expect(misses(inwards)[1]).toBeCloseTo(0.579, 2);
    // The same pieces the other way round, from lane 0 out to the outer lane.
    const outwards: EishindoTPrimitive = { kind: 'laneCurveOut', dir: 'L' };
    expect(codes(outwards)).toEqual(['S30', 'R120-30', 'R157.5-15', 'R145-15']);
    expect(ports(outwards)).toEqual([
      { edge: 3, offset: 0 },
      { edge: 5, offset: 1 },
    ]);
    expect(misses(outwards)[1]).toBeCloseTo(0.579, 2);
  });

  it('changes lane outwards the other way, R132.5-15° + S30 + R157.5-15° + R120-30°, 0.69 mm off', () => {
    const p: EishindoTPrimitive = { kind: 'laneCurveOutSplit', dir: 'R' };
    expect(codes(p)).toEqual(['R132.5-15', 'S30', 'R157.5-15', 'R120-30']);
    expect(ports(p)).toEqual([
      { edge: 3, offset: 0 },
      { edge: 1, offset: -1 },
    ]);
    expect(misses(p)[1]).toBeCloseTo(0.69, 2);
  });

  it('moves one lane over with S30 + S-curve + S60, and two with 2 × S-curve, exactly', () => {
    const one: EishindoTPrimitive = { kind: 'sTrack', dir: 'L', offset: -1 };
    expect(codes(one)).toEqual(['S30', 'SC90L', 'S60']);
    expect(ports(one)).toEqual([
      { edge: 3, offset: -1 },
      { edge: 0, offset: 0 },
    ]);
    expect(worst(one)).toBeCloseTo(0, 9);
    const two: EishindoTPrimitive = { kind: 'sTrack2', dir: 'R' };
    expect(codes(two)).toEqual(['SC90R', 'SC90R']);
    expect(ports(two)).toEqual([
      { edge: 3, offset: 1 },
      { edge: 0, offset: 1 },
    ]);
    expect(worst(two)).toBeCloseTo(0, 9);
  });

  it('moves two lanes over with R120-15° pairs only 23.7 mm, 1.30 mm off', () => {
    // Across: 2 · 120 · (1 − cos 15°) + 60 · sin 15° = 8.18 + 15.53 = 23.71 mm, not 25; along:
    // 60 + 2 · 120 · sin 15° + 60 · cos 15° = 60 + 62.12 + 57.96 = 180.07 mm. √(1.29² + 0.07²) = 1.295 mm.
    const p: EishindoTPrimitive = { kind: 'sTrack2Bend', dir: 'L' };
    expect(codes(p)).toEqual(['S30', 'R120-15', 'S60', 'R120-15', 'S30']);
    expect(ports(p)).toEqual([
      { edge: 3, offset: -1 },
      { edge: 0, offset: -1 },
    ]);
    expect(misses(p)[1]).toBeCloseTo(1.295, 2);
  });

  it('puts the straights before the turnout when both routes run straight on, exactly', () => {
    const p: EishindoTPrimitive = { kind: 'turnout', hand: 'L', offset: -1 };
    expect(codes(p)).toEqual(['S60', 'S30', 'T90L']);
    // From the south lane, W−1: straight on to E+1 (south on the east edge), diverging north to E0.
    expect(ports(p)[0]).toEqual({ edge: 3, offset: -1 });
    expect(ports(p).slice(1).sort((a, b) => a.offset - b.offset)).toEqual([
      { edge: 0, offset: 0 },
      { edge: 0, offset: 1 },
    ]);
    expect(worst(p)).toBeCloseTo(0, 9);
  });

  it('carries the turnout routes on with S-curves towards or away from its hand, exactly', () => {
    // Left turnout from the south lane: the diverging route ends on lane 0, its S-curve towards the hand takes it to the
    // north lane; the through route's S-curve towards the hand takes it to lane 0.
    const both: EishindoTPrimitive = { kind: 'turnout', hand: 'L', offset: -1, main: 'toward', diverging: 'toward' };
    expect(codes(both)).toEqual(['T90L', 'SC90L', 'SC90L']);
    expect(ports(both).slice(1).sort((a, b) => a.offset - b.offset)).toEqual([
      { edge: 0, offset: -1 },
      { edge: 0, offset: 0 },
    ]);
    expect(worst(both)).toBeCloseTo(0, 9);
    // A right turnout on lane 0 whose through route moves away from its hand, north, and whose diverging route runs straight on.
    const away: EishindoTPrimitive = { kind: 'turnout', hand: 'R', offset: 0, main: 'away' };
    expect(codes(away)).toEqual(['T90R', 'S60', 'S30', 'SC90L']);
    expect(ports(away).slice(1).sort((a, b) => a.offset - b.offset)).toEqual([
      { edge: 0, offset: -1 },
      { edge: 0, offset: 1 },
    ]);
    expect(worst(away)).toBeCloseTo(0, 9);
  });

  // The crossings, worked out separately: the lead-in R120-15° sets the crossing at 15° to the hex; the legs cross at
  // their centres, 30 mm along each. Ends in order: start, first leg's far side, second leg ahead, second leg behind.
  it('sets the 30° crossing at 15° to the hex, joining four ports 1.30 mm off at most', () => {
    // First leg: 30 + 120 · sin 15° + 60 · cos 15° + 120 · sin 15° + 30 = 180.07 mm along, 23.71 mm across (W+1 to E+1,
    // as the two-lane bend), 1.295 mm off. Second leg at 45°, then R120-15° to 60°: to SE−1, 0.58 mm off; back at 225°,
    // R120-15° to 240°: to NW−1, 1.16 mm off.
    const p: EishindoTPrimitive = { kind: 'crossing', dir: 'R', angle: 30 };
    expect(codes(p)).toEqual(['S30', 'R120-15', 'X30', 'R120-15', 'S30', 'R120-15', 'S30', 'R120-15', 'S30']);
    expect(ports(p)).toEqual([
      { edge: 3, offset: 1 },
      { edge: 0, offset: 1 },
      { edge: 1, offset: -1 },
      { edge: 4, offset: -1 },
    ]);
    const m = misses(p);
    expect(m[0]).toBeCloseTo(0, 9);
    expect(m[1]).toBeCloseTo(1.295, 2);
    expect(m[2]).toBeCloseTo(0.584, 2);
    expect(m[3]).toBeCloseTo(1.156, 2);
  });

  it('sets the 90° crossing the same way, its second leg to SW−1 and NE−1', () => {
    // Second leg at 105°, then R120-15° to 120°: to SW−1, 1.08 mm off; back at 285° to 300°: to NE−1, 0.71 mm off.
    const p: EishindoTPrimitive = { kind: 'crossing', dir: 'R', angle: 90 };
    expect(codes(p)).toContain('X90');
    expect(ports(p)).toEqual([
      { edge: 3, offset: 1 },
      { edge: 0, offset: 1 },
      { edge: 2, offset: -1 },
      { edge: 5, offset: -1 },
    ]);
    const m = misses(p);
    expect(m[1]).toBeCloseTo(1.295, 2);
    expect(m[2]).toBeCloseTo(1.084, 2);
    expect(m[3]).toBeCloseTo(0.709, 2);
  });

  it('mirrors the crossing for the left, starting from the south lane', () => {
    expect(ports({ kind: 'crossing', dir: 'L', angle: 30 })).toEqual([
      { edge: 3, offset: -1 },
      { edge: 0, offset: -1 },
      { edge: 5, offset: 1 },
      { edge: 2, offset: 1 },
    ]);
  });

  it('swaps the outer lanes over the 30° crossing, 1.30 mm off at most', () => {
    // W+1 to E+1 and W−1 to E−1: the second leg at −15°, R120-15° + S60 ahead to E−1 (0.07 mm off), R120-15° behind to
    // W−1 (1.29 mm off).
    const p: EishindoTPrimitive = { kind: 'crossingSwap', dir: 'R' };
    // The second leg's tracks are laid first (ahead, then behind), then the first leg's.
    expect(codes(p)).toEqual(['R120-15', 'X30', 'R120-15', 'S60', 'R120-15', 'R120-15', 'S60']);
    expect(ports(p)).toEqual([
      { edge: 3, offset: 1 },
      { edge: 0, offset: 1 },
      { edge: 0, offset: -1 },
      { edge: 3, offset: -1 },
    ]);
    const m = misses(p);
    expect(m[1]).toBeCloseTo(1.295, 2);
    expect(m[2]).toBeCloseTo(0.072, 2);
    expect(m[3]).toBeCloseTo(1.293, 2);
  });
});
