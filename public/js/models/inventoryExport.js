/**
 * inventoryExport - the inventory as a table to download (F127, S-95): one row per album, the columns the MJRP asked for, and the
 * same table written as CSV. Pure: items and readers in, plain values out; the words (status, format, where a genre or a value came from)
 * and the titles of the columns are the caller's, from the dictionary, so this file holds no text shown to the person.
 *
 * A cell is { kind, value }:
 *   'text'    value is a string ('' when the item has none)
 *   'number'  value is a number, or null
 *   'date'    value is a Date (the day, at 00:00 UTC), or null
 * The spreadsheet (utils/xlsxFile.js) and the CSV both read these cells, so a value is decided once.
 */

import { genresOfItem } from './inventoryGenre.js'
import { statusOf } from './inventoryStatus.js'
import { BASE_CURRENCY, ValueOrigin, convert, roundToCents } from './inventoryValue.js'

/** The columns, in order: each code names its title in the dictionary (`inventory.export.column.<code>`). */
export const EXPORT_COLUMNS = Object.freeze([
    'artist', 'album', 'year', 'status', 'format',
    'genre', 'family', 'subgenre', 'styles', 'genreSource',
    'value', 'currency', 'valueOrigin', 'valueReadAt',
    'purchasePrice', 'purchaseDate', 'condition', 'rating', 'notes',
    'addedAt', 'catalogUrl', 'spotifyUrl'
])

const text = (value) => ({ kind: 'text', value: typeof value === 'string' ? value.trim() : (value === null || value === undefined ? '' : String(value)) })
const number = (value) => ({ kind: 'number', value: typeof value === 'number' && Number.isFinite(value) ? value : null })
const date = (value) => ({ kind: 'date', value: dayOf(value) })

/** A moment as milliseconds: a Firestore timestamp, a Date, a number or an ISO text (a day written alone is that day, whatever the zone). */
function millisOf(value) {
    if (typeof value === 'number') return value
    if (value instanceof Date) return value.getTime()
    if (typeof value === 'string') {
        const day = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim())
        return day ? Date.UTC(Number(day[1]), Number(day[2]) - 1, Number(day[3])) : new Date(value).getTime()
    }
    if (typeof value?.toMillis === 'function') return value.toMillis()
    return typeof value?.seconds === 'number' ? value.seconds * 1000 : null
}

/** A moment as the day it fell on (00:00 UTC). null when it is none. */
export function dayOf(value) {
    if (value === null || value === undefined || value === '') return null
    const ms = millisOf(value)
    if (typeof ms !== 'number' || !Number.isFinite(ms)) return null
    const moment = new Date(ms)
    return new Date(Date.UTC(moment.getUTCFullYear(), moment.getUTCMonth(), moment.getUTCDate()))
}

const yearOf = (item) => {
    const year = Number(item.year ?? item.albumData?.year)
    return Number.isInteger(year) && year > 0 ? year : null
}

/** The value of an item in the chosen currency: { amount, currency } or null. A reading in a currency with no rate today stays in its own. */
function valueIn(value, money) {
    if (!value?.origin || typeof value.amount !== 'number') return null
    const from = value.currency || BASE_CURRENCY
    const to = money?.currency || BASE_CURRENCY
    const converted = convert(value.amount, from, to, money?.rates ?? null)
    return converted === null ? { amount: roundToCents(value.amount), currency: from } : { amount: roundToCents(converted), currency: to }
}

/** Where a value came from, as a code: 'yours' (the person wrote it), or the way the catalogue priced it ('suggestion', 'lowest_for_sale'). */
const valueOriginCode = (value) => (!value?.origin ? null : value.origin === ValueOrigin.YOURS ? ValueOrigin.YOURS : (value.basis || value.origin))

const catalogUrlOf = (item, value) => {
    const url = value?.release?.url ?? item.value?.release?.url
    return typeof url === 'string' && /^https:\/\//.test(url) ? url : ''
}

const spotifyUrlOf = (item) => {
    if (typeof item.spotifyUrl === 'string' && item.spotifyUrl) return item.spotifyUrl
    return typeof item.spotifyId === 'string' && item.spotifyId ? `https://open.spotify.com/album/${item.spotifyId}` : ''
}

const priceOf = (item) => (typeof item.purchasePrice === 'number' ? item.purchasePrice : (item.purchasePrice ? Number(item.purchasePrice) : null))
const ratingOf = (item) => (typeof item.averages?.rating === 'number' ? Math.round(item.averages.rating * 100) / 100 : null)
/** The day the catalogue read a value; none for a value the person wrote. */
const readDayOf = (value) => (value?.origin && value.origin !== ValueOrigin.YOURS ? value.readAt : null)

