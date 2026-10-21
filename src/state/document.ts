import { recipeFor, type BomPrefs } from '../bom/recipes';
import { canonicalRotation, findTileType } from '../catalog/tiles';
import { isFree, type PlacedTile } from './layout';

/** Everything the user has made, and what gets saved: the tiles and the parts-list build options. */
export interface LayoutDoc {
  tiles: PlacedTile[];
  bomPrefs: BomPrefs;
}

export const emptyDoc: LayoutDoc = { tiles: [], bomPrefs: {} };

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/**
 * Read a saved or imported document, keeping everything usable.
 * Returns the document and a description of each thing it dropped: unknown tile types, bad positions or
 * rotations, duplicate ids, a second tile on the same hex, and build options that no longer exist.
 */
export function readDoc(data: unknown): { doc: LayoutDoc; dropped: string[] } {
  const dropped: string[] = [];
  if (!isRecord(data)) return { doc: emptyDoc, dropped: ['not a layout document'] };

  const doc: LayoutDoc = { tiles: [], bomPrefs: {} };
  const tiles = Array.isArray(data.tiles) ? data.tiles : [];
  if (!Array.isArray(data.tiles)) dropped.push('no tile list');
  tiles.forEach((t, i) => {
    const drop = (why: string) => dropped.push(`tile ${i + 1}: ${why}`);
    if (!isRecord(t)) return drop('not a tile');
    const { id, typeId, q, r, rotation } = t;
    const type = typeof typeId === 'string' ? findTileType(typeId) : undefined;
    if (typeof id !== 'string' || !id) return drop('missing id');
    if (!type) return drop(`unknown tile type "${String(typeId)}"`);
    if (!Number.isInteger(q) || !Number.isInteger(r)) return drop('bad position');
    if (!Number.isInteger(rotation) || (rotation as number) < 0 || (rotation as number) > 5) return drop('bad rotation');
    if (doc.tiles.some((other) => other.id === id)) return drop(`duplicate id "${id}"`);
    const hex = { q: q as number, r: r as number };
    if (!isFree(doc, hex)) return drop(`hex ${hex.q},${hex.r} already has a tile`);
    doc.tiles.push({ id, typeId: type.id, ...hex, rotation: canonicalRotation(type, rotation as number) });
  });

  if (isRecord(data.bomPrefs)) {
    for (const [code, optionId] of Object.entries(data.bomPrefs)) {
      if (recipeFor(code)?.options.some((o) => o.id === optionId)) doc.bomPrefs[code] = optionId as string;
      else dropped.push(`build option "${code}: ${String(optionId)}" no longer exists`);
    }
  }
  return { doc, dropped };
}
