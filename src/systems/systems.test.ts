import { describe, expect, it } from 'vitest';
import { appSystem } from '../testing/appSystems';
import { gridOf, TEST_SYSTEMS } from '../testing/systems';

describe.each(TEST_SYSTEMS)('track system, $name', (sys) => {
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
    });
  });

  it('has a straight tile whose track crosses the hex, one across-flats long', () => {
    const straight = system.tiles.find((t) => t.id === 'straight')!;
    const piece = system.primitives.assembly(straight.primitives[0].prim).pieces[0];
    expect(piece.routes[0]).toEqual([{ kind: 'line', length: sys.acrossFlats }]);
  });
});
