/**
 * Search the Eishindo T gauge lineup for every tile buildable on a 180 mm hex with three lanes: with stock track only,
 * with printed curves where stock track can't reach a port, and with printed curves wherever they fit. Writes the
 * review files. Run with `pnpm research:eishindo`.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { combine, placements } from '../src/research/eishindo/combine';
import { allConnections } from '../src/research/eishindo/connections';
import { gallerySvg, numberTiles, reportMarkdown } from '../src/research/eishindo/report';
import { FLEX_WHERE_NEEDED_RULES, PRINTED_RULES, STOCK_RULES, type Rules } from '../src/research/eishindo/search';

const OUT = join(import.meta.dirname, '../docs/research/eishindo');
const MAX_CONNECTIONS = 6;

/** Each search's files and tile IDs: stock (T001…), flex where needed (TF001…), printed wherever they fit (TP001…). */
const RUNS: { rules: Rules; prefix: string; title: string }[] = [
  { rules: STOCK_RULES, prefix: 'T', title: 'stock track' },
  { rules: FLEX_WHERE_NEEDED_RULES, prefix: 'TF', title: 'printed curves where stock track fails' },
  { rules: PRINTED_RULES, prefix: 'TP', title: 'printed curves wherever they fit' },
];

function run({ rules, prefix, title }: (typeof RUNS)[number]) {
  const started = Date.now();
  const c = allConnections(rules);
  const junctions = [...c.turnouts, ...c.crossings];
  const tiles = numberTiles(combine(placements([...c.plain, ...junctions]), rules, MAX_CONNECTIONS), prefix);
  const gallery = `${rules.option}-gallery.svg`;
  writeFileSync(join(OUT, gallery), gallerySvg(rules, tiles));
  writeFileSync(
    join(OUT, `${rules.option}-tile-variants.md`),
    reportMarkdown({
      title: `Eishindo T gauge tile research, ${title}, ${rules.grid.acrossFlats} mm hex, three lanes: data`,
      rules,
      connections: { plain: c.plain, plainAll: c.plainAll, junctions },
      tiles,
      maxConnections: MAX_CONNECTIONS,
      gallery,
    }),
  );
  console.log(`${title}: ${tiles.length} tiles in ${((Date.now() - started) / 1000).toFixed(1)} s`);
}

mkdirSync(OUT, { recursive: true });
for (const r of RUNS) run(r);
console.log(`written to ${OUT}`);
