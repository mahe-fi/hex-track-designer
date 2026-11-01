import { part, type Recipe } from '../../bom/recipes';

/** Other Rokuhan pieces that lay the same track (docs/rokuhan-z-scale.md §4). */
export const ROKUHAN_Z_RECIPES: readonly Recipe[] = [
  {
    code: 'S220',
    name: '220 mm straights',
    options: [
      { id: 'S220', label: '1× S220 (R009, power feed point)', parts: [part('S220')] },
      { id: '2xS110', label: '2× S110 (R001)', parts: [part('S110', 2)] },
    ],
  },
];
