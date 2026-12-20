/**
 * inventoryGenre - the genres of an inventory item, as pure rules (F111, S-85; the reference of F124).
 *
 * An item keeps two things, apart, so that a reading never touches what the person wrote:
 *   genreRead      what was read: { genres, styles, source: 'reference' | 'first' | 'second' | null, catalog, reference, readAt }
 *                  `source`: 'reference' is the reference asked before the catalogues, Wikipedia (F124: the genres of the album's page);
 *                  'first' is the first catalogue, Discogs (genres and styles); 'second' is Apple Music (one broad genre)
 *                  `reference` says what the reference answered: 'found' | 'not_found' | 'failed'; absent in a reading made before F124
 *                  `catalog` says what the first catalogue (Discogs) answered: 'found' | 'not_found' | 'off' | 'failed' | 'not_asked'
 *   genresWritten  the genres the person wrote (a list), or null
 * The genres shown are the written ones when there are any, else the read ones. The reference comes first: a reading made before
 * it, or when it did not answer, is read again; then Discogs: an item read only from Apple Music is read again while Discogs did not
 * say «no such album».
 */

import { catalogGenresOf } from './albumType.js'
import { classifyGenre } from './genreFamilies.js'

/** Where the genres shown came from: the first catalogue asked (genres and styles), the second (one broad genre), or the person. */
export const GENRE_SOURCES = Object.freeze({ REFERENCE: 'reference', FIRST: 'first', SECOND: 'second', YOU: 'you' })
/** What the reference (Wikipedia) may answer. */
const REFERENCE_OUTCOMES = new Set(['found', 'not_found', 'failed'])
/** The filter that lets every item through. */
export const ALL_GENRES = 'all'
/** The filter, and the section, of the items with no genre yet. */
export const NO_GENRE = 'none'

const MAX_GENRES = 10
const MAX_GENRE_CHARS = 60
/** Apple Music adds «Music» to every album: it says nothing of the album. */
const NOT_A_GENRE = new Set(['music'])

const isText = (value) => typeof value === 'string' && value.trim().length > 0

/** Trimmed, no empty ones, no repeats (case aside), at most MAX_GENRES, each cut to MAX_GENRE_CHARS. */
function cleanNames(names) {
    const seen = new Set()
    const kept = []
    for (const name of Array.isArray(names) ? names : []) {
        if (!isText(name)) continue
        const clean = name.trim().slice(0, MAX_GENRE_CHARS)
        const key = clean.toLowerCase()
        if (seen.has(key) || NOT_A_GENRE.has(key)) continue
        seen.add(key)
        kept.push(clean)
        if (kept.length === MAX_GENRES) break
    }
    return kept
}

/**
 * What the item keeps of the genres an album brought from the search (Apple Music's `genreNames`), when it is added.
 * @param {Object} album - the album as the app has it: `genres`, or `raw.attributes.genreNames`, or `genreNames`
 * @param {string} readAt - ISO time
 * @returns {Object|null} a genreRead, or null when the album brought none
 */
export function genreReadFromAlbum(album, readAt) {
    const genres = cleanNames(catalogGenresOf(album))
    return genres.length > 0 ? { genres, styles: [], source: GENRE_SOURCES.SECOND, catalog: 'not_asked', readAt } : null
}

/**
 * What the item keeps of an answer of the server (POST /album-genres), as the one reader of the app's server gives it (api/serverResult.js).
 * @param {{ kind: string, data?: Object }} result - kind 'found' | 'not_found' | 'failed' | 'legacy' …
 * @param {string} readAt - ISO time
 * @returns {Object|null} a genreRead; null when the answer is not a found or a not found (nothing is kept, the item is read again next time)
 */
export function genreReadFromAnswer(result, readAt) {
    if (result?.kind !== 'found' && result?.kind !== 'not_found') return null
    const data = result.data || {}
    const catalog = isText(data.catalog) ? data.catalog : 'not_asked'
    const reference = REFERENCE_OUTCOMES.has(data.reference) ? data.reference : 'failed'
    if (result.kind === 'not_found') return { genres: [], styles: [], source: null, catalog, reference, readAt }
    const source = [GENRE_SOURCES.REFERENCE, GENRE_SOURCES.FIRST].includes(data.source) ? data.source : GENRE_SOURCES.SECOND
    return { genres: cleanNames(data.genres), styles: cleanNames(data.styles), source, catalog, reference, readAt }
}

/**
 * The genres of an item as the screen shows them.
 * @returns {{ genres: string[], styles: string[], source: 'first' | 'second' | 'you' | null }}
 */
export function genresOfItem(item) {
    const written = cleanNames(item?.genresWritten)
    const read = item?.genreRead
    if (written.length > 0) return { genres: written, styles: cleanNames(read?.styles), source: GENRE_SOURCES.YOU }
    const genres = cleanNames(read?.genres)
    return { genres, styles: cleanNames(read?.styles), source: genres.length > 0 ? read.source : null }
}

