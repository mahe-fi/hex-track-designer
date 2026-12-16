import { part, type Recipe } from '../../bom/recipes';

/** Other Eishindo pieces that lay the same track: the S120 in a straight can be two S60s or four S30s. */
export const EISHINDO_T_RECIPES: readonly Recipe[] = [
  {
    code: 'S120',
    name: '120 mm straights',
    options: [
      { id: 'S120', label: '1× S120 (R-023)', parts: [part('S120')] },
      { id: '2xS60', label: '2× S60 (R-003)', parts: [part('S60', 2)] },
      { id: '4xS30', label: '4× S30 (R-012)', parts: [part('S30', 4)] },
    ],
  },
];
