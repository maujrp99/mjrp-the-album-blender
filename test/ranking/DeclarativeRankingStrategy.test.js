/**
 * F99, slice 1 - the interpreter of the ranking sources (REQ-03): one test per line of the table of meanings of `lang: 1`
 * (plan.md, Technical Design, S1 to S12), the determinism test, and the refusal with a reason.
 */
import { describe, it, expect } from 'vitest'
import { orderBySource, DeclarativeRankingStrategy, RankingSourceRefused } from '../../public/js/ranking/DeclarativeRankingStrategy.js'
import { signalRowsOfAlbum } from '../../public/js/ranking/trackSignals.js'
import { createOwnRankingStrategy, createRankingStrategy } from '../../public/js/ranking/index.js'
import { BALANCED_AS_SOURCE, REASON_UNKNOWN_VERSION, REASON_NOT_IN_LANGUAGE, RANKING_SIGNAL_NAMES } from '../../shared/content/rankingSource.js'
import { BALANCED_GOLDEN_SAMPLE, consolidatedList, plainTracks } from '../fixtures/ranking-source/balancedGoldenSample.js'

const NOTHING = Object.fromEntries(RANKING_SIGNAL_NAMES.map(name => [name, null]))
const row = (id, signals = {}) => ({ id, signals: { ...NOTHING, ...signals } })
const source = (...keys) => ({ lang: 1, kind: 'order', keys })
const idsOf = (result) => result.rows.map(item => item.id)

