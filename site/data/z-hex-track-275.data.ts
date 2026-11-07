import { systemFacts, tileCatalog } from '../../src/site/catalog';
import { ROKUHAN_Z_L } from '../../src/systems/rokuhanZL';

/** Z Hex Track 275's figures and tile catalog, from the app's own data, when the site is built. */
export default {
  load: () => ({ facts: systemFacts(ROKUHAN_Z_L), catalog: tileCatalog(ROKUHAN_Z_L) }),
};
