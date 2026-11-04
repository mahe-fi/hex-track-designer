import { describe, expect, it } from 'vitest';
import { ROKUHAN_PACKS } from './packs';
import { packIn } from '../../catalog/packs';

const pack = (item: string) => packIn(ROKUHAN_PACKS, item);

describe('Rokuhan packs', () => {
  it('matches the Rokuhan lineup (Classic Track)', () => {
    // From docs/background/rokuhan-track-lineup.md: pieces per pack, and the turnout's "turnout + 110 mm cut straight".
    expect(pack('R009').contents).toEqual([{ code: 'S220', qty: 4 }]);
    expect(pack('R001').contents).toEqual([{ code: 'S110', qty: 4 }]);
    expect(pack('R024').contents).toEqual([{ code: 'S55', qty: 2 }]);
    expect(pack('R030').contents).toEqual([{ code: 'S25', qty: 4 }]);
    expect(pack('R032').contents).toEqual([{ code: 'R195-30', qty: 6 }]);
    expect(pack('R033').contents).toEqual([{ code: 'R220-30', qty: 6 }]);
    expect(pack('R012').contents).toEqual([{ code: 'R490-13', qty: 2 }]);
    expect(pack('R016').contents).toEqual([{ code: 'R016', qty: 1 }]);
    expect(pack('R039').contents).toEqual([
      { code: 'EP490-13L', qty: 1 },
      { code: 'S110C', qty: 1 },
    ]);
    expect(pack('R040').contents).toEqual([
      { code: 'EP490-13R', qty: 1 },
      { code: 'S110C', qty: 1 },
    ]);
    expect(pack('R078').contents).toEqual([{ code: 'DX220', qty: 1 }]);
  });
});
