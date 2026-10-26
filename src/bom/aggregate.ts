import { pieceIn, type PieceDef } from '../catalog/pieces';
import { tileAssembly, tileType } from '../catalog/tiles';
import { levelSupportsText, type LevelSupports } from './levelSupports';
import { contentsText, packsToBuy, sparesText, type PackLine, type Spare } from './packs';
import { rampPartsText, type RampParts } from './rampParts';
import { expandPiece, recipeFor, type BomPrefs, type Recipe } from './recipes';
import type { TrackSystem } from '../systems/types';

export type BomGroup = 'Straight track' | 'Curved track' | 'Turnouts';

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
  /** The maker of the pieces, shown before their catalog numbers (the track system's vendor). */
  vendor: string;
  /** The packs to buy for all those pieces (included ones too), and the pieces they leave over (see packsToBuy). */
  packs: PackLine[];
  spares: Spare[];
}

/** Parts list heading for each piece group, in display order. */
const GROUP_LABELS: Record<PieceDef['group'], BomGroup> = {
  straight: 'Straight track',
  curve: 'Curved track',
  turnout: 'Turnouts',
};
const GROUP_ORDER: BomGroup[] = Object.values(GROUP_LABELS);

const piecesCache = new Map<string, Map<string, number>>();

/** Pieces one tile of this type lays, by code (independent of rotation). */
function tilePieces(system: TrackSystem, typeId: string): Map<string, number> {
  const key = `${system.id}:${typeId}`;
  let counts = piecesCache.get(key);
  if (!counts) {
    counts = new Map();
    for (const p of tileAssembly(system, tileType(system, typeId)).pieces) counts.set(p.code, (counts.get(p.code) ?? 0) + 1);
    piecesCache.set(key, counts);
  }
  return counts;
}

/** The pieces for a set of placed tiles, as individual pieces, and the packs to buy them in. */
export function billOfMaterials(system: TrackSystem, tiles: readonly { typeId: string }[], prefs: BomPrefs = {}): Bom {
  const laid = new Map<string, number>();
  for (const t of tiles) {
    for (const [code, n] of tilePieces(system, t.typeId)) laid.set(code, (laid.get(code) ?? 0) + n);
  }

  const totals = new Map<string, number>();
  for (const [code, n] of laid) {
    for (const p of expandPiece(system.recipes, code, prefs)) totals.set(p.code, (totals.get(p.code) ?? 0) + p.qty * n);
  }

  const all = [...totals].map(([code, qty]) => {
    const def = pieceIn(system.pieces, code);
    return { code, item: def.item, description: def.description, qty, group: GROUP_LABELS[def.group], includedWith: def.includedWith };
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

  const recipes = [...laid.keys()].map((code) => recipeFor(system.recipes, code)).filter((r): r is Recipe => !!r);
  const { packs, spares } = packsToBuy(system, totals);
  return { hexes: tiles.length, lines, included, recipes, vendor: system.vendor, packs, spares };
}

/** Parts beyond the track pieces that the parts list can include. */
export interface OtherParts {
  ramps?: RampParts;
  supports?: LevelSupports;
}

/**
 * Plain-text parts list for pasting into a message or shopping note, with the ramp parts and level supports when the
 * layout has them.
 */
export function bomText(bom: Bom, { ramps, supports }: OtherParts = {}): string {
  const section = (lines: string[]) => (lines.length ? ['', ...lines] : []);
  const rampSection = [...section(ramps ? rampPartsText(ramps) : []), ...section(supports ? levelSupportsText(supports) : [])];
  if (bom.lines.length === 0) return [`HEX TRAK layout: ${bom.hexes} hexes, no track.`, ...rampSection].join('\n');
  const width = Math.max(...bom.lines.map((l) => String(l.qty).length));
  const rows = bom.lines.map(
    (l) => `${String(l.qty).padStart(width)} × ${l.code.padEnd(10)} ${bom.vendor} ${l.item.padEnd(7)} ${l.description}`,
  );
  const included = bom.included.map((l) => `  ${l.qty} × ${l.code} (comes with ${l.includedWith})`);
  const packWidth = Math.max(...bom.packs.map((p) => String(p.packs).length));
  const packs = bom.packs.map(
    (p) => `${String(p.packs).padStart(packWidth)} × ${bom.vendor} ${p.item.padEnd(7)} ${p.name} (${contentsText(p.contents)})`,
  );
  return [
    `HEX TRAK layout: ${bom.hexes} ${bom.hexes === 1 ? 'hex' : 'hexes'}`,
    '',
    'Packs to buy:',
    ...packs,
    ...(bom.spares.length ? [`Spare pieces: ${sparesText(bom.spares)}`] : []),
    '',
    'Pieces used:',
    ...rows,
    ...(included.length ? ['', 'Included in the packs above, no need to buy:', ...included] : []),
    ...rampSection,
  ].join('\n');
}
