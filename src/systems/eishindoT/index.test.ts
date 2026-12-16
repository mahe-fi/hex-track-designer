import { describe, expect, it } from 'vitest';
import { EISHINDO_T } from '.';
import { EISHINDO_T as REFERENCE } from '../../testing/systems';

describe('T Hex Track 180 layout system', () => {
  it('has the reference id, hex system and track system', () => {
    expect(EISHINDO_T.id).toBe(REFERENCE.id);
    expect(EISHINDO_T.hex.name).toBe(REFERENCE.name);
    expect(EISHINDO_T.track.name).toBe(REFERENCE.track);
    expect(EISHINDO_T.hex.scale).toBe(REFERENCE.scale);
  });

  it('needs no loose parts at tile joints: every Eishindo end carries its own joiner', () => {
    expect(EISHINDO_T.joints).toBeUndefined();
  });
});
