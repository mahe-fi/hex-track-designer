import type { LayoutDoc } from './document';

// The layout file format, with no browser dependencies, so command-line scripts (scripts/ramp-parts.ts) can read
// exported layouts too. Saving, autosave and import in the app are in persistence.ts.

/** What a layout file says it is. Files from other apps, or from newer versions of this one, are refused. */
export const FILE_FORMAT = 'hex-trak-layout';
/** Version 2 added tile levels, ramps and the grade limit; version 1 files load with every tile on level 0. */
export const FILE_VERSION = 2;

/** The layout as file text: pretty-printed JSON with a format name and version. */
export function serializeDoc(doc: LayoutDoc): string {
  const { name, tiles, ramps, bomPrefs, gradeLimit } = doc;
  return JSON.stringify({ format: FILE_FORMAT, version: FILE_VERSION, name, tiles, ramps, bomPrefs, gradeLimit }, null, 2);
}

/**
 * Read layout file text. Returns the parsed data for the editor's loadDoc (which keeps what's usable),
 * or an error when the text isn't a HEX TRAK layout this version can read.
 */
export function parseDocText(text: string): { data: unknown } | { error: string } {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { error: "This file isn't a layout file (it isn't valid JSON)." };
  }
  const meta = (typeof data === 'object' && data !== null ? data : {}) as { format?: unknown; version?: unknown };
  if (meta.format !== FILE_FORMAT) return { error: "This file isn't a HEX TRAK layout." };
  if (typeof meta.version !== 'number' || meta.version > FILE_VERSION) {
    return { error: 'This layout was saved by a newer version of the planner.' };
  }
  return { data };
}
