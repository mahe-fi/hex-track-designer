/**
 * The Eishindo search, step 3: the data document and gallery for the Eishindo search.
 */
import { hexSize } from '../../geometry/grid';
import { hexCorners } from '../../geometry/hex';
import { advance, deg, rotatePose, type Pose } from '../../geometry/pose';
import type { Port } from '../../geometry/ports';
import { routePath } from '../../geometry/svg';
import { pieceCount, type Pieces } from '../shared/pieces';
import { topologyKey } from '../shared/tileKey';
import type { Placement, Tile } from './combine';
import { score, type Connection, type Family, type Track } from './connections';
import { CROSSINGS, CURVES, FLEX, LEFT_OUT, reverseCurve, S_CURVE, STRAIGHTS, TURNOUT } from './lineup';
import { isFlex, type Rules } from './search';

const EDGE_NAMES = ['E', 'SE', 'SW', 'W', 'NW', 'NE'];

/** A port as edge and signed offset, e.g. W0, NE+1, E−2. */
export const fmtPort = (p: Port) => `${EDGE_NAMES[p.edge]}${p.offset > 0 ? `+${p.offset}` : p.offset < 0 ? `−${-p.offset}` : '0'}`;
const mm = (x: number) => `${x.toFixed(1)} mm`;
const radius = (r: number) => (isFinite(r) ? `R${Number(r.toFixed(1))}` : '—');

/** What a plain track does, from its two ports: straight, S-curve or 60° curve, and how many lanes it moves over. */
export function trackType(ports: Port[]): string {
  const [a, b] = ports;
  const turn = (((b.edge - a.edge) % 6) + 6) % 6;
  // A track that keeps its lane leaves on the mating offset: −a.offset counted along the far edge.
  const shift = Math.abs(-b.offset - a.offset);
  const lanes = shift === 1 ? '1 lane' : `${shift} lanes`;
  if (turn === 3) return shift === 0 ? 'straight' : `S-curve, ${lanes}`;
  if (turn === 2 || turn === 4) return shift === 0 ? '60° curve' : `60° curve, ${lanes} over`;
  return `${turn * 60}° turn`;
}

/** Straights, then stock curves and S-curves, then printed curves; junction pieces first. */
const ORDER = [...STRAIGHTS.map((s) => s.code), ...CURVES.map((c) => c.code), `${S_CURVE.code}L`, `${S_CURVE.code}R`];
function fmtPieces(p: Pieces): string {
  const rank = (code: string) => (isFlex(code) ? ORDER.length : ORDER.indexOf(code));
  return Object.entries(p)
    .sort(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b))
    .map(([code, n]) => `${n}× ${code}`)
    .join(', ');
}

/**
 * The length of flex track (mm) a printed curve's code takes: its straights plus its arc, e.g. 163.2 for
 * F(R155.9-60).
 */
export function flexLength(code: string): number {
  return code
    .slice(2, -1)
    .split('+')
    .reduce((sum, part) => {
      const arc = part.match(/^R([\d.]+)-(\d+)$/);
      return sum + (arc ? (Number(arc[1]) * Number(arc[2]) * Math.PI) / 180 : Number(part.slice(1)));
    }, 0);
}

function describe(p: { kind: string; ports: Port[] }): string {
  const ports = p.ports.map(fmtPort);
  if (p.kind === 'track') return `${trackType(p.ports)} ${ports.join('–')}`;
  return `${p.kind} ${ports[0]} → ${ports.slice(1).join(' / ')}`;
}

// ---------------------------------------------------------------------------------------------------------------
// SVG

/** Where a track is after its first `n` segments. */
function poseAfter(t: Track, start: Pose, n: number): Pose {
  return t.segs.slice(0, n).reduce(advance, start);
}

