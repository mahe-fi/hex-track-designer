import { describe, expect, it } from 'vitest';
import { packsToBuy } from './packs';
import { appSystem } from '../testing/appSystems';
import { KATO_N, MADE_UP } from '../testing/systems';

const kato = appSystem(KATO_N);
const need = (counts: Record<string, number>) => new Map(Object.entries(counts));
const bought = (counts: Record<string, number>, system = kato) => {
  const { packs, spares } = packsToBuy(system, need(counts));
  return {
    packs: Object.fromEntries(packs.map((p) => [p.item, p.packs])),
    spares: Object.fromEntries(spares.map((s) => [s.code, s.qty])),
  };
};

describe('rounding up to packs, Hex TRAK', () => {
  it('buys whole packs and counts what is left over', () => {
    expect(bought({ S248: 5 })).toEqual({ packs: { '20-000': 2 }, spares: { S248: 3 } }); // 2 × 4 = 8, 3 left
    expect(bought({ S248: 4 })).toEqual({ packs: { '20-000': 1 }, spares: {} });
    expect(bought({})).toEqual({ packs: {}, spares: {} });
  });

  it('buys assortments for whichever of their sizes needs more packs', () => {
    // 20-091: 8 × S29 + 2 × S45.5. Nine S29 need two packs, which bring 4 S45.5; five S45.5 need three.
    expect(bought({ S29: 9 })).toEqual({ packs: { '20-091': 2 }, spares: { S29: 7, 'S45.5': 4 } });
    expect(bought({ S29: 1, 'S45.5': 5 })).toEqual({ packs: { '20-091': 3 }, spares: { S29: 23, 'S45.5': 1 } });
  });

  it("uses the track that comes with #4 turnouts before buying more, and doesn't buy a turnout for a spare part", () => {
    // A left #4 turnout tile: the turnout, its S60L and R481-15. The pack also holds an S60R and two S64.
    expect(bought({ 'EP481-15L': 1, S60L: 1, 'R481-15-4': 1 })).toEqual({
      packs: { '20-220': 1 },
      spares: { S60R: 1, S64: 2 },
    });
    // Three S64 with one turnout: two come with it, so one pack of 2 (20-030) more, leaving one spare.
    expect(bought({ 'EP481-15L': 1, S64: 3 })).toEqual({
      packs: { '20-030': 1, '20-220': 1 },
      spares: { S60L: 1, S60R: 1, 'R481-15-4': 1, S64: 1 },
    });
  });

  it('lists packs in catalog order with what one holds', () => {
    const { packs } = packsToBuy(kato, need({ 'R216-15': 1, S248: 1 }));
    expect(packs).toEqual([
      { item: '20-000', name: 'Straight 248 mm', packs: 1, contents: [{ code: 'S248', qty: 4 }] },
      { item: '20-171', name: 'Curve R216 15°', packs: 1, contents: [{ code: 'R216-15', qty: 4 }] },
    ]);
  });
});

describe('rounding up to packs, made-up system', () => {
  it("uses the system's own packs", () => {
    // Its straights come in pairs and its curves one at a time: 3 S200 need 2 packs, leaving one.
    expect(bought({ S200: 3, R173: 2 }, appSystem(MADE_UP))).toEqual({ packs: { 'T-1': 2, 'T-3': 2 }, spares: { S200: 1 } });
  });
});
