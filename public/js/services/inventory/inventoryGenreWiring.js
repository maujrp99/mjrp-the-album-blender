/**
 * inventoryGenreWiring - the call of the genres of an album (F111) put together with the app's own server, as
 * inventoryValueWiring.js does for the values. Loaded only when the person reads genres (controllers/InventoryController.js).
 */

import { serverFetch } from '../../api/serverFetch.js'
import { createValueApi } from '../../api/valueApi.js'

const API_BASE = window.__api_base || '/api'

export const genreApi = createValueApi({ fetchServer: serverFetch, base: API_BASE })
