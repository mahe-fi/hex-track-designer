import { recipeFor, type BomPrefs } from '../bom/recipes';
import { TRACK_FILTERS, type TrackFilter } from '../catalog/palette';
import { canonicalRotation, findTileType } from '../catalog/tiles';
import { LEVELS, type PlacedTile } from './layout';
import type { Ramp } from './ramps';
import { findTrackSystem } from '../systems';
import type { TrackSystem } from '../systems/types';

/**
 * Everything the user has made, and what gets saved: the track system, the name, the tiles, the ramps, the parts-list
 * build options, the ramp grade limit and the palette's filters.
 */
export interface LayoutDoc {
  /** The id of the track system the layout is built from (see systemOf). */
  systemId: string;
  /** The user's name for the layout; empty when it has none. */
  name: string;
  tiles: PlacedTile[];
  /** Ramps between levels, in the order they were made (see ramps.ts). */
  ramps: Ramp[];
  bomPrefs: BomPrefs;
  /** Steepest effective ramp grade before a tile is marked steep, in percent. */
  gradeLimit: number;
  /** The palette shows tiles with this many tracks (3: three or more). */
  trackFilter: TrackFilter;
  /** The palette shows tiles that use flex track. Tiles already placed stay, whatever this says. */
  flexTrack: boolean;
}

/** A new, empty layout for a track system: no name, no tiles, the system's default grade limit, every tile shown. */
export function emptyDoc(system: TrackSystem): LayoutDoc {
  return {
    systemId: system.id,
    name: '',
    tiles: [],
    ramps: [],
    bomPrefs: {},
    gradeLimit: system.sizes.defaultGradeLimit,
    trackFilter: 'all',
    flexTrack: true,
  };
}

/** Layouts saved before track systems existed (file versions 1 and 2) are HEX TRAK layouts, in KATO N. */
export const LEGACY_SYSTEM_ID = 'kato-n';

/** The track system a layout is built from. Throws for an unknown id, which readDoc never lets into a layout. */
export function systemOf(doc: Pick<LayoutDoc, 'systemId'>): TrackSystem {
  const system = findTrackSystem(doc.systemId);
  if (!system) throw new Error(`Unknown track system ${doc.systemId}`);
  return system;
}

/** Largest grade limit accepted, in percent: well beyond anything a train climbs. */
export const MAX_GRADE_LIMIT = 20;

/** Longest layout name kept, in characters. Long enough for any title, short enough to fit a PDF heading. */
export const NAME_MAX = 60;

/** A layout name as stored: no spaces at either end, runs of white space as one space, at most NAME_MAX characters. */
export function cleanName(name: string): string {
  return name.replace(/\s+/g, ' ').trim().slice(0, NAME_MAX).trim();
}

/** Most tiles read from a file; more are dropped. Far beyond any real layout (a 5,000-tile HEX TRAK layout covers about 300 m²). */
export const MAX_TILES = 5000;

/** Largest hex coordinate read from a file, either way from the origin: far beyond any real layout, small enough for exact maths. */
export const MAX_COORD = 1000;

/** Longest tile or ramp id read from a file, in characters. The app's own ids are about 14. */
export const MAX_ID_LENGTH = 100;

/** Most notes listed about dropped parts; the rest are counted in one last note. */
export const MAX_NOTES = 20;

/** Longest value quoted in a note, in characters. */
const QUOTE_MAX = 40;

/** A value from a file, quoted for a note: as text, cut short if long, so a hostile file can't flood the notice. */
export function quote(v: unknown): string {
  const text = String(v);
  return `"${text.length > QUOTE_MAX ? `${text.slice(0, QUOTE_MAX)}…` : text}"`;
}

const isCoord = (v: unknown): v is number => Number.isInteger(v) && Math.abs(v as number) <= MAX_COORD;

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/**
 * Read a saved or imported document, keeping everything usable. The data may come from any file, so nothing in it is
 * trusted: every field is checked, sizes are capped (MAX_TILES, MAX_COORD, MAX_ID_LENGTH) and the work grows in step
 * with the file's size.
 * Returns the document and a description of each thing it dropped: unknown tile types, bad positions, rotations or
 * levels, duplicate ids, malformed ramps or ramps sharing tiles, build options that no longer exist, and an unusable
 * grade limit, and ramps none of whose tiles are in the layout. Tiles on the same hex are kept, in file order (see
 * overlappingIds), and so are ramps with some tiles missing or that no longer form a ramp: they show as broken. A missing name (files from before names existed) is an empty
 * one, a missing level (files from before levels) is level 0, and missing ramps or grade limit are none and the default.
 * The track system comes from `system`; files from before systems are KATO N (LEGACY_SYSTEM_ID). An unknown system
 * leaves nothing usable, so the result is an empty KATO N layout (parseDocText refuses such files first).
 * At most MAX_NOTES notes are listed; one last note counts the rest.
 */
