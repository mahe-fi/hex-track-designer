import { pieceTable, type PieceDef } from '../../catalog/pieces';
import type { Segment } from '../../geometry/pose';

// Eishindo T gauge pieces for the T gauge hex system: geometry codes as in the tile research
// (src/research/eishindo/lineup.ts), Eishindo's item numbers, and the routes each piece lays (see PieceDef).
// Sources: docs/background/eishindo-track-lineup.md.

const line = (length: number): Segment => ({ kind: 'line', length });
const arc = (radius: number, angle: number): Segment => ({ kind: 'arc', radius, angle });

/**
 * The two equal arcs of opposite hand that move a track `shift` mm sideways over `length` mm and leave it parallel, in
 * mm and degrees. Each arc covers half the move, and an arc's chord points half its turn off its start heading, so
 * tan(θ / 2) = shift / length and R = (length / 2) / sin θ. Eishindo publishes the S-curve's and turnout's length and
 * offset (90 and 12.5 mm) but not their arcs; this pair gives them exactly (R165.1, 15.8°), assumed until a test fit.
 */
export function reverseCurveArcs(length: number, shift: number): { radius: number; angle: number } {
  const angle = 2 * Math.atan(shift / length);
  return { radius: length / 2 / Math.sin(angle), angle: (angle * 180) / Math.PI };
}

const reverse = reverseCurveArcs(90, 12.5);
/** The reverse curve moving the track one lane to the right (curves turn right with a positive angle). */
const toRight: Segment[] = [arc(reverse.radius, reverse.angle), arc(reverse.radius, -reverse.angle)];
const toLeft: Segment[] = [arc(reverse.radius, -reverse.angle), arc(reverse.radius, reverse.angle)];

const curves: PieceDef[] = (
  [
    [120, 15, 'R-013'],
    [120, 30, 'R-004'],
    [132.5, 15, 'R-014'],
    [132.5, 30, 'R-005'],
    [145, 15, 'R-015'],
    [145, 30, 'R-006'],
    [157.5, 15, 'R-024'],
    [157.5, 30, 'R-025'],
  ] as const
).map(([radius, angle, item]) => ({
  code: `R${radius}-${angle}`,
  item,
  group: 'curve',
  description: `Curve R${radius} ${angle}°`,
  routes: [[arc(radius, angle)]],
}));

/**
 * A crossing's second 60 mm leg, crossing the first at both legs' centres, `angle` degrees to the right: a shift from the
 * first leg's start to the second leg's near end, then the leg.
 */
function crossingLeg(angle: number): Segment[] {
  const half = 30;
  const a = (angle * Math.PI) / 180;
  return [{ kind: 'shift', forward: half - half * Math.cos(a), lateral: -half * Math.sin(a), turn: angle }, line(60)];
}

const defs: PieceDef[] = [
  { code: 'S30', item: 'R-012', group: 'straight', description: 'Straight 30 mm', routes: [[line(30)]] },
  { code: 'S60', item: 'R-003', group: 'straight', description: 'Straight 60 mm', routes: [[line(60)]] },
  { code: 'S120', item: 'R-023', group: 'straight', description: 'Straight 120 mm', routes: [[line(120)]] },
  ...curves,
  {
    // Flex track has no roadbed: laid bent on a printed roadbed at the raised track's height (TrackChain.flex), one
    // piece per printed curve. Grey, as the sectional track.
    code: 'F200',
    item: 'R-020-2',
    group: 'curve',
    description: 'Flexible track 200 mm, grey, bent on a printed roadbed',
    routes: [[line(200)]],
  },
  // The S-curve comes as a left and right pair (R-018); the two are mirror images, so each hand has its own code.
  { code: 'SC90L', item: 'R-018', group: 'curve', description: 'S-curve left, 90 mm, one track over', routes: [toLeft] },
  { code: 'SC90R', item: 'R-018', group: 'curve', description: 'S-curve right, 90 mm, one track over', routes: [toRight] },
  // Manual turnouts. The one-way (R-031, R-032) and electric (R-016E, R-017E) turnouts are taken to have the same geometry.
  { code: 'T90L', item: 'R-016', group: 'turnout', description: 'Turnout left, manual, 90 mm', routes: [[line(90)], toLeft] },
  { code: 'T90R', item: 'R-017', group: 'turnout', description: 'Turnout right, manual, 90 mm', routes: [[line(90)], toRight] },
  // Crossings: two 60 mm legs crossing at their centres (taken so until a test fit). Route 1 is the second leg, turned
  // right of the first by the crossing angle (TrackChain.crossing).
  { code: 'X30', item: 'R-029', group: 'turnout', description: '30° crossing, 60 mm legs', routes: [[line(60)], crossingLeg(30)] },
  { code: 'X90', item: 'R-019', group: 'turnout', description: '90° crossing, 60 mm legs', routes: [[line(60)], crossingLeg(90)] },
];

/** Every Eishindo piece the planner knows, by code. */
export const EISHINDO_PIECES = pieceTable(defs);