/** The genre columns: the genres shown, the family and subgenre of the map, the styles, where they came from. */
function genreCells(item, classify, word) {
    const genres = genresOfItem(item)
    const place = genres.genres.length > 0 ? classify(genres.genres, String(item.artist ?? '')) : null
    return [text(genres.genres.join(', ')), text(place?.family ?? ''), text(place?.subgenre ?? ''), text(genres.styles.join(', ')), text(word('genreSource', genres.source))]
}

/** The value columns: the value in the chosen currency, the currency, where it came from, the day it was read. */
function valueCells(value, money, word) {
    const shown = valueIn(value, money)
    return [number(shown?.amount ?? null), text(shown?.currency ?? ''), text(word('valueOrigin', valueOriginCode(value))), date(readDayOf(value))]
}

/** One row, in the order of EXPORT_COLUMNS. */
function rowOf(item, { valueOf, money, classify, word }) {
    const value = valueOf(item)
    return [
        text(item.artist), text(item.title), number(yearOf(item)), text(word('status', statusOf(item))), text(word('format', item.format)),
        ...genreCells(item, classify, word),
        ...valueCells(value, money, word),
        number(priceOf(item)), date(item.purchaseDate), text(item.condition), number(ratingOf(item)), text(item.notes),
        date(item.addedToInventory ?? item.createdAt), text(catalogUrlOf(item, value)), text(spotifyUrlOf(item))
    ]
}

const compareText = (a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' })

/**
 * The table of the whole inventory.
 * @param {Object[]} items - the items of the inventory (all of them: the filters of the screen do not apply)
 * @param {Object} readers
 * @param {(item: Object) => Object|null} [readers.valueOf] - the value of an item as models/inventoryValue.js gives it, or null
 * @param {{ currency: string, rates: Object|null }} [readers.money] - the currency chosen on the screen and today's rates
 * @param {(genres: string[], artist: string) => { family?: string, subgenre?: string }|null} [readers.classify] - the family and subgenre of a
 *        genre (the genre map, F119), or nothing while the app has no map
 * @param {(kind: string, code: string) => string} readers.words - the word of a code: kind 'status' | 'format' | 'genreSource' | 'valueOrigin'
 * @returns {{ columns: string[], rows: Array<Array<{ kind: string, value: unknown }>> }}
 */
export function exportTable(items, { valueOf = () => null, money = null, classify = () => null, words }) {
    const word = (kind, code) => (code ? words(kind, code) || code : '')
    const sorted = [...(Array.isArray(items) ? items : [])].sort((a, b) =>
        compareText(String(a.artist ?? ''), String(b.artist ?? '')) || (yearOf(a) ?? 0) - (yearOf(b) ?? 0) || compareText(String(a.title ?? ''), String(b.title ?? '')))
    const rows = sorted.map(item => rowOf(item, { valueOf, money, classify, word }))
    return { columns: [...EXPORT_COLUMNS], rows }
}

/** A day as ISO text (2026-12-20): what every spreadsheet reads as a date. */
const isoDay = (day) => (day ? day.toISOString().slice(0, 10) : '')

/**
 * The table as CSV text, with the byte order mark (so Excel reads the accents) and one line per row.
 * The Portuguese way by default: «;» between the fields and the comma for the cents, as Excel in Portuguese opens it.
 * @param {string[]} titles - the titles of the columns, in the order of the table
 * @param {Array<Array<{ kind: string, value: unknown }>>} rows
 * @param {{ separator?: string, decimal?: string }} [style]
 */
export function toCsv(titles, rows, { separator = ';', decimal = ',' } = {}) {
    const field = (raw) => {
        const value = String(raw)
        return /["\r\n]/.test(value) || value.includes(separator) ? `"${value.replace(/"/g, '""')}"` : value
    }
    const cell = ({ kind, value }) => {
        if (kind === 'number') return value === null ? '' : String(value).replace('.', decimal)
        if (kind === 'date') return isoDay(value)
        return field(value)
    }
    const lines = [titles.map(field).join(separator), ...rows.map(row => row.map(cell).join(separator))]
    return `\uFEFF${lines.join('\r\n')}\r\n`
}

/** The name of the file: «album-blender-inventory-2026-12-20.xlsx», the day being the person's own. */
export function exportFileName(stem, extension, now = new Date()) {
    const pad = (n) => String(n).padStart(2, '0')
    return `${stem}-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.${extension}`
}
