import { describe, expect, it } from 'vitest';
import { billOfMaterials } from '../bom/aggregate';
import {
  chooseScale,
  drawingPage,
  footprintLabel,
  lengthLabel,
  paginate,
  partsRows,
  scaleBarLength,
  type PartsRow,
} from './pages';
import { KATO_N, ROKUHAN_Z } from '../testing/systems';
import { tileJoints } from '../bom/joints';
import type { PlacedTile } from '../state/layout';
import { appSystem } from '../testing/appSystems';

const system = appSystem(KATO_N);

describe('drawing page', () => {
  it('turns A4 to landscape for a wide layout, leaving 12 mm margins and a 22 mm title block', () => {
    // 297 - 2 × 12 = 273 wide; 210 - 2 × 12 - 22 = 164 high.
    expect(drawingPage({ width: 500, height: 290 })).toEqual({
      orientation: 'landscape',
      page: { width: 297, height: 210 },
      area: { width: 273, height: 164 },
    });
  });

  it('keeps A4 upright for a tall or square layout', () => {
    // 210 - 24 = 186 wide; 297 - 24 - 22 = 251 high.
    expect(drawingPage({ width: 290, height: 500 })).toMatchObject({ orientation: 'portrait', area: { width: 186, height: 251 } });
    expect(drawingPage({ width: 300, height: 300 }).orientation).toBe('portrait');
  });
});

describe('drawing scale', () => {
  const area = { width: 273, height: 164 };

  it('picks the largest standard scale that fits', () => {
    // 500 mm in 273 mm needs 1:1.8, so 1:5 fits.
    expect(chooseScale({ width: 500, height: 290 }, area)).toBe(5);
    // 3 m in 273 mm needs 1:11, so the next standard scale is 1:20.
    expect(chooseScale({ width: 3000, height: 1000 }, area)).toBe(20);
    // 1.8 m tall in 164 mm needs 1:11 too, even though the width would fit at 1:10.
    expect(chooseScale({ width: 2000, height: 1800 }, area)).toBe(20);
  });

  it('uses a scale that fits exactly', () => {
    // 2730 mm at 1:10 is exactly the 273 mm available.
    expect(chooseScale({ width: 2730, height: 100 }, area)).toBe(10);
  });

  it('falls back to a whole 1:N beyond 1:200', () => {
    // 100 m in 273 mm needs 1:366.3.
    expect(chooseScale({ width: 100_000, height: 1000 }, area)).toBe(367);
  });

  it('labels a scale bar with a round length at least 30 mm long on paper', () => {
    expect(scaleBarLength(5)).toBe(200); // 40 mm on paper; 100 mm would be 20 mm
    expect(scaleBarLength(10)).toBe(500); // 50 mm; 250 mm would be 25 mm
    expect(scaleBarLength(25)).toBe(1000); // 40 mm
    expect(scaleBarLength(200)).toBe(10_000); // 50 mm
    expect(scaleBarLength(1000)).toBe(10_000); // the longest bar, even if short on paper
  });
});

describe('labels', () => {
  it('writes lengths in mm below a metre, in metres from there', () => {
    expect(lengthLabel(250)).toBe('250 mm');
    expect(lengthLabel(1000)).toBe('1 m');
    expect(lengthLabel(2500)).toBe('2.5 m');
  });

  it('writes the footprint in metres to the centimetre', () => {
    expect(footprintLabel({ width: 1240, height: 859.1 })).toBe('1.24 × 0.86 m');
  });
});

