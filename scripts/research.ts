/**
 * Search the KATO lineup for every tile buildable under the catalog's rules (docs/research/README.md) and write the review files.
 * Run with `pnpm research`.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { combine, placements } from '../src/research/kato/combine';
import { allConnections } from '../src/research/kato/connections';
import { gallerySvg, numberTiles, reportMarkdown } from '../src/research/kato/report';
import { PHASE1_RULES } from '../src/research/kato/search';

const OUT = join(import.meta.dirname, '../docs/research');
const MAX_CONNECTIONS = 6;

const started = Date.now();
const rules = PHASE1_RULES;
const c = allConnections(rules);
const junctions = [...c.turnouts, ...c.wyes, ...c.crossings, ...c.crossovers];
const tiles = numberTiles(combine(placements([...c.plain, ...junctions]), rules, MAX_CONNECTIONS));

mkdirSync(OUT, { recursive: true });
const gallery = 'gallery.svg';
writeFileSync(join(OUT, gallery), gallerySvg(tiles));
writeFileSync(
  join(OUT, 'tile-variants.md'),
  reportMarkdown({ rules, connections: { plain: c.plain, plainAll: c.plainAll, junctions }, tiles, maxConnections: MAX_CONNECTIONS, gallery }),
);
console.log(`${tiles.length} tiles written to ${OUT} in ${((Date.now() - started) / 1000).toFixed(1)} s`);
