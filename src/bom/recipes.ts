/**
 * Alternative ways to buy a piece: other pieces of the same system with the same geometry (a layout system lists its
 * own, see LayoutSystem.recipes). The drawing always shows the first option.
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

/** `qty` of the piece `code`. */
export const part = (code: string, qty = 1): PartQty => ({ code, qty });

/** The recipe for a laid piece, if the system has alternatives for it. */
export function recipeFor(recipes: readonly Recipe[], code: string): Recipe | undefined {
  return recipes.find((r) => r.code === code);
}

/** The pieces to buy for one laid piece, following the preferences. */
export function expandPiece(recipes: readonly Recipe[], code: string, prefs: BomPrefs): PartQty[] {
  const recipe = recipeFor(recipes, code);
  if (!recipe) return [part(code)];
  const option = recipe.options.find((o) => o.id === prefs[code]) ?? recipe.options[0];
  return option.parts;
}
