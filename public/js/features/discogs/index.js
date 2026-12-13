/**
 * The Discogs values of the inventory, the module of the feature (F93 TASK-02, REQ-03, REQ-09; NFR-03; F75). Reached ONLY
 * through the registry of the features (features/registry.js), and only when the feature is on: with the switch off in the
 * CMS, or the server's lock off, this file and what it brings (the reader of the values) are never asked for.
 *
 * It is where the reader is put together with its real pieces: the app's own server through the one way the app calls it
 * (api/serverFetch.js, with the person's login), the browser cache with its time to live, and the InventoryService, which
 * writes the readings to the items.
 */
import { serverFetch } from '../../api/serverFetch.js'
import { createValueApi } from '../../api/valueApi.js'
import { cacheManager } from '../../cache/CacheManager.js'
import { inventoryService } from '../../services/inventory/inventoryWiring.js'
import { InventoryValueService } from './InventoryValueService.js'
import { readingWrites } from './keptReadings.js'
import { registerTexts } from '../../i18n/t.js'
import { en, pt } from './texts.js'
import { extendPublishedReserve } from '../../services/content/contentWiring.js'

// the words of the feature, in the two languages: here before anything of it is drawn
registerTexts('en', en)
registerTexts('pt', pt)
// and what the owner published for them in the Painel goes over them, as over any text of the site
extendPublishedReserve(en)

/** What the feature draws on the screens (stores/featureModules.js hands it to them). */
export { pieces } from './pieces.tsx'

/** What the feature gives the inventory's controller: the rules of a read value and of a run, and what the run says. */
export { value, run, command } from './parts.js'

const API_BASE = window.__api_base || '/api'

/** The reader of the Discogs values: one album, the run of «Update values», the readings kept. */
export const reader = new InventoryValueService({
    api: createValueApi({ fetchServer: serverFetch, base: API_BASE }),
    cache: cacheManager,
    // the reader asks who the person is and keeps what it read: the fields kept are the feature's (keptReadings.js)
    inventory: {
        get userId() { return inventoryService.userId },
        setReadings: (entries) => inventoryService.setItemFields(readingWrites(entries))
    }
})
