/** Piece counts by code, as the tile searches collect them. */
export type Pieces = Record<string, number>;

/** The sum of several piece counts. */
export function addPieces(...all: Pieces[]): Pieces {
  const out: Pieces = {};
  for (const p of all) for (const [k, n] of Object.entries(p)) out[k] = (out[k] ?? 0) + n;
  return out;
}

/** The number of pieces in a count. */
export const pieceCount = (p: Pieces) => Object.values(p).reduce((a, b) => a + b, 0);