/** Draws one tile; `bed` is the roadbed's drawn width in mm, the rail's half that. */
function tileSvg(hex: string, t: Tile, bed: number): string {
  const beds: string[] = [];
  const flex: string[] = [];
  t.chosen.forEach((conn, i) => {
    for (const tr of conn.tracks) {
      if (!tr.segs.length) continue;
      const start = rotatePose(tr.start, deg(60 * t.rotations[i]));
      beds.push(routePath(start, tr.segs));
      for (const [from, to] of tr.flex ?? []) flex.push(routePath(poseAfter(tr, start, from), tr.segs.slice(from, to)));
    }
  });
  return [
    `<path d="${hex}" fill="#fdc690" stroke="#222" stroke-width="1.5"/>`,
    ...beds.map((d) => `<path d="${d}" fill="none" stroke="#8f8a88" stroke-width="${bed}"/>`),
    ...beds.map((d) => `<path d="${d}" fill="none" stroke="#c9bfbc" stroke-width="${bed / 2}"/>`),
    ...flex.map((d) => `<path d="${d}" fill="none" stroke="#3b7dd8" stroke-width="${bed / 2}"/>`),
  ].join('');
}

/**
 * All tiles in a grid of `columns`, labelled with their IDs, under a heading for each main feature and track count (the
 * order of `numberTiles`). Stock track is grey, printed curves blue.
 */
export function gallerySvg(rules: Rules, tiles: Numbered[], columns = 8): string {
  const size = hexSize(rules.grid);
  // The Rokuhan gallery's 12 mm at 25 mm lanes, scaled to the lane spacing, so neighbouring lanes stay apart.
  const bed = (rules.grid.laneSpacing * 12) / 25;
  const hex = `M${hexCorners(rules.grid).map((c) => `${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' L')} Z`;
  const cell = { w: 2 * size + 24, h: 2 * size + 56 };
  const headingHeight = 64;
  const w = columns * cell.w;
  const parts: string[] = [];
  let top = 0;
  for (const group of tileGroups(tiles)) {
    parts.push(`<text x="24" y="${(top + 46).toFixed(1)}" font-family="sans-serif" font-size="36" font-weight="bold">${group.title}, ${group.band} (${group.tiles.length})</text>`);
    top += headingHeight;
    group.tiles.forEach(({ id, tile }, i) => {
      const x = (i % columns) * cell.w + cell.w / 2;
      const y = top + Math.floor(i / columns) * cell.h + size + 8;
      parts.push(`<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">${tileSvg(hex, tile, bed)}<text y="${(size + 34).toFixed(1)}" text-anchor="middle" font-family="sans-serif" font-size="26">${id}</text></g>`);
    });
    top += Math.ceil(group.tiles.length / columns) * cell.h;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w.toFixed(0)} ${top.toFixed(0)}" width="${(w / 2).toFixed(0)}" height="${(top / 2).toFixed(0)}">\n<rect width="100%" height="100%" fill="#9fc7bd"/>\n${parts.join('\n')}\n</svg>\n`;
}

// ---------------------------------------------------------------------------------------------------------------
// Markdown

// ---------------------------------------------------------------------------------------------------------------
// Grouping: by main feature, then by number of tracks, as the planner's palette (src/catalog/palette.ts)

/** What a tile is mainly for, strongest first: a tile with several kinds of track goes under the first that it has. */
export const FEATURES = [
  { feature: 'crossing', title: 'Crossing' },
  { feature: 'turnout', title: 'Turnout' },
  { feature: 'lane change', title: 'Lane change' },
  { feature: 'curve', title: 'Curve' },
  { feature: 'straight', title: 'Straight' },
] as const;
export type Feature = (typeof FEATURES)[number]['feature'];

/**
 * What one connection does: a crossing is 'crossing', any turnout 'turnout', and plain track 'straight', 'curve' (a 60°
 * curve keeping its lane) or 'lane change' (S-curves and 60° curves that change lane).
 */
export function connectionFeature(c: { kind: string; family: Family; ports: Port[] }): Feature {
  if (c.family === 'crossing') return 'crossing';
  if (c.family === 'turnout') return 'turnout';
  const type = trackType(c.ports);
  return type === 'straight' ? 'straight' : type === '60° curve' ? 'curve' : 'lane change';
}

