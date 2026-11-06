import { billOfMaterials } from '../bom/aggregate';
import { paletteTabs } from '../catalog/palette';
import { tileType, type TileType } from '../catalog/tiles';
import { tileDrawing } from '../export/drawing';
import { hexSize } from '../geometry/grid';
import { hexOutlinePath } from '../geometry/svg';
import { systemName, type LayoutSystem } from '../systems/types';

// What the documentation site (site/) shows of a layout system: its main figures and its tile catalog with pictures and
// pieces, worked out from the app's own data when the site is built, so the pages follow the catalog.

/** A layout system's main figures, in mm (grade in percent). */
export interface SystemFacts {
  /** Hex system and track, e.g. "Hex TRAK · KATO Unitrack". */
  name: string;
  hexName: string;
  scale: string;
  trackName: string;
  vendor: string;
  acrossFlats: number;
  /** Edge length, also centre to corner. */
  hexEdge: number;
  /** Lanes per edge: 2 × maxOffset + 1. */
  lanes: number;
  laneSpacing: number;
  tileThickness: number;
  levelSpacing: number;
  defaultGradeLimit: number;
  /** The tightest curve every vehicle takes; the designer points out tighter ones. */
  safeRadius: number;
  /** What joins the track where two tiles meet, when the track's own joiners don't. */
  jointParts?: string;
}

/** One line of a tile's pieces: the maker's catalog number, what it is, and how many one tile lays. */
export interface CatalogPiece {
  item: string;
  description: string;
  qty: number;
}

export interface CatalogTile {
  id: string;
  name: string;
  /** The name of its mirror image (a different tile, with its own pieces), if it has one. */
  mirrorName?: string;
  /** A picture of the tile, an SVG document in mm, styled by the classes hex, bed, rail (flex added for flex track), joint and label. */
  svg: string;
  /** The pieces one tile lays, in the system's default build options. */
  pieces: CatalogPiece[];
  /** The printed guides its flex track is bent on, by shape. */
  guides: string[];
}

/** Tiles under one heading: a palette tab, or a section of one ("#4 turnouts"). */
export interface CatalogGroup {
  heading: string;
  tiles: CatalogTile[];
}

const n = (v: number) => +v.toFixed(2);
const escapeXml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** The system's main figures. */
export function systemFacts(system: LayoutSystem): SystemFacts {
  const { grid, sizes } = system;
  return {
    name: systemName(system),
    hexName: system.hex.name,
    scale: system.hex.scale,
    trackName: system.track.name,
    vendor: system.vendor,
    acrossFlats: grid.acrossFlats,
    hexEdge: n(hexSize(grid)),
    lanes: 2 * grid.maxOffset + 1,
    laneSpacing: grid.laneSpacing,
    tileThickness: sizes.tileThickness,
    levelSpacing: sizes.levelSpacing,
    defaultGradeLimit: sizes.defaultGradeLimit,
    safeRadius: sizes.safeRadius,
    jointParts: system.joints?.perJoint,
  };
}

/**
 * A tile as a standalone SVG picture in mm around the hex centre, unrotated. Colours come from CSS classes, so the page
 * sets them (light and dark); stroke widths are the system's drawing widths.
 */
export function tileSvg(system: LayoutSystem, tile: TileType): string {
  const { tracks, flex, joints } = tileDrawing(system, tile);
  const half = n(hexSize(system.grid)) + 2;
  const { bedWidth, railWidth } = system.look;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-half} ${-half} ${2 * half} ${2 * half}" role="img" aria-label="${escapeXml(tile.name)}">`,
    `<path class="hex" d="${hexOutlinePath(system.grid)}"/>`,
    ...tracks.map((d, i) => `<path class="${flex[i] ? 'bed flex' : 'bed'}" d="${d}" stroke-width="${bedWidth}"/>`),
    ...tracks.map((d, i) => `<path class="${flex[i] ? 'rail flex' : 'rail'}" d="${d}" stroke-width="${railWidth}"/>`),
    ...joints.map((d) => `<path class="joint" d="${d}"/>`),
    tile.label ? `<text class="label" y="-30">${escapeXml(tile.label)}</text>` : '',
    '</svg>',
  ].join('');
}

/** One tile for the catalog page: its picture, pieces and guides. */
function catalogTile(system: LayoutSystem, tile: TileType): CatalogTile {
  const bom = billOfMaterials(system, [{ typeId: tile.id }]);
  return {
    id: tile.id,
    name: tile.name,
    mirrorName: tile.companionId ? tileType(system, tile.companionId).name : undefined,
    svg: tileSvg(system, tile),
    pieces: bom.lines.map(({ item, description, qty }) => ({ item, description, qty })),
    guides: bom.guides.map((g) => g.name),
  };
}

/**
 * The tile catalog as the palette shows it with every tile, flex track included: one entry per left/right pair, under
 * the palette's tabs and sections, simplest first. A tab with sections gets one group per section, headed "tab:
 * section".
 */
export function tileCatalog(system: LayoutSystem): CatalogGroup[] {
  return paletteTabs(system, { tracks: 'all', flex: true }).flatMap((tab) =>
    tab.groups.map((group) => ({
      heading: group.section ? `${tab.label}: ${group.section}` : tab.label,
      tiles: group.tiles.map((t) => catalogTile(system, t)),
    })),
  );
}
