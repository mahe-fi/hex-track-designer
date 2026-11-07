import { pieceTable, type PieceDef } from '../../catalog/pieces';
import type { Segment } from '../../geometry/pose';

// Rokuhan Z pieces the tiles of both Rokuhan systems use: geometry codes as in the tile research (src/research/rokuhan/lineup.ts), Rokuhan's
// Classic Track numbers, and the routes each piece lays (see PieceDef). Sources: docs/background/rokuhan-track-lineup.md.

const line = (length: number): Segment => ({ kind: 'line', length });
const arc = (radius: number, angle: number): Segment => ({ kind: 'arc', radius, angle });
const shift = (lateral: number): Segment => ({ kind: 'shift', lateral });

const defs: PieceDef[] = [
  { code: 'S220', item: 'R009', group: 'straight', description: 'Straight 220 mm (with power feed point)', routes: [[line(220)]] },
  { code: 'S110', item: 'R001', group: 'straight', description: 'Straight 110 mm', routes: [[line(110)]] },
  { code: 'S55', item: 'R024', group: 'straight', description: 'Straight 55 mm', routes: [[line(55)]] },
  { code: 'S25', item: 'R030', group: 'straight', description: 'Straight 25 mm', routes: [[line(25)]] },
  {
    // The turnout pack's "110 mm cut straight", read as the straight that runs on beside the R490-13° return.
    code: 'S110C',
    item: 'R039',
    group: 'straight',
    description: 'Cut straight 110 mm (included with 110 mm turnouts)',
    routes: [[line(110)]],
    includedWith: 'R039 / R040',
  },
  { code: 'R195-30', item: 'R032', group: 'curve', description: 'Curve R195 30°', routes: [[arc(195, 30)]] },
  { code: 'R220-30', item: 'R033', group: 'curve', description: 'Curve R220 30°', routes: [[arc(220, 30)]] },
  { code: 'R490-13', item: 'R012', group: 'curve', description: 'Curve R490 13°', routes: [[arc(490, 13)]] },
  {
    // Laid bent on a printed guide (TrackChain.flex); one per printed curve, as each has one pair of end sections.
    code: 'R016',
    item: 'R016',
    group: 'curve',
    description: 'Flexible track 330 mm, cut to length on a printed curve guide',
    routes: [[line(330)]],
  },
  { code: 'EP490-13L', item: 'R039', group: 'turnout', description: '110 mm turnout left R490 13°', routes: [[line(110)], [arc(490, -13)]] },
  { code: 'EP490-13R', item: 'R040', group: 'turnout', description: '110 mm turnout right R490 13°', routes: [[line(110)], [arc(490, 13)]] },
  {
    // 220 mm long; the track spacing isn't published and is taken as the standard 25 mm (to confirm, docs/z-hex-track.md §9).
    // The diagonals are drawn only, as two R490-13° arcs: 2 · 490 · (1 − cos 13°) = 25.1 mm across.
    code: 'DX220',
    item: 'R078',
    group: 'turnout',
    description: 'Double crossover 220 mm',
    routes: [
      [line(220)],
      [shift(25), line(220)],
      [arc(490, 13), arc(490, -13)],
      [shift(25), arc(490, -13), arc(490, 13)],
    ],
  },
];

/** Every Rokuhan piece the planner knows, by code. */
export const ROKUHAN_PIECES = pieceTable(defs);
