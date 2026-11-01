import { pieceRoutes } from '../geometry/track';
import { tileAssembly, type TileType } from './tiles';
import type { TileFeature, TrackSystem } from '../systems/types';

// The palette for large catalogs (milestone Z.6 of docs/rokuhan-z-scale.md): tabs worked out from each tile's tracks,
// the same for every track system, one entry per left/right pair, simplest first, and filters for the number of tracks
// and for flex track.

/** A palette tab: a tile's strongest feature, or scenery for a tile with no track. */
export type PaletteTabId = TileFeature | 'scenery';

/** The tabs in tab order. */
export const PALETTE_TABS: readonly { id: PaletteTabId; label: string }[] = [
  { id: 'straight', label: 'Straight' },
  { id: 'curve', label: 'Curve' },
  { id: 'lane-change', label: 'Lane change' },
  { id: 'turnout', label: 'Turnout' },
  { id: 'crossing', label: 'Crossing' },
  { id: 'scenery', label: 'Scenery' },
];

/** Weakest first: a tile goes under the strongest feature of its tracks. */
const STRENGTH: readonly TileFeature[] = ['straight', 'curve', 'lane-change', 'turnout', 'crossing'];

/** Which tiles to show by their number of tracks: all, or 1, 2, or 3 and more. */
export type TrackFilter = 'all' | 1 | 2 | 3;

export const TRACK_FILTERS: readonly TrackFilter[] = ['all', 1, 2, 3];

export interface PaletteOptions {
  tracks: TrackFilter;
  /** Show tiles that use flex track. */
  flex: boolean;
  /** If given, show only these tile ids ("fits here"): a left/right pair shows when either hand is listed. */
  only?: ReadonlySet<string>;
}

/** A run of tiles in a tab under one section heading (none for the tiles without a section, which come first). */
export interface PaletteGroup {
  section?: string;
  tiles: TileType[];
}

export interface PaletteTab {
  id: PaletteTabId;
  label: string;
  groups: PaletteGroup[];
  /** Tiles in all its groups. */
  count: number;
}

/** What the palette needs to know about a tile, worked out once from its tracks. */
interface TileFacts {
  tab: PaletteTabId;
  section?: string;
  tracks: number;
  pieces: number;
  /** Tightest curve in mm; Infinity for straight track only. */
  minRadius: number;
  flex: boolean;
}

const factsCache = new WeakMap<TileType, TileFacts>();

function facts(system: TrackSystem, t: TileType): TileFacts {
  let f = factsCache.get(t);
  if (f) return f;
  const features = t.primitives.map(({ prim }) => system.primitives.features[prim.kind]);
  const strongest = Math.max(-1, ...features.map((x) => STRENGTH.indexOf(x.feature)));
  const asm = tileAssembly(system, t);
  const radii = asm.pieces.flatMap((p) => pieceRoutes(p).flat().flatMap((s) => (s.kind === 'arc' ? [s.radius] : [])));
  f = {
    tab: strongest < 0 ? 'scenery' : STRENGTH[strongest],
    section: features.find((x) => STRENGTH.indexOf(x.feature) === strongest)?.section,
    tracks: features.reduce((n, x) => n + (x.tracks ?? 1), 0),
    pieces: asm.pieces.length,
    minRadius: Math.min(Infinity, ...radii),
    flex: asm.pieces.some((p) => p.guide !== undefined),
  };
  factsCache.set(t, f);
  return f;
}

/** The tab a tile goes under: its strongest kind of track (crossing > turnout > lane change > curve > straight). */
export function tileTab(system: TrackSystem, t: TileType): PaletteTabId {
  return facts(system, t).tab;
}

/**
 * How many tracks a tile has: one per primitive, or more for those that carry several side by side (a crossover).
 * A turnout counts as one track that divides.
 */
export function trackCount(system: TrackSystem, t: TileType): number {
  return facts(system, t).tracks;
}

/** Whether any of a tile's track is flex track on a printed guide. */
export function usesFlex(system: TrackSystem, t: TileType): boolean {
  return facts(system, t).flex;
}

/** Simplest first: fewer pieces, then a wider tightest curve (straight track first). Ties keep their order. */
export function simplestFirst(system: TrackSystem, a: TileType, b: TileType): number {
  const fa = facts(system, a);
  const fb = facts(system, b);
  if (fa.pieces !== fb.pieces) return fa.pieces - fb.pieces;
  return fa.minRadius === fb.minRadius ? 0 : fb.minRadius > fa.minRadius ? 1 : -1;
}

/** Whether a tile passes the track filter; scenery tiles always do. */
function passesTracks(tracks: number, filter: TrackFilter): boolean {
  if (filter === 'all' || tracks === 0) return true;
  return filter === 3 ? tracks >= 3 : tracks === filter;
}

/**
 * The palette: tabs in PALETTE_TABS order, each with its tiles in groups by section, and empty tabs left out. A
 * left/right pair shows once, as the catalog's original (its mirror image is a press of F away). Within a group the
 * simplest come first: fewest pieces, then the widest tightest curve, then catalog order. With `only`, the tiles not
 * listed are hidden too, scenery included.
 */
export function paletteTabs(system: TrackSystem, options: PaletteOptions): PaletteTab[] {
  const sectionOrder = system.primitives.sections ?? [];
  const shown = system.tiles
    .map((tile, index) => ({ tile, index, f: facts(system, tile) }))
    .filter(({ tile, f }) => !tile.mirrored && passesTracks(f.tracks, options.tracks) && (options.flex || !f.flex))
    .filter(({ tile }) => !options.only || options.only.has(tile.id) || (tile.companionId !== undefined && options.only.has(tile.companionId)));
  return PALETTE_TABS.map(({ id, label }) => {
    const inTab = shown
      .filter(({ f }) => f.tab === id)
      .sort((a, b) => simplestFirst(system, a.tile, b.tile) || a.index - b.index);
    // No section first, then the system's order; any section it doesn't list comes last.
    const rank = (s: string | undefined) => (s === undefined ? -1 : sectionOrder.includes(s) ? sectionOrder.indexOf(s) : sectionOrder.length);
    const sections = [...new Set(inTab.map(({ f }) => f.section))].sort((x, y) => rank(x) - rank(y));
    const groups = sections.map((section) => ({ section, tiles: inTab.filter(({ f }) => f.section === section).map(({ tile }) => tile) }));
    return { id, label, groups, count: inTab.length };
  }).filter((tab) => tab.count > 0);
}
