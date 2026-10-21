import type { Segment } from '../geometry/pose';

/**
 * KATO Unitrack pieces. `code` is the geometry code from the Unitrack system chart,
 * `item` is the KATO catalog number it's sold under (some come in assortment packs).
 * Curves are defined turning right; the builder mirrors them for left turns.
 * Turnouts: route 0 is the straight route, route 1 the diverging one.
 * Double-track pieces: route 0 is the first track, route 1 the second (starting with a sideways shift),
 * further routes are drawn only (e.g. a crossover's diagonal).
 */
export interface PieceDef {
  code: string;
  item: string;
  description: string;
  /** Where the piece is listed in the parts list. */
  group: 'straight' | 'curve' | 'turnout';
  routes: Segment[][];
  /** Set when the piece comes in another item's pack and isn't bought separately. */
  includedWith?: string;
}

const line = (length: number): Segment => ({ kind: 'line', length });
const arc = (radius: number, angle: number): Segment => ({ kind: 'arc', radius, angle });
const shift = (lateral: number): Segment => ({ kind: 'shift', lateral });

const defs: PieceDef[] = [
  // Plain straights and curves of the single-track lineup (docs/background/kato-unitrack-lineup.md), longest and widest
  // first. The tile research (src/research/lineup.ts) searches them in this order.
  { code: 'S248', item: '20-000', group: 'straight', description: 'Straight 248 mm', routes: [[line(248)]] },
  { code: 'S186', item: '20-010', group: 'straight', description: 'Straight 186 mm', routes: [[line(186)]] },
  { code: 'S124', item: '20-020', group: 'straight', description: 'Straight 124 mm', routes: [[line(124)]] },
  { code: 'S64', item: '20-030', group: 'straight', description: 'Straight 64 mm', routes: [[line(64)]] },
  { code: 'S62', item: '20-040', group: 'straight', description: 'Straight 62 mm', routes: [[line(62)]] },
  { code: 'S62F', item: '20-041', group: 'straight', description: 'Feeder straight 62 mm', routes: [[line(62)]] },
  { code: 'S45.5', item: '20-091', group: 'straight', description: 'Straight 45.5 mm (assortment)', routes: [[line(45.5)]] },
  { code: 'S38', item: '20-092', group: 'straight', description: 'Straight 38 mm (assortment B)', routes: [[line(38)]] },
  { code: 'S33', item: '20-092', group: 'straight', description: 'Straight 33 mm (assortment B)', routes: [[line(33)]] },
  { code: 'S29', item: '20-091', group: 'straight', description: 'Straight 29 mm (assortment)', routes: [[line(29)]] },
  { code: 'R718-15', item: '20-150', group: 'curve', description: 'Curve R718 15°', routes: [[arc(718, 15)]] },
  { code: 'R481-15', item: '20-160', group: 'curve', description: 'Curve R481 15°', routes: [[arc(481, 15)]] },
  { code: 'R381-30', item: '20-140', group: 'curve', description: 'Curve R381 30°', routes: [[arc(381, 30)]] },
  { code: 'R348-30', item: '20-130', group: 'curve', description: 'Curve R348 30°', routes: [[arc(348, 30)]] },
  { code: 'R348-45', item: '20-132', group: 'curve', description: 'Curve R348 45°', routes: [[arc(348, 45)]] },
  { code: 'R315-45', item: '20-120', group: 'curve', description: 'Curve R315 45°', routes: [[arc(315, 45)]] },
  { code: 'R315-15', item: '20-121', group: 'curve', description: 'Curve R315 15°', routes: [[arc(315, 15)]] },
  { code: 'R282-45', item: '20-110', group: 'curve', description: 'Curve R282 45°', routes: [[arc(282, 45)]] },
  { code: 'R282-15', item: '20-111', group: 'curve', description: 'Curve R282 15°', routes: [[arc(282, 15)]] },
  { code: 'R249-45', item: '20-100', group: 'curve', description: 'Curve R249 45°', routes: [[arc(249, 45)]] },
  { code: 'R249-15', item: '20-101', group: 'curve', description: 'Curve R249 15°', routes: [[arc(249, 15)]] },
  { code: 'R216-45', item: '20-170', group: 'curve', description: 'Curve R216 45°', routes: [[arc(216, 45)]] },
  { code: 'R216-15', item: '20-171', group: 'curve', description: 'Curve R216 15°', routes: [[arc(216, 15)]] },
  { code: 'R183-45', item: '20-172', group: 'curve', description: 'Curve R183 45° (compact)', routes: [[arc(183, 45)]] },
  { code: 'R150-45', item: '20-174', group: 'curve', description: 'Curve R150 45° (compact)', routes: [[arc(150, 45)]] },
  { code: 'R117-45', item: '20-176', group: 'curve', description: 'Curve R117 45° (compact)', routes: [[arc(117, 45)]] },
  {
    code: 'S60L',
    item: '20-220',
    group: 'straight',
    description: 'Straight 60 mm, left (included with #4 turnouts)',
    routes: [[line(60)]],
    includedWith: '20-220 / 20-221',
  },
  {
    code: 'S60R',
    item: '20-221',
    group: 'straight',
    description: 'Straight 60 mm, right (included with #4 turnouts)',
    routes: [[line(60)]],
    includedWith: '20-220 / 20-221',
  },
  {
    code: 'R481-15-4',
    item: '20-220',
    group: 'curve',
    description: 'Curve R481 15° (included with #4 turnouts)',
    routes: [[arc(481, 15)]],
    includedWith: '20-220 / 20-221',
  },
  {
    code: 'EP481-15L',
    item: '20-220',
    group: 'turnout',
    description: '#4 turnout left R481 15°',
    routes: [[line(126)], [arc(481, -15)]],
  },
  {
    code: 'EP481-15R',
    item: '20-221',
    group: 'turnout',
    description: '#4 turnout right R481 15°',
    routes: [[line(126)], [arc(481, 15)]],
  },
  {
    code: 'EP718-15L',
    item: '20-202',
    group: 'turnout',
    description: '#6 turnout left R718 15°',
    routes: [[line(186)], [arc(718, -15)]],
  },
  {
    code: 'EP718-15R',
    item: '20-203',
    group: 'turnout',
    description: '#6 turnout right R718 15°',
    routes: [[line(186)], [arc(718, 15)]],
  },
  {
    code: 'EP481-15Y',
    item: '20-222',
    group: 'turnout',
    description: '#2 wye turnout R481 15°',
    routes: [[arc(481, -15)], [arc(481, 15)]],
  },
  {
    code: 'SX248L',
    item: '20-230',
    group: 'turnout',
    description: 'Double-track single crossover left, 248 mm',
    routes: [[line(248)], [shift(-33), line(248)], [arc(481, -15), arc(481, 15)]],
  },
  {
    code: 'SX248R',
    item: '20-231',
    group: 'turnout',
    description: 'Double-track single crossover right, 248 mm',
    routes: [[line(248)], [shift(33), line(248)], [arc(481, 15), arc(481, -15)]],
  },
  {
    code: 'EP150-45L',
    item: '20-240',
    group: 'turnout',
    description: 'Compact turnout left R150 45°',
    routes: [[line(124)], [arc(150, -45)]],
  },
  {
    code: 'EP150-45R',
    item: '20-241',
    group: 'turnout',
    description: 'Compact turnout right R150 45°',
    routes: [[line(124)], [arc(150, 45)]],
  },
];

export const PIECES: Readonly<Record<string, PieceDef>> = Object.fromEntries(
  defs.map((d) => [d.code, d]),
);

export function piece(code: string): PieceDef {
  const def = PIECES[code];
  if (!def) throw new Error(`Unknown piece ${code}`);
  return def;
}