/** A tile's main feature: the strongest of its connections' features (crossing > turnout > lane change > curve > straight). */
export function mainFeature(items: { kind: string; family: Family; ports: Port[] }[]): Feature {
  const features = new Set(items.map(connectionFeature));
  return FEATURES.find((f) => features.has(f.feature))!.feature;
}

/** The track count band a tile is filtered by: '1 track', '2 tracks' or '3+ tracks' (connections, not rails). */
export const trackBand = (tracks: number) => (tracks === 1 ? '1 track' : tracks === 2 ? '2 tracks' : '3+ tracks');
const BANDS = ['1 track', '2 tracks', '3+ tracks'];

export interface Numbered {
  id: string;
  tile: Tile;
  companion?: string;
}

/**
 * IDs T001… (or `prefix` + 001…) in browsing order: by main feature (straight first, crossing last), then by track
 * count band, then simplest first (fewest tracks, fewest pieces, largest tightest radius). A tile and its mirror image
 * sort together.
 */
export function numberTiles(tiles: Tile[], prefix = 'T'): Numbered[] {
  const featureRank = (t: Tile) => FEATURES.length - 1 - FEATURES.findIndex((f) => f.feature === mainFeature(t.placements));
  const pair = (t: Tile) => (t.key < t.mirrorKey ? t.key : t.mirrorKey);
  const sorted = [...tiles].sort(
    (a, b) =>
      featureRank(a) - featureRank(b) ||
      a.placements.length - b.placements.length ||
      pieceCount(a.pieces) - pieceCount(b.pieces) ||
      b.minRadius - a.minRadius ||
      pair(a).localeCompare(pair(b)) ||
      a.key.localeCompare(b.key),
  );
  const ids = new Map(sorted.map((t, i) => [t.key, `${prefix}${String(i + 1).padStart(3, '0')}`]));
  return sorted.map((t) => ({ id: ids.get(t.key)!, tile: t, companion: t.mirrorKey === t.key ? undefined : ids.get(t.mirrorKey) }));
}

/** Numbered tiles split into their feature and track count groups, in browsing order; empty groups left out. */
function tileGroups(tiles: Numbered[]): { title: string; band: string; tiles: Numbered[] }[] {
  return [...FEATURES]
    .reverse()
    .flatMap(({ feature, title }) =>
      BANDS.map((band) => ({
        title,
        band,
        tiles: tiles.filter((t) => mainFeature(t.tile.placements) === feature && trackBand(t.tile.placements.length) === band),
      })),
    )
    .filter((g) => g.tiles.length);
}

function connectionTable(conns: Connection[], all: Connection[]): string {
  const groups = new Map<string, Connection[]>();
  for (const c of conns) groups.set(topologyKey(c.kind, c.ports), [...(groups.get(topologyKey(c.kind, c.ports)) ?? []), c]);
  const counts = new Map<string, number>();
  for (const c of all) counts.set(topologyKey(c.kind, c.ports), (counts.get(topologyKey(c.kind, c.ports)) ?? 0) + 1);
  const rows = [...groups.entries()]
    .map(([k, g]) => ({ k, c: [...g].sort((a, b) => score(a) - score(b))[0] }))
    .sort((a, b) => describe(a.c).localeCompare(describe(b.c)));
  return [
    '| Connection | Variants | Best variant: pieces | Fit error | Tightest curve |',
    '|---|---|---|---|---|',
    ...rows.map(({ k, c }) => `| ${describe(c)} | ${counts.get(k) ?? 0} | ${fmtPieces(c.pieces)} | ${mm(c.error)} | ${radius(c.minRadius)} |`),
  ].join('\n');
}

