import { describe, expect, it } from 'vitest';
import { ROKUHAN_Z } from '.';
import { ROKUHAN_Z as REFERENCE } from '../../testing/systems';

describe('Z Hex Track 220 layout system', () => {
  it('has the reference id, hex system and track system', () => {
    expect(ROKUHAN_Z.id).toBe(REFERENCE.id);
    expect(ROKUHAN_Z.hex.name).toBe(REFERENCE.name);
    expect(ROKUHAN_Z.track.name).toBe(REFERENCE.track);
    expect(ROKUHAN_Z.hex.scale).toBe(REFERENCE.scale);
  });

  it('has the S220 straight that sets the hex size (option B: one S220 across the flats)', () => {
    expect(ROKUHAN_Z.pieces.S220.routes).toEqual([[{ kind: 'line', length: REFERENCE.acrossFlats }]]);
  });
});
