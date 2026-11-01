/**
 * Milestone 1.4, step 3: the review document and galleries.
 */
import { hexSize } from '../../geometry/grid';
import { hexCorners } from '../../geometry/hex';
import { deg, rotatePose } from '../../geometry/pose';
import { routePath } from '../../geometry/svg';
import { assemblyPorts } from '../../geometry/primitives';
import { rotatePort, type Port } from '../../geometry/ports';
import { KATO_N } from '../../systems/katoN';
import { tileKey, type Placement, type Tile } from './combine';
import { score, type Connection } from './connections';
import { topologyKey } from '../shared/tileKey';
import { CROSSINGS, CROSSOVER, CURVES, S60, STRAIGHTS, TURNOUTS, WYE } from './lineup';
import type { Rules } from './search';
import type { Pieces } from '../shared/pieces';

// The research covers KATO N only (milestone 1.4).
const HEX_SIZE = hexSize(KATO_N.grid);

const EDGE_NAMES = ['E', 'SE', 'SW', 'W', 'NW', 'NE'];
const fmtPort = (p: Port) => `${EDGE_NAMES[p.edge]}${p.offset > 0 ? '+1' : p.offset < 0 ? '−1' : '0'}`;
const mm = (x: number) => `${x.toFixed(1)} mm`;
const radius = (r: number) => (isFinite(r) ? `R${r}` : '—');

/** What a plain track does, from its two ports. */
export function trackType(ports: Port[]): string {
  const [a, b] = ports;
  const turn = (((b.edge - a.edge) % 6) + 6) % 6;
  if (turn === 3) {
    const shift = Math.abs(-b.offset - a.offset);
    return shift === 0 ? 'straight' : shift === 1 ? 'S-curve, 1 lane' : 'S-curve, 2 lanes';
  }
  if (turn === 2 || turn === 4) return b.offset === -a.offset ? '60° curve' : '60° curve with lane change';
  return `${turn * 60}° turn`;
}

const ORDER = [...STRAIGHTS.map((s) => s.code), S60.code, ...CURVES.map((c) => c.code)];
function fmtPieces(p: Pieces): string {
  const rank = (code: string) => {
    const i = ORDER.indexOf(code);
    return i < 0 ? -1 : i; // junction pieces first
  };
  return Object.entries(p)
    .sort(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b))
    .map(([code, n]) => `${n}× ${code}`)
    .join(', ');
}

function describe(p: { kind: string; ports: Port[] }): string {
  const ports = p.ports.map(fmtPort);
  if (p.kind === 'track') return `${trackType(p.ports)} ${ports.join('–')}`;
  return `${p.kind} ${ports[0]} → ${ports.slice(1).join(' / ')}`;
}

// ---------------------------------------------------------------------------------------------------------------
// SVG

const HEX = `M${hexCorners(KATO_N.grid).map((c) => `${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' L')} Z`;

function tileSvg(t: Tile): string {
  const paths: string[] = [];
  t.placements.forEach((pl, i) => {
    for (const tr of t.chosen[i].tracks) {
      if (!tr.segs.length) continue;
      paths.push(routePath(rotatePose(tr.start, deg(60 * pl.rotation)), tr.segs));
    }
  });
  return [
    `<path d="${HEX}" fill="#fdc690" stroke="#222" stroke-width="1.5"/>`,
    ...paths.map((d) => `<path d="${d}" fill="none" stroke="#8f8a88" stroke-width="12"/>`),
    ...paths.map((d) => `<path d="${d}" fill="none" stroke="#c9bfbc" stroke-width="7"/>`),
  ].join('');
}

export function gallerySvg(tiles: { id: string; tile: Tile }[], columns = 8): string {
  const cell = { w: 2 * HEX_SIZE + 24, h: 2 * HEX_SIZE + 56 };
  const rows = Math.ceil(tiles.length / columns);
  const w = columns * cell.w;
  const h = rows * cell.h;
  const body = tiles
    .map(({ id, tile }, i) => {
      const x = (i % columns) * cell.w + cell.w / 2;
      const y = Math.floor(i / columns) * cell.h + HEX_SIZE + 8;
      return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">${tileSvg(tile)}<text y="${(HEX_SIZE + 34).toFixed(1)}" text-anchor="middle" font-family="sans-serif" font-size="26">${id}</text></g>`;
    })
    .join('\n');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w.toFixed(0)} ${h.toFixed(0)}" width="${(w / 2).toFixed(0)}" height="${(h / 2).toFixed(0)}">\n<rect width="100%" height="100%" fill="#9fc7bd"/>\n${body}\n</svg>\n`;
}

