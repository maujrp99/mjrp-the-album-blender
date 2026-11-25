/**
 * inventoryValueWiring - where the value of the inventory is put together with its real sources
 * (F75; like services/inventory/inventoryWiring.js, the one place that knows which ones they are).
 *
 * Exports what the inventory asks about the values (GatedInventoryValues.js): the rates of the day, from the app's own
 * server and kept in the browser cache, and the Discogs values, whose reader is the module of a feature with a switch
 * (F93): it comes through the gate of the features (services/features/featureWiring.js) and only when the feature is on.
 * The gate asks the server for who is on the app (services/features/discogsServerLock.js, plugged in here, so the first
 * screen does not carry it); a visitor (the guest login) is never asked for.
 */

import { serverFetch } from '../../api/serverFetch.js'
import { createValueApi } from '../../api/valueApi.js'
import { cacheManager } from '../../cache/CacheManager.js'
import { loadFeature } from '../features/featureWiring.js'
import '../features/discogsServerLock.js' // plugs the question to the server into the gate: it comes down with the inventory
import { inventoryService } from './inventoryWiring.js'
import { GatedInventoryValues } from './GatedInventoryValues.js'

const API_BASE = window.__api_base || '/api'

export const inventoryValues = new GatedInventoryValues({
    loadReader: (options) => loadFeature('discogsValues', options),
    api: createValueApi({ fetchServer: serverFetch, base: API_BASE }),
    cache: cacheManager,
    inventory: inventoryService
})
