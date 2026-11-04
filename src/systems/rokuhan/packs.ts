import { packTable, type Pack } from '../../catalog/packs';

// What each Rokuhan item a layout can need comes as (Classic Track), from the pieces-per-pack and contents columns of
// docs/background/rokuhan-track-lineup.md. The piece an item is bought for comes first.

const of = (code: string, qty: number) => ({ code, qty });

const defs: Pack[] = [
  { item: 'R001', name: 'Straight 110 mm', contents: [of('S110', 4)] },
  { item: 'R024', name: 'Straight 55 mm', contents: [of('S55', 2)] },
  { item: 'R030', name: 'Straight 25 mm', contents: [of('S25', 4)] },
  { item: 'R009', name: 'Straight 220 mm', contents: [of('S220', 4)] },
  { item: 'R032', name: 'Curve R195 30°', contents: [of('R195-30', 6)] },
  { item: 'R033', name: 'Curve R220 30°', contents: [of('R220-30', 6)] },
  { item: 'R012', name: 'Curve R490 13°', contents: [of('R490-13', 2)] },
  { item: 'R016', name: 'Flexible track 330 mm', contents: [of('R016', 1)] },
  { item: 'R039', name: '110 mm turnout left', contents: [of('EP490-13L', 1), of('S110C', 1)] },
  { item: 'R040', name: '110 mm turnout right', contents: [of('EP490-13R', 1), of('S110C', 1)] },
  { item: 'R078', name: 'Double crossover', contents: [of('DX220', 1)] },
];

/** The Rokuhan items the parts list can need, by catalog number. */
export const ROKUHAN_PACKS = packTable(defs);
