import { describe, expect, it } from 'vitest';
import { portPose } from '../../geometry/ports';
import { assemblyPorts } from '../../geometry/primitives';
import { distance } from '../../geometry/pose';
import { pieceRoutes } from '../../geometry/track';
import type { RokuhanPrimitive } from '../rokuhan/primitives';
import { curveRadius, primitiveAssembly } from './primitives';
import { gridOf, ROKUHAN_Z } from '../../testing/systems';

const g = gridOf(ROKUHAN_Z);
const ports = (p: RokuhanPrimitive) => assemblyPorts(g, primitiveAssembly(p));
/** How far each track end misses the port it snaps to, in mm. */
const misses = (p: RokuhanPrimitive) => {
  const a = primitiveAssembly(p);
  return assemblyPorts(g, a).map((port, i) => distance(a.endpoints[i], portPose(g, port)));
};

describe('primitives, Z Hex Track 220', () => {
  it('runs a straight across the hex on one S220', () => {
    const a = primitiveAssembly({ kind: 'straight', offset: 1 });
    expect(a.pieces.map((p) => p.code)).toEqual(['S220']);
    expect(ports({ kind: 'straight', offset: 1 })).toEqual([
      { edge: 3, offset: 1 },
      { edge: 0, offset: -1 },
    ]);
  });

  it('lays a 60° curve as one R016 flex track on a printed R190.5 guide, a pure arc of 110 · √3 = 190.53 mm', () => {
    const a = primitiveAssembly({ kind: 'curve60', dir: 'L', offset: 0 });
    expect(a.pieces.map((p) => [p.code, p.guide])).toEqual([['R016', 'R190.5 60°']]);
    expect(pieceRoutes(a.pieces[0])[0]).toEqual([{ kind: 'arc', radius: 190.5, angle: -60 }]);
    expect(ports({ kind: 'curve60', dir: 'L', offset: 0 })).toEqual([
      { edge: 3, offset: 0 },
      { edge: 5, offset: 0 },
    ]);
    // The radius is rounded 0.03 mm short of 190.53, so the end lands 0.03 mm off (research: 0.0 mm to one decimal).
    expect(Math.max(...misses({ kind: 'curve60', dir: 'L', offset: 0 }))).toBeLessThan(0.05);
  });

  it('puts concentric curves 25 mm apart: R165.5 one lane in, R215.5 one lane out', () => {
    expect(curveRadius('L', 1)).toBe(165.5);
    expect(curveRadius('R', -1)).toBe(165.5);
    expect(curveRadius('L', -1)).toBe(215.5);
    expect(ports({ kind: 'curve60', dir: 'L', offset: -1 })).toEqual([
      { edge: 3, offset: -1 },
      { edge: 5, offset: 1 },
    ]);
    expect(Math.max(...misses({ kind: 'curve60', dir: 'R', offset: 1 }))).toBeLessThan(0.05);
  });

  it('changes lane in a 60° curve: 43.3 mm of straight flex, then R165.5, ending one lane in', () => {
    const a = primitiveAssembly({ kind: 'laneCurve60', dir: 'L' });
    expect(a.pieces.map((p) => [p.code, p.guide])).toEqual([['R016', 'S43.3 + R165.5 60°, left']]);
    // Research Z053: W0 to NE+1.
    expect(ports({ kind: 'laneCurve60', dir: 'L' })).toEqual([
      { edge: 3, offset: 0 },
      { edge: 5, offset: 1 },
    ]);
    expect(Math.max(...misses({ kind: 'laneCurve60', dir: 'R' }))).toBeLessThan(0.05);
  });

  it('shifts one lane with an S-track of 2 × R490-13°, 0.47 mm off', () => {
    expect(primitiveAssembly({ kind: 'sTrack', dir: 'L', offset: 0 }).pieces.map((p) => p.code)).toEqual(['R490-13', 'R490-13']);
    expect(ports({ kind: 'sTrack', dir: 'L', offset: 0 })).toEqual([
      { edge: 3, offset: 0 },
      { edge: 0, offset: -1 },
    ]);
    // Hand calculation (docs/z-hex-track.md §2): 2 · 490 · sin 13° = 220.46 mm long, 2 · 490 · (1 − cos 13°) = 25.12 mm across, so
    // the end misses by √(0.46² + 0.12²) = 0.47 mm.
    expect(misses({ kind: 'sTrack', dir: 'L', offset: 0 })[1]).toBeCloseTo(0.47, 1);
  });

  it('builds a turnout from the 110 mm turnout, its cut straight and an R490-13° return to the next lane', () => {
    const a = primitiveAssembly({ kind: 'turnout', hand: 'L', offset: 0 });
    expect(a.pieces.map((p) => p.code)).toEqual(['EP490-13L', 'R490-13', 'S110C']);
    // Start, end of the straight route, end of the diverging route (research Z116: W0 → E0 / E−1).
    expect(ports({ kind: 'turnout', hand: 'L', offset: 0 })).toEqual([
      { edge: 3, offset: 0 },
      { edge: 0, offset: 0 },
      { edge: 0, offset: -1 },
    ]);
    const [, through, branch] = misses({ kind: 'turnout', hand: 'L', offset: 0 });
    expect(through).toBeCloseTo(0, 6);
    expect(branch).toBeCloseTo(0.47, 1);
  });

  it('turns from the outer lane into the middle one', () => {
    // Research Z118: W−1 → E+1 / E0.
    expect(ports({ kind: 'turnout', hand: 'L', offset: -1 })).toEqual([
      { edge: 3, offset: -1 },
      { edge: 0, offset: 1 },
      { edge: 0, offset: 0 },
    ]);
  });

  it('lays the double crossover between a lane and its neighbour on the side of its hand', () => {
    const right = primitiveAssembly({ kind: 'doubleCrossover', hand: 'R', offset: 0 });
    expect(right.pieces.map((p) => p.code)).toEqual(['DX220']);
    expect(ports({ kind: 'doubleCrossover', hand: 'R', offset: 0 })).toEqual([
      { edge: 3, offset: 0 },
      { edge: 0, offset: 0 },
      { edge: 0, offset: 1 },
      { edge: 3, offset: -1 },
    ]);
    expect(ports({ kind: 'doubleCrossover', hand: 'L', offset: 0 })).toEqual([
      { edge: 3, offset: 1 },
      { edge: 0, offset: -1 },
      { edge: 0, offset: 0 },
      { edge: 3, offset: 0 },
    ]);
  });
});
