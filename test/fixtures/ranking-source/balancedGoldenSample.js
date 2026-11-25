// The BALANCED GOLDEN SAMPLE (F99, slice 1): the fixed albums on which the «equilibrada» written in the language must give
// the same order as BalancedRankingStrategy. Two parts:
//   1. the hand-made albums of the golden corpus (test/fixtures/golden-core/inputs/handmade.js), as they are;
//   2. the albums below, every track with an `id`, each made to hit one thing the two rules of the «equilibrada» are
//      sensitive to. Catalog-like data only, invented.
// The test asserts that the sample is not empty of what it claims (balancedAsSource.golden.test.js, «the sample covers»).
import { handmadeAlbums } from '../golden-core/inputs/handmade.js'

const track = (id, title, extra = {}) => ({ id, title, duration: 200, ...extra })

/** Base list 1: `tracksByAcclaim`. Places out of order, a tie on the place (decided by the rating), a track with no place. */
export const byAcclaimList = {
    id: 'rs-by-acclaim',
    title: 'By Acclaim',
    artist: 'Sample',
    tracks: [
        track('ba-1', 'Opening', { position: 1 }),
        track('ba-2', 'Second', { position: 2 }),
        track('ba-3', 'Third', { position: 3 }),
        track('ba-4', 'Fourth', { position: 4 }),
        track('ba-5', 'Fifth', { position: 5 })
    ],
    tracksByAcclaim: [
        track('ba-3', 'Third', { acclaimRank: 2, rating: 70 }),
        track('ba-1', 'Opening', { acclaimRank: 3, rating: 95 }),
        track('ba-5', 'Fifth', { acclaimRank: 1, rating: 60 }),
        track('ba-2', 'Second', { acclaimRank: 2, rating: 88 }),
        track('ba-4', 'Fourth', { rating: 99 })
    ]
}

/** Base list 2: `rankingConsolidated`. A tie on the place AND on the rating (decided by the order of the list). */
export const consolidatedList = {
    id: 'rs-consolidated',
    title: 'Consolidated',
    artist: 'Sample',
    tracks: [
        track('co-1', 'Alpha', { duration: 180 }),
        track('co-2', 'Beta', { duration: 240 }),
        track('co-3', 'Gamma', { duration: 0 }),
        track('co-4', 'Delta', { duration: 300 })
    ],
    rankingConsolidated: [
        { id: 'row-3', trackTitle: 'Gamma', finalPosition: 2, rating: 80, normalizedScore: 10 },
        { id: 'row-1', trackTitle: 'Alpha', finalPosition: 1, rating: 75, normalizedScore: 90 },
        { id: 'row-4', trackTitle: 'Delta', finalPosition: 2, rating: 80, normalizedScore: 99 },
        { id: 'row-2', trackTitle: 'Beta', finalPosition: 3 }
    ]
}

/**
 * Base list 3: `tracks`. No acclaim place at all, so the second rule decides everything: ratings with a tie, a track with
 * no rating but a popularity (the popularity stands in), a track with nothing at all, a rating of 0 and a popularity of 0.
 */
export const plainTracks = {
    id: 'rs-plain',
    title: 'Plain',
    artist: 'Sample',
    tracks: [
        track('pl-1', 'One', { rating: 50, spotifyPopularity: 10 }),
        track('pl-2', 'Two', { spotifyPopularity: 77 }),
        track('pl-3', 'Three', {}),
        track('pl-4', 'Four', { rating: 77, spotifyPopularity: 5 }),
        track('pl-5', 'Five', { rating: 90 }),
        track('pl-6', 'Six', { rating: 0, spotifyPopularity: 99 }),
        track('pl-7', 'Seven', { spotifyPopularity: 0 }),
        track('pl-8', 'Eight', { rating: 50, spotifyPopularity: 80 })
    ]
}

/** Equal titles on one album (a reprise), told apart only by the place the acclaim list gives each. */
export const equalTitles = {
    id: 'rs-equal-titles',
    title: 'Equal Titles',
    artist: 'Sample',
    tracks: [
        track('eq-1', 'Theme', { position: 1, spotifyPopularity: 40 }),
        track('eq-2', 'Interlude', { position: 2, spotifyPopularity: 60 }),
        track('eq-3', 'Theme', { position: 3, spotifyPopularity: 40 }),
        track('eq-4', 'Finale', { position: 4, spotifyPopularity: 90 })
    ],
    rankingAcclaim: [
        { title: 'Finale', rank: 2, rating: 85 },
        { title: 'Theme', rank: 1, rating: 91 },
        { title: 'Theme', rank: 3, rating: 70 }
    ]
}

/** Ratings and popularity only on the album in its own order (`tracksOriginalOrder`), where the Spotify data is read last. */
export const popularityInAlbumOrder = {
    id: 'rs-album-order',
    title: 'Album Order',
    artist: 'Sample',
    tracks: [
        track('ao-1', 'North'),
        track('ao-2', 'South'),
        track('ao-3', 'East'),
        track('ao-4', 'West')
    ],
    tracksOriginalOrder: [
        track('ao-1', 'North', { spotifyPopularity: 20 }),
        track('ao-2', 'South', { spotifyPopularity: 65 }),
        track('ao-3', 'East', { spotifyPopularity: 65 }),
        track('ao-4', 'West')
    ]
}

export const ownAlbums = [byAcclaimList, consolidatedList, plainTracks, equalTitles, popularityInAlbumOrder]

/** Every album of the sample, by name. */
export const BALANCED_GOLDEN_SAMPLE = [...ownAlbums, ...handmadeAlbums]
