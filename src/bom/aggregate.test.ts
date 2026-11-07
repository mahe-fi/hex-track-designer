import { describe, expect, it } from 'vitest';
import { billOfMaterials, bomText } from './aggregate';
import { expandPiece } from './recipes';
import { pieceIn } from '../catalog/pieces';
import { KATO_N, ROKUHAN_Z, ROKUHAN_Z_L } from '../testing/systems';
import { appSystem } from '../testing/appSystems';

const system = appSystem(KATO_N);

const tiles = (...typeIds: string[]) => typeIds.map((typeId) => ({ typeId }));
const qty = (bom: ReturnType<typeof billOfMaterials>) => Object.fromEntries(bom.lines.map((l) => [l.code, l.qty]));

describe('recipes, Hex TRAK', () => {
  it('only offers pieces that exist, with the laid piece itself as the default', () => {
    for (const r of system.recipes) {
      expect(r.options[0].parts).toEqual([{ code: r.code, qty: 1 }]);
      for (const o of r.options) for (const p of o.parts) expect(() => pieceIn(system.pieces, p.code)).not.toThrow();
    }
  });

  it('keeps the same total length or angle in every option', () => {
    const extent = (code: string) => Number(code.match(/^S(\d+)/)?.[1] ?? code.match(/-(\d+)$/)?.[1]);
    for (const r of system.recipes) {
      for (const o of r.options) {
        expect(o.parts.reduce((sum, p) => sum + extent(p.code) * p.qty, 0)).toBe(extent(r.code));
      }
    }
  });

  it('expands a piece by preference, falling back to the default', () => {
    expect(expandPiece(system.recipes, 'S248', { S248: '2xS124' })).toEqual([{ code: 'S124', qty: 2 }]);
    expect(expandPiece(system.recipes, 'S248', { S248: 'nonsense' })).toEqual([{ code: 'S248', qty: 1 }]);
    expect(expandPiece(system.recipes, 'S29', {})).toEqual([{ code: 'S29', qty: 1 }]);
  });
});

describe('bill of materials, Hex TRAK', () => {
  it('counts individual KATO pieces, grouped and sorted by catalog number', () => {
    const bom = billOfMaterials(system, tiles('straight', 'straight-double', 'curve-double', 'turnout-compact-L'));
    expect(bom.hexes).toBe(4);
    expect(bom.lines.map((l) => [l.qty, l.code, l.item, l.group])).toEqual([
      [3, 'S248', '20-000', 'Straight track'],
      [1, 'S62', '20-040', 'Straight track'],
      [1, 'S29', '20-091', 'Straight track'],
      [1, 'S33', '20-092', 'Straight track'],
      [1, 'R249-45', '20-100', 'Curved track'],
      [1, 'R249-15', '20-101', 'Curved track'],
      [1, 'R315-15', '20-121', 'Curved track'],
      [1, 'R216-45', '20-170', 'Curved track'],
      [1, 'R216-15', '20-171', 'Curved track'],
      [1, 'EP150-45L', '20-240', 'Turnouts'],
    ]);
  });

  it('needs no track pieces for a scenery tile', () => {
    expect(billOfMaterials(system, tiles('scenery', 'scenery')).lines).toEqual([]);
    expect(qty(billOfMaterials(system, tiles('straight', 'scenery')))).toEqual({ S248: 1 });
  });

  it('applies recipe preferences to every tile', () => {
    const bom = billOfMaterials(system, tiles('straight', 'straight-triple', 'curve-r216', 'curve-r216'), {
      S248: 'S186+S62',
      'R216-45': '3xR216-15',
    });
    expect(qty(bom)).toEqual({ S186: 4, S62: 4, 'R216-15': 8 });
  });

  it('offers only the recipes for pieces in the layout', () => {
    expect(billOfMaterials(system, tiles('s-track-L')).recipes).toEqual([]);
    expect(billOfMaterials(system, tiles('curve-double')).recipes.map((r) => r.code)).toEqual(['R216-45', 'R249-45']);
    expect(billOfMaterials(system, tiles('straight', 'curve-r216')).recipes.map((r) => r.code)).toEqual(['S248', 'R216-45']);
  });

  it('is empty for an empty layout', () => {
    expect(billOfMaterials(system, [])).toEqual({ hexSystem: 'Hex TRAK', hexes: 0, lines: [], guides: [], included: [], recipes: [], vendor: 'KATO', packs: [], spares: [], tightest: null });
  });

  it('formats a plain-text list', () => {
    expect(bomText(billOfMaterials(system, tiles('straight', 's-track-L')))).toBe(
      [
        'Hex TRAK layout: 2 hexes',
        '',
        'Packs to buy:',
        '1 × KATO 20-000  Straight 248 mm (4 × S248)',
        '1 × KATO 20-160  Curve R481 15° (4 × R481-15)',
        'Spare pieces: 3 × S248, 2 × R481-15',
        '',
        'Pieces used:',
        '1 × S248       KATO 20-000  Straight 248 mm',
        '2 × R481-15    KATO 20-160  Curve R481 15°',
        '',
        // The S-track is two R481 15° curves: wider than KATO's R249, so no advice.
        'Tightest curve R481.',
      ].join('\n'),
    );
  });

  it("lists the #4 turnout's own S60 and R481-15 as included, not to buy", () => {
    const bom = billOfMaterials(system, tiles('turnout4-L', 'turnout4-R'));
    expect(qty(bom)).toEqual({ S62: 2, 'EP481-15L': 1, 'EP481-15R': 1 });
    expect(bom.included.map((l) => [l.code, l.qty])).toEqual([
      ['R481-15-4', 2],
      ['S60L', 1],
      ['S60R', 1],
    ]);
    expect(bomText(bom)).toContain('Included in the packs above, no need to buy:');
  });

  it("rounds up to packs: the #4 turnouts' packs bring their own extra track, and spares are counted", () => {
    // Each #4 tile: a turnout, its S60 and R481-15 (in the turnout's pack) and an S62 (a pack of 4).
    // Both packs hold S60L, S60R and 2 × S64, so one of each S60 and all four S64 are left over.
    const bom = billOfMaterials(system, tiles('turnout4-L', 'turnout4-R'));
    expect(bom.packs.map((p) => [p.item, p.packs])).toEqual([
      ['20-040', 1],
      ['20-220', 1],
      ['20-221', 1],
    ]);
    // In catalog order: S64 (20-030), S62 (20-040), then the turnouts' S60s.
    expect(bom.spares.map((s) => [s.code, s.qty])).toEqual([
      ['S64', 4],
      ['S62', 2],
      ['S60L', 1],
      ['S60R', 1],
    ]);
  });

  it('lists crossovers under turnouts, as KATO does (SX248 is a single crossover turnout)', () => {
    const groups = Object.fromEntries(billOfMaterials(system, tiles('crossover-L', 'straight')).lines.map((l) => [l.code, l.group]));
    expect(groups).toEqual({ S248: 'Straight track', SX248L: 'Turnouts' });
  });
});

