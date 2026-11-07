import { systemFacts, tileCatalog } from '../../src/site/catalog';
import { ROKUHAN_Z } from '../../src/systems/rokuhanZ';

/** Z Hex Track 220's figures and tile catalog, from the app's own data, when the site is built. */
export default {
  load: () => ({ facts: systemFacts(ROKUHAN_Z), catalog: tileCatalog(ROKUHAN_Z) }),
};
