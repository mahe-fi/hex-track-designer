import { describe, expect, it } from 'vitest';
import { tileType } from '../catalog/tiles';
import { appSystem } from '../testing/appSystems';
import { KATO_N, TEST_SYSTEMS } from '../testing/systems';
import { systemFacts, tileCatalog, tileSvg } from './catalog';

describe.each(TEST_SYSTEMS)('documentation site data, $name', (sys) => {
  const system = appSystem(sys);

  it('gives the system its names and figures from the sources', () => {
    const f = systemFacts(system);
    expect(f.name).toBe(`${sys.name} · ${sys.track}`);
    expect([f.hexName, f.scale, f.trackName]).toEqual([sys.name, sys.scale, sys.track]);
    expect(f.acrossFlats).toBe(sys.acrossFlats);
    expect(f.hexEdge).toBeCloseTo(sys.hexEdge, 2);
    expect(f.lanes).toBe(sys.laneOffsets.length);
    expect(f.laneSpacing).toBe(sys.laneSpacing);
    expect(f.tileThickness).toBe(sys.tileThickness);
    expect(f.levelSpacing).toBe(sys.levelSpacing);
    expect(f.defaultGradeLimit).toBe(sys.defaultGradeLimit);
    expect(f.safeRadius).toBe(sys.safeRadius);
  });

  it('lists every tile of the catalog once, a mirror image under its original', () => {
    const listed = tileCatalog(system).flatMap((g) => g.tiles);
    const covered = listed.flatMap((t) => [t.id, ...(tileType(system, t.id).companionId ? [tileType(system, t.id).companionId!] : [])]);
    expect([...covered].sort()).toEqual(system.tiles.map((t) => t.id).sort());
    expect(new Set(covered).size).toBe(covered.length);
  });

  it('names each mirror image beside its original', () => {
    for (const t of tileCatalog(system).flatMap((g) => g.tiles)) {
      const companion = tileType(system, t.id).companionId;
      expect(t.mirrorName).toBe(companion ? tileType(system, companion).name : undefined);
    }
  });

  it('draws each tile as a hex with a bed and a rail line per track route', () => {
    for (const t of system.tiles) {
      const svg = tileSvg(system, t);
      expect(svg.match(/class="hex"/g)).toHaveLength(1);
      expect(svg.match(/class="bed( flex)?"/g)?.length ?? 0).toBe(svg.match(/class="rail( flex)?"/g)?.length ?? 0);
    }
  });
});

describe('documentation site data, Hex TRAK', () => {
  const system = appSystem(KATO_N);
  const tile = (id: string) => tileCatalog(system).flatMap((g) => g.tiles).find((t) => t.id === id)!;

  it('gives a straight tile one 248 mm straight (the Hex TRAK deck)', () => {
    expect(tile('straight').pieces).toEqual([{ item: '20-000', description: 'Straight 248 mm', qty: 1 }]);
  });

  it('gives the compact turnout S29 + turnout + S62 + S33, and R315-15 on its diverging leg (the deck)', () => {
    const items = tile('turnout-compact-L').pieces.map((p) => `${p.qty}× ${p.item}`).sort();
    expect(items).toEqual(['1× 20-040', '1× 20-091', '1× 20-092', '1× 20-121', '1× 20-240'].sort());
    expect(tile('turnout-compact-L').mirrorName).toBe('Compact turnout, right');
  });

  it('gives the scenery tile no track and no picture of track', () => {
    expect(tile('scenery').pieces).toEqual([]);
    expect(tile('scenery').svg).not.toContain('class="bed');
  });

  it('heads the tabs with sections by tab and section', () => {
    const headings = tileCatalog(system).map((g) => g.heading);
    expect(headings[0]).toBe('Straight');
    expect(headings[headings.length - 1]).toBe('Scenery');
    expect(headings.some((h) => h.startsWith('Turnout: '))).toBe(true);
  });
});
