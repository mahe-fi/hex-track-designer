import { systemFacts, tileCatalog } from '../../src/site/catalog';
import { EISHINDO_T } from '../../src/systems/eishindoT';

/** T Hex Track 180's figures and tile catalog, from the app's own data, when the site is built. */
export default {
  load: () => ({ facts: systemFacts(EISHINDO_T), catalog: tileCatalog(EISHINDO_T) }),
};
