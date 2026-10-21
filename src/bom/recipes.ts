/**
 * Alternative ways to buy a piece: other KATO pieces with the same geometry.
 * The HEX TRAK deck lists these (slide 6); the drawing always shows the first option.
 */

export interface PartQty {
  code: string;
  qty: number;
}

export interface RecipeOption {
  id: string;
  label: string;
  parts: PartQty[];
}

export interface Recipe {
  /** The piece the tiles lay; options[0] is that piece itself. */
  code: string;
  name: string;
  options: RecipeOption[];
}

/** Chosen option id per recipe code. Missing entries mean the default (first) option. */
export type BomPrefs = Record<string, string>;

const part = (code: string, qty = 1): PartQty => ({ code, qty });

export const RECIPES: readonly Recipe[] = [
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

const byCode = new Map(RECIPES.map((r) => [r.code, r]));

export function recipeFor(code: string): Recipe | undefined {
  return byCode.get(code);
}

/** The pieces to buy for one laid piece, following the preferences. */
export function expandPiece(code: string, prefs: BomPrefs): PartQty[] {
  const recipe = byCode.get(code);
  if (!recipe) return [part(code)];
  const option = recipe.options.find((o) => o.id === prefs[code]) ?? recipe.options[0];
  return option.parts;
}
