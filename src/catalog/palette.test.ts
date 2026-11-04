import { describe, expect, it } from 'vitest';
import { paletteTabs, tileTab, trackCount, usesFlex, type PaletteTab } from './palette';
import { tileType } from './tiles';
import { KATO_N, ROKUHAN_Z, ROKUHAN_Z_L, TEST_SYSTEMS } from '../testing/systems';
import { appSystem } from '../testing/appSystems';

const ALL = { tracks: 'all', flex: true } as const;
const ids = (tab: PaletteTab | undefined) => tab?.groups.flatMap((g) => g.tiles.map((t) => t.id));

// The rules of milestone Z.6 (docs/rokuhan-z-scale.md): six tabs by a tile's strongest feature (crossing > turnout >
// lane change > curve > straight, scenery for no track), one entry per left/right pair, simplest first.

describe.each(TEST_SYSTEMS)('palette, $name', (sys) => {
  const system = appSystem(sys);
  const tabs = paletteTabs(system, ALL);

  it('shows every tile once, a left/right pair as its original only', () => {
    const shown = tabs.flatMap((tab) => ids(tab)!);
    expect(new Set(shown).size).toBe(shown.length);
    const withMirrors = shown.flatMap((id) => [id, tileType(system, id).companionId ?? id]);
    expect([...new Set(withMirrors)].sort()).toEqual(system.tiles.map((t) => t.id).sort());
    expect(shown.every((id) => !tileType(system, id).mirrored)).toBe(true);
  });

  it('keeps the tab order and counts each tab', () => {
    const order = ['Straight', 'Curve', 'Lane change', 'Turnout', 'Crossing', 'Scenery'];
    expect(tabs.map((tab) => order.indexOf(tab.label))).toEqual([...tabs.map((tab) => order.indexOf(tab.label))].sort((a, b) => a - b));
    for (const tab of tabs) expect(tab.count).toBe(ids(tab)!.length);
  });

  it('shows only tiles with the chosen number of tracks, and scenery whatever the choice', () => {
    for (const tracks of [1, 2, 3] as const) {
      const shown = paletteTabs(system, { tracks, flex: true }).flatMap((tab) => ids(tab)!.map((id) => tileType(system, id)));
      for (const t of shown) {
        const n = trackCount(system, t);
        expect(n === 0 || (tracks === 3 ? n >= 3 : n === tracks), t.id).toBe(true);
      }
      expect(shown.some((t) => t.primitives.length === 0)).toBe(true);
    }
  });

  it('shows nothing when no tile is listed', () => {
    expect(paletteTabs(system, { ...ALL, only: new Set() })).toEqual([]);
  });

  it('hides tiles with flex track when flex track is off', () => {
    const shown = paletteTabs(system, { tracks: 'all', flex: false }).flatMap((tab) => ids(tab)!);
    expect(shown.filter((id) => usesFlex(system, tileType(system, id)))).toEqual([]);
  });
});

