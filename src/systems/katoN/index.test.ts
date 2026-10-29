import { describe, expect, it } from 'vitest';
import { KATO_N } from '.';
import { gridOf, KATO_N as REFERENCE } from '../../testing/systems';

describe('KATO N track system', () => {
  it('has the reference id, name and grid', () => {
    expect(KATO_N.id).toBe(REFERENCE.id);
    expect(KATO_N.name).toBe(REFERENCE.name);
    expect(KATO_N.grid).toEqual(gridOf(REFERENCE));
  });

  it('has the reference sizes for levels, posts, clearance, curve drag and grade limit', () => {
    expect(KATO_N.sizes).toEqual({
      levelSpacing: REFERENCE.levelSpacing,
      tileThickness: REFERENCE.tileThickness,
      postSide: REFERENCE.postSide,
      trackHalfWidth: REFERENCE.trackHalfWidth,
      curveDrag: REFERENCE.curveDrag,
      defaultGradeLimit: REFERENCE.defaultGradeLimit,
    });
  });

  it('has the S248 straight that sets the hex size (the deck: one S248 across the flats)', () => {
    expect(KATO_N.pieces.S248.routes).toEqual([[{ kind: 'line', length: REFERENCE.acrossFlats }]]);
  });
});
