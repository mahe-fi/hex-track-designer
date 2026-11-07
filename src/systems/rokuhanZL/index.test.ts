import { describe, expect, it } from 'vitest';
import { ROKUHAN_Z_L } from '.';
import { ROKUHAN_Z_L as REFERENCE } from '../../testing/systems';

describe('Z Hex Track 275 layout system', () => {
  it('has the reference id, hex system and track system', () => {
    expect(ROKUHAN_Z_L.id).toBe(REFERENCE.id);
    expect(ROKUHAN_Z_L.hex.name).toBe(REFERENCE.name);
    expect(ROKUHAN_Z_L.track.name).toBe(REFERENCE.track);
    expect(ROKUHAN_Z_L.hex.scale).toBe(REFERENCE.scale);
  });

  it('has the four stock pieces option A adds to the lineup: S25, S55, R195-30° and R220-30°', () => {
    // docs/background/rokuhan-track-lineup.md.
    expect(ROKUHAN_Z_L.pieces.S25.routes).toEqual([[{ kind: 'line', length: 25 }]]);
    expect(ROKUHAN_Z_L.pieces.S55.routes).toEqual([[{ kind: 'line', length: 55 }]]);
    expect(ROKUHAN_Z_L.pieces['R195-30'].routes).toEqual([[{ kind: 'arc', radius: 195, angle: 30 }]]);
    expect(ROKUHAN_Z_L.pieces['R220-30'].routes).toEqual([[{ kind: 'arc', radius: 220, angle: 30 }]]);
  });
});
