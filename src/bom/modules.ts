import { overlappingIds, type PlacedTile } from '../state/layout';
import type { Ramp } from '../state/ramps';
import type { LayoutSystem, ModuleRange } from '../systems/types';

// A maker's ready-made modules as an alternative to printing the tiles (docs/design.md §5): the parts list says what to
// buy to build the same layout from them. They are as thick as the printed tiles, so nothing else changes.

/** The modules to buy for a layout instead of printing its tiles. */
export interface ModuleCount {
  range: ModuleRange;
  /** Standard Modules: every level 0 tile without a raised tile over it, and every ramp tile. */
  standard: number;
  /** How many of those carry a ramp's printed spacers. */
  rampTiles: number;
  /** Packs of Standard Modules to buy, and the modules they leave over. */
  standardPacks: number;
  spareStandard: number;
  /** Double-Height Modules: one per raised tile, its lower deck taking the place of the tile under it. */
  doubleHeight: number;
  /** How many of those carry a single track an Embankment Module takes, so could be one instead. */
  embankmentFits: number;
}

/**
 * The modules a layout needs from the system's maker, or null when the system has none or the layout has no tiles. Ramp
 * tiles (a tile in two ramps once) are Standard Modules with the printed spacers on them, whatever their level. Tiles
 * parked on top of others don't count (see overlappingIds).
 */
export function moduleCount(system: LayoutSystem, layout: { tiles: readonly PlacedTile[]; ramps: readonly Ramp[] }): ModuleCount | null {
  const range = system.modules;
  if (!range) return null;
  const parked = overlappingIds(layout.tiles);
  const rampIds = new Set(layout.ramps.flatMap((r) => r.tileIds));
  const placed = layout.tiles.filter((t) => !parked.has(t.id));
  if (placed.length === 0) return null;

  const ramps = placed.filter((t) => rampIds.has(t.id));
  const raised = placed.filter((t) => t.level > 0 && !rampIds.has(t.id));
  const raisedOver = new Set(raised.map((t) => `${t.q},${t.r}`));
  const ground = placed.filter((t) => t.level === 0 && !rampIds.has(t.id) && !raisedOver.has(`${t.q},${t.r}`));

  const standard = ground.length + ramps.length;
  const { perPack } = range.standard;
  const standardPacks = Math.ceil(standard / perPack);
  return {
    range,
    standard,
    rampTiles: ramps.length,
    standardPacks,
    spareStandard: standardPacks * perPack - standard,
    doubleHeight: raised.length,
    embankmentFits: raised.filter((t) => range.embankment.tileTypes.includes(t.typeId)).length,
  };
}

/** The section's heading, e.g. "Train Trax UK MDF modules, instead of printed tiles". */
export function moduleHeading(c: ModuleCount): string {
  return `${c.range.maker} ${c.range.material} modules, instead of printed tiles`;
}

/** The modules as lines of text, without a heading. */
export function moduleLines(c: ModuleCount): string[] {
  const { standard, doubleHeight, embankment } = c.range;
  const lines: string[] = [];
  if (c.standard > 0) {
    const packs = `${c.standardPacks} ${c.standardPacks === 1 ? 'pack' : 'packs'} of ${standard.perPack}`;
    const spare = c.spareStandard > 0 ? `, ${c.spareStandard} spare` : '';
    const ramps =
      c.rampTiles > 0 ? `; ${c.rampTiles} of them ${c.rampTiles === 1 ? 'is a ramp tile' : 'are ramp tiles'}, with the printed spacers on top` : '';
    lines.push(`${standard.name}: ${packs} for ${c.standard}${spare}${ramps}.`);
  }
  if (c.doubleHeight > 0) {
    const fits =
      c.embankmentFits > 0
        ? ` ${c.embankmentFits} of them ${c.embankmentFits === 1 ? 'carries' : 'carry'} a single track and could be ${c.embankmentFits === 1 ? `an ${embankment.name}` : `${embankment.name}s`} instead.`
        : '';
    lines.push(
      `${doubleHeight.name}s: ${c.doubleHeight}, one per raised tile, each with its own lower deck in place of the tile under it. No posts needed.${fits}`,
    );
  }
  return lines;
}

/** The modules as lines for the copied parts list, starting with the heading; none without a count. */
export function moduleText(c: ModuleCount | null): string[] {
  return c ? [`${moduleHeading(c)}:`, ...moduleLines(c)] : [];
}
