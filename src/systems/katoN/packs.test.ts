import { describe, expect, it } from 'vitest';
import { KATO_N_PACKS } from './packs';
import { packIn } from '../../catalog/packs';

const pack = (item: string) => packIn(KATO_N_PACKS, item);

describe('Hex TRAK packs', () => {
  it('matches the KATO lineup for the packs that are not plain packs of 4', () => {
    // From docs/background/kato-unitrack-lineup.md.
    expect(pack('20-091').contents).toEqual([
      { code: 'S29', qty: 8 },
      { code: 'S45.5', qty: 2 },
    ]);
    expect(pack('20-092').contents).toEqual([
      { code: 'S33', qty: 4 },
      { code: 'S38', qty: 4 },
    ]);
    expect(pack('20-030').contents).toEqual([{ code: 'S64', qty: 2 }]);
    expect(pack('20-041').contents).toEqual([{ code: 'S62F', qty: 1 }]);
    // #4 turnout: turnout + S64 ×2, R481-15 ×1, S60L ×1, S60R ×1.
    expect(pack('20-221').contents).toEqual([
      { code: 'EP481-15R', qty: 1 },
      { code: 'S60L', qty: 1 },
      { code: 'S60R', qty: 1 },
      { code: 'R481-15-4', qty: 1 },
      { code: 'S64', qty: 2 },
    ]);
    expect(pack('20-222').contents).toEqual([{ code: 'EP481-15Y', qty: 1 }]); // the wye's legs are not included
    expect(pack('20-000').contents).toEqual([{ code: 'S248', qty: 4 }]);
  });
});