function tileTable(list: Numbered[], printed: boolean): string {
  const cols = ['ID', 'Tracks', 'Pieces', 'Fit error', 'Tightest curve', ...(printed ? ['Printed'] : []), 'Mirror'];
  return [
    `| ${cols.join(' | ')} |`,
    `|${cols.map(() => '---').join('|')}|`,
    ...list.map(({ id, tile, companion }) => {
      const cells = [
        id,
        tile.placements.map((p: Placement) => describe(p)).join('<br>'),
        fmtPieces(tile.pieces),
        mm(tile.error),
        radius(tile.minRadius),
        ...(printed ? [String(tile.printed || '—')] : []),
        companion ?? 'symmetric',
      ];
      return `| ${cells.join(' | ')} |`;
    }),
  ].join('\n');
}

/** Every printed curve the tiles use, with its flex length and how many tiles use it. */
function printedTable(tiles: Numbered[]): string {
  const uses = new Map<string, number>();
  for (const { tile } of tiles) for (const code of Object.keys(tile.pieces).filter(isFlex)) uses.set(code, (uses.get(code) ?? 0) + 1);
  const rows = [...uses.entries()].sort(([a], [b]) => flexLength(a) - flexLength(b) || a.localeCompare(b));
  return [
    '| Printed curve | Flex track | Tiles using it |',
    '|---|---|---|',
    ...rows.map(([code, n]) => `| ${code} | ${mm(flexLength(code))} | ${n} |`),
  ].join('\n');
}

export interface ReportInput {
  title: string;
  rules: Rules;
  connections: { plain: Connection[]; plainAll: Connection[]; junctions: Connection[] };
  tiles: Numbered[];
  maxConnections: number;
  gallery: string;
}


