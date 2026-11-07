import { describe, expect, it } from 'vitest';
import { levelSupports } from '../bom/levelSupports';
import { checkConnections } from '../state/connections';
import { readDoc, systemOf } from '../state/document';
import { offJoints } from '../state/jointFit';
import { rampHeights, rampStates } from '../state/ramps';

// The example layouts the documentation site offers for download (site/public/examples/): each must open cleanly and
// be buildable. Warnings a real layout may carry are allowed: open ends (stub sidings) and steep ramp tiles.

const examples = import.meta.glob<unknown>('../../site/public/examples/*.json', { eager: true, import: 'default' });

describe.each(Object.entries(examples))('example layout %s', (_file, data) => {
  const result = readDoc(data);

  it('opens with nothing dropped', () => {
    expect(result.dropped).toEqual([]);
  });

  it('has working ramps, no mismatched track ends, and every raised tile supported', () => {
    const doc = result.doc;
    const system = systemOf(doc);
    const states = rampStates(system, doc);
    expect(states.map((s) => s.problem)).toEqual(states.map(() => null));
    const ends = checkConnections(system, doc.tiles, rampHeights(system, doc, states));
    expect(ends.filter((e) => e.status === 'mismatch')).toEqual([]);
    expect(levelSupports(system, doc).unsupported).toEqual([]);
  });

  it('has no track joint further off than its system allows', () => {
    const doc = result.doc;
    const system = systemOf(doc);
    expect(offJoints(system, doc.tiles, rampHeights(system, doc, rampStates(system, doc)))).toEqual([]);
  });
});
