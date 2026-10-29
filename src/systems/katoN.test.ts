import { describe, expect, it } from 'vitest';
import { KATO_N } from './katoN';
import { gridOf, KATO_N as REFERENCE } from '../testing/systems';

describe('KATO N track system', () => {
  it('has the reference id, name and grid', () => {
    expect(KATO_N.id).toBe(REFERENCE.id);
    expect(KATO_N.name).toBe(REFERENCE.name);
    expect(KATO_N.grid).toEqual(gridOf(REFERENCE));
  });
});
