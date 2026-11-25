/**
 * selectByBlocks - which tracks of one album a recipe takes, by its blocks (F92, REQ-04, REQ-05, REQ-06, REQ-12): the heart of the one
 * engine (TopNAlgorithm.generate calls it for every album, for the «Top N» recipes and for the recipes made of blocks alike).
 *
 * ONE rule for every ranking recipe (REQ-12, the owner's decision of 2026-11-24): a track with no data of the recipe's source never counts,
 * not even to fill the N asked; a track shorter than `minSeconds` or longer than `maxSeconds` (REQ-13; 0: none) is left out; the tracks are ordered by the source from the top or from the
 * bottom, a tie broken by the other source and then by the order of the track on the album (KEYS below); then skip and take.
 * `countsTracksWithoutData` is kept only for an engine handed no source (the base class run on its own): the order of its ranking strategy,
 * every track counts, `slice(skip, skip + take)`.
 *
 * @module algorithms/selectByBlocks
 */
import { entryOfEachTrack } from '../models/sameTrack.js'
import { isOwnSource } from '../models/ownSources.js'

const isNumber = (value) => value !== null && value !== undefined && value !== '' && Number.isFinite(Number(value))

/** Whether a track has the data of a source (a rating taken from the popularity is not a rating). */
const HAS_DATA = Object.freeze({
    spotify: (track) => isNumber(track.spotifyPopularity),
    bea: (track) => (isNumber(track.rating) && !track.ratingIsPopularity) || isNumber(track.acclaimRank) || isNumber(track.canonicalRank),
    user: (track) => isNumber(track.userRank) && Number(track.userRank) < 999,
    combined: (track) => HAS_DATA.spotify(track) || HAS_DATA.bea(track)
})

const valueOf = (value) => (isNumber(value) ? Number(value) : null)
const popularityOf = (track) => valueOf(track.spotifyPopularity)
/** The rating of BestEverAlbums (a popularity standing in for a missing rating is not one). */
const acclaimOf = (track) => (track.ratingIsPopularity ? null : valueOf(track.rating))
const canonicalOf = (track) => valueOf(track.canonicalRank) ?? valueOf(track.acclaimRank)

/** Higher first (`desc`) or lower first (`asc`); a pair where one of the two has no value decides nothing (the next rule does). */
const desc = (value) => (a, b) => {
    const x = value(a.track)
    const y = value(b.track)
    return x === null || y === null ? 0 : y - x
}
const asc = (value) => (a, b) => -desc(value)(a, b) || 0
const byStrategy = (a, b) => a.at - b.at

/**
 * REQ-12: how the tracks of each source are ordered from the top.
 *   spotify          the popularity; a tie by the BestEverAlbums rating; then the album order
 *   bea              the BestEverAlbums rating (then its canonical rank); a tie by the Spotify popularity; then the album order
 *   user, combined   the order of their ranking strategy; then the album order
 * From the bottom the keys turn round; the album order never does.
 */
const KEYS = Object.freeze({
    spotify: [desc(popularityOf), desc(acclaimOf)],
    bea: [desc(acclaimOf), asc(canonicalOf), desc(popularityOf)],
    user: [byStrategy],
    combined: [byStrategy]
})

/** The place of each ranked track on the album (0 is the first track): by the album order, else its position, else where the ranking found it. */
function albumPlaces(ranked, album) {
    const inOrder = album?.tracksOriginalOrder?.length ? album.tracksOriginalOrder : (album?.tracks || [])
    const entries = entryOfEachTrack(ranked, inOrder.map((track, index) => ({ ...track, _albumPlace: index })))
    return ranked.map((track, index) => entries[index]?._albumPlace ?? (isNumber(track.position) ? Number(track.position) - 1 : (track.origIndex ?? index)))
}

/**
 * F99: a source the owner made (`own:<id>`). Its strategy already ordered the tracks, so the order is the strategy's; and a track has
 * data when the strategy says so (`_hasSourceData`: at least one of the signals the source reads). An own source is NEVER read as
 * another one: with a strategy that does not say, no track has data and nothing is taken.
 */
const OWN_HAS_DATA = (track) => track._hasSourceData === true
const hasDataOf = (source) => (isOwnSource(source) ? OWN_HAS_DATA : HAS_DATA[source] || HAS_DATA.spotify)
const keysOf = (source) => (isOwnSource(source) ? [byStrategy] : KEYS[source] || KEYS.spotify)

/** The order of two tracks by the keys of the source, the album order last. */
const comparing = (keys, sign) => (a, b) => {
    for (const key of keys) {
        const answer = key(a, b)
        if (answer) return sign * answer
    }
    return a.place - b.place
}

/** Only the tracks with data and long enough, ordered by the source (REQ-12). */
/** Whether a track's length is kept: not shorter than `minSeconds`, not longer than `maxSeconds` (0: no bound). */
const lengthKept = (track, minSeconds, maxSeconds) => {
    const seconds = Number(track.duration || 0)
    return !(minSeconds > 0 && seconds < minSeconds) && !(maxSeconds > 0 && seconds > maxSeconds)
}

function orderedByBlocks(ranked, album, { source = 'spotify', direction, minSeconds, maxSeconds }) {
    const places = albumPlaces(ranked, album)
    const hasData = hasDataOf(source)
    return ranked
        .map((track, index) => ({ track, at: index, place: places[index] }))
        .filter(({ track }) => hasData(track) && lengthKept(track, minSeconds, maxSeconds))
        .sort(comparing(keysOf(source), direction === 'bottom' ? -1 : 1))
        .map(({ track }) => track)
}

/**
 * @param {Array<Object>} ranked - the tracks of the album, as the ranking strategy ordered them
 * @param {Object} album
 * @param {{ source?: string, direction: string, skip: number, take: number, minSeconds: number, maxSeconds?: number, countsTracksWithoutData: boolean }} blocks
 * @returns {Array<Object>} the tracks taken, in the order of the recipe
 */
export function selectByBlocks(ranked, album, blocks) {
    const ordered = blocks.countsTracksWithoutData ? ranked : orderedByBlocks(ranked, album, blocks)
    return ordered.slice(blocks.skip, blocks.skip + blocks.take)
}