export function readDoc(data: unknown): { doc: LayoutDoc; dropped: string[] } {
  const dropped: string[] = [];
  const legacy = systemOf({ systemId: LEGACY_SYSTEM_ID });
  if (!isRecord(data)) return { doc: emptyDoc(legacy), dropped: ['not a layout document'] };
  const systemId = typeof data.system === 'string' ? data.system : LEGACY_SYSTEM_ID;
  const system = findTrackSystem(systemId);
  if (!system) return { doc: emptyDoc(legacy), dropped: [`unknown track system ${quote(systemId)}`] };

  const doc: LayoutDoc = { ...emptyDoc(system), name: typeof data.name === 'string' ? cleanName(data.name) : '', tiles: [], ramps: [], bomPrefs: {} };
  const tiles = Array.isArray(data.tiles) ? data.tiles : [];
  if (!Array.isArray(data.tiles)) dropped.push('no tile list');
  if (tiles.length > MAX_TILES) dropped.push(`tiles ${MAX_TILES + 1} to ${tiles.length}: more than ${MAX_TILES} tiles`);
  const tileIds = new Set<string>();
  tiles.slice(0, MAX_TILES).forEach((t, i) => {
    const drop = (why: string) => dropped.push(`tile ${i + 1}: ${why}`);
    if (!isRecord(t)) return drop('not a tile');
    const { id, typeId, q, r, rotation } = t;
    const level = t.level ?? 0;
    const type = typeof typeId === 'string' ? findTileType(system, typeId) : undefined;
    if (typeof id !== 'string' || !id) return drop('missing id');
    if (id.length > MAX_ID_LENGTH) return drop('id too long');
    if (!type) return drop(`unknown tile type ${quote(typeId)}`);
    if (!isCoord(q) || !isCoord(r)) return drop('bad position');
    if (!Number.isInteger(rotation) || (rotation as number) < 0 || (rotation as number) > 5) return drop('bad rotation');
    if (!LEVELS.includes(level as never)) return drop('bad level');
    if (tileIds.has(id)) return drop(`duplicate id ${quote(id)}`);
    tileIds.add(id);
    doc.tiles.push({
      id,
      typeId: type.id,
      q: q as number,
      r: r as number,
      rotation: canonicalRotation(system, type, rotation as number),
      level: level as number,
    });
  });

  // Every ramp needs a tile of its own or shares one, and no ramp is longer than the layout, so MAX_TILES caps both.
  const ramps = Array.isArray(data.ramps) ? data.ramps : [];
  if (ramps.length > MAX_TILES) dropped.push(`ramps ${MAX_TILES + 1} to ${ramps.length}: more than ${MAX_TILES} ramps`);
  const rampIds = new Set<string>();
  ramps.slice(0, MAX_TILES).forEach((r, i) => {
    const drop = (why: string) => dropped.push(`ramp ${i + 1}: ${why}`);
    if (!isRecord(r) || typeof r.id !== 'string' || !r.id) return drop('missing id');
    const { id, tileIds: ids } = r;
    if (id.length > MAX_ID_LENGTH) return drop('id too long');
    if (!Array.isArray(ids) || ids.length === 0 || ids.length > MAX_TILES || !ids.every((t) => typeof t === 'string')) return drop('bad tile list');
    if (rampIds.has(id)) return drop(`duplicate id ${quote(id)}`);
    if (!ids.some((t) => tileIds.has(t))) return drop('none of its tiles are in the layout');
    rampIds.add(id);
    doc.ramps.push({ id, tileIds: [...ids] });
  });

  if ('gradeLimit' in data) {
    const limit = data.gradeLimit;
    if (typeof limit === 'number' && limit > 0 && limit <= MAX_GRADE_LIMIT) doc.gradeLimit = limit;
    else dropped.push(`grade limit ${quote(limit)} isn't a usable percentage; using ${system.sizes.defaultGradeLimit}%`);
  }

  // Palette filters (added in Z.6; earlier files show every tile). Not worth a note when unusable: they only filter.
  if (TRACK_FILTERS.includes(data.trackFilter as TrackFilter)) doc.trackFilter = data.trackFilter as TrackFilter;
  if (typeof data.flexTrack === 'boolean') doc.flexTrack = data.flexTrack;

  if (isRecord(data.bomPrefs)) {
    for (const [code, optionId] of Object.entries(data.bomPrefs)) {
      if (recipeFor(system.recipes, code)?.options.some((o) => o.id === optionId)) doc.bomPrefs[code] = optionId as string;
      else dropped.push(`build option ${quote(`${code}: ${String(optionId)}`)} no longer exists`);
    }
  }
  if (dropped.length > MAX_NOTES) dropped.splice(MAX_NOTES - 1, Infinity, `and ${dropped.length - MAX_NOTES + 1} more`);
  return { doc, dropped };
}
