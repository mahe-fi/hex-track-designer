import type { Recipe } from '../bom/recipes';
import type { PackTable } from '../catalog/packs';
import type { PieceTable } from '../catalog/pieces';
import type { TileType } from '../catalog/tiles';
import type { Grid } from '../geometry/grid';
import type { Primitive } from '../geometry/primitives';
import type { Assembly } from '../geometry/track';
import type { SpacerShape } from '../state/ramps';

/** The palette tabs, worked out from a tile's tracks (see catalog/palette.ts), weakest first. */
export type TileFeature = 'straight' | 'curve' | 'lane-change' | 'turnout' | 'crossing';

/** What one kind of primitive is, for sorting tiles into the palette. */
export interface PrimitiveFeature {
  /** The tab a tile with this primitive goes under, unless it has a stronger one. */
  feature: TileFeature;
  /** A section of that tab, e.g. KATO's "#4" turnouts; tiles without one come first. */
  section?: string;
  /** How many tracks it carries side by side (a crossover joins two); 1 if not given. */
  tracks?: number;
}

/** The kinds of trackwork a system's tiles are made of, and how its pieces build each one. */
export interface PrimitiveSet {
  /** Every kind a tile may use. */
  kinds: readonly string[];
  /** The kinds that are one plain track from edge to edge; the others have junctions (turnouts, crossovers, wyes). */
  plainTrack: readonly string[];
  /** What each kind is, for the palette. */
  features: Readonly<Record<string, PrimitiveFeature>>;
  /** The order of the palette's sections, for kinds that have one. */
  sections?: readonly string[];
  /** The ramp spacer shape for each plain-track kind (junctions never go on a ramp). */
  spacerShapes: Readonly<Record<string, SpacerShape>>;
  /** The track laid for a primitive, from the west edge, in the tile's own frame. */
  assembly(p: Primitive): Assembly;
}

/** Physical sizes of a system's tiles and layouts, in mm (grades in percent). */
export interface Sizes {
  /** Height between levels, tile top to tile top. */
  levelSpacing: number;
  /** Thickness of a tile. */
  tileThickness: number;
  /** Side of a level support post's hexagon (posts stand in the tile corners). */
  postSide: number;
  /** Half the width a train needs beside its track centreline (track keeps this far from the posts). */
  trackHalfWidth: number;
  /** Curve drag: a curve of radius R pulls like an extra grade of curveDrag ÷ R (a fraction). */
  curveDrag: number;
  /** The ramp grade limit a new layout starts with, in percent. */
  defaultGradeLimit: number;
  /**
   * How far apart two tiles' track ends may be where they meet, each track placed to spread its misfit over its ends,
   * before the designer points the joint out (state/jointFit.ts).
   */
  jointTolerance: number;
  /**
   * The curve radius vehicles are sure to take when they don't state their own minimum; the planner points out curves
   * tighter than this.
   */
  safeRadius: number;
}

/** How the system's track is drawn, in mm: a drawing convention, not the real track's width. */
export interface TrackLook {
  /** Width of the grey bed under the rails. */
  bedWidth: number;
  /** Width of the light band for the rails, drawn over the bed. */
  railWidth: number;
}

/**
 * Loose parts that join the track where two tiles meet, for systems whose tile edges are left bare (Rokuhan, docs/z-hex-track.md §7).
 * Absent when the track's own joiners do it, as KATO's Unijoiners do.
 */
export interface JointParts {
  /** What one joint takes, e.g. "2 metal rail joiners and 1 plastic roadbed joiner". */
  perJoint: string;
  /** Where spares come from, e.g. "Rokuhan A012, 10 metal + 10 plastic joiners". */
  spares: string;
}

/**
 * A maker's ready-made modules for the hex system, offered in the parts list instead of printed tiles (Train Trax UK's
 * MDF modules for Hex TRAK). They are as thick as the printed tiles, so the layout is the same either way.
 */
export interface ModuleRange {
  /** Who sells them, e.g. "Train Trax UK". */
  maker: string;
  /** What they are made of, e.g. "MDF". */
  material: string;
  /** The plain module, for every tile on level 0 and for ramp tiles (with the printed spacers on it). */
  standard: { name: string; perPack: number };
  /** A lower and an upper deck on supports of their own, sold singly: one per raised tile, with the tile under it. */
  doubleHeight: { name: string };
  /**
   * A single track's deck on supports over a lower deck, sold singly: it can stand in for a Double-Height Module under
   * a raised tile of one of these types.
   */
  embankment: { name: string; tileTypes: readonly string[] };
}

/**
 * A hex system: the module standard a layout's tiles are built to, one hex size in one scale (Hex TRAK, Z Hex Track 220,
 * Z Hex Track 275).
 */
export interface HexSystem {
  /** Shown to the user, e.g. "Z Hex Track 220". */
  name: string;
  /** The model railway scale, e.g. "N". */
  scale: string;
}

/** A track system: the maker's sectional track laid on the tiles (KATO Unitrack, Rokuhan). */
export interface TrackSystem {
  /** Shown to the user, e.g. "KATO Unitrack". */
  name: string;
}

/** Everything about a layout system except its tile catalog, which is checked against these (see checkCatalog). */
export interface LayoutSystemParts {
  /** Stored in layout files. */
  id: string;
  hex: HexSystem;
  track: TrackSystem;
  grid: Grid;
  /** Every piece of track the system's tiles are built from, by code. */
  pieces: PieceTable;
  primitives: PrimitiveSet;
  sizes: Sizes;
  /** Alternative ways to buy some pieces, offered in the parts list. */
  recipes: readonly Recipe[];
  /** The maker, as shown before catalog numbers in the parts list, e.g. "KATO". */
  vendor: string;
  /** What each piece is sold in: every piece's item (PieceDef.item) is here and holds it. */
  packs: PackTable;
  look: TrackLook;
  /** Loose parts at each tile joint, if the system needs them. */
  joints?: JointParts;
  /** Ready-made modules to buy instead of printing the tiles, if a maker sells them. */
  modules?: ModuleRange;
}

/**
 * A layout system: a hex system with one track system laid on it (Hex TRAK with KATO Unitrack, Z Hex Track 220 with
 * Rokuhan…), with everything the planner needs to know about the pair. A layout is built with one. Shared code takes a
 * system (or the part of it it needs) as a parameter.
 */
export interface LayoutSystem extends LayoutSystemParts {
  /** The tile catalog, checked. */
  tiles: readonly TileType[];
}

/** A layout system's name for the user: its hex system and track system, e.g. "Z Hex Track 220 · Rokuhan". */
export function systemName(system: Pick<LayoutSystemParts, 'hex' | 'track'>): string {
  return `${system.hex.name} · ${system.track.name}`;
}
