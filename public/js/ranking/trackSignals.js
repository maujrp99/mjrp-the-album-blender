/**
 * trackSignals - the seam between an album and the language of the ranking sources (F99, REQ-03): for each track of the
 * album, the signals a source may read (RANKING_SIGNALS, shared/content/rankingSource.js).
 *
 * The contract: one row per track, in the order of the BASE LIST of the album (the list by acclaim, else the consolidated
 * ranking, else its tracks: what BalancedRankingStrategy starts from), each signal a finite number or null. Null is «the
 * track has none»: never 0 standing for none. So a duration of 0 and an acclaim score of 0 (what the enrichment of today
 * writes where there is none) are null here.
 *
 * In slice 1 the rows are read from what BalancedRankingStrategy returns, which stays untouched: the choice of the base
 * list, the chain of the rating and the Spotify data are still its own, and nothing of them is copied here.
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

/** The signals of one enriched track; `row` is its row in the own ranking of who generates, or null. */
function signalsOf(track, row) {
    return {
        albumPosition: aboveZero(numberOrNull(track.position)),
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
    const ownRows = entryOfEachTrack(tracks, Array.isArray(album?.userRanking) ? album.userRanking : [])
    return tracks.map((track, index) => ({ track, signals: signalsOf(track, ownRows[index]) }))
}
