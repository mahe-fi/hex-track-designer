import { piece } from '../catalog/pieces';
import { tileAssembly, tileType } from '../catalog/tiles';
import { expandPiece, recipeFor, type BomPrefs, type Recipe } from './recipes';

export type BomGroup = 'Straight track' | 'Curved track' | 'Turnouts' | 'Other';

export interface BomLine {
  code: string;
  item: string;
  description: string;
  qty: number;
  group: BomGroup;
}

export interface Bom {
  hexes: number;
  lines: BomLine[];
  /** Pieces that come inside another product's pack (e.g. the #4 turnout's S60), so they aren't bought separately. */
  included: (BomLine & { includedWith: string })[];
  /** Recipes that apply to pieces in this layout, in recipe order. */
  recipes: Recipe[];
}

const GROUP_ORDER: BomGroup[] = ['Straight track', 'Curved track', 'Turnouts', 'Other'];

function groupOf(code: string): BomGroup {
  if (code.startsWith('EP')) return 'Turnouts';
  if (code.startsWith('S')) return 'Straight track';
  if (code.startsWith('R')) return 'Curved track';
  return 'Other';
}

const piecesCache = new Map<string, Map<string, number>>();

/** Pieces one tile of this type lays, by code (independent of rotation). */
function tilePieces(typeId: string): Map<string, number> {
  let counts = piecesCache.get(typeId);
  if (!counts) {
    counts = new Map();
    for (const p of tileAssembly(tileType(typeId)).pieces) counts.set(p.code, (counts.get(p.code) ?? 0) + 1);
    piecesCache.set(typeId, counts);
  }
  return counts;
}

/** KATO pieces to buy for a set of placed tiles, as individual pieces (not packs). */
export function billOfMaterials(tiles: readonly { typeId: string }[], prefs: BomPrefs = {}): Bom {
  const laid = new Map<string, number>();
  for (const t of tiles) {
    for (const [code, n] of tilePieces(t.typeId)) laid.set(code, (laid.get(code) ?? 0) + n);
  }

  const totals = new Map<string, number>();
  for (const [code, n] of laid) {
    for (const p of expandPiece(code, prefs)) totals.set(p.code, (totals.get(p.code) ?? 0) + p.qty * n);
  }

  const all = [...totals].map(([code, qty]) => {
    const def = piece(code);
    return { code, item: def.item, description: def.description, qty, group: groupOf(code), includedWith: def.includedWith };
  });
  const lines: BomLine[] = all
    .filter((l) => !l.includedWith)
    .map((l) => ({ code: l.code, item: l.item, description: l.description, qty: l.qty, group: l.group }));
  const included = all.filter((l): l is BomLine & { includedWith: string } => !!l.includedWith);
  lines.sort(
    (a, b) =>
      GROUP_ORDER.indexOf(a.group) - GROUP_ORDER.indexOf(b.group) ||
      a.item.localeCompare(b.item) ||
      a.code.localeCompare(b.code),
  );

  const recipes = [...laid.keys()].map(recipeFor).filter((r): r is Recipe => !!r);
  return { hexes: tiles.length, lines, included, recipes };
}

/** Plain-text parts list for pasting into a message or shopping note. */
export function bomText(bom: Bom): string {
  if (bom.lines.length === 0) return `HEX TRAK layout: ${bom.hexes} hexes, no track.`;
  const width = Math.max(...bom.lines.map((l) => String(l.qty).length));
  const rows = bom.lines.map(
    (l) => `${String(l.qty).padStart(width)} × ${l.code.padEnd(10)} KATO ${l.item.padEnd(7)} ${l.description}`,
  );
  const included = bom.included.map((l) => `  ${l.qty} × ${l.code} (comes with ${l.includedWith})`);
  return [
    `HEX TRAK layout: ${bom.hexes} ${bom.hexes === 1 ? 'hex' : 'hexes'}`,
    '',
    ...rows,
    ...(included.length ? ['', 'Included in the packs above, no need to buy:', ...included] : []),
  ].join('\n');
}