describe('the table of meanings of lang 1', () => {
    it('S1 - the value of a key is the first signal of its chain the track has', () => {
        const rows = [row('a', { spotifyPopularity: 90 }), row('b', { acclaimRating: 50, spotifyPopularity: 99 }), row('c', { acclaimRating: 70 })]
        expect(idsOf(orderBySource(source({ signals: ['acclaimRating', 'spotifyPopularity'], direction: 'desc' }), rows))).toEqual(['a', 'c', 'b'])
    })

    it('S2 - missing «last» (the default): the track with none comes after all the others, in either direction', () => {
        const rows = [row('none'), row('long', { duration: 300 }), row('short', { duration: 100 })]
        expect(idsOf(orderBySource(source({ signals: ['duration'], direction: 'asc' }), rows))).toEqual(['short', 'long', 'none'])
        expect(idsOf(orderBySource(source({ signals: ['duration'], direction: 'desc', missing: 'last' }), rows))).toEqual(['long', 'short', 'none'])
    })

    it('S3 - missing «first»: the track with none comes before all the others, in either direction', () => {
        const rows = [row('long', { duration: 300 }), row('none'), row('short', { duration: 100 })]
        expect(idsOf(orderBySource(source({ signals: ['duration'], direction: 'asc', missing: 'first' }), rows))).toEqual(['none', 'short', 'long'])
        expect(idsOf(orderBySource(source({ signals: ['duration'], direction: 'desc', missing: 'first' }), rows))).toEqual(['none', 'long', 'short'])
    })

    it('S4 - missing as a number: the track with none is worth that number', () => {
        const rows = [row('none'), row('high', { acclaimRating: 80 }), row('low', { acclaimRating: 20 })]
        expect(idsOf(orderBySource(source({ signals: ['acclaimRating'], direction: 'desc', missing: 50 }), rows))).toEqual(['high', 'none', 'low'])
    })

    it('S5 - two tracks equal on a key are told apart by the next key', () => {
        const rows = [row('a', { acclaimRank: 1, duration: 100 }), row('b', { acclaimRank: 1, duration: 300 }), row('c', { acclaimRank: 2, duration: 900 })]
        expect(idsOf(orderBySource(source({ signals: ['acclaimRank'], direction: 'asc' }, { signals: ['duration'], direction: 'desc' }), rows))).toEqual(['b', 'a', 'c'])
    })

    it('S6 - a tie on every key keeps the order of the base list, whatever the direction', () => {
        const rows = [row('first', { spotifyPopularity: 40 }), row('second', { spotifyPopularity: 40 }), row('third'), row('fourth')]
        expect(idsOf(orderBySource(source({ signals: ['spotifyPopularity'], direction: 'asc' }), rows))).toEqual(['first', 'second', 'third', 'fourth'])
        expect(idsOf(orderBySource(source({ signals: ['spotifyPopularity'], direction: 'desc' }), rows))).toEqual(['first', 'second', 'third', 'fourth'])
    })

    it('S7 - a duration of 0 and an acclaim score of 0 are «no data», not a value', () => {
        const rows = signalRowsOfAlbum(consolidatedList)
        const gamma = rows.find(item => item.track.title === 'Gamma')
        const beta = rows.find(item => item.track.title === 'Beta')
        expect(gamma.signals.duration).toBeNull()
        expect(beta.signals.duration).toBe(240)
        expect(beta.signals.acclaimScore).toBeNull()
        expect(gamma.signals.acclaimScore).toBe(10)
    })

    it('S8 - an album of one track is that track; an album of none, and no album, are nothing', () => {
        expect(idsOf(orderBySource(BALANCED_AS_SOURCE, [row('only')]))).toEqual(['only'])
        expect(idsOf(orderBySource(BALANCED_AS_SOURCE, []))).toEqual([])
        const strategy = new DeclarativeRankingStrategy(BALANCED_AS_SOURCE)
        expect(strategy.rank(null)).toEqual([])
        expect(strategy.rank({ id: 'x', tracks: [] })).toEqual([])
        expect(strategy.rank({ id: 'x', tracks: [{ id: 't', title: 'Only' }] }).map(track => [track.id, track._rank])).toEqual([['t', 1]])
    })

    it('S9 - a signal the track does not have is null, never 0: every signal is a finite number or null', () => {
        const rows = BALANCED_GOLDEN_SAMPLE.flatMap(signalRowsOfAlbum)
        expect(rows.length).toBeGreaterThan(50)
        rows.forEach(item => {
            expect(Object.keys(item.signals)).toEqual(RANKING_SIGNAL_NAMES)
            Object.values(item.signals).forEach(value => expect(value === null || Number.isFinite(value)).toBe(true))
        })
        const bare = signalRowsOfAlbum(plainTracks).find(item => item.track.title === 'Three')
        expect(bare.signals).toEqual({ ...NOTHING, duration: 200 })
        const stoodIn = signalRowsOfAlbum(plainTracks).find(item => item.track.title === 'Two')
        expect(stoodIn.signals.acclaimRating).toBeNull() // the popularity that stands in for a rating is not a rating
        expect(stoodIn.signals.spotifyPopularity).toBe(77)
    })

    it('S10 - the rows come in the order of the base list of the album', () => {
        expect(signalRowsOfAlbum(consolidatedList).map(item => item.track.title)).toEqual(['Alpha', 'Gamma', 'Delta', 'Beta'])
        expect(signalRowsOfAlbum(plainTracks).map(item => item.track.id)).toEqual(plainTracks.tracks.map(track => track.id))
    })

    it('S11 - `ownRank` is the place in the ranking of who generates: another ranking, another order; none, no data', () => {
        const byOwnRank = source({ signals: ['ownRank'], direction: 'asc' })
        const album = { id: 'own', tracks: [{ id: 'a', title: 'A' }, { id: 'b', title: 'B' }, { id: 'c', title: 'C' }] }
        const of = (userRanking) => new DeclarativeRankingStrategy(byOwnRank).rank({ ...album, userRanking }).map(track => track.id)
        expect(of([{ trackTitle: 'C', userRank: 1 }, { trackTitle: 'A', userRank: 2 }, { trackTitle: 'B', userRank: 3 }])).toEqual(['c', 'a', 'b'])
        expect(of([{ trackTitle: 'B', userRank: 1 }, { trackTitle: 'A', userRank: 999 }])).toEqual(['b', 'a', 'c'])
        expect(of(undefined)).toEqual(['a', 'b', 'c'])
        expect(signalRowsOfAlbum(album).every(item => item.signals.ownRank === null)).toBe(true)
    })

    it('S12 - what came in is not changed: neither the rows nor the definition', () => {
        const rows = [row('b', { acclaimRank: 2 }), row('a', { acclaimRank: 1 })]
        const before = JSON.stringify(rows)
        const definition = source({ signals: ['acclaimRank'], direction: 'asc' })
        const result = orderBySource(definition, rows)
        expect(idsOf(result)).toEqual(['a', 'b'])
        expect(JSON.stringify(rows)).toBe(before)
        expect(definition).toEqual(source({ signals: ['acclaimRank'], direction: 'asc' }))
        expect(result.rows[0]).toBe(rows[1])
    })
})

