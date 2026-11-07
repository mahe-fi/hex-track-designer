import type { Segment } from '../geometry/pose';

/**
 * A piece of sectional track. `code` names its geometry (for KATO, the code from the Unitrack system chart),
 * `item` is the maker's catalog number it's sold under (some come in assortment packs).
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

/** A layout system's pieces by code. */
export type PieceTable = Readonly<Record<string, PieceDef>>;

/** A table of the given pieces, by code. */
export function pieceTable(defs: readonly PieceDef[]): PieceTable {
  return Object.fromEntries(defs.map((d) => [d.code, d]));
}

/** The piece with this code; throws for a code the table doesn't have. */
export function pieceIn(table: PieceTable, code: string): PieceDef {
  const def = table[code];
  if (!def) throw new Error(`Unknown piece ${code}`);
  return def;
}
