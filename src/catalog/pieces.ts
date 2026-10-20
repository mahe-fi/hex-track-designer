import type { Segment } from '../geometry/pose';

/**
 * KATO Unitrack pieces. `code` is the geometry code from the Unitrack system chart,
 * `item` is the KATO catalog number it's sold under (some come in assortment packs).
 * Curves are defined turning right; the builder mirrors them for left turns.
 * Turnouts: route 0 is the straight route, route 1 the diverging one.
 */
export interface PieceDef {
  code: string;
  item: string;
  description: string;
  routes: Segment[][];
}

const line = (length: number): Segment => ({ kind: 'line', length });
const arc = (radius: number, angle: number): Segment => ({ kind: 'arc', radius, angle });

const defs: PieceDef[] = [
  { code: 'S248', item: '20-000', description: 'Straight 248 mm', routes: [[line(248)]] },
  { code: 'S186', item: '20-010', description: 'Straight 186 mm', routes: [[line(186)]] },
  { code: 'S124', item: '20-020', description: 'Straight 124 mm', routes: [[line(124)]] },
  { code: 'S62', item: '20-040', description: 'Straight 62 mm', routes: [[line(62)]] },
  { code: 'S62F', item: '20-041', description: 'Feeder straight 62 mm', routes: [[line(62)]] },
  { code: 'S33', item: '20-092', description: 'Straight 33 mm (assortment B)', routes: [[line(33)]] },
  { code: 'S29', item: '20-091', description: 'Straight 29 mm (assortment)', routes: [[line(29)]] },
  { code: 'R216-45', item: '20-170', description: 'Curve R216 45°', routes: [[arc(216, 45)]] },
  { code: 'R216-15', item: '20-171', description: 'Curve R216 15°', routes: [[arc(216, 15)]] },
  { code: 'R249-45', item: '20-100', description: 'Curve R249 45°', routes: [[arc(249, 45)]] },
  { code: 'R249-15', item: '20-101', description: 'Curve R249 15°', routes: [[arc(249, 15)]] },
  { code: 'R315-15', item: '20-121', description: 'Curve R315 15°', routes: [[arc(315, 15)]] },
  { code: 'R481-15', item: '20-160', description: 'Curve R481 15°', routes: [[arc(481, 15)]] },
  {
    code: 'EP150-45L',
    item: '20-240',
    description: 'Compact turnout left R150 45°',
    routes: [[line(124)], [arc(150, -45)]],
  },
  {
    code: 'EP150-45R',
    item: '20-241',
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
