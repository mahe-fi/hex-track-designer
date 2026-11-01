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

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/**
 * Read a saved or imported document, keeping everything usable.
 * Returns the document and a description of each thing it dropped: unknown tile types, bad positions, rotations or
 * levels, duplicate ids, malformed ramps or ramps sharing tiles, build options that no longer exist, and an unusable
 * grade limit, and ramps none of whose tiles are in the layout. Tiles on the same hex are kept, in file order (see
 * overlappingIds), and so are ramps with some tiles missing or that no longer form a ramp: they show as broken. A missing name (files from before names existed) is an empty
 * one, a missing level (files from before levels) is level 0, and missing ramps or grade limit are none and the default.
 * The track system comes from `system`; files from before systems are KATO N (LEGACY_SYSTEM_ID). An unknown system
 * leaves nothing usable, so the result is an empty KATO N layout (parseDocText refuses such files first).
 */
export function readDoc(data: unknown): { doc: LayoutDoc; dropped: string[] } {
  const dropped: string[] = [];
  const legacy = systemOf({ systemId: LEGACY_SYSTEM_ID });
  if (!isRecord(data)) return { doc: emptyDoc(legacy), dropped: ['not a layout document'] };
  const systemId = typeof data.system === 'string' ? data.system : LEGACY_SYSTEM_ID;
  const system = findTrackSystem(systemId);
  if (!system) return { doc: emptyDoc(legacy), dropped: [`unknown track system "${systemId}"`] };

  const doc: LayoutDoc = { ...emptyDoc(system), name: typeof data.name === 'string' ? cleanName(data.name) : '', tiles: [], ramps: [], bomPrefs: {} };
  const tiles = Array.isArray(data.tiles) ? data.tiles : [];
  if (!Array.isArray(data.tiles)) dropped.push('no tile list');
  tiles.forEach((t, i) => {
    const drop = (why: string) => dropped.push(`tile ${i + 1}: ${why}`);
    if (!isRecord(t)) return drop('not a tile');
    const { id, typeId, q, r, rotation } = t;
    const level = t.level ?? 0;
    const type = typeof typeId === 'string' ? findTileType(system, typeId) : undefined;
    if (typeof id !== 'string' || !id) return drop('missing id');
    if (!type) return drop(`unknown tile type "${String(typeId)}"`);
    if (!Number.isInteger(q) || !Number.isInteger(r)) return drop('bad position');
    if (!Number.isInteger(rotation) || (rotation as number) < 0 || (rotation as number) > 5) return drop('bad rotation');
    if (!LEVELS.includes(level as never)) return drop('bad level');
    if (doc.tiles.some((other) => other.id === id)) return drop(`duplicate id "${id}"`);
    doc.tiles.push({
      id,
      typeId: type.id,
      q: q as number,
      r: r as number,
      rotation: canonicalRotation(system, type, rotation as number),
      level: level as number,
    });
  });

  const ramps = Array.isArray(data.ramps) ? data.ramps : [];
  ramps.forEach((r, i) => {
    const drop = (why: string) => dropped.push(`ramp ${i + 1}: ${why}`);
    if (!isRecord(r) || typeof r.id !== 'string' || !r.id) return drop('missing id');
    const { id, tileIds } = r;
    if (!Array.isArray(tileIds) || tileIds.length === 0 || !tileIds.every((t) => typeof t === 'string')) return drop('bad tile list');
    if (doc.ramps.some((other) => other.id === id)) return drop(`duplicate id "${id}"`);
    if (doc.ramps.some((other) => other.tileIds.some((t) => tileIds.includes(t)))) return drop('shares tiles with another ramp');
    if (!tileIds.some((t) => doc.tiles.some((tile) => tile.id === t))) return drop('none of its tiles are in the layout');
    doc.ramps.push({ id, tileIds: [...tileIds] });
  });

  if ('gradeLimit' in data) {
    const limit = data.gradeLimit;
    if (typeof limit === 'number' && limit > 0 && limit <= MAX_GRADE_LIMIT) doc.gradeLimit = limit;
    else dropped.push(`grade limit "${String(limit)}" isn't a usable percentage; using ${system.sizes.defaultGradeLimit}%`);
  }

  // Palette filters (added in Z.6; earlier files show every tile). Not worth a note when unusable: they only filter.
  if (TRACK_FILTERS.includes(data.trackFilter as TrackFilter)) doc.trackFilter = data.trackFilter as TrackFilter;
  if (typeof data.flexTrack === 'boolean') doc.flexTrack = data.flexTrack;

  if (isRecord(data.bomPrefs)) {
    for (const [code, optionId] of Object.entries(data.bomPrefs)) {
      if (recipeFor(system.recipes, code)?.options.some((o) => o.id === optionId)) doc.bomPrefs[code] = optionId as string;
      else dropped.push(`build option "${code}: ${String(optionId)}" no longer exists`);
    }
  }
  return { doc, dropped };
}
