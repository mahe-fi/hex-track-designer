import { describe, expect, it } from 'vitest';
import { radiusLabel, tightestCurve, tightestCurveText, tileMinRadius } from './radius';
import { tileType } from './tiles';
import { KATO_N, ROKUHAN_Z, TEST_SYSTEMS } from '../testing/systems';
import { appSystem } from '../testing/appSystems';

const placed = (...typeIds: string[]) => typeIds.map((typeId) => ({ typeId }));

describe.each(TEST_SYSTEMS)('tight-radius info, $name', (sys) => {
  const system = appSystem(sys);

  it('has no tightest curve for straight track, scenery or an empty layout', () => {
    expect(tileMinRadius(system, tileType(system, 'straight'))).toBe(Infinity);
    expect(tightestCurve(system, placed('straight'))).toBeNull();
    expect(tightestCurve(system, [])).toBeNull();
  });

  it("compares the tightest curve with the system's safe radius", () => {
    const curve = tightestCurve(system, placed(...system.tiles.map((t) => t.id)))!;
    expect(curve.safeRadius).toBe(sys.safeRadius);
    expect(curve.belowSafe).toBe(curve.radius < sys.safeRadius);
  });
});

describe('tight-radius info, Hex TRAK', () => {
  const kato = appSystem(KATO_N);
  const min = (id: string) => tileMinRadius(kato, tileType(kato, id));

  it('finds the tightest radius on a tile, diverging routes included', () => {
    expect(min('curve-r216')).toBe(216);
    expect(min('curve-r249')).toBe(249);
    expect(min('turnout4-L')).toBe(481); // #4 turnout: R481 15°
    expect(min('turnout-compact-L')).toBe(150); // compact turnout: R150 45° then R315 15° (deck; docs/design.md §2)
  });

  it('takes the tightest over the layout, and flags Hex TRAK\'s R216 as tighter than KATO\'s R249', () => {
    expect(tightestCurve(kato, placed('straight', 'curve-r249'))).toEqual({ radius: 249, safeRadius: 249, belowSafe: false });
    expect(tightestCurve(kato, placed('curve-r249', 'curve-r216', 'curve-r249'))).toEqual({ radius: 216, safeRadius: 249, belowSafe: true });
  });

  it('says what the tightest curve is, with advice only below the safe radius', () => {
    expect(tightestCurveText({ radius: 249, safeRadius: 249, belowSafe: false })).toBe('Tightest curve R249.');
    expect(tightestCurveText({ radius: 216, safeRadius: 249, belowSafe: true })).toBe(
      "Tightest curve R216, tighter than R249, the radius vehicles that don't state their own minimum are sure to take. " +
        "Check your models' minimum radius.",
    );
  });
});

describe('tight-radius info, Z Hex Track 220', () => {
  const rokuhan = appSystem(ROKUHAN_Z);

  it('counts the printed curves, the inner R165.5 the tightest of the catalog', () => {
    expect(tileMinRadius(rokuhan, tileType(rokuhan, 'curve-r190'))).toBe(190.5);
    expect(tightestCurve(rokuhan, placed(...rokuhan.tiles.map((t) => t.id)))).toEqual({ radius: 165.5, safeRadius: 195, belowSafe: true });
  });
});

describe('radius labels', () => {
  it('writes whole millimetres without a decimal, and halves with one', () => {
    expect(radiusLabel(216)).toBe('R216');
    expect(radiusLabel(190.5)).toBe('R190.5');
    expect(radiusLabel(165.49999)).toBe('R165.5');
  });
});
