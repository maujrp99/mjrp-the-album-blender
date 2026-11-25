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

/** What the feature draws on the screens (stores/featureModules.js hands it to them). */
export { pieces } from './pieces.tsx'

const API_BASE = window.__api_base || '/api'

/** The reader of the Discogs values: one album, the run of «Update values», the readings kept. */
export const reader = new InventoryValueService({
    api: createValueApi({ fetchServer: serverFetch, base: API_BASE }),
    cache: cacheManager,
    inventory: inventoryService
})
