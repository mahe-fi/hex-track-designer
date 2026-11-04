import { systemFacts, tileCatalog } from '../../src/site/catalog';
import { ROKUHAN_Z_L } from '../../src/systems/rokuhanZL';

/** Rokuhan Z (L)'s figures and tile catalog, from the app's own data, when the site is built. */
export default {
  load: () => ({ facts: systemFacts(ROKUHAN_Z_L), catalog: tileCatalog(ROKUHAN_Z_L) }),
};
