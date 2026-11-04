import { part, type Recipe } from '../../bom/recipes';

/**
 * Other Rokuhan pieces that lay the same track. The straight is S220 + S55; the S220 can be two S110s or four S55s
 * instead, which makes the whole straight 2 × S110 + S55 or 5 × S55.
 */
export const ROKUHAN_Z_L_RECIPES: readonly Recipe[] = [
  {
    code: 'S220',
    name: '220 mm straights',
    options: [
      { id: 'S220', label: '1× S220 (R009, power feed point)', parts: [part('S220')] },
      { id: '2xS110', label: '2× S110 (R001)', parts: [part('S110', 2)] },
      { id: '4xS55', label: '4× S55 (R024)', parts: [part('S55', 4)] },
    ],
  },
];
