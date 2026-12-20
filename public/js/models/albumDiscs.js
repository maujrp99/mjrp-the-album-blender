/**
 * albumDiscs - the discs of an album (F122).
 *
 * Apple Music says, for each track, which disc it is on (`discNumber`), and its number restarts on
 * each disc. An album of two or more discs can be split, in a series, into one album per disc:
 * «The Misfits Disc 1» ... «The Misfits Disc 4». The person decides (the albums screen, «Split by
 * disc»); nothing is split by itself.
 *
 * The series keeps one query per disc: the query of the whole album (the same artist, title and
 * Apple Music id) with `disc: N`. What was asked for is still the whole album, so the one identity
 * rule compares the album's own title (askedAlbum, keptAlbum) and the sources of the ratings are
 * asked for the whole album: they know no «Disc 2». The loaded album of a disc carries, in
 * `metadata.disc`, its number, how many discs the album has and the title of the whole album.
 */

import { toAlbumQuery } from './albumQuery.js'
import { cloneAlbum } from './cloneAlbum.js'

const isDiscNumber = (value) => Number.isInteger(value) && value > 0

/** The disc a track is on: the number Apple Music gave, else 1 (an album of one disc). */
export const discNumberOf = (track) => (isDiscNumber(track?.discNumber) ? track.discNumber : 1)

/** How many discs the tracks are on. */
export const discCountOfTracks = (tracks) => (tracks || []).reduce((most, track) => Math.max(most, discNumberOf(track)), 1)

/** The order of an album as the disc has it: disc by disc, and on each disc by the track number. */
export const discOrder = (a, b) => (discNumberOf(a) - discNumberOf(b)) || ((a.position ?? a.trackNumber ?? 0) - (b.position ?? b.trackNumber ?? 0))

/** The tracks of one disc. */
export const tracksOfDisc = (tracks, disc) => (tracks || []).filter(track => discNumberOf(track) === disc)

/** The title of the album of one disc, as the screens show it: «The Misfits Disc 2». */
export const discTitle = (title, disc) => `${title} Disc ${disc}`

/** The disc a query asks for, or null when it asks for the whole album. */
export const discOfQuery = (query) => ((typeof query === 'object' && query !== null && isDiscNumber(query.disc)) ? query.disc : null)

/** What the album of one disc says about it: { number, of, title } (the title of the whole album), or null. */
export const discOf = (album) => {
    const disc = album?.metadata?.disc
    return disc && isDiscNumber(disc.number) ? disc : null
}

/** The title the catalogs and the sources of the ratings know: the whole album's, for the album of one disc. */
export const catalogTitleOf = (album) => discOf(album)?.title ?? album?.title

/** How many discs the loaded album has (1 when it does not say). */
export const discCountOf = (album) => {
    const count = album?.metadata?.discCount
    return isDiscNumber(count) ? count : 1
}

/** Can the person split this album by disc? The whole album, of two or more discs, from Apple Music (the id each disc is loaded by). */
export const canSplitByDisc = (album) => !discOf(album) && discCountOf(album) >= 2 && Boolean(album?.metadata?.sourceId)

/**
 * The queries of the discs that take the place of the query of the whole album: the same query, with
 * the Apple Music id the album was loaded by (each disc loads exactly that edition) and `disc: N`.
 * @param {string|Object} query - the query of the whole album, as the series stores it
 * @param {Object} album - the loaded album: { artist, title, year, coverUrl, metadata: { sourceId, discCount } }
 * @returns {Array<Object>} one query per disc, in disc order
 */
export function discQueriesOf(query, album) {
    const base = (typeof query === 'object' && query !== null) ? { ...query } : toAlbumQuery({ artist: album.artist, title: album.title, year: album.year, coverUrl: album.coverUrl })
    base.appleMusicId = String(album.metadata.sourceId)
    return Array.from({ length: discCountOf(album) }, (_, index) => ({ ...base, disc: index + 1 }))
}

/** The text of a query of a series with its disc: «The Misfits Disc 2» for a disc, the title as it is otherwise. */
export const titleOfQuery = (title, query) => {
    const disc = discOfQuery(query)
    return disc ? discTitle(title, disc) : title
}

/** Is this the id of an album of the Apple Music catalog (what the Start screen can ask for the discs of)? */
export const isCatalogAlbumId = (id) => /^\d+$/.test(String(id ?? ''))

/**
 * The albums of the discs that take the place of an album chosen on the Start screen, before the series exists (F122): one per
 * disc, titled «<album> Disc N», each carrying the query the series will keep (the album's query with `disc: N`).
 * @param {Object} album - the chosen album: { id, title, artist, year, coverUrl | artworkTemplate, query? }
 * @param {number} count - how many discs it has
 * @returns {Array<Object>} one album per disc, in disc order
 */
export function stagedDiscsOf(album, count) {
    const query = album.query ?? toAlbumQuery(album)
    return Array.from({ length: count }, (_, index) => ({
        ...album,
        id: `${album.id}#disc${index + 1}`,
        title: discTitle(album.title, index + 1),
        disc: index + 1,
        query: { ...query, disc: index + 1 }
    }))
}

/**
 * An album of Apple Music kept from before F122 (the browser keeps an album for seven days): its tracks do not say their disc, so
 * nobody knows whether it has several. A track of an album loaded since F122 always carries `discNumber` (a number, or null).
 */
const fromAppleMusic = (album) => album?.metadata?.source === 'Apple Music' && Boolean(album.metadata.sourceId)
const tracksNotSayingTheirDisc = (tracks) => tracks.length > 0 && tracks.every(track => track.discNumber === undefined)

export function discsUnknown(album) {
    if (!fromAppleMusic(album) || discOf(album)) return false
    return tracksNotSayingTheirDisc(album.tracksOriginalOrder?.length ? album.tracksOriginalOrder : (album.tracks || []))
}

/**
 * The kept album with the disc of each track, from the details Apple Music gives for it now: the ratings, the popularity and
 * everything else it holds stay as they are; its own order goes disc by disc, and it says how many discs it has.
 * @param {Album} album - an album that `discsUnknown`
 * @param {Object} details - MusicKitCatalog.getAlbumDetails: { tracks: [{ id, discNumber }] }
 * @returns {Album} a copy
 */
export function withDiscNumbers(album, details) {
    const discs = new Map((details?.tracks || []).map(track => [String(track.id), track.discNumber ?? null]))
    const copy = cloneAlbum(album)
    const learn = (track) => { track.discNumber = discs.get(String(track.appleMusicId ?? track.id)) ?? null }
    copy.tracks.forEach(learn)
    copy.tracksOriginalOrder.forEach(learn)
    copy.tracksOriginalOrder.sort(discOrder)
    const count = discCountOfTracks(details?.tracks)
    if (count > 1) copy.metadata = { ...copy.metadata, discCount: count }
    return copy
}