// ---------------------------------------------------------------------------------------------------------------
// Markdown

/** Keys of the tiles already in src/catalog/tiles.json. */
/** The search's name for the junction a catalog primitive lays, e.g. '#4 turnout L'; 'track' if it has none. */
function junctionKind(codes: string[]): string {
  for (const code of codes) {
    if (code === 'EP481-15Y') return 'wye';
    const m = code.match(/^(EP150-45|EP481-15|EP718-15|SX248)([LR])$/);
    if (m) {
      const name = { 'EP150-45': 'compact turnout', 'EP481-15': '#4 turnout', 'EP718-15': '#6 turnout', SX248: 'crossover' }[m[1]];
      return `${name} ${m[2]}`;
    }
  }
  return 'track';
}

export function catalogKeys(): Map<string, string> {
  const out = new Map<string, string>();
  for (const t of KATO_N.tiles) {
    const items = t.primitives.map(({ prim, rotation }) => {
      const a = KATO_N.primitives.assembly(prim);
      return {
        kind: junctionKind(a.pieces.map((p) => p.code)),
        ports: assemblyPorts(KATO_N.grid, a).map((p) => rotatePort(p, rotation)),
      };
    });
    out.set(tileKey(items).key, t.id);
  }
  return out;
}

const FAMILY_ORDER = ['track', 'wye', 'turnout', 'crossover', 'crossing'];

export interface Numbered {
  id: string;
  tile: Tile;
  companion?: string;
  catalogId?: string;
}

export function numberTiles(tiles: Tile[]): Numbered[] {
  const catalog = catalogKeys();
  const familyRank = (t: Tile) => Math.max(...t.families.map((f) => FAMILY_ORDER.indexOf(f)));
  const sorted = [...tiles].sort(
    (a, b) =>
      familyRank(a) - familyRank(b) ||
      a.placements.length - b.placements.length ||
      (a.key < a.mirrorKey ? a.key : a.mirrorKey).localeCompare(b.key < b.mirrorKey ? b.key : b.mirrorKey) ||
      a.key.localeCompare(b.key),
  );
  const ids = new Map(sorted.map((t, i) => [t.key, `T${String(i + 1).padStart(3, '0')}`]));
  return sorted.map((t) => ({
    id: ids.get(t.key)!,
    tile: t,
    companion: t.mirrorKey === t.key ? undefined : ids.get(t.mirrorKey),
    catalogId: catalog.get(t.key),
  }));
}

function connectionTable(conns: Connection[], plainAll: Connection[]): string {
  const groups = new Map<string, Connection[]>();
  for (const c of conns) groups.set(topologyKey(c.kind, c.ports), [...(groups.get(topologyKey(c.kind, c.ports)) ?? []), c]);
  const counts = new Map<string, number>();
  for (const c of plainAll) counts.set(topologyKey(c.kind, c.ports), (counts.get(topologyKey(c.kind, c.ports)) ?? 0) + 1);
  const rows = [...groups.values()]
    .map((g) => g.sort((a, b) => score(a) - score(b))[0])
    .sort((a, b) => describe(a).localeCompare(describe(b)));
  return [
    '| Connection | Variants | Best variant: pieces | Fit error | Tightest curve |',
    '|---|---|---|---|---|',
    ...rows.map(
      (c) =>
        `| ${describe(c)} | ${counts.get(topologyKey(c.kind, c.ports)) ?? groups.get(topologyKey(c.kind, c.ports))!.length} | ${fmtPieces(c.pieces)} | ${mm(c.error)} | ${radius(c.minRadius)} |`,
    ),
  ].join('\n');
}

