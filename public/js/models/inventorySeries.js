/**
 * inventorySeries - a series made from albums of the inventory (F110), as pure rules.
 *
 * The person picks albums on the inventory screen, in the order they tap them, and takes them to the Start screen, where the series is named and
 * created (the same dock, the same «Create series»). An album of the inventory becomes an album of that dock here: the names, the year and the
 * cover the item keeps, and the query the series stores for it, written by the one writer of queries (models/albumQuery.js `toAlbumQuery`). The
 * Apple Music id goes into the query only when the item knows it (one stored by a series, or the one the catalog loaded it by): an item made by
 * hand without one is asked for by artist and title, never by an id that is not Apple's.
 */

import { toAlbumQuery } from './albumQuery.js'
import { appleIdOf } from './inventoryFromSeries.js'

/** The id an album of the dock takes when its item has no Apple Music id (each album is in the dock once, by its id). */
const INVENTORY_PREFIX = 'inventory:'

/**
 * @param {Object} item - an item of the inventory: { id, title, artist, year?, coverUrl?, albumData? }
 * @returns {{ id: string, title: string, artist: string, year: number|string|null, coverUrl: string|null,
 *   query: { artist: string, title: string, appleMusicId: string|null, year: number|string|null, coverUrl: string|null } }}
 */
export function seriesAlbumOfItem(item = {}) {
    const held = item.albumData || {}
    const appleId = appleIdOf(held) || appleIdOf(item)
    const { title, artist, year, coverUrl } = namesOf(item, held)
    const query = toAlbumQuery({ id: appleId, artist, title, year, coverUrl })
    return { id: appleId || `${INVENTORY_PREFIX}${item.id}`, title: query.title, artist: query.artist, year, coverUrl, query }
}

/** The names, the year and the cover of an item: its own first, then the album it holds. */
function namesOf(item, held) {
    const first = (field) => item[field] ?? held[field] ?? null
    return { title: first('title') || '', artist: first('artist') || '', year: first('year'), coverUrl: held.coverUrl || item.coverUrl || null }
}

/**
 * The albums picked, in the order they were picked, as albums of the dock. An id no longer in the inventory is left out.
 * @param {string[]} pickedIds - ids of inventory items, in the order they were picked
 * @param {Object[]} items - the items of the inventory
 */
export function seriesAlbumsOfPick(pickedIds = [], items = []) {
    const byId = new Map(items.map(item => [String(item.id), item]))
    return pickedIds.map(id => byId.get(String(id))).filter(Boolean).map(seriesAlbumOfItem)
}

/**
 * The pick after a tap on an album: in it, it goes out; not in it, it goes in at the end.
 * @param {string[]} pickedIds
 * @param {string} id
 * @returns {string[]} a new list
 */
export function togglePick(pickedIds = [], id) {
    const key = String(id)
    return pickedIds.includes(key) ? pickedIds.filter(other => other !== key) : [...pickedIds, key]
}
