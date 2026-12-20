/**
 * inventoryFilter - which items the inventory screen shows for a search, a format, a status and a
 * genre, as a pure rule (F71, S-54; it was inside the controller; the genre is F111).
 */

import { ALL_STATUSES, countByStatus, passesStatusFilter } from './inventoryStatus.js'
import { ALL_GENRES, matchesGenre, matchesSubgenre } from './inventoryGenre.js'

const ALL_FORMATS = 'all'

/** The words a stored format may be written with, for each format of the filter. */
const FORMAT_WORDS = Object.freeze({
    vinyl: ['vinyl', 'lp'],
    cd: ['cd'],
    digital: ['digital'],
    dvd: ['dvd'],
    bluray: ['bluray'],
    cassette: ['cassette']
})

const lower = (text) => String(text ?? '').toLowerCase()

/** The search reads the title, the artist and the notes. */
function matchesSearch(item, search) {
    const wanted = lower(search).trim()
    if (!wanted) return true
    return [item.title, item.artist, item.notes].some(text => lower(text).includes(wanted))
}

/** An item with no format (one that came from a series) is in no format, only in "all". Several formats (F114): any of them. */
function matchesFormat(item, format) {
    const wanted = (Array.isArray(format) ? format : [format]).filter(value => value && value !== ALL_FORMATS)
    if (wanted.length === 0) return true
    const stored = lower(item.format)
    return wanted.some(one => (FORMAT_WORDS[one] || []).some(word => stored.includes(word)) || !Object.hasOwn(FORMAT_WORDS, one))
}

/**
 * The items that pass the filters, in the order given.
 * @param {Array<Object>} items
 * @param {{ search?: string, format?: string, ownership?: string, genre?: string, subgenre?: string }} [filters] - `subgenre`: the key of models/inventoryGenre.js `subgenreKeyOf`
 * @returns {Array<Object>} a new list
 */
export function filterInventory(items, { search = '', format = ALL_FORMATS, ownership = ALL_STATUSES, genre = ALL_GENRES, subgenre = ALL_GENRES } = {}) {
    return items.filter(item =>
        matchesSearch(item, search) && matchesFormat(item, format) && passesStatusFilter(item, ownership) && matchesGenre(item, genre) && matchesSubgenre(item, subgenre))
}

/**
 * The three counts of the header: how many items each status has among the ones that pass the
 * search, the format and the genre. The status filter is left out on purpose, so that choosing "Owned" does
 * not turn the other two into zero.
 * @returns {{ owned: number, 'not-owned': number, wishlist: number }}
 */
export function statusCountsFor(items, { search = '', format = ALL_FORMATS, genre = ALL_GENRES } = {}) {
    return countByStatus(filterInventory(items, { search, format, genre }))
}
