/**
 * Milestone Z.3: search the Rokuhan Z lineup, plus printed curves, for every tile buildable on option B's 220 mm hex, and
 * write the review files, once with five lanes and once with three. Run with `pnpm research:rokuhan`.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { combine, placements } from '../src/research/rokuhan/combine';
import { allConnections } from '../src/research/rokuhan/connections';
import { gallerySvg, numberTiles, reportMarkdown } from '../src/research/rokuhan/report';
import { OPTION_B_RULES, OPTION_B_THREE_LANE_RULES, type Rules } from '../src/research/rokuhan/search';

const OUT = join(import.meta.dirname, '../docs/research/rokuhan');
const MAX_CONNECTIONS = 6;

function run(rules: Rules, lanes: number) {
  const started = Date.now();
  const c = allConnections(rules);
  const junctions = [...c.turnouts, ...c.crossings, ...c.crossovers];
  const tiles = numberTiles(combine(placements([...c.plain, ...junctions]), rules, MAX_CONNECTIONS));
  const gallery = `gallery-${lanes}-lanes.svg`;
  writeFileSync(join(OUT, gallery), gallerySvg(rules, tiles));
  writeFileSync(
    join(OUT, `tile-variants-${lanes}-lanes.md`),
    reportMarkdown({
      title: `Rokuhan Z tile research, 220 mm hex, ${lanes} lanes: data`,
      rules,
      connections: { plain: c.plain, plainAll: c.plainAll, junctions },
      tiles,
      maxConnections: MAX_CONNECTIONS,
      gallery,
    }),
  );
  console.log(`${lanes} lanes: ${tiles.length} tiles in ${((Date.now() - started) / 1000).toFixed(1)} s`);
}

mkdirSync(OUT, { recursive: true });
run(OPTION_B_RULES, 5);
run(OPTION_B_THREE_LANE_RULES, 3);
console.log(`written to ${OUT}`);
