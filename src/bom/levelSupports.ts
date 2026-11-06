import { overlappingIds, type PlacedTile } from '../state/layout';
import type { Ramp } from '../state/ramps';
import type { LayoutSystem } from '../systems/types';

// Level supports (docs/multi-level.md §2.7): every tile above level 0 stands on six hexagonal posts of its own, one in
// each corner, on the tile below it. There must always be a tile below: a scenery tile where nothing else goes there.

/** Posts each raised tile stands on, one per corner. */
export const POSTS_PER_TILE = 6;

export interface LevelSupports {
  /** Posts to make: six per raised tile, all the same. */
  posts: number;
  /** Visible height of a post (the gap between the tiles), and the side of its hexagon, in mm. */
  postHeight: number;
  postSide: number;
  /** Raised tiles with no tile under them on the level below, which their posts need to stand on. */
  unsupported: string[];
}

/**
 * The supports a layout's raised tiles need. Ramp tiles don't count (they stand on their base tile, with spacers), nor
 * do tiles parked on top of others (see overlappingIds); a tile under a raised one counts whatever it is.
 */
export function levelSupports(system: LayoutSystem, layout: { tiles: readonly PlacedTile[]; ramps: readonly Ramp[] }): LevelSupports {
  const { levelSpacing, tileThickness, postSide } = system.sizes;
  const parked = overlappingIds(layout.tiles);
  const rampTiles = new Set(layout.ramps.flatMap((r) => r.tileIds));
  const raised = layout.tiles.filter((t) => t.level > 0 && !parked.has(t.id) && !rampTiles.has(t.id));
  const under = (t: PlacedTile) => layout.tiles.some((u) => u.level === t.level - 1 && u.q === t.q && u.r === t.r);
  return {
    posts: raised.length * POSTS_PER_TILE,
    // The gap between two levels' tiles.
    postHeight: levelSpacing - tileThickness,
    postSide,
    unsupported: raised.filter((t) => !under(t)).map((t) => t.id),
  };
}

/** The supports as lines of text, without a heading; none when no tile is raised. */
export function levelSupportsLines(s: LevelSupports): string[] {
  if (s.posts === 0) return [];
  const lines = [
    `${s.posts} hexagonal posts, ${s.postHeight} mm high with ${s.postSide} mm sides (${POSTS_PER_TILE} per raised tile, in its corner sockets)`,
  ];
  const n = s.unsupported.length;
  if (n > 0) {
    lines.push(`${n} raised ${n === 1 ? 'tile has' : 'tiles have'} no tile under ${n === 1 ? 'it' : 'them'}: put one there (a scenery tile if nothing else).`);
  }
  return lines;
}

/** The supports as lines of text for the copied parts list, the first starting "Level supports:"; none when no tile is raised. */
export function levelSupportsText(s: LevelSupports): string[] {
  const [first, ...rest] = levelSupportsLines(s);
  return first === undefined ? [] : [`Level supports: ${first}`, ...rest];
}
