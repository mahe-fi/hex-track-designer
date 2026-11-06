import { tileAssembly, tileType, type TileType } from '../catalog/tiles';
import { apothem, hexSize, type Grid } from '../geometry/grid';
import { hexToPixel, type Axial, type Bounds } from '../geometry/hex';
import { assemblyPaths, hexOutlinePath, jointPoses, jointTick } from '../geometry/svg';
import { pieceRoutes } from '../geometry/track';
import { aboveIds, drawingOrder, type PlacedTile } from '../state/layout';
import type { LayoutSystem } from '../systems/types';

/** The track of one tile as SVG path data, in mm around the hex centre. */
export interface TileDrawing {
  /** One path per route of each piece; drawn twice, as the grey bed and the lighter rail on top. */
  tracks: string[];
  /** For each of `tracks`, whether it is flex track (bent on a printed guide) (drawn in its own colour on screen). */
  flex: boolean[];
  /** Ticks across the track where two pieces meet. */
  joints: string[];
}

/** What a tile type looks like at a rotation (in 60° steps clockwise). */
export function tileDrawing(system: LayoutSystem, tile: TileType, rotation = 0): TileDrawing {
  const asm = tileAssembly(system, tile, rotation);
  return {
    tracks: assemblyPaths(asm),
    flex: asm.pieces.flatMap((p) => pieceRoutes(p).map(() => p.guide !== undefined)),
    joints: jointPoses(asm).map((p) => jointTick(p)),
  };
}

/**
 * The rectangle the hexes cover, in mm. Pointy-top hexes are the across-flats wide and two edges (corner to corner)
 * tall. Null for no hexes.
 */
export function layoutBounds(g: Grid, hexes: readonly Axial[]): Bounds | null {
  if (hexes.length === 0) return null;
  const centres = hexes.map((h) => hexToPixel(g, h));
  return {
    minX: Math.min(...centres.map((c) => c.x)) - apothem(g),
    maxX: Math.max(...centres.map((c) => c.x)) + apothem(g),
    minY: Math.min(...centres.map((c) => c.y)) - hexSize(g),
    maxY: Math.max(...centres.map((c) => c.y)) + hexSize(g),
  };
}

/**
 * Colours and line widths (mm) for printing: the light drafting palette of src/index.css, whatever the screen's mode,
 * as the PDF is for paper. Level 1 is a stronger blue than on screen, so it still shows when printed in grey.
 */
const STYLE = {
  /** The hex base, tinted by level (index = level). */
  hex: ['fill="#fbfaf6" stroke="#39424b" stroke-width="1.5"', 'fill="#c8d9ef" stroke="#39424b" stroke-width="1.5"'],
  /** Added to the hex base of a tile over another, so the track below shows (as on the canvas). */
  aboveBase: 'fill-opacity="0.45"',
  bed: 'fill="none" stroke="#454b52"',
  rail: 'fill="none" stroke="#aeb5bd"',
  joint: 'fill="none" stroke="#1d2228" stroke-width="1.5"',
  label: 'font-family="helvetica" font-weight="bold" font-size="22" fill="#1b2026" text-anchor="middle"',
};

/** Room around the hexes so their outlines aren't clipped, in mm. */
const PADDING = 2;

const escapeXml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const n = (v: number) => +v.toFixed(2);

/**
 * The layout as a standalone SVG document in mm (1 user unit = 1 mm), sized to the tiles plus a
 * small margin. Only the tiles are drawn, level 1 over level 0 and tinted as on the canvas, with a see-through base
 * where a tile lies over another: no grid, selection or connection marks. `labels` adds text at the centre of some
 * tiles, by tile id (the ramp tile numbers, A1, A2…, which the parts list uses). Null for no tiles.
 */
export function layoutSvg(
  system: LayoutSystem,
  tiles: readonly PlacedTile[],
  labels: ReadonlyMap<string, string> = new Map(),
): { svg: string; width: number; height: number } | null {
  const g = system.grid;
  const b = layoutBounds(g, tiles);
  if (!b) return null;
  const x = b.minX - PADDING;
  const y = b.minY - PADDING;
  const width = b.maxX - b.minX + 2 * PADDING;
  const height = b.maxY - b.minY + 2 * PADDING;
  const outline = hexOutlinePath(g);

  const above = aboveIds(tiles);
  const groups = drawingOrder(tiles).map((t) => {
    const type = tileType(system, t.typeId);
    const { tracks, joints } = tileDrawing(system, type, t.rotation);
    const c = hexToPixel(g, t);
    return [
      `<g transform="translate(${n(c.x)} ${n(c.y)})">`,
      `<path d="${outline}" ${STYLE.hex[t.level] ?? STYLE.hex[0]}${above.has(t.id) ? ` ${STYLE.aboveBase}` : ''}/>`,
      ...tracks.map((d) => `<path d="${d}" ${STYLE.bed} stroke-width="${system.look.bedWidth}"/>`),
      ...tracks.map((d) => `<path d="${d}" ${STYLE.rail} stroke-width="${system.look.railWidth}"/>`),
      ...joints.map((d) => `<path d="${d}" ${STYLE.joint}/>`),
      type.label ? `<text y="-30" ${STYLE.label}>${escapeXml(type.label)}</text>` : '',
      labels.has(t.id) ? `<text y="-40" ${STYLE.label}>${escapeXml(labels.get(t.id)!)}</text>` : '',
      '</g>',
    ].join('');
  });

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${n(x)} ${n(y)} ${n(width)} ${n(height)}" ` +
    `width="${n(width)}mm" height="${n(height)}mm">${groups.join('')}</svg>`;
  return { svg, width, height };
}
