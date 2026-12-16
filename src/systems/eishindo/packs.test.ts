import { describe, expect, it } from 'vitest';
import { packIn } from '../../catalog/packs';
import { EISHINDO_PACKS } from './packs';
import { EISHINDO_PIECES } from './pieces';

const pack = (item: string) => packIn(EISHINDO_PACKS, item);

describe('Eishindo packs', () => {
  it('matches the TGauge.com catalog', () => {
    // From docs/background/eishindo-track-lineup.md: TGauge.com's item numbers, with the pieces in its product photos.
    expect(pack('R-012').contents).toEqual([{ code: 'S30', qty: 4 }]);
    expect(pack('R-003').contents).toEqual([{ code: 'S60', qty: 3 }]);
    expect(pack('R-023').contents).toEqual([{ code: 'S120', qty: 3 }]);
    expect(pack('R-013').contents).toEqual([{ code: 'R120-15', qty: 4 }]);
    expect(pack('R-004').contents).toEqual([{ code: 'R120-30', qty: 3 }]);
    expect(pack('R-014').contents).toEqual([{ code: 'R132.5-15', qty: 4 }]);
    expect(pack('R-005').contents).toEqual([{ code: 'R132.5-30', qty: 3 }]);
    expect(pack('R-015').contents).toEqual([{ code: 'R145-15', qty: 4 }]);
    expect(pack('R-006').contents).toEqual([{ code: 'R145-30', qty: 3 }]);
    expect(pack('R-024').contents).toEqual([{ code: 'R157.5-15', qty: 4 }]);
    expect(pack('R-025').contents).toEqual([{ code: 'R157.5-30', qty: 3 }]);
    expect(pack('R-018').contents).toEqual([
      { code: 'SC90L', qty: 1 },
      { code: 'SC90R', qty: 1 },
    ]);
    expect(pack('R-016').contents).toEqual([{ code: 'T90L', qty: 1 }]);
    expect(pack('R-017').contents).toEqual([{ code: 'T90R', qty: 1 }]);
    expect(pack('R-029').contents).toEqual([{ code: 'X30', qty: 1 }]);
    expect(pack('R-019').contents).toEqual([{ code: 'X90', qty: 1 }]);
    expect(pack('R-020-2').contents).toEqual([{ code: 'F200', qty: 5 }]);
  });

  it('sells every piece in the pack its item names', () => {
    for (const [code, piece] of Object.entries(EISHINDO_PIECES)) {
      expect(pack(piece.item).contents.map((c) => c.code), code).toContain(code);
    }
  });
});