function tileTable(list: Numbered[]): string {
  return [
    '| ID | Tracks | Pieces | Fit error | Tightest curve | Mirror | In catalog |',
    '|---|---|---|---|---|---|---|',
    ...list.map(
      ({ id, tile, companion, catalogId }) =>
        `| ${id} | ${tile.placements.map((p: Placement) => describe(p)).join('<br>')} | ${fmtPieces(tile.pieces)} | ${mm(tile.error)} | ${radius(tile.minRadius)} | ${companion ?? 'symmetric'} | ${catalogId ? `\`${catalogId}\`` : ''} |`,
    ),
  ].join('\n');
}

export interface ReportInput {
  rules: Rules;
  connections: { plain: Connection[]; plainAll: Connection[]; junctions: Connection[] };
  tiles: Numbered[];
  maxConnections: number;
  gallery: string;
}

const GROUPS: { family: string; title: string }[] = [
  { family: 'track', title: 'Plain track' },
  { family: 'wye', title: 'Wye' },
  { family: 'turnout', title: 'Turnouts' },
  { family: 'crossover', title: 'Crossovers' },
];

/** The junction a tile is built around, or 'track' for plain track only. */
export const primaryFamily = (t: Tile): string => t.families.find((f) => f !== 'track') ?? 'track';

export function reportMarkdown({ rules, connections, tiles, maxConnections, gallery }: ReportInput): string {
  const count = (f: (t: Numbered) => boolean) => tiles.filter(f).length;
  const junctionKinds = [...new Set(connections.junctions.map((c) => c.kind.replace(/ [LR]$/, '')))];
  const sections = GROUPS.map(({ family, title }) => {
    const list = tiles.filter((t) => primaryFamily(t.tile) === family);
    return list.length ? `### ${title} (${list.length})\n\n${tileTable(list)}\n` : '';
  }).join('\n');

  return `# Tile variant research: data

Generated by \`pnpm research\` from \`src/research/kato/\`. Don't edit by hand; rerun instead. Findings and recommendations are in
[README.md](README.md).

## Rules used

| Rule | Value |
|---|---|
| Pieces | KATO lineup in \`src/research/kato/lineup.ts\` (from [kato-unitrack-lineup.md](../background/kato-unitrack-lineup.md)) |
| Left out | ${rules.excluded.join(', ')} as plain curves (R183 needs cut track and is not used; R150/R117 compact curves are too tight; the compact turnouts' own R150 curve is kept); variable-length track S78S ${rules.expansion ? 'allowed' : 'not used'} |
| Ports | tracks cross edges at right angles, at offsets −1, 0, +1 (33 mm apart) |
| Fit | every track end within ${rules.tolerance} mm of its port |
| Clearance | separate tracks at least ${rules.clearance} mm apart, centre to centre |
| Roadbed | track centre at least ${rules.bedMargin} mm inside the hex edge, except within 20 mm of a port |
| Search limits | up to ${rules.maxArcs} arcs per plain track, ${rules.maxBranchArcs} per branch after a junction; one junction per connection; up to ${maxConnections} connections per tile; centreline at most ${rules.maxPath} mm per track |

Ports are written edge + offset: edges **E, SE, SW, W, NW, NE**; offset −1/0/+1 counted clockwise along the edge (on W, +1 is north).
Connections in step 1 are normalised to start on W.

## Summary

| | Count |
|---|---|
| Plain-track connections (port pairs) | ${new Set(connections.plain.map((c) => topologyKey(c.kind, c.ports))).size} (${connections.plainAll.length} variants) |
| Junction connections | ${new Set(connections.junctions.map((c) => topologyKey(c.kind, c.ports))).size} (${junctionKinds.join(', ')}) |
| Crossings (X15, X90) that fit | ${connections.junctions.filter((c) => c.family === 'crossing').length} |
| Tiles (rotations merged) | ${tiles.length}: ${count((t) => !t.companion)} symmetric + ${count((t) => !!t.companion) / 2} L/R pairs |
${GROUPS.map(({ family, title }) => `| ${title} tiles | ${count((t) => primaryFamily(t.tile) === family)} |`).join('\n')}
| Already in the catalog | ${count((t) => !!t.catalogId)} |

## Step 1: connections

### Plain track

Best variant per port pair (plain pieces, then larger radius, fewer pieces, smaller misfit).

${connectionTable(connections.plain, connections.plainAll)}

### Junctions

Best variant per junction and port pattern (up to 3 variants kept per pattern for step 2).

${connectionTable(connections.junctions, connections.junctions)}

## Step 2: tiles

![All tiles](${gallery})

${sections}
## Pieces

| Code | KATO item | |
|---|---|---|
${[
  ...STRAIGHTS.map((s) => `| ${s.code} | ${s.item} | straight ${s.length} mm |`),
  `| ${S60.code} | ${S60.item} | straight 60 mm, comes with the #4 turnout |`,
  ...CURVES.filter((c) => !rules.excluded.includes(c.code)).map((c) => `| ${c.code} | ${c.item} | curve R${c.radius} ${c.angle}° |`),
  ...TURNOUTS.flatMap((t) => [`| ${t.code}L | ${t.items.L} | ${t.name}, left |`, `| ${t.code}R | ${t.items.R} | ${t.name}, right |`]),
  `| ${WYE.code} | ${WYE.item} | wye |`,
  ...CROSSINGS.map((c) => `| ${c.code} | ${c.item} | ${c.name} |`),
  `| ${CROSSOVER.code}L | ${CROSSOVER.items.L} | single crossover, left |`,
  `| ${CROSSOVER.code}R | ${CROSSOVER.items.R} | single crossover, right |`,
].join('\n')}
`;
}

