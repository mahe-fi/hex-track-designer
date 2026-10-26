/**
 * Write the ramp parts of an exported layout as JSON, for the CAD script (CAD/hextrak_cad.py) to build the spacers.
 * Run with `pnpm ramp-parts <layout.json> [ramp-parts.json]`; without an output file the JSON goes to stdout.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { layoutTextToRampParts } from '../src/bom/rampPartsFile';

const [input, output] = process.argv.slice(2);
if (!input) {
  console.error('Usage: pnpm ramp-parts <layout.json> [ramp-parts.json]');
  process.exit(2);
}

const result = layoutTextToRampParts(readFileSync(input, 'utf8'));
if ('error' in result) {
  console.error(`${input}: ${result.error}`);
  process.exit(1);
}
for (const why of result.dropped) console.error(`Dropped from the layout: ${why}`);
const json = JSON.stringify(result.parts, null, 2);
if (output) {
  writeFileSync(output, `${json}\n`);
  const spacers = result.parts.ramps.reduce((n, r) => n + r.spacers.length, 0);
  console.error(`${result.parts.ramps.length} ramps, ${spacers} spacers written to ${output}`);
  for (const r of result.parts.ramps) if (r.problem) console.error(`Ramp ${r.letter} doesn't work: ${r.problem}`);
} else {
  console.log(json);
}
