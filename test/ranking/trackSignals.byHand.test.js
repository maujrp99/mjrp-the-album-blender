/**
 * F99 (ADR-0025; the critique's finding 4): the MEANING of the signals is part of `lang: 1`, and this table holds it.
 *
 * Every number below was WRITTEN BY HAND from the album beside it and from the meaning the language gives each signal
 * (RANKING_SIGNALS and RANKING_SIGNAL_RULES, shared/content/rankingSource.js). Nothing here asks a ranking class what a
 * signal is: the golden test of the «equilibrada» compares the class with an interpreter fed by the class, so a change of
 * the class moves both sides and passes there. It fails HERE. A line of this table only changes with a new `lang`.
 *
 * One row per track, in the order of the base list: [title, albumPosition, duration, ownRank, spotifyPopularity,
 * acclaimRank, acclaimRating, acclaimScore]; `_` is «the track has none».
 */
import { describe, it, expect } from 'vitest'
import { signalRowsOfAlbum } from '../../public/js/ranking/trackSignals.js'
import { RANKING_SIGNAL_NAMES } from '../../shared/content/rankingSource.js'
import { byAcclaimList, consolidatedList, plainTracks, equalTitles, popularityInAlbumOrder } from '../fixtures/ranking-source/balancedGoldenSample.js'

const _ = null

/** Who generates has ranked two of three tracks; numbers written as text; a rating that is not a number. */
const ownRanked = {
    id: 'rs-own-ranked',
    title: 'Own Ranked',
    artist: 'Sample',
    tracks: [
        { id: 'ow-1', title: 'First', position: 1, duration: '185', spotifyPopularity: '33' },
        { id: 'ow-2', title: 'Second', position: 2, duration: 200, rating: '79' },
        { id: 'ow-3', title: 'Third', position: 0, duration: 200, rating: 'great' }
    ],
    userRanking: [
        { trackTitle: 'Second', userRank: 1 },
        { trackTitle: 'First', userRank: 999 },
        { trackTitle: 'Third', userRank: 2 }
    ]
}

const BY_HAND = [
    // base list: the list by acclaim, in its own order; the place on the album is what `tracks` says of the same track
    [byAcclaimList, [
        ['Third', 3, 200, _, _, 2, 70, _],
        ['Opening', 1, 200, _, _, 3, 95, _],
        ['Fifth', 5, 200, _, _, 1, 60, _],
        ['Second', 2, 200, _, _, 2, 88, _],
        ['Fourth', 4, 200, _, _, _, 99, _]
    ]],
    // base list: the consolidated ranking by place (a tie keeps the order of the list); a duration of 0 is none; no score is none
    [consolidatedList, [
        ['Alpha', _, 180, _, _, 1, 75, 90],
        ['Gamma', _, _, _, _, 2, 80, 10],
        ['Delta', _, 300, _, _, 2, 80, 99],
        ['Beta', _, 240, _, _, 3, _, _]
    ]],
    // base list: the tracks; a popularity standing in for a rating is not a rating; a rating and a popularity of 0 are values
    [plainTracks, [
        ['One', _, 200, _, 10, _, 50, _],
        ['Two', _, 200, _, 77, _, _, _],
        ['Three', _, 200, _, _, _, _, _],
        ['Four', _, 200, _, 5, _, 77, _],
        ['Five', _, 200, _, _, _, 90, _],
        ['Six', _, 200, _, 99, _, 0, _],
        ['Seven', _, 200, _, 0, _, _, _],
        ['Eight', _, 200, _, 80, _, 50, _]
    ]],
    // two tracks of one title: each takes the acclaim entry of its own place
    [equalTitles, [
        ['Theme', 1, 200, _, 40, 1, 91, _],
        ['Interlude', 2, 200, _, 60, _, _, _],
        ['Theme', 3, 200, _, 40, 3, 70, _],
        ['Finale', 4, 200, _, 90, 2, 85, _]
    ]],
    // the popularity read from the album in its own order
    [popularityInAlbumOrder, [
        ['North', _, 200, _, 20, _, _, _],
        ['South', _, 200, _, 65, _, _, _],
        ['East', _, 200, _, 65, _, _, _],
        ['West', _, 200, _, _, _, _, _]
    ]],
    // the own ranking of who generates: 999 is «not ranked»; a number as text is that number; a place of 0 is none
    [ownRanked, [
        ['First', 1, 185, _, 33, _, _, _],
        ['Second', 2, 200, 1, _, _, 79, _],
        ['Third', _, 200, 2, _, _, _, _]
    ]]
]

describe('the signals of an album, against a table written by hand (the meaning `lang: 1` freezes)', () => {
    it.each(BY_HAND.map(([album, rows]) => [album.id, album, rows]))('%s', (_id, album, rows) => {
        const read = signalRowsOfAlbum(album).map(row => [row.track.title, ...RANKING_SIGNAL_NAMES.map(name => row.signals[name])])
        expect(read).toEqual(rows)
    })

    it('the table is not empty of what it claims: every signal has a value somewhere and is missing somewhere', () => {
        const columns = RANKING_SIGNAL_NAMES.map((_name, at) => BY_HAND.flatMap(([, rows]) => rows.map(row => row[at + 1])))
        columns.forEach(values => {
            expect(values.some(value => value !== null)).toBe(true)
            expect(values.some(value => value === null)).toBe(true)
        })
    })

    it('the same album read twice gives the same rows, and the album is not changed', () => {
        const before = JSON.stringify(ownRanked)
        expect(JSON.stringify(signalRowsOfAlbum(ownRanked).map(row => row.signals))).toBe(JSON.stringify(signalRowsOfAlbum(ownRanked).map(row => row.signals)))
        expect(JSON.stringify(ownRanked)).toBe(before)
    })
})
