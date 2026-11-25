/**
 * trackSignals - the seam between an album and the language of the ranking sources (F99, REQ-03): for each track of the
 * album, the signals a source may read (RANKING_SIGNALS, shared/content/rankingSource.js).
 *
 * The contract: one row per track, in the order of the BASE LIST of the album (the list by acclaim, else the consolidated
 * ranking, else its tracks: what BalancedRankingStrategy starts from), each signal a finite number or null. Null is «the
 * track has none»: never 0 standing for none. So a duration of 0 and an acclaim score of 0 (what the enrichment of today
 * writes where there is none) are null here.
 *
 * The MEANING of each signal is the language's, frozen with `lang` (RANKING_SIGNALS and RANKING_SIGNAL_RULES,
 * shared/content/rankingSource.js): this file is one reader of it. The rows are still read from what BalancedRankingStrategy
 * returns (the choice of the base list, the chain of the rating, the Spotify data), but that class no longer decides what
 * a signal is: test/ranking/trackSignals.byHand.test.js holds every signal of a sample of albums to a table written by
 * hand, so a change of that class that moves a signal fails there, and is then a new `lang`, not a mended class.
 *
 * `ownRank` is the place in the ranking of WHO GENERATES (album.userRanking), not of who made the source.
 *
 * @module ranking/trackSignals
 */
import { BalancedRankingStrategy } from './BalancedRankingStrategy.js'
import { entryOfEachTrack } from '../models/sameTrack.js'

/** From this on, a place in the own ranking means «not ranked» (UserRankingStrategy). */
const NOT_RANKED = 999

/** A number, or null for nothing and for what is not one. */
function numberOrNull(value) {
    if (value === null || value === undefined) return null
    const number = Number(value)
    return Number.isFinite(number) ? number : null
}
const aboveZero = (value) => (value !== null && value > 0 ? value : null)

function ownRankOf(track, row) {
    const rank = aboveZero(numberOrNull(row?.userRank ?? track.userRank))
    return rank !== null && rank < NOT_RANKED ? rank : null
}

/**
 * The place of the track on the album: what the track itself says, else what the same track says in the album's own order
 * (`tracksOriginalOrder`), else in its tracks. A base list by acclaim does not always carry the place; the album still says it.
 */
function albumPositionOf(track, sameTracks) {
    return [track, ...sameTracks].map(entry => aboveZero(numberOrNull(entry?.position))).find(place => place !== null) ?? null
}

/** The signals of one enriched track; `row` is its row in the own ranking of who generates, or null; `sameTracks`, the same track in the album's lists. */
function signalsOf(track, row, sameTracks) {
    return {
        albumPosition: albumPositionOf(track, sameTracks),
        duration: aboveZero(numberOrNull(track.duration)),
        ownRank: ownRankOf(track, row),
        spotifyPopularity: numberOrNull(track.spotifyPopularity),
        acclaimRank: numberOrNull(track.acclaimRank),
        acclaimRating: track.ratingIsPopularity ? null : numberOrNull(track.rating),
        acclaimScore: aboveZero(numberOrNull(track.acclaimScore))
    }
}

/**
 * @param {Object} album
 * @returns {Array<{ track: Object, signals: Record<string, number|null> }>} one row per track, in the order of the base list
 */
export function signalRowsOfAlbum(album) {
    const tracks = new BalancedRankingStrategy().rank(album).slice().sort((a, b) => a.origIndex - b.origIndex)
    const listOf = (name) => (Array.isArray(album?.[name]) ? album[name] : [])
    const ownRows = entryOfEachTrack(tracks, listOf('userRanking'))
    const inAlbumOrder = entryOfEachTrack(tracks, listOf('tracksOriginalOrder'))
    const inTracks = entryOfEachTrack(tracks, listOf('tracks'))
    return tracks.map((track, index) => ({ track, signals: signalsOf(track, ownRows[index], [inAlbumOrder[index], inTracks[index]]) }))
}
