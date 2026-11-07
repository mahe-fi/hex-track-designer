import { pieceIn, type PieceDef } from '../catalog/pieces';
import { tightestCurve, tightestCurveText, type TightestCurve } from '../catalog/radius';
import { tileAssembly, tileType } from '../catalog/tiles';
import { jointsText, type TileJoints } from './joints';
import { levelSupportsText, type LevelSupports } from './levelSupports';
import { moduleText, type ModuleCount } from './modules';
import { contentsText, packsToBuy, sparesText, type PackLine, type Spare } from './packs';
import { rampPartsText, type RampParts } from './rampParts';
import { expandPiece, recipeFor, type BomPrefs, type Recipe } from './recipes';
import type { LayoutSystem } from '../systems/types';

export type BomGroup = 'Straight track' | 'Curved track' | 'Turnouts';

export interface BomLine {
  code: string;
  item: string;
  description: string;
  qty: number;
  group: BomGroup;
}

/**
 * A printed guide the layout's flex track is bent on, by shape. It is a tool: the bent track is pinned to the tile and
 * the guide comes off, so one of each shape is enough. `qty` is how many flex tracks are bent on it.
 */
export interface GuideLine {
  /** The guide's shape, e.g. "R190.5 60°". */
  name: string;
  qty: number;
}

export interface Bom {
  /** The layout's hex system, e.g. "Hex TRAK". */
  hexSystem: string;
  hexes: number;
  lines: BomLine[];
  /** The printed guides the layout's flex track is bent on, by name. */
  guides: GuideLine[];
  /** Pieces that come inside another product's pack (e.g. the #4 turnout's S60), so they aren't bought separately. */
  included: (BomLine & { includedWith: string })[];
  /** Recipes that apply to pieces in this layout, in recipe order. */
  recipes: Recipe[];
  /** The maker of the pieces, shown before their catalog numbers (the layout system's vendor). */
  vendor: string;
  /** The packs to buy for all those pieces (included ones too), and the pieces they leave over (see packsToBuy). */
  packs: PackLine[];
  spares: Spare[];
  /** The tightest curve the layout's trains run through (docs/design.md §1), or null with no curves. */
  tightest: TightestCurve | null;
}

/** Parts list heading for each piece group, in display order. */
const GROUP_LABELS: Record<PieceDef['group'], BomGroup> = {
  straight: 'Straight track',
  curve: 'Curved track',
  turnout: 'Turnouts',
};
const GROUP_ORDER: BomGroup[] = Object.values(GROUP_LABELS);

const piecesCache = new Map<string, { pieces: Map<string, number>; guides: Map<string, number> }>();

const add = (counts: Map<string, number>, key: string, n: number) => counts.set(key, (counts.get(key) ?? 0) + n);

/** Pieces one tile of this type lays, by code, and the printed guides its flex track needs (independent of rotation). */
function tilePieces(system: LayoutSystem, typeId: string): { pieces: Map<string, number>; guides: Map<string, number> } {
  const key = `${system.id}:${typeId}`;
  let counts = piecesCache.get(key);
  if (!counts) {
    counts = { pieces: new Map(), guides: new Map() };
    for (const p of tileAssembly(system, tileType(system, typeId)).pieces) {
      add(counts.pieces, p.code, 1);
      if (p.guide) add(counts.guides, p.guide, 1);
    }
    piecesCache.set(key, counts);
  }
  return counts;
}

/** The pieces for a set of placed tiles, as individual pieces, and the packs to buy them in. */
export function billOfMaterials(system: LayoutSystem, tiles: readonly { typeId: string }[], prefs: BomPrefs = {}): Bom {
  const laid = new Map<string, number>();
  const guideCounts = new Map<string, number>();
  for (const t of tiles) {
    const { pieces, guides } = tilePieces(system, t.typeId);
    for (const [code, n] of pieces) add(laid, code, n);
    for (const [name, n] of guides) add(guideCounts, name, n);
  }
  const guides = [...guideCounts].map(([name, qty]) => ({ name, qty })).sort((a, b) => a.name.localeCompare(b.name));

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
  const tightest = tightestCurve(system, tiles);
  return { hexSystem: system.hex.name, hexes: tiles.length, lines, guides, included, recipes, vendor: system.vendor, packs, spares, tightest };
}

/** Parts beyond the track pieces that the parts list can include. */
export interface OtherParts {
  ramps?: RampParts;
  supports?: LevelSupports;
  joints?: TileJoints;
  modules?: ModuleCount | null;
  /** Joints to check, as lines of text (state/jointFit.ts jointLines); empty or absent when there are none. */
  jointsOff?: readonly string[];
}

/**
 * The printed guides as text, one of each with the flex tracks bent on it, e.g. "R165.5 60° (1 flex track), R190.5 60°
 * (2 flex tracks)"; empty when there are none.
 */
export function guidesText(guides: readonly GuideLine[]): string {
  return guides.map((g) => `${g.name} (${g.qty} flex ${g.qty === 1 ? 'track' : 'tracks'})`).join(', ');
}

/**
 * Plain-text parts list for pasting into a message or shopping note, with the printed bending guides, the tightest
 * curve, joints to check, tile joints, ramp parts, level supports and the ready-made modules to use instead when the
 * layout has them.
 */
export function bomText(bom: Bom, { ramps, supports, joints, modules, jointsOff = [] }: OtherParts = {}): string {
  const section = (lines: string[]) => (lines.length ? ['', ...lines] : []);
  const otherSections = [
    ...section(jointsOff.length ? ['Joints to check:', ...jointsOff] : []),
    ...section(joints ? jointsText(joints) : []),
    ...section(ramps ? rampPartsText(ramps) : []),
    ...section(supports ? levelSupportsText(supports) : []),
    ...section(moduleText(modules ?? null)),
  ];
  if (bom.lines.length === 0) return [`${bom.hexSystem} layout: ${bom.hexes} hexes, no track.`, ...otherSections].join('\n');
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
    `${bom.hexSystem} layout: ${bom.hexes} ${bom.hexes === 1 ? 'hex' : 'hexes'}`,
    '',
    'Packs to buy:',
    ...packs,
    ...(bom.spares.length ? [`Spare pieces: ${sparesText(bom.spares)}`] : []),
    '',
    'Pieces used:',
    ...rows,
    ...(included.length ? ['', 'Included in the packs above, no need to buy:', ...included] : []),
    ...(bom.guides.length ? ['', `Printed bending guides, one of each: ${guidesText(bom.guides)}`] : []),
    ...(bom.tightest ? ['', tightestCurveText(bom.tightest)] : []),
    ...otherSections,
  ].join('\n');
}
