import { packIn, type Pack } from '../catalog/packs';
import { pieceIn } from '../catalog/pieces';
import type { LayoutSystemParts } from '../systems/types';

/** Packs of one item to buy. */
export interface PackLine {
  item: string;
  name: string;
  /** How many packs. */
  packs: number;
  /** What one pack holds. */
  contents: Pack['contents'];
}

/** Pieces left over once the packs are bought, by piece code. */
export interface Spare {
  code: string;
  qty: number;
}

/**
 * The packs to buy for the pieces needed (piece code → count), and the pieces they leave over. Each piece is bought in
 * the pack it's sold in (its item), but pieces that come with other packs count first: packs are bought for the
 * piece they're sold for (a turnout, the main size of an assortment) before any piece still short gets packs of its
 * own. So for KATO the S64s in #4 turnout packs cut the 20-030 packs needed, and a left turnout's S60R is a spare
 * rather than a reason to buy a right turnout. Packs come in item order.
 */
export function packsToBuy(
  system: Pick<LayoutSystemParts, 'pieces' | 'packs'>,
  needed: ReadonlyMap<string, number>,
): { packs: PackLine[]; spares: Spare[] } {
  const pack = (item: string) => packIn(system.packs, item);
  const piece = (code: string) => pieceIn(system.pieces, code);
  const counts = new Map<string, number>();
  const supply = (code: string) =>
    [...counts].reduce((n, [item, packs]) => n + packs * (pack(item).contents.find((c) => c.code === code)?.qty ?? 0), 0);
  const buyFor = (code: string) => {
    const short = (needed.get(code) ?? 0) - supply(code);
    if (short <= 0) return;
    const { item } = piece(code);
    const perPack = pack(item).contents.find((c) => c.code === code)!.qty;
    counts.set(item, (counts.get(item) ?? 0) + Math.ceil(short / perPack));
  };
  const codes = [...needed.keys()];
  for (const code of codes.filter((c) => pack(piece(c).item).contents[0].code === c)) buyFor(code);
  for (const code of codes) buyFor(code);

  const packs = [...counts]
    .map(([item, n]) => ({ item, name: pack(item).name, packs: n, contents: pack(item).contents }))
    .sort((a, b) => a.item.localeCompare(b.item));
  const supplied = [...new Set(packs.flatMap((p) => p.contents.map((c) => c.code)))];
  const spares = supplied
    .map((code) => ({ code, qty: supply(code) - (needed.get(code) ?? 0) }))
    .filter((s) => s.qty > 0)
    .sort((a, b) => piece(a.code).item.localeCompare(piece(b.code).item) || a.code.localeCompare(b.code));
  return { packs, spares };
}

/** What one pack holds, as text: "4 × S248", "8 × S29, 2 × S45.5", "EP481-15L, S60L, S60R, R481-15-4, 2 × S64". */
export function contentsText(contents: Pack['contents']): string {
  return contents.map((c) => (c.qty === 1 ? c.code : `${c.qty} × ${c.code}`)).join(', ');
}

/** The spare pieces as text, e.g. "3 × S248, 1 × S60R"; empty when there are none. */
export function sparesText(spares: readonly Spare[]): string {
  return spares.map((s) => `${s.qty} × ${s.code}`).join(', ');
}
