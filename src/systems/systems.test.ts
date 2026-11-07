import { describe, expect, it } from 'vitest';
import { appSystem } from '../testing/appSystems';
import { gridOf, TEST_SYSTEMS } from '../testing/systems';

describe.each(TEST_SYSTEMS)('layout system, $name', (sys) => {
  const system = appSystem(sys);

  it('has the reference grid and sizes', () => {
    expect(system.grid).toEqual(gridOf(sys));
    expect(system.sizes).toEqual({
      levelSpacing: sys.levelSpacing,
      tileThickness: sys.tileThickness,
      postSide: sys.postSide,
      trackHalfWidth: sys.trackHalfWidth,
      curveDrag: sys.curveDrag,
      defaultGradeLimit: sys.defaultGradeLimit,
      safeRadius: sys.safeRadius,
      jointTolerance: sys.jointTolerance,
    });
  });

  it('has a straight tile whose track crosses the hex, one across-flats of straight pieces end to end', () => {
    const straight = system.tiles.find((t) => t.id === 'straight')!;
    const segments = system.primitives.assembly(straight.primitives[0].prim).pieces.flatMap((p) => p.routes[0]);
    expect(segments.every((s) => s.kind === 'line')).toBe(true);
    expect(segments.reduce((sum, s) => sum + (s.kind === 'line' ? s.length : 0), 0)).toBeCloseTo(sys.acrossFlats, 9);
  });

  it('says what every kind of primitive is, for the palette, in sections it lists', () => {
    for (const kind of system.primitives.kinds) {
      const f = system.primitives.features[kind];
      expect(f, kind).toBeDefined();
      if (f.section) expect(system.primitives.sections, kind).toContain(f.section);
    }
  });

  it('gives every kind of plain track a ramp spacer shape', () => {
    for (const kind of system.primitives.plainTrack) expect(system.primitives.spacerShapes[kind], kind).toBeDefined();
  });

  it('sells every piece in the pack of its own catalog number, which holds it', () => {
    for (const p of Object.values(system.pieces)) {
      expect(system.packs[p.item]?.contents.map((c) => c.code), p.code).toContain(p.code);
    }
  });

  it('has packs of known pieces, each listed once, filed under their own catalog number', () => {
    for (const [item, p] of Object.entries(system.packs)) {
      expect(p.item).toBe(item);
      const codes = p.contents.map((c) => c.code);
      expect(new Set(codes).size, item).toBe(codes.length);
      for (const code of codes) expect(system.pieces[code], `${item}: ${code}`).toBeDefined();
      for (const c of p.contents) expect(c.qty, `${item}: ${c.code}`).toBeGreaterThan(0);
    }
  });
});
