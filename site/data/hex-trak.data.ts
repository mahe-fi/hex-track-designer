import { systemFacts, tileCatalog } from '../../src/site/catalog';
import { KATO_N } from '../../src/systems/katoN';

/** Hex TRAK's figures and tile catalog, from the app's own data, when the site is built. */
export default {
  load: () => ({ facts: systemFacts(KATO_N), catalog: tileCatalog(KATO_N) }),
};
