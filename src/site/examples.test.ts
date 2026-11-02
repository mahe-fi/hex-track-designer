import { describe, expect, it } from 'vitest';
import { levelSupports } from '../bom/levelSupports';
import { checkConnections } from '../state/connections';
import { readDoc, systemOf } from '../state/document';
import { rampHeights, rampStates } from '../state/ramps';

// The example layouts the documentation site offers for download (site/public/examples/): each must open cleanly and
// be a finished layout, as a visitor would expect of an example.

const examples = import.meta.glob<unknown>('../../site/public/examples/*.json', { eager: true, import: 'default' });

describe.each(Object.entries(examples))('example layout %s', (_file, data) => {
  const result = readDoc(data);

  it('opens with nothing dropped', () => {
    expect(result.dropped).toEqual([]);
  });

  it('has every track end joined, its ramps working and not too steep, and every raised tile supported', () => {
    const doc = result.doc;
    const system = systemOf(doc);
    const states = rampStates(system, doc);
    expect(states.map((s) => s.problem)).toEqual(states.map(() => null));
    expect(states.flatMap((s) => s.tiles).filter((t) => t.steep)).toEqual([]);
    const ends = checkConnections(system, doc.tiles, rampHeights(system, doc, states));
    expect(ends.filter((e) => e.status !== 'connected')).toEqual([]);
    expect(levelSupports(system, doc).unsupported).toEqual([]);
  });
});
