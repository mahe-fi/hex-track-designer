import { packTable, type Pack } from '../../catalog/packs';

// What each KATO item a layout can need comes as: its pieces and how many of each, from the pack column of the lineup
// tables in docs/background/kato-unitrack-lineup.md. The piece an item is bought for comes first; the rest come with it
// (the #4 turnouts' extra track, the second size in an assortment).

const of = (code: string, qty: number) => ({ code, qty });
/** The #4 turnouts' extra track, in both the left and the right pack. */
const TURNOUT4_EXTRAS = [of('S60L', 1), of('S60R', 1), of('R481-15-4', 1), of('S64', 2)];

const defs: Pack[] = [
  { item: '20-000', name: 'Straight 248 mm', contents: [of('S248', 4)] },
  { item: '20-010', name: 'Straight 186 mm', contents: [of('S186', 4)] },
  { item: '20-020', name: 'Straight 124 mm', contents: [of('S124', 4)] },
  { item: '20-030', name: 'Straight 64 mm', contents: [of('S64', 2)] },
  { item: '20-040', name: 'Straight 62 mm', contents: [of('S62', 4)] },
  { item: '20-041', name: 'Feeder straight 62 mm', contents: [of('S62F', 1)] },
  { item: '20-091', name: 'Short track assortment', contents: [of('S29', 8), of('S45.5', 2)] },
  { item: '20-092', name: 'Short track assortment B', contents: [of('S33', 4), of('S38', 4)] },
  { item: '20-150', name: 'Curve R718 15°', contents: [of('R718-15', 4)] },
  { item: '20-160', name: 'Curve R481 15°', contents: [of('R481-15', 4)] },
  { item: '20-140', name: 'Curve R381 30°', contents: [of('R381-30', 4)] },
  { item: '20-130', name: 'Curve R348 30°', contents: [of('R348-30', 4)] },
  { item: '20-132', name: 'Curve R348 45°', contents: [of('R348-45', 4)] },
  { item: '20-120', name: 'Curve R315 45°', contents: [of('R315-45', 4)] },
  { item: '20-121', name: 'Curve R315 15°', contents: [of('R315-15', 4)] },
  { item: '20-110', name: 'Curve R282 45°', contents: [of('R282-45', 4)] },
  { item: '20-111', name: 'Curve R282 15°', contents: [of('R282-15', 4)] },
  { item: '20-100', name: 'Curve R249 45°', contents: [of('R249-45', 4)] },
  { item: '20-101', name: 'Curve R249 15°', contents: [of('R249-15', 4)] },
  { item: '20-170', name: 'Curve R216 45°', contents: [of('R216-45', 4)] },
  { item: '20-171', name: 'Curve R216 15°', contents: [of('R216-15', 4)] },
  { item: '20-172', name: 'Curve R183 45° (compact)', contents: [of('R183-45', 4)] },
  { item: '20-174', name: 'Curve R150 45° (compact)', contents: [of('R150-45', 4)] },
  { item: '20-176', name: 'Curve R117 45° (compact)', contents: [of('R117-45', 4)] },
  { item: '20-220', name: '#4 turnout left', contents: [of('EP481-15L', 1), ...TURNOUT4_EXTRAS] },
  { item: '20-221', name: '#4 turnout right', contents: [of('EP481-15R', 1), ...TURNOUT4_EXTRAS] },
  { item: '20-202', name: '#6 turnout left', contents: [of('EP718-15L', 1)] },
  { item: '20-203', name: '#6 turnout right', contents: [of('EP718-15R', 1)] },
  { item: '20-222', name: '#2 wye turnout', contents: [of('EP481-15Y', 1)] },
  { item: '20-230', name: 'Double-track crossover left', contents: [of('SX248L', 1)] },
  { item: '20-231', name: 'Double-track crossover right', contents: [of('SX248R', 1)] },
  { item: '20-240', name: 'Compact turnout left', contents: [of('EP150-45L', 1)] },
  { item: '20-241', name: 'Compact turnout right', contents: [of('EP150-45R', 1)] },
];

/** The KATO items the parts list can need, by catalog number. */
export const KATO_N_PACKS = packTable(defs);
