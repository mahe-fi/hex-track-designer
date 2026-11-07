import { quote, type LayoutDoc } from './document';
import { findSystem } from '../systems';
import type { EditorState, Notice } from './editorStore';
import { conflictIds } from './ramps';

/**
 * What a layout file says it is. Files from other apps, or from newer versions of this one, are refused. It keeps the app's
 * former name, as the autosave key does, so earlier files and saved layouts still open.
 */
export const FILE_FORMAT = 'hex-trak-layout';
/**
 * Version 3 added the layout system; versions 1 and 2 are Hex TRAK layouts. The palette filters (trackFilter, flexTrack)
 * came later in version 3; files without them show every tile. Version 2 added tile levels, ramps and the
 * grade limit; version 1 files load with every tile on level 0.
 */
export const FILE_VERSION = 3;
/**
 * Longest layout file read, in characters (about bytes). A layout of MAX_TILES tiles is under 1 MB; anything much bigger
 * isn't a layout, and parsing it would only stall the page.
 */
export const MAX_FILE_LENGTH = 5_000_000;

/** Where autosave keeps the current layout in the browser (the former name, as FILE_FORMAT). */
export const STORAGE_KEY = 'hex-trak-designer/layout';

/** The parts of the Web Storage API persistence uses; tests pass an in-memory version. */
export type KeyValueStore = Pick<Storage, 'getItem' | 'setItem'>;

/** The editor actions persistence uses. */
type Editor = Pick<EditorState, 'doc' | 'loadDoc' | 'showNotice'>;

/** The layout as file text: pretty-printed JSON with a format name and version. */
export function serializeDoc(doc: LayoutDoc): string {
  const { systemId, name, tiles, ramps, bomPrefs, gradeLimit, trackFilter, flexTrack } = doc;
  return JSON.stringify(
    { format: FILE_FORMAT, version: FILE_VERSION, system: systemId, name, tiles, ramps, bomPrefs, gradeLimit, trackFilter, flexTrack },
    null,
    2,
  );
}

const tooLarge = `This file is too large to be a layout (over ${MAX_FILE_LENGTH / 1_000_000} MB).`;

/** The error for a file too large to be a layout, or null. Checked before reading a chosen file, so a huge one is never read. */
export function fileSizeError(bytes: number): string | null {
  return bytes > MAX_FILE_LENGTH ? tooLarge : null;
}

/**
 * Read layout file text. Returns the parsed data for the editor's loadDoc (which keeps what's usable),
 * or an error when the text isn't a Hex TRAK layout this version can read, or is too long to be one (MAX_FILE_LENGTH).
 */
export function parseDocText(text: string): { data: unknown } | { error: string } {
  if (text.length > MAX_FILE_LENGTH) return { error: tooLarge };
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { error: "This file isn't a layout file (it isn't valid JSON)." };
  }
  const meta = (typeof data === 'object' && data !== null ? data : {}) as { format?: unknown; version?: unknown; system?: unknown };
  if (meta.format !== FILE_FORMAT) return { error: "This file isn't a Hex TRAK layout." };
  if (typeof meta.version !== 'number' || meta.version > FILE_VERSION) {
    return { error: 'This layout was saved by a newer version of the planner.' };
  }
  if (meta.system !== undefined && (typeof meta.system !== 'string' || !findSystem(meta.system))) {
    return { error: `This layout is for a system this version doesn't know (${quote(meta.system)}).` };
  }
  return { data };
}

/**
 * The warning to show after saving a layout as a file or PDF while some tiles are drawn red (lying on top of others, or
 * above or below a ramp; see conflictIds), or null when none are. The file is saved anyway: overlaps are work in
 * progress, not damage.
 */