describe('printed parts list, Hex TRAK', () => {
  it('lists the packs to buy and the spares, the pieces by group, pieces included in packs, then the build options', () => {
    // Two straights built as 2 × S124 each; each #4 turnout tile adds an S62 and its turnout,
    // whose pack also holds an R481-15 and an S60 (left or right).
    const tiles = ['straight', 'straight', 'turnout4-L', 'turnout4-R'].map((typeId) => ({ typeId }));
    const prefs = { S248: '2xS124' };
    expect(partsRows(billOfMaterials(system, tiles, prefs), prefs)).toEqual([
      { kind: 'heading', text: 'Packs to buy' },
      { kind: 'pack', qty: 1, item: '20-020', name: 'Straight 124 mm', contents: '4 × S124' },
      { kind: 'pack', qty: 1, item: '20-040', name: 'Straight 62 mm', contents: '4 × S62' },
      { kind: 'pack', qty: 1, item: '20-220', name: '#4 turnout left', contents: 'EP481-15L, S60L, S60R, R481-15-4, 2 × S64' },
      { kind: 'pack', qty: 1, item: '20-221', name: '#4 turnout right', contents: 'EP481-15R, S60L, S60R, R481-15-4, 2 × S64' },
      { kind: 'note', text: 'Spare pieces: 4 × S64, 2 × S62, 1 × S60L, 1 × S60R' },
      { kind: 'heading', text: 'Pieces used' },
      { kind: 'group', text: 'Straight track' },
      { kind: 'part', qty: 4, code: 'S124', item: '20-020', description: 'Straight 124 mm' },
      { kind: 'part', qty: 2, code: 'S62', item: '20-040', description: 'Straight 62 mm' },
      { kind: 'group', text: 'Turnouts' },
      { kind: 'part', qty: 1, code: 'EP481-15L', item: '20-220', description: '#4 turnout left R481 15°' },
      { kind: 'part', qty: 1, code: 'EP481-15R', item: '20-221', description: '#4 turnout right R481 15°' },
      { kind: 'heading', text: 'Included in the packs above, no need to buy' },
      { kind: 'note', text: '2 × R481-15-4: comes with 20-220 / 20-221' },
      { kind: 'note', text: '1 × S60L: comes with 20-220 / 20-221' },
      { kind: 'note', text: '1 × S60R: comes with 20-220 / 20-221' },
      { kind: 'heading', text: 'Build options' },
      { kind: 'note', text: '248 mm straights: 2× S124 (20-020)' },
      { kind: 'note', text: 'Packs are rounded up from the pieces used; the spares are what is left over.' },
      // The #4 turnouts diverge on R481.
      { kind: 'heading', text: 'Curves' },
      { kind: 'note', text: 'Tightest curve R481.' },
    ]);
  });

  it('shows the default build option when none was chosen, or the choice is unknown', () => {
    const rows = partsRows(billOfMaterials(system, [{ typeId: 'straight' }]), { S248: 'nonsense' });
    expect(rows).toContainEqual({ kind: 'note', text: '248 mm straights: 1× S248 (20-000)' });
  });

  it('says so when there is no track', () => {
    expect(partsRows(billOfMaterials(system, []), {})).toEqual([
      { kind: 'heading', text: 'Packs to buy' },
      { kind: 'note', text: 'No track.' },
    ]);
  });
});

describe('printed parts list, Z Hex Track 220', () => {
  const rokuhan = appSystem(ROKUHAN_Z);

  it('ends with the printed bending guides, the tightest curve and the tile joints', () => {
    const tiles: PlacedTile[] = [
      { id: 'a', typeId: 'curve-double-outer', q: 0, r: 0, rotation: 0, level: 0 },
      { id: 'b', typeId: 'straight', q: -1, r: 0, rotation: 0, level: 0 },
    ];
    const joints = tileJoints(rokuhan, { tiles, ramps: [], gradeLimit: 5 });
    const rows = partsRows(billOfMaterials(rokuhan, tiles), {}, { joints });
    expect(rows.slice(-6)).toEqual([
      { kind: 'heading', text: 'Printed bending guides' },
      { kind: 'note', text: 'One of each, to bend the flex track on: R190.5 60° (1 flex track), R215.5 60° (1 flex track)' },
      // R190.5 is tighter than R195, the radius Märklin users treat as safe for long coaches.
      { kind: 'heading', text: 'Curves' },
      {
        kind: 'note',
        text:
          "Tightest curve R190.5, tighter than R195, the radius vehicles that don't state their own minimum are sure to " +
          "take. Check your models' minimum radius.",
      },
      { kind: 'heading', text: 'Tile joints' },
      {
        kind: 'note',
        text:
          '1 joint between tiles, each with 2 metal rail joiners and 1 plastic roadbed joiner. The joiners taken off the ' +
          "tiles' track ends can be used; spares: Rokuhan A012, 10 metal + 10 plastic joiners.",
      },
    ]);
  });
});

describe('parts list pages', () => {
  const part = (code: string): PartsRow => ({ kind: 'part', qty: 1, code, item: '', description: '' });
  const heading: PartsRow = { kind: 'heading', text: 'H' };
  const group: PartsRow = { kind: 'group', text: 'G' };
  const codes = (pages: PartsRow[][]) => pages.map((p) => p.map((r) => (r.kind === 'part' ? r.code : r.kind)));

  it('fills each page up to the limit', () => {
    expect(codes(paginate([part('a'), part('b'), part('c'), part('d'), part('e')], 2))).toEqual([['a', 'b'], ['c', 'd'], ['e']]);
  });

  it('moves titles that would end a page onto the next, with their rows', () => {
    expect(codes(paginate([part('a'), part('b'), heading, group, part('c')], 4))).toEqual([['a', 'b'], ['heading', 'group', 'c']]);
  });

  it('keeps a page of titles only, rather than looping forever', () => {
    expect(codes(paginate([heading, group, part('a')], 2))).toEqual([['heading'], ['group', 'a']]);
  });

  it('has no pages for no rows', () => {
    expect(paginate([], 10)).toEqual([]);
  });
});