describe('bill of materials, Z Hex Track 220', () => {
  const rokuhan = appSystem(ROKUHAN_Z);
  const bom = (...typeIds: string[]) => billOfMaterials(rokuhan, tiles(...typeIds));
  const rqty = (b: ReturnType<typeof billOfMaterials>) => Object.fromEntries(b.lines.map((l) => [l.code, l.qty]));

  it('lays each printed curve from one R016 flex track, and counts the flex tracks bent on each guide shape', () => {
    // Triple curve: three printed curves (docs/z-hex-track.md §4), R165.5, R190.5 and R215.5; plus a plain R190.5 curve.
    const b = bom('curve-triple', 'curve-r190');
    expect(rqty(b)).toEqual({ R016: 4 });
    expect(b.guides).toEqual([
      { name: 'R165.5 60°', qty: 1 },
      { name: 'R190.5 60°', qty: 2 },
      { name: 'R215.5 60°', qty: 1 },
    ]);
    expect(b.packs.map((p) => [p.item, p.packs])).toEqual([['R016', 4]]);
  });

  it('counts the lane-change curve guides by hand, as they are mirror images that cannot be turned over', () => {
    expect(bom('lane-curve-L', 'lane-curve-R', 'lane-curve-L').guides).toEqual([
      { name: 'S43.3 + R165.5 60°, left', qty: 2 },
      { name: 'S43.3 + R165.5 60°, right', qty: 1 },
    ]);
  });

  it('counts a turnout as the turnout pack, its cut straight included, and an R490-13° return', () => {
    // Study §4: straight route turnout + S110, diverging route turnout + R490-13°.
    const b = bom('turnout-L', 'turnout-R');
    expect(rqty(b)).toEqual({ 'EP490-13L': 1, 'EP490-13R': 1, 'R490-13': 2 });
    expect(b.included.map((l) => [l.code, l.qty, l.includedWith])).toEqual([['S110C', 2, 'R039 / R040']]);
    expect(b.packs.map((p) => [p.item, p.packs])).toEqual([
      ['R012', 1],
      ['R039', 1],
      ['R040', 1],
    ]);
    expect(b.spares).toEqual([]);
    expect(b.guides).toEqual([]);
  });

  it('buys 220 mm straights in packs of 4, or as 110 mm straights by choice', () => {
    const five = tiles('straight', 'straight', 'straight', 'straight', 'straight-offset');
    expect(billOfMaterials(rokuhan, five).packs.map((p) => [p.item, p.packs])).toEqual([['R009', 2]]);
    const halves = billOfMaterials(rokuhan, five, { S220: '2xS110' });
    expect(rqty(halves)).toEqual({ S110: 10 });
    expect(halves.packs.map((p) => [p.item, p.packs])).toEqual([['R001', 3]]);
  });

  it('lists one guide of each shape in the copied text, as the guides are tools, not parts of the tile', () => {
    expect(bomText(bom('curve-r190'))).toContain('Printed bending guides, one of each: R190.5 60° (1 flex track)');
    expect(bomText(bom('curve-triple', 'curve-r190'))).toContain(
      'Printed bending guides, one of each: R165.5 60° (1 flex track), R190.5 60° (2 flex tracks), R215.5 60° (1 flex track)',
    );
  });
});

