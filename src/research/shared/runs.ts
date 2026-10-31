/**
 * Straight runs: the lengths a maker's straights can be joined to, and the nearest buildable length to a wanted one.
 */
import { addPieces, type Pieces } from './pieces';

export interface RunOption {
  /** mm. */
  length: number;
  pieces: Pieces;
}

/**
 * Every straight length up to `max` mm buildable from the straights, each with its fewest-pieces combination, shortest
 * first. Lengths are counted in steps of 1 / `unitsPerMm` mm, which must divide every straight's length.
 */
export function runTable(straights: readonly { code: string; length: number }[], max: number, unitsPerMm: number): RunOption[] {
  const units = (l: number) => Math.round(l * unitsPerMm);
  const size = units(max);
  const best: (Pieces | null)[] = new Array(size + 1).fill(null);
  const count: number[] = new Array(size + 1).fill(Infinity);
  best[0] = {};
  count[0] = 0;
  // Larger pieces first, so ties go to the combination with bigger pieces.
  const sorted = [...straights].sort((a, b) => b.length - a.length);
  for (let i = 1; i <= size; i++) {
    for (const s of sorted) {
      const j = i - units(s.length);
      if (j >= 0 && count[j] + 1 < count[i]) {
        count[i] = count[j] + 1;
        best[i] = addPieces(best[j]!, { [s.code]: 1 });
      }
    }
  }
  return best.flatMap((p, i) => (p ? [{ length: i / unitsPerMm, pieces: p }] : []));
}

/** The buildable runs just below and above `r` mm (negative r counts as 0); one run if `r` is buildable or the shortest. */
export function nearRuns(table: RunOption[], r: number): RunOption[] {
  const x = Math.max(0, r);
  let lo = 0;
  let hi = table.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (table[mid].length < x) lo = mid + 1;
    else hi = mid;
  }
  return lo > 0 && table[lo].length !== x ? [table[lo - 1], table[lo]] : [table[lo]];
}

/** The buildable run closest to `r` mm. */
export function nearestRun(table: RunOption[], r: number): RunOption {
  const [a, b] = nearRuns(table, r);
  return !b || Math.abs(a.length - r) <= Math.abs(b.length - r) ? a : b;
}
