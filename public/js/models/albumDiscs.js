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
