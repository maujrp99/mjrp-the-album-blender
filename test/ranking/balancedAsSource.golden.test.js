/**
 * F99, slice 1 - the GOLDEN test (REQ-03, risks R4 and R10 of the proposal): the «equilibrada» written as data in the
 * language (BALANCED_AS_SOURCE) and read by the interpreter gives, on every album of the balanced golden sample
 * (test/fixtures/ranking-source/balancedGoldenSample.js), the same order as BalancedRankingStrategy gives today.
 */
import { describe, it, expect } from 'vitest'
import { BalancedRankingStrategy } from '../../public/js/ranking/BalancedRankingStrategy.js'
import { DeclarativeRankingStrategy } from '../../public/js/ranking/DeclarativeRankingStrategy.js'
import { signalRowsOfAlbum } from '../../public/js/ranking/trackSignals.js'
import { BALANCED_AS_SOURCE } from '../../shared/content/rankingSource.js'
import { BALANCED_GOLDEN_SAMPLE, ownAlbums, consolidatedList } from '../fixtures/ranking-source/balancedGoldenSample.js'

/** A track by what does not change between two runs: its place in the base list and its title. */
const placeAndTitle = (track) => `${track.origIndex}|${track.title}`
const today = (album) => new BalancedRankingStrategy().rank(album)
const asSource = (album, source = BALANCED_AS_SOURCE) => new DeclarativeRankingStrategy(source).rank(album)
const withKeys = (keys) => ({ lang: 1, kind: 'order', keys })

describe('the «equilibrada» written in the language orders as the «equilibrada» of today', () => {
    it.each(BALANCED_GOLDEN_SAMPLE.map(album => [album.id, album]))('%s: the same tracks in the same order', (_id, album) => {
        const expected = today(album)
        const got = asSource(album)
        expect(got.map(placeAndTitle)).toEqual(expected.map(placeAndTitle))
        expect(got.map(track => track._rank)).toEqual(expected.map(track => track._rank))
    })

    it.each(ownAlbums.map(album => [album.id, album]))('%s: the same ids in the same order', (_id, album) => {
        expect(asSource(album).map(track => track.id)).toEqual(today(album).map(track => track.id))
    })
})

describe('the sample covers what the two rules are sensitive to (the proof is not empty)', () => {
    const rowsOf = BALANCED_GOLDEN_SAMPLE.map(album => ({ album, rows: signalRowsOfAlbum(album) }))
    const tracksWhere = (test) => rowsOf.flatMap(({ rows }) => rows.filter(row => test(row.signals))).length
    const albumsWhere = (test) => rowsOf.filter(({ album, rows }) => test(rows, album)).length
    const repeated = (values) => new Set(values).size < values.length

    it('the three base lists: by acclaim, consolidated, the tracks of the album', () => {
        expect(BALANCED_GOLDEN_SAMPLE.some(album => album.tracksByAcclaim?.length)).toBe(true)
        expect(BALANCED_GOLDEN_SAMPLE.some(album => !album.tracksByAcclaim?.length && album.rankingConsolidated?.length)).toBe(true)
        expect(BALANCED_GOLDEN_SAMPLE.some(album => !album.tracksByAcclaim?.length && !album.rankingConsolidated?.length && album.tracks?.length)).toBe(true)
    })

    it('tracks with and without an acclaim place on one album', () => {
        expect(albumsWhere(rows => rows.some(row => row.signals.acclaimRank === null) && rows.some(row => row.signals.acclaimRank !== null))).toBeGreaterThan(0)
    })

    it('a track with no rating and a popularity, a track with nothing, a rating of 0', () => {
        expect(tracksWhere(signals => signals.acclaimRating === null && signals.spotifyPopularity !== null)).toBeGreaterThan(0)
        expect(tracksWhere(signals => signals.acclaimRank === null && signals.acclaimRating === null && signals.spotifyPopularity === null)).toBeGreaterThan(0)
        expect(tracksWhere(signals => signals.acclaimRating === 0)).toBeGreaterThan(0)
    })

    it('a tie on the first rule, and a tie on both rules', () => {
        const placed = (rows) => rows.filter(row => row.signals.acclaimRank !== null)
        expect(albumsWhere(rows => repeated(placed(rows).map(row => row.signals.acclaimRank)))).toBeGreaterThan(0)
        const both = (row) => `${row.signals.acclaimRank}|${row.signals.acclaimRating ?? row.signals.spotifyPopularity ?? -1}`
        expect(albumsWhere(rows => repeated(rows.map(both)))).toBeGreaterThan(0)
    })

    it('two tracks of one title on one album', () => {
        expect(albumsWhere(rows => repeated(rows.map(row => row.track.title)))).toBeGreaterThan(0)
    })

    it('each rule decides somewhere: without it, or turned round, the order is another', () => {
        const [byPlace, byRating] = BALANCED_AS_SOURCE.keys
        const differs = (source) => BALANCED_GOLDEN_SAMPLE.filter(album =>
            asSource(album, source).map(placeAndTitle).join() !== today(album).map(placeAndTitle).join()).length
        expect(differs(withKeys([byRating]))).toBeGreaterThan(0)
        expect(differs(withKeys([byPlace]))).toBeGreaterThan(0)
        expect(differs(withKeys([byPlace, { ...byRating, direction: 'asc' }]))).toBeGreaterThan(0)
        expect(differs(withKeys([byPlace, { ...byRating, signals: ['acclaimRating'] }]))).toBeGreaterThan(0)
        expect(differs(withKeys([byPlace, { ...byRating, missing: 'last' }]))).toBe(0) // -1 and «last» agree while no rating is below -1
    })

    it('the order is not the base list as it came, in most albums', () => {
        const moved = BALANCED_GOLDEN_SAMPLE.filter(album => today(album).some((track, index) => track.origIndex !== index))
        expect(moved.length).toBeGreaterThanOrEqual(5)
    })
})

describe('the rule of the class that never decides (a defect found, not fixed here)', () => {
    it('the third rule reads `normalizedScore`, which a transformed track does not have', () => {
        expect(today(consolidatedList).every(track => track.normalizedScore === undefined)).toBe(true)
    })

    it('so the definition of the proposal, with the acclaim score as a third key, does NOT order as today', () => {
        const proposed = withKeys([...BALANCED_AS_SOURCE.keys, { signals: ['acclaimScore'], direction: 'desc' }])
        expect(asSource(consolidatedList, proposed).map(track => track.title)).not.toEqual(today(consolidatedList).map(track => track.title))
    })
})
