import type { Assembly } from '../../geometry/track';
import { ROKUHAN_PIECES } from '../rokuhan/pieces';
import { rokuhanAssembly, rokuhanPrimitiveSet, type RokuhanBuilders, type RokuhanPrimitive } from '../rokuhan/primitives';
import { ROKUHAN_Z_L_GRID } from './grid';

// Z Hex Track 275's primitives, all from stock pieces, as the tile research found them (docs/research/rokuhan, findings
// for option A). The 275 mm hex is S220 + S55 across; the 30° curves need an S25 at each end to meet the edges.

/**
 * The 30° curve a 60° curve is made of (two of them): R195 on lane 0, R220 on the outer lane, one lane further from the
 * centre. A curve turning left has offset +1 (north) on its inside, which would need R170 in 30° pieces; Rokuhan makes
 * R170 in 45° only, so there is no inside-lane curve.
 */
export function curvePiece(dir: 'L' | 'R', offset: number): 'R195-30' | 'R220-30' {
  const outwards = -offset * (dir === 'L' ? 1 : -1);
  if (outwards === 0) return 'R195-30';
  if (outwards === 1) return 'R220-30';
  throw new Error(`Z Hex Track 275 has no stock curve for the inside lane (curve ${dir}, offset ${offset})`);
}

const builders: RokuhanBuilders = {
  straight: (_p, t) => t.straight('S220').straight('S55'),
  // S25 + 2 × R195-30° + S25 on lane 0: R195 · tan 30° = 112.58 mm leaves 24.92 mm to each edge, so the S25s end
  // 0.14 mm off (docs/research/rokuhan).
  curve60: (p, t) => {
    const code = curvePiece(p.dir, p.offset);
    t.straight('S25').curve(code, p.dir).curve(code, p.dir).straight('S25');
  },
  // Both S25s first, then R195-30° and R220-30°: the larger radius second carries the track one lane out, 0.14 mm off.
  laneCurve60: (p, t) => t.straight('S25').straight('S25').curve('R195-30', p.dir).curve('R220-30', p.dir),
  // 2 × R490-13° (220.45 mm long, 25.12 mm over), then S55: 0.47 mm off.
  sTrack: (p, t) => {
    const back = p.dir === 'L' ? 'R' : 'L';
    t.curve('R490-13', p.dir).curve('R490-13', back).straight('S55');
  },
  // An S55 before the 110 mm turnout, then its S110 cut straight; the diverging route comes back with R490-13°.
  turnout: (p, t) => {
    const back = p.hand === 'L' ? 'R' : 'L';
    t.straight('S55').turnout(`EP490-13${p.hand}`, (d) => d.curve('R490-13', back)).straight('S110C');
  },
  // DX220 + S55 on both tracks.
  doubleCrossover: (_p, t) => t.doubleTrack('DX220', (second) => second.straight('S55')).straight('S55'),
};

/** Z Hex Track 275 track laid for one primitive, starting on the west edge. */
export function primitiveAssembly(p: RokuhanPrimitive): Assembly {
  return rokuhanAssembly(ROKUHAN_PIECES, ROKUHAN_Z_L_GRID, builders, p);
}

/** Z Hex Track 275's primitive set: Rokuhan's kinds, built from stock pieces. */
export const ROKUHAN_Z_L_PRIMITIVES = rokuhanPrimitiveSet(ROKUHAN_PIECES, ROKUHAN_Z_L_GRID, builders);
