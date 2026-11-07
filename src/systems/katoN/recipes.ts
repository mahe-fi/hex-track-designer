import { part, type Recipe } from '../../bom/recipes';

/** Other KATO pieces that lay the same track, as the Hex TRAK deck lists them (slide 6). */
export const KATO_N_RECIPES: readonly Recipe[] = [
  {
    code: 'S248',
    name: '248 mm straights',
    options: [
      { id: 'S248', label: '1× S248 (20-000)', parts: [part('S248')] },
      { id: '2xS124', label: '2× S124 (20-020)', parts: [part('S124', 2)] },
      { id: 'S186+S62', label: 'S186 + S62 (20-010 + 20-040)', parts: [part('S186'), part('S62')] },
      { id: '4xS62', label: '4× S62 (20-040)', parts: [part('S62', 4)] },
    ],
  },
  {
    code: 'R216-45',
    name: 'R216 curves (45° section of each 60°)',
    options: [
      { id: 'R216-45', label: '1× R216-45 (20-170)', parts: [part('R216-45')] },
      { id: '3xR216-15', label: '3× R216-15 (20-171)', parts: [part('R216-15', 3)] },
    ],
  },
  {
    code: 'R249-45',
    name: 'R249 curves (45° section of each 60°)',
    options: [
      { id: 'R249-45', label: '1× R249-45 (20-100)', parts: [part('R249-45')] },
      { id: '3xR249-15', label: '3× R249-15 (20-101)', parts: [part('R249-15', 3)] },
    ],
  },
];