describe('palette, KATO N', () => {
  const kato = appSystem(KATO_N);
  const tabs = paletteTabs(kato, ALL);
  const tab = (label: string) => tabs.find((t) => t.label === label);

  it('has the six tabs where it had eleven, the crossovers under Crossing', () => {
    expect(tabs.map((t) => t.label)).toEqual(['Straight', 'Curve', 'Lane change', 'Turnout', 'Crossing', 'Scenery']);
  });

  it('files a tile under its strongest track', () => {
    expect(tileTab(kato, tileType(kato, 'curve-r216-outer-straight-L'))).toBe('curve');
    expect(tileTab(kato, tileType(kato, 's-track-curve-L'))).toBe('lane-change');
    expect(tileTab(kato, tileType(kato, 's-track-wide-two-curves-L'))).toBe('lane-change');
    expect(tileTab(kato, tileType(kato, 'turnout4-s-track-L'))).toBe('turnout');
    expect(tileTab(kato, tileType(kato, 'crossover-parallel-L'))).toBe('crossing');
    expect(tileTab(kato, tileType(kato, 'scenery'))).toBe('scenery');
  });

  it('puts the turnouts in sections: #4, #6, compact and wye', () => {
    expect(tab('Turnout')!.groups.map((g) => g.section)).toEqual(['#4', '#6', 'Compact', 'Wye']);
    const section = (id: string) => tab('Turnout')!.groups.find((g) => g.tiles.some((t) => t.id === id))?.section;
    expect(section('turnout4-curve-L')).toBe('#4');
    expect(section('turnout6-s-track-L')).toBe('#6');
    expect(section('wye-ladder')).toBe('Wye');
  });

  it('puts the simplest first: fewest pieces, then the widest curve', () => {
    // One S248 each, then two, then three.
    expect(ids(tab('Straight'))).toEqual(['straight', 'straight-offset', 'straight-double', 'straight-outer-lanes', 'straight-triple']);
    // R249-45 + R249-15 and R216-45 + R216-15 are two pieces each: the wider R249 first.
    expect(ids(tab('Curve'))!.slice(0, 2)).toEqual(['curve-r249', 'curve-r216']);
  });

  it('counts a crossover as two tracks and a turnout as one', () => {
    expect(trackCount(kato, tileType(kato, 'crossover-parallel-L'))).toBe(3);
    expect(trackCount(kato, tileType(kato, 'turnout4-L'))).toBe(1);
    expect(trackCount(kato, tileType(kato, 'turnout4-parallel-L'))).toBe(2);
  });

  it('shows only the listed tiles, a left/right pair as its original when either hand is listed, and no scenery', () => {
    const tabs = paletteTabs(kato, { ...ALL, only: new Set(['turnout4-R', 'straight']) });
    expect(tabs.flatMap((t) => ids(t))).toEqual(['straight', 'turnout4-L']);
    expect(tabs.map((t) => t.count)).toEqual([1, 1]);
  });

  it('has no flex track', () => {
    expect(kato.tiles.some((t) => usesFlex(kato, t))).toBe(false);
  });
});

describe('palette, Rokuhan Z', () => {
  const rokuhan = appSystem(ROKUHAN_Z);

  it("shows 97 entries for its 154 tiles: the research's 39 symmetric tiles and 57 left/right pairs, and scenery", () => {
    const tabs = paletteTabs(rokuhan, ALL);
    expect(tabs.reduce((n, t) => n + t.count, 0)).toBe(97);
    expect(tabs.map((t) => t.label)).toEqual(['Straight', 'Curve', 'Lane change', 'Turnout', 'Crossing', 'Scenery']);
  });

  it('marks the tiles with printed curves as flex, and hides them all, curve tab and all, when flex track is off', () => {
    expect(usesFlex(rokuhan, tileType(rokuhan, 'curve-r190'))).toBe(true);
    expect(usesFlex(rokuhan, tileType(rokuhan, 'turnout-L'))).toBe(false);
    const tabs = paletteTabs(rokuhan, { tracks: 'all', flex: false });
    expect(tabs.map((t) => t.label)).toEqual(['Straight', 'Lane change', 'Turnout', 'Crossing', 'Scenery']);
    expect(ids(tabs.find((t) => t.label === 'Crossing'))).toEqual(['double-crossover', 'double-crossover-straight']);
  });

  it('files the double crossover with a curve under Crossing, as three tracks', () => {
    const t = tileType(rokuhan, 'double-crossover-curve-L');
    expect(tileTab(rokuhan, t)).toBe('crossing');
    expect(trackCount(rokuhan, t)).toBe(3);
  });
});

describe('palette, Rokuhan Z (L)', () => {
  const zl = appSystem(ROKUHAN_Z_L);

  it("files its 54 tiles as the research does: 5 straight, 7 curve, 12 lane change, 8 turnout and 2 crossing entries", () => {
    // docs/research/rokuhan, option A: 14 symmetric tiles and 20 left/right pairs, one entry each; plus scenery.
    const tabs = paletteTabs(zl, ALL);
    expect(tabs.map((t) => [t.label, t.count])).toEqual([
      ['Straight', 5],
      ['Curve', 7],
      ['Lane change', 12],
      ['Turnout', 8],
      ['Crossing', 2],
      ['Scenery', 1],
    ]);
  });

  it('has no flex track, so the palette has no flex track switch to show', () => {
    expect(zl.tiles.some((t) => usesFlex(zl, t))).toBe(false);
  });
});
