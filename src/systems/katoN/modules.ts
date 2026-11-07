import type { ModuleRange } from '../types';

/**
 * Train Trax UK's laser-cut MDF modules (traintrax.co.uk/hex-trak, docs/background/README.md): 12 mm thick as the printed
 * tiles. Standard Modules come in packs of 3; Double-Height and Embankment Modules singly. An Embankment Module's deck
 * takes a straight or R216 curves on the centre lane.
 */
export const TRAIN_TRAX_MODULES: ModuleRange = {
  maker: 'Train Trax UK',
  material: 'MDF',
  standard: { name: 'Standard Modules', perPack: 3 },
  doubleHeight: { name: 'Double-Height Module' },
  embankment: { name: 'Embankment Module', tileTypes: ['straight', 'curve-r216'] },
};