export function overlapWarning(doc: LayoutDoc, saved: 'file' | 'pdf'): Notice | null {
  const count = conflictIds(doc).size;
  if (count === 0) return null;
  const tiles = count === 1 ? '1 tile lies' : `${count} tiles lie`;
  return {
    title: saved === 'file' ? 'Saved with overlapping tiles' : 'PDF made with overlapping tiles',
    lines: [
      `${tiles} on top of other tiles, or above or below a ramp (drawn red).`,
      saved === 'file'
        ? 'They are saved as they are. Move them to free hexes to finish the layout.'
        : 'The drawing shows them on top, and the parts list counts them. Move them to free hexes to finish the layout.',
    ],
  };
}

/** The local calendar date as YYYY-MM-DD. */
export function localDate(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** The default file name stem, for layouts without a name. */
const DEFAULT_STEM = 'hex-track-layout';

/**
 * File name for an exported layout or PDF, dated with the local date. Named layouts use their name, lower-cased with
 * anything but letters and digits turned into dashes ("Kitchen Loop" → kitchen-loop-2026-10-21.json); others are
 * called hex-track-layout-2026-10-21.json.
 */
export function layoutFileName(date: Date, extension: 'json' | 'pdf' = 'json', name = ''): string {
  const stem = name
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '');
  return `${stem || DEFAULT_STEM}-${localDate(date)}.${extension}`;
}

/** The browser's localStorage, or null where it's unavailable (blocked by the user, some private modes, tests). */
export function browserStorage(): KeyValueStore | null {
  try {
    const storage = window.localStorage;
    storage.getItem(STORAGE_KEY);
    return storage;
  } catch {
    return null;
  }
}

/** Save the layout; returns false if the storage refused (e.g. it's full). */
export function saveDoc(storage: KeyValueStore, doc: LayoutDoc): boolean {
  try {
    storage.setItem(STORAGE_KEY, serializeDoc(doc));
    return true;
  } catch {
    return false;
  }
}

/**
 * Load the autosaved layout into the editor, if there is one.
 * Problems are reported as a notice: an unreadable save, or parts of it that had to be dropped.
 */
export function restoreSaved(storage: KeyValueStore, editor: Editor): void {
  let text: string | null;
  try {
    text = storage.getItem(STORAGE_KEY);
  } catch {
    return;
  }
  if (text === null) return;
  const parsed = parseDocText(text);
  if ('error' in parsed) {
    editor.showNotice({ title: "The saved layout couldn't be loaded", lines: [parsed.error] });
    return;
  }
  const dropped = editor.loadDoc(parsed.data);
  if (dropped.length) editor.showNotice({ title: 'Parts of the saved layout were dropped', lines: dropped });
}

/** Something whose state can be watched, like the editor store. */
interface Watchable {
  getState(): Editor;
  subscribe(listener: (state: Editor, previous: Editor) => void): () => void;
}

/**
 * Save the layout to storage whenever it changes. Warns once, as a notice, if saving fails.
 * Returns a function that stops autosaving.
 */
export function startAutosave(editor: Watchable, storage: KeyValueStore): () => void {
  let warned = false;
  return editor.subscribe((state, previous) => {
    if (state.doc === previous.doc || saveDoc(storage, state.doc) || warned) return;
    warned = true;
    state.showNotice({
      title: "Autosave isn't working",
      lines: ["The browser refused to store the layout. Use Export to keep a copy of your work."],
    });
  });
}

/**
 * Replace the layout with an imported file. `confirmReplace` is asked first, but only when the current layout
 * has tiles. Problems are reported as a notice. Returns whether the layout was replaced.
 */
export function importLayout(text: string, editor: Editor, confirmReplace: () => boolean): boolean {
  const parsed = parseDocText(text);
  if ('error' in parsed) {
    editor.showNotice({ title: "This file couldn't be imported", lines: [parsed.error] });
    return false;
  }
  if (editor.doc.tiles.length > 0 && !confirmReplace()) return false;
  const dropped = editor.loadDoc(parsed.data);
  if (dropped.length) editor.showNotice({ title: 'Imported, but some parts were dropped', lines: dropped });
  return true;
}