/** Whether the person wrote the genres of this item (a reading never changes them). */
export const hasGenresWritten = (item) => cleanNames(item?.genresWritten).length > 0

/**
 * Whether «Read genres» reads this item: never one whose genres the person wrote; every one not read
 * yet; one read before the reference (F124) or when it did not answer; and one read from Apple Music
 * only, while Discogs did not answer «no such album».
 */
export function needsGenreRead(item) {
    if (cleanNames(item?.genresWritten).length > 0) return false
    const read = item?.genreRead
    if (!read) return true
    if (read.reference === undefined || read.reference === 'failed') return true
    if (read.source === GENRE_SOURCES.REFERENCE || read.source === GENRE_SOURCES.FIRST) return false
    return read.catalog !== 'not_found'
}

/**
 * The genres the person wrote in the window, separated by commas.
 * @param {string} text
 * @returns {string[]} empty when nothing is written
 */
export function genresFromText(text) {
    return cleanNames(String(text ?? '').split(','))
}

/**
 * The one genre of an item, with its family (rock) and its subgenre (F119, S-92): from the names the person wrote, else the styles then the
 * genres read (the most specific first), by the table of models/genreFamilies.js. null while the item has no genre.
 * @returns {{ genre: string, family: string|null, subgenre: string|null } | null}
 */
export function genreOfItem(item) {
    const written = cleanNames(item?.genresWritten)
    const read = item?.genreRead
    const names = written.length > 0 ? written : [...cleanNames(read?.styles), ...cleanNames(read?.genres)]
    return classifyGenre(names, item?.artist)
}

/** Does the item pass the genre filter? `all` lets every item through; `none`, the ones with no genre. The filter asks for the one genre of the item (F119). */
export function matchesGenre(item, genre = ALL_GENRES) {
    const wanted = wantedGenres(genre)
    if (wanted.length === 0) return true
    const one = genreOfItem(item)
    return wanted.some(name => (name === NO_GENRE ? one === null : one !== null && one.genre.toLowerCase() === name.toLowerCase()))
}

/**
 * The genres the filter asks for: none (every item passes) for «all», else one or several (F114: a group of the funnel keeps several values).
 * @param {string|string[]} genre
 * @returns {string[]}
 */
export function wantedGenres(genre) {
    return (Array.isArray(genre) ? genre : [genre]).filter(one => typeof one === 'string' && one && one !== ALL_GENRES)
}

/**
 * The genres present in the items (one per item, F119), for the filter: each with how many items have it, the biggest
 * first (a tie in alphabetical order), and «no genre yet» last when some item has none.
 * @returns {Array<{ genre: string, count: number }>}
 */
export function genreChoices(items) {
    const counts = new Map()
    let without = 0
    for (const item of items || []) {
        const one = genreOfItem(item)
        if (!one) { without += 1; continue }
        const key = one.genre.toLowerCase()
        const known = counts.get(key)
        counts.set(key, known ? { ...known, count: known.count + 1 } : { genre: one.genre, count: 1 })
    }
    const choices = [...counts.values()].sort((a, b) => b.count - a.count || a.genre.localeCompare(b.genre))
    return without > 0 ? [...choices, { genre: NO_GENRE, count: without }] : choices
}

/**
 * The subgenre of an item as a key of the filter (the phone's view «Subgenres», MJRP 2026-12-20): the genre and the subgenre together, so the
 * same name in two genres stays apart; null while the item has no subgenre.
 * @returns {string|null}
 */
export function subgenreKeyOf(item) {
    const one = genreOfItem(item)
    return one?.subgenre ? `${one.genre}/${one.subgenre}`.toLowerCase() : null
}

/** Does the item pass the subgenre filter? `all` (or nothing) lets every item through. */
export function matchesSubgenre(item, subgenre = ALL_GENRES) {
    if (!subgenre || subgenre === ALL_GENRES) return true
    return subgenreKeyOf(item) === subgenre
}

/**
 * The subgenres present in the items, each with its key, its name, its genre and how many items have it, the biggest first (a tie in
 * alphabetical order). The items with no subgenre are not counted.
 * @returns {Array<{ key: string, subgenre: string, genre: string, count: number }>}
 */
export function subgenreChoices(items) {
    const counts = new Map()
    for (const item of items || []) {
        const one = genreOfItem(item)
        if (!one?.subgenre) continue
        const key = `${one.genre}/${one.subgenre}`.toLowerCase()
        const known = counts.get(key)
        counts.set(key, known ? { ...known, count: known.count + 1 } : { key, subgenre: one.subgenre, genre: one.genre, count: 1 })
    }
    return [...counts.values()].sort((a, b) => b.count - a.count || a.subgenre.localeCompare(b.subgenre))
}
