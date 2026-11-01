import { describe, expect, it } from 'vitest';
import { ROKUHAN_Z } from '.';
import { ROKUHAN_Z as REFERENCE } from '../../testing/systems';

describe('Rokuhan Z track system', () => {
  it('has the reference id and name', () => {
    expect(ROKUHAN_Z.id).toBe(REFERENCE.id);
    expect(ROKUHAN_Z.name).toBe(REFERENCE.name);
  });

  it('has the S220 straight that sets the hex size (option B: one S220 across the flats)', () => {
    expect(ROKUHAN_Z.pieces.S220.routes).toEqual([[{ kind: 'line', length: REFERENCE.acrossFlats }]]);
  });
});
