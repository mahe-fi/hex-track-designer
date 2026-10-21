import { recipeFor, type BomPrefs } from '../bom/recipes';
import { canonicalRotation, findTileType } from '../catalog/tiles';
import { isFree, type PlacedTile } from './layout';

/** Everything the user has made, and what gets saved: the name, the tiles and the parts-list build options. */
export interface LayoutDoc {
  /** The user's name for the layout; empty when it has none. */
  name: string;
  tiles: PlacedTile[];
  bomPrefs: BomPrefs;
}

export const emptyDoc: LayoutDoc = { name: '', tiles: [], bomPrefs: {} };

/** Longest layout name kept, in characters. Long enough for any title, short enough to fit a PDF heading. */
export const NAME_MAX = 60;

/** A layout name as stored: no spaces at either end, runs of white space as one space, at most NAME_MAX characters. */
export function cleanName(name: string): string {
  return name.replace(/\s+/g, ' ').trim().slice(0, NAME_MAX).trim();
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/**
 * Read a saved or imported document, keeping everything usable.
 * Returns the document and a description of each thing it dropped: unknown tile types, bad positions or
 * rotations, duplicate ids, a second tile on the same hex, and build options that no longer exist.
 * A missing name (files from before names existed) is an empty one.
 */
export function readDoc(data: unknown): { doc: LayoutDoc; dropped: string[] } {
  const dropped: string[] = [];
  if (!isRecord(data)) return { doc: emptyDoc, dropped: ['not a layout document'] };

  const doc: LayoutDoc = { name: typeof data.name === 'string' ? cleanName(data.name) : '', tiles: [], bomPrefs: {} };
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