describe('determinism: the same definition on the same albums gives the same order, byte by byte', () => {
    const definitions = [
        BALANCED_AS_SOURCE,
        source({ signals: ['duration'], direction: 'desc', missing: 'first' }, { signals: ['albumPosition'], direction: 'asc' }),
        source({ signals: ['spotifyPopularity', 'acclaimScore', 'acclaimRating'], direction: 'asc', missing: 12.5 })
    ]

    it('two runs of the interpreter on the same rows are equal as text', () => {
        const rowsOfSample = BALANCED_GOLDEN_SAMPLE.map(album => signalRowsOfAlbum(album).map((item, at) => ({ id: `${album.id}#${at}`, signals: item.signals })))
        const run = () => JSON.stringify(definitions.map(definition => rowsOfSample.map(rows => orderBySource(definition, rows))))
        const first = run()
        expect(run()).toBe(first)
        expect(first.length).toBeGreaterThan(1000)
    })

    it('the order does not depend on the order of the fields of the definition, nor on a copy of it', () => {
        const [key] = definitions[1].keys
        const turned = { keys: [{ missing: key.missing, direction: key.direction, signals: [...key.signals] }, definitions[1].keys[1]], kind: 'order', lang: 1 }
        BALANCED_GOLDEN_SAMPLE.forEach(album => {
            const rows = signalRowsOfAlbum(album).map((item, at) => ({ id: at, signals: item.signals }))
            expect(idsOf(orderBySource(turned, rows))).toEqual(idsOf(orderBySource(definitions[1], rows)))
        })
    })

    it('two runs of the strategy on an album give the same tracks in the same order', () => {
        const strategy = new DeclarativeRankingStrategy(definitions[1])
        BALANCED_GOLDEN_SAMPLE.forEach(album => {
            const key = (track) => `${track.origIndex}|${track.title}|${track._rank}`
            expect(strategy.rank(album).map(key)).toEqual(strategy.rank(album).map(key))
        })
    })
})

describe('no silent fallback: a source that is not of the language is refused with its reason', () => {
    const fromTheFuture = { lang: 2, kind: 'order', keys: [{ signals: ['acclaimRank'], direction: 'asc' }] }
    const unknownSignal = source({ signals: ['appleMusicPlays'], direction: 'desc' })

    it('the interpreter gives no order for a definition of a later version of the language', () => {
        const result = orderBySource(fromTheFuture, [row('a'), row('b')])
        expect(result.ok).toBe(false)
        expect(result.rows).toBeUndefined()
        expect(result.errors.map(error => error.reason)).toEqual([REASON_UNKNOWN_VERSION])
    })

    it('the interpreter gives no order for a definition with a signal it does not know', () => {
        const result = orderBySource(unknownSignal, [row('a')])
        expect(result).toMatchObject({ ok: false, errors: [{ field: 'keys[0].signals[0]', reason: REASON_NOT_IN_LANGUAGE }] })
    })

    it('the strategy is not made: it throws the refusal, with the reasons of the validator', () => {
        expect(() => new DeclarativeRankingStrategy(fromTheFuture)).toThrow(RankingSourceRefused)
        try {
            new DeclarativeRankingStrategy(unknownSignal)
            expect.unreachable()
        } catch (error) {
            expect(error.errors).toHaveLength(1)
            expect(error.message).toContain('keys[0].signals[0]')
        }
    })

    it('the door of the own sources rejects it, and never hands the balanced ranking instead', async () => {
        await expect(createOwnRankingStrategy(fromTheFuture)).rejects.toBeInstanceOf(RankingSourceRefused)
        await expect(createOwnRankingStrategy(undefined)).rejects.toBeInstanceOf(RankingSourceRefused)
        const strategy = await createOwnRankingStrategy(BALANCED_AS_SOURCE)
        expect(strategy).toBeInstanceOf(DeclarativeRankingStrategy)
        expect(createRankingStrategy('balanced')).not.toBeInstanceOf(DeclarativeRankingStrategy)
    })
})
