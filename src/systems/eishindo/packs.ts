import { packTable, type Pack } from '../../catalog/packs';

// What each Eishindo item a layout can need comes as, from docs/background/eishindo-track-lineup.md. TGauge.com's
// catalog gives the item numbers; the counts are the pieces in its product photos, as no page states them.

const of = (code: string, qty: number) => ({ code, qty });

const defs: Pack[] = [
  { item: 'R-003', name: 'Straight 60 mm', contents: [of('S60', 3)] },
  { item: 'R-004', name: 'Curve R120 30°', contents: [of('R120-30', 3)] },
  { item: 'R-005', name: 'Curve R132.5 30°', contents: [of('R132.5-30', 3)] },
  { item: 'R-006', name: 'Curve R145 30°', contents: [of('R145-30', 3)] },
  { item: 'R-012', name: 'Straight 30 mm', contents: [of('S30', 4)] },
  { item: 'R-013', name: 'Curve R120 15°', contents: [of('R120-15', 4)] },
  { item: 'R-014', name: 'Curve R132.5 15°', contents: [of('R132.5-15', 4)] },
  { item: 'R-015', name: 'Curve R145 15°', contents: [of('R145-15', 4)] },
  { item: 'R-016', name: 'Turnout left, manual', contents: [of('T90L', 1)] },
  { item: 'R-017', name: 'Turnout right, manual', contents: [of('T90R', 1)] },
  { item: 'R-018', name: 'S-curve, left and right', contents: [of('SC90L', 1), of('SC90R', 1)] },
  { item: 'R-019', name: '90° crossing', contents: [of('X90', 1)] },
  { item: 'R-020-2', name: 'Flexible track 200 mm, grey', contents: [of('F200', 5)] },
  { item: 'R-023', name: 'Straight 120 mm', contents: [of('S120', 3)] },
  { item: 'R-024', name: 'Curve R157.5 15°', contents: [of('R157.5-15', 4)] },
  { item: 'R-025', name: 'Curve R157.5 30°', contents: [of('R157.5-30', 3)] },
  { item: 'R-029', name: '30° crossing', contents: [of('X30', 1)] },
];

/** The Eishindo items the parts list can need, by catalog number. */
export const EISHINDO_PACKS = packTable(defs);
