/**
 * Milestone Z.3: search the Rokuhan Z lineup for every tile buildable on option A's 275 mm hex (stock track) and on
 * option B's 220 mm hex (plus printed curves), and write the review files, each once with five lanes and once with three.
 * Run with `pnpm research:rokuhan`.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { combine, placements } from '../src/research/rokuhan/combine';
import { allConnections } from '../src/research/rokuhan/connections';
import { gallerySvg, numberTiles, reportMarkdown } from '../src/research/rokuhan/report';
import {
  OPTION_A_FLEX_THREE_LANE_RULES,
  OPTION_A_RULES,
  OPTION_A_THREE_LANE_RULES,
  OPTION_B_RULES, OPTION_B_THREE_LANE_RULES, type Rules } from '../src/research/rokuhan/search';

const OUT = join(import.meta.dirname, '../docs/research/rokuhan');
const MAX_CONNECTIONS = 6;

/**
 * Option B keeps the plain names and IDs Z001… it was first published with; option A's files and IDs are marked A, and
 * option A with printed curves AF (option-a-flex-…, ZAF001…).
 */
function run(rules: Rules, lanes: number) {
  const flex = rules.option !== 'B' && rules.printed;
  const prefix = rules.option === 'B' ? '' : `option-${rules.option.toLowerCase()}${flex ? '-flex' : ''}-`;
  const started = Date.now();
  const c = allConnections(rules);
  const junctions = [...c.turnouts, ...c.crossings, ...c.crossovers];
  const tiles = numberTiles(combine(placements([...c.plain, ...junctions]), rules, MAX_CONNECTIONS), rules.option === 'B' ? 'Z' : `Z${rules.option}${flex ? 'F' : ''}`);
  const gallery = `${prefix}gallery-${lanes}-lanes.svg`;
  writeFileSync(join(OUT, gallery), gallerySvg(rules, tiles));
  writeFileSync(
    join(OUT, `${prefix}tile-variants-${lanes}-lanes.md`),
    reportMarkdown({
      title: `Rokuhan Z tile research, option ${rules.option}${flex ? ' with printed curves' : ''}, ${rules.grid.acrossFlats} mm hex, ${lanes} lanes: data`,
      rules,
      connections: { plain: c.plain, plainAll: c.plainAll, junctions },
      tiles,
      maxConnections: MAX_CONNECTIONS,
      gallery,
    }),
  );
  console.log(`option ${rules.option}${flex ? ' with printed curves' : ''}, ${lanes} lanes: ${tiles.length} tiles in ${((Date.now() - started) / 1000).toFixed(1)} s`);
}

mkdirSync(OUT, { recursive: true });
run(OPTION_A_RULES, 5);
run(OPTION_A_THREE_LANE_RULES, 3);
// Option A with printed curves and five lanes gives far too many tiles to review (thousands); three lanes only.
run(OPTION_A_FLEX_THREE_LANE_RULES, 3);
run(OPTION_B_RULES, 5);
run(OPTION_B_THREE_LANE_RULES, 3);
console.log(`written to ${OUT}`);
