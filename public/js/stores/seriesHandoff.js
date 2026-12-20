/**
 * seriesHandoff - the albums the inventory hands to the Start screen to make a series of them (F110).
 *
 * The inventory leaves the albums here and goes to /start; the Start screen takes them once, when it opens, and puts them in its dock in the
 * same order. They live only in this visit of the page (no storage): a reload, or a second visit to /start, starts with an empty dock.
 */

let handed = []

/** @param {Object[]} albums - albums of the dock (models/inventorySeries.js `seriesAlbumOfItem`), in their order */
export function handSeriesAlbums(albums) {
    handed = Array.isArray(albums) ? [...albums] : []
}

/** @returns {Object[]} what was handed, once: the next call gives nothing */
export function takeSeriesAlbums() {
    const taken = handed
    handed = []
    return taken
}