export function reportMarkdown({ title, rules, connections, tiles, maxConnections, gallery }: ReportInput): string {
  const sArcs = reverseCurve(S_CURVE.length, S_CURVE.shift);
  const { grid } = rules;
  const count = (f: (t: Numbered) => boolean) => tiles.filter(f).length;
  const lanes = Array.from({ length: 2 * grid.maxOffset + 1 }, (_, i) => fmtPort({ edge: 3, offset: i - grid.maxOffset }).slice(1));
  const groups = tileGroups(tiles);
  const sections = [...FEATURES]
    .reverse()
    .map(({ title: heading }) => {
      const mine = groups.filter((g) => g.title === heading);
      if (!mine.length) return '';
      const n = mine.reduce((sum, g) => sum + g.tiles.length, 0);
      return `### ${heading} (${n})\n\n${mine.map((g) => `#### ${g.band} (${g.tiles.length})\n\n${tileTable(g.tiles, rules.printed)}\n`).join('\n')}`;
    })
    .filter(Boolean)
    .join('\n');

  return `# ${title}

Generated by \`pnpm research:eishindo\` from \`src/research/eishindo/\`. Don't edit by hand; rerun instead. Findings and
recommendations are in [README.md](README.md).

## Rules used

| Rule | Value |
|---|---|
| Hex | ${grid.acrossFlats} mm across the flats |
| Pieces | Eishindo lineup in \`src/research/eishindo/lineup.ts\` (from [eishindo-track-lineup.md](../../background/eishindo-track-lineup.md)) |
| Printed curves | ${rules.printed ? `flex track (${FLEX.length} mm) on a printed roadbed: one arc of any radius from R${FLEX.minRadius}, with a straight on one side if needed, at most one per track between stock pieces${rules.printedOnlyWhereNeeded ? ', only to ports no stock route reaches' : ''}` : 'none: stock track only'} |
| Ports | tracks cross edges at right angles, at offsets ${lanes.join(', ')} (${grid.laneSpacing} mm apart) |
| Fit | every track end within ${rules.tolerance} mm of its port |
| Clearance | separate tracks at least ${rules.clearance} mm apart, centre to centre |
| Roadbed | track centre at least ${rules.bedMargin} mm inside the hex edge, except within 20 mm of a port |
| Search limits | up to ${rules.maxArcs} stock arcs or S-curves per plain track, ${rules.maxBranchArcs} per branch after a junction; one junction per connection, after a straight lead-in (a crossing's may end in one curve); up to ${maxConnections} connections per tile; centreline at most ${rules.maxPath} mm per track |

Ports are written edge + offset: edges **E, SE, SW, W, NW, NE**; offsets counted clockwise along the edge (on W, +1 is
north). Connections in step 1 are normalised to start on W.${
    rules.printed
      ? ` Printed curves are written F(…): F(R155.9-60) is a 60° arc of
R155.9, F(S21.7+R143.4-60) an arc of R143.4 with 21.7 mm of straight flex track before it.`
      : ''
  }

## Summary

| | Count |
|---|---|
| Plain-track connections (port pairs) | ${new Set(connections.plain.map((c) => topologyKey(c.kind, c.ports))).size} (${connections.plainAll.length} variants) |
| Junction connections | ${new Set(connections.junctions.map((c) => topologyKey(c.kind, c.ports))).size} |
| Crossings that fit | ${connections.junctions.filter((c) => c.family === 'crossing').length} |
| Tiles (rotations merged) | ${tiles.length}: ${count((t) => !t.companion)} symmetric + ${count((t) => !!t.companion) / 2} L/R pairs |
${[...FEATURES]
  .reverse()
  .map(({ feature, title: heading }) => {
    const inBand = (b: string) => count((t) => mainFeature(t.tile.placements) === feature && trackBand(t.tile.placements.length) === b);
    return `| ${heading} tiles (1 / 2 / 3+ tracks) | ${count((t) => mainFeature(t.tile.placements) === feature)} (${BANDS.map(inBand).join(' / ')}) |`;
  })
  .join('\n')}
${rules.printed ? `| Tiles with no printed curve | ${count((t) => t.tile.printed === 0)} |\n` : ''}
## Step 1: connections

### Plain track

Best variant per port pair (larger radius, fewer pieces${rules.printed ? ' and printed curves' : ''}, smaller misfit).

${connectionTable(connections.plain, connections.plainAll)}

### Junctions

Best variant per junction and port pattern (up to 3 variants kept per pattern for step 2).

${connections.junctions.length ? connectionTable(connections.junctions, connections.junctions) : 'None fit.'}

## Step 2: tiles

Grouped as the planner's palette groups them: by the tile's main feature, the
strongest of its tracks (crossing > turnout > lane change > curve > straight; lane change means S-curves and curves that
change lane), then by number of tracks, simplest first. A tile and its mirror image are next to each other.

![All tiles](${gallery})
${rules.printed ? '\nStock track grey, printed curves blue.\n' : '\nAll stock track (grey): this search uses no printed curves.\n'}
${sections}${rules.printed ? `\n## Printed curves\n\n${printedTable(tiles)}\n` : ''}
## Pieces

| Code | Eishindo item | |
|---|---|---|
${[
  ...STRAIGHTS.map((s) => `| ${s.code} | | straight ${s.length} mm |`),
  ...CURVES.map((c) => `| ${c.code} | | curve R${c.radius} ${c.angle}° |`),
  `| ${S_CURVE.code}L, ${S_CURVE.code}R | ${S_CURVE.item} | ${S_CURVE.name}, ${S_CURVE.length} mm, ${S_CURVE.shift} mm over: taken as 2 arcs of ${radius(sArcs.radius)} ${sArcs.angle.toFixed(1)}° |`,
  `| ${TURNOUT.code}L | ${TURNOUT.items.L} | ${TURNOUT.length} mm turnout, left: diverging route as the S-curve, ending parallel ${TURNOUT.shift} mm over |`,
  `| ${TURNOUT.code}R | ${TURNOUT.items.R} | ${TURNOUT.length} mm turnout, right |`,
  ...[...new Map(CROSSINGS.map((c) => [c.code, c])).values()].map((c) => `| ${c.code} | | ${c.name}, legs ${c.length} mm, crossing at their centres |`),
  ...(rules.printed ? [`| F(…) | | printed curve: flex track, ${FLEX.length} mm, cut to length |`] : []),
].join('\n')}

Left out: ${LEFT_OUT.map((l) => `${l.pieces} (${l.reason})`).join('; ')}.
`;
}