describe('bill of materials, Z Hex Track 275', () => {
  const zl = appSystem(ROKUHAN_Z_L);
  const rqty = (b: ReturnType<typeof billOfMaterials>) => Object.fromEntries(b.lines.map((l) => [l.code, l.qty]));
  const packs = (b: ReturnType<typeof billOfMaterials>) => b.packs.map((p) => [p.item, p.packs]);

  it('counts a small layout by hand: pieces, the cut straight with its turnout, and packs', () => {
    // Straight: S220 + S55. Two curves R195: 2 × (2 × S25 + 2 × R195-30°). Turnout: S55, turnout, R490-13° and its S110
    // cut straight. Double crossover: DX220 + 2 × S55. So 1 S220, 4 S55, 4 S25, 4 R195-30°, 1 R490-13°, 1 turnout, 1
    // DX220. Packs: S220 in 4s (1), S55 in 2s (2), S25 in 4s (1), R195-30° in 6s (1), R490-13° in 2s (1).
    const b = billOfMaterials(zl, tiles('straight', 'curve-r195', 'curve-r195', 'turnout-L', 'double-crossover'));
    expect(rqty(b)).toEqual({ S220: 1, S55: 4, S25: 4, 'R195-30': 4, 'R490-13': 1, 'EP490-13L': 1, DX220: 1 });
    expect(b.included.map((l) => [l.code, l.qty])).toEqual([['S110C', 1]]);
    expect(packs(b)).toEqual([
      ['R009', 1],
      ['R012', 1],
      ['R024', 2],
      ['R030', 1],
      ['R032', 1],
      ['R039', 1],
      ['R078', 1],
    ]);
    expect(b.guides).toEqual([]);
  });

  it('counts the lane-change curve as 2 × S25, one R195-30° and one R220-30°', () => {
    const b = billOfMaterials(zl, tiles('lane-curve-L', 'lane-curve-R'));
    expect(rqty(b)).toEqual({ S25: 4, 'R195-30': 2, 'R220-30': 2 });
    expect(packs(b)).toEqual([
      ['R030', 1],
      ['R032', 1],
      ['R033', 1],
    ]);
  });

  it('buys the straight as S220 + S55, or by choice as 2 × S110 + S55 or 5 × S55', () => {
    // Five straights: 5 S220 (2 packs of 4) and 5 S55 (3 packs of 2); as halves 10 S110 (3 packs of 4); as S55s, 25 (13).
    const five = tiles('straight', 'straight', 'straight', 'straight', 'straight-offset');
    const plain = billOfMaterials(zl, five);
    expect(rqty(plain)).toEqual({ S220: 5, S55: 5 });
    expect(packs(plain)).toEqual([
      ['R009', 2],
      ['R024', 3],
    ]);
    const halves = billOfMaterials(zl, five, { S220: '2xS110' });
    expect(rqty(halves)).toEqual({ S110: 10, S55: 5 });
    expect(packs(halves)).toEqual([
      ['R001', 3],
      ['R024', 3],
    ]);
    const shorts = billOfMaterials(zl, five, { S220: '4xS55' });
    expect(rqty(shorts)).toEqual({ S55: 25 });
    expect(packs(shorts)).toEqual([['R024', 13]]);
  });
});

describe('joints to check in the copied parts list', () => {
  it('lists the joints after the pieces, under their own heading', () => {
    const system = appSystem(KATO_N);
    const tiles = [{ id: 'a', typeId: 'straight', q: 0, r: 0, rotation: 0, level: 0 }];
    const text = bomText(billOfMaterials(system, tiles), { jointsOff: ['1 joint has track ends more than 2 mm apart.', 'A and B: 2.3 mm'] });
    expect(text).toContain('\n\nJoints to check:\n1 joint has track ends more than 2 mm apart.\nA and B: 2.3 mm');
    expect(bomText(billOfMaterials(system, tiles))).not.toContain('Joints to check');
  });
});
