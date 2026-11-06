import { describe, expect, it } from 'vitest';
import { KATO_N } from '.';
import { KATO_N as REFERENCE } from '../../testing/systems';

describe('Hex TRAK layout system', () => {
  it('has the reference id, hex system and track system', () => {
    expect(KATO_N.id).toBe(REFERENCE.id);
    expect(KATO_N.hex.name).toBe(REFERENCE.name);
    expect(KATO_N.track.name).toBe(REFERENCE.track);
    expect(KATO_N.hex.scale).toBe(REFERENCE.scale);
  });


  it('has the S248 straight that sets the hex size (the deck: one S248 across the flats)', () => {
    expect(KATO_N.pieces.S248.routes).toEqual([[{ kind: 'line', length: REFERENCE.acrossFlats }]]);
  });
});
