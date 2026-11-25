/**
 * F99, slice 1 - the language of the ranking sources and its one validator (REQ-03): what is of the language is read with
 * every default written; what is not is refused whole, with one clear message per fault.
 */
import { describe, it, expect } from 'vitest'
import {
    validateRankingSource, signalsReadBy, enrichmentSourcesOf, trackHasData, BALANCED_AS_SOURCE, RANKING_SIGNALS, RANKING_SIGNAL_NAMES, RANKING_SIGNAL_RULES,
    RANKING_SOURCE_KINDS, RANKING_SOURCE_LIMITS, RANKING_SOURCE_LANG, REASON_NOT_A_MAP, REASON_UNKNOWN_VERSION, REASON_UNKNOWN_FIELD,
    REASON_NOT_IN_LANGUAGE, REASON_NOT_A_LIST, REASON_OUT_OF_LIMITS, REASON_REPEATED
} from '../../../shared/content/rankingSource.js'

const key = (extra = {}) => ({ signals: ['duration'], direction: 'asc', ...extra })
const source = (extra = {}) => ({ lang: 1, kind: 'order', keys: [key()], ...extra })
const faultsOf = (input) => {
    const result = validateRankingSource(input)
    expect(result.ok).toBe(false)
    expect(result.definition).toBeUndefined()
    return result.errors
}
const oneFault = (input) => {
    const errors = faultsOf(input)
    expect(errors).toHaveLength(1)
    return errors[0]
}

describe('the language', () => {
    it('is version 1, with one kind and the signals the app already has', () => {
        expect(RANKING_SOURCE_LANG).toBe(1)
        expect(RANKING_SOURCE_KINDS).toEqual(['order'])
        expect(RANKING_SIGNAL_NAMES).toEqual(['albumPosition', 'duration', 'ownRank', 'spotifyPopularity', 'acclaimRank', 'acclaimRating', 'acclaimScore'])
    })

    it('says of each signal where it comes from', () => {
        expect(Object.fromEntries(RANKING_SIGNAL_NAMES.map(name => [name, RANKING_SIGNALS[name].needs]))).toEqual({
            albumPosition: null, duration: null, ownRank: 'userRanking', spotifyPopularity: 'popularity',
            acclaimRank: 'acclaim', acclaimRating: 'acclaim', acclaimScore: 'acclaim'
        })
    })

    it('the MEANING of each signal is part of `lang: 1`, frozen word by word: changing a line here is a new `lang` (ADR-0025)', () => {
        expect(Object.fromEntries(RANKING_SIGNAL_NAMES.map(name => [name, [RANKING_SIGNALS[name].says, RANKING_SIGNALS[name].none]]))).toEqual({
            albumPosition: ['the place of the track on the album (1 is the first track)', 'the album does not say the place of the track, or says 0 or less'],
            duration: ['the length of the track, in seconds', 'no length, or a length of 0'],
            ownRank: ['the place of the track in the own ranking of WHO GENERATES the playlist (1 is the favourite)', 'who generates has not ranked the album, or not this track (a place of 999 or more is «not ranked»)'],
            spotifyPopularity: ['the popularity of the track on Spotify, 0 to 100', 'Spotify gave no popularity for the track (a popularity of 0 IS a value)'],
            acclaimRank: ['the place of the track in the acclaim ranking (1 is the most acclaimed)', 'the acclaim ranking gives the track no place'],
            acclaimRating: ['the rating of the track in the acclaim ranking', 'the acclaim ranking gives the track no rating (a Spotify popularity standing in for a rating is NOT a rating; a rating of 0 IS a value)'],
            acclaimScore: ['the score of the track in the acclaim ranking, above 0 to 100', 'no score, or a score of 0 (what the enrichment writes where there is none)']
        })
        expect(RANKING_SIGNAL_RULES).toEqual({
            value: 'a finite number, or null when the track has none; a number written as text is that number',
            rows: 'one row per track, in the order of the base list of the album: its list by acclaim, else its consolidated ranking by place, else its tracks'
        })
        expect(Object.isFrozen(RANKING_SIGNAL_RULES)).toBe(true)
    })

    it('cannot be changed by who imports it', () => {
        expect(Object.isFrozen(RANKING_SIGNALS)).toBe(true)
        expect(Object.isFrozen(RANKING_SIGNALS.duration)).toBe(true)
        expect(Object.isFrozen(BALANCED_AS_SOURCE.keys[1].signals)).toBe(true)
    })
})

describe('a definition of the language is read', () => {
    it('with every default written, frozen, and sharing nothing with what came in', () => {
        const input = source()
        const result = validateRankingSource(input)
        expect(result).toEqual({ ok: true, definition: { lang: 1, kind: 'order', keys: [{ signals: ['duration'], direction: 'asc', missing: 'last' }] } })
        expect(Object.isFrozen(result.definition.keys[0].signals)).toBe(true)
        input.keys[0].signals.push('ownRank')
        expect(result.definition.keys[0].signals).toEqual(['duration'])
    })

    it('the «equilibrada» is of the language, and reading it twice changes nothing', () => {
        const once = validateRankingSource(BALANCED_AS_SOURCE)
        expect(once.ok).toBe(true)
        expect(validateRankingSource(once.definition)).toEqual(once)
        expect(once.definition).toEqual(BALANCED_AS_SOURCE)
    })

    it('at the limits: 6 keys, 3 signals in a key, missing as «first», as 0 and as the largest number', () => {
        const keys = RANKING_SIGNAL_NAMES.slice(0, RANKING_SOURCE_LIMITS.keys).map(name => key({ signals: [name] }))
        expect(validateRankingSource(source({ keys })).ok).toBe(true)
        expect(validateRankingSource(source({ keys: [key({ signals: ['acclaimRating', 'acclaimScore', 'spotifyPopularity'], missing: 'first' })] })).ok).toBe(true)
        expect(validateRankingSource(source({ keys: [key({ missing: 0 })] })).definition.keys[0].missing).toBe(0)
        expect(validateRankingSource(source({ keys: [key({ missing: -RANKING_SOURCE_LIMITS.missingWorth })] })).ok).toBe(true)
    })

    it('a map with no prototype (as a parser may give) is a map', () => {
        expect(validateRankingSource(Object.assign(Object.create(null), source())).ok).toBe(true)
    })
})

describe('what is not of the language is refused whole, with a clear message', () => {
    it.each([['nothing', undefined], ['null', null], ['a text', '{"lang":1}'], ['a list', [source()]], ['a function', () => source()], ['a date', new Date(0)]])(
        '%s is not a definition', (_name, input) => {
            expect(oneFault(input)).toMatchObject({ field: 'definition', reason: REASON_NOT_A_MAP })
        })

    it('a later version of the language: «this site reads up to version 1: reload»', () => {
        const fault = oneFault({ lang: 2, kind: 'weights', terms: [] })
        expect(fault).toMatchObject({ field: 'lang', reason: REASON_UNKNOWN_VERSION })
        expect(fault.message).toBe('this source is written in version 2 of the language and this site reads up to version 1: reload the site to use it')
    })

    it.each([['absent', undefined], ['zero', 0], ['a text', '1'], ['a fraction', 1.5], ['negative', -1]])('a version %s is not a version', (_name, lang) => {
        expect(oneFault(source({ lang }))).toMatchObject({ field: 'lang', reason: REASON_NOT_IN_LANGUAGE, message: '"lang" must be 1' })
    })

    it('a kind the language does not have (the weighted form is not in version 1 yet)', () => {
        expect(oneFault({ lang: 1, kind: 'score', terms: [] })).toMatchObject({ field: 'kind', reason: REASON_NOT_IN_LANGUAGE, message: `"kind" must be 'order'` })
    })

    it('a field the language does not have, at the top and in a key', () => {
        expect(oneFault(source({ code: 'return 1' }))).toMatchObject({ field: 'code', reason: REASON_UNKNOWN_FIELD })
        const fault = oneFault(source({ keys: [key({ weight: 2 })] }))
        expect(fault).toMatchObject({ field: 'keys[0].weight', reason: REASON_UNKNOWN_FIELD })
        expect(fault.message).toBe(`"keys[0].weight" is not a field of the language; the fields here are 'signals', 'direction', 'missing'`)
    })

    it('keys that are not a list, none, and more than 6', () => {
        expect(oneFault(source({ keys: undefined }))).toMatchObject({ field: 'keys', reason: REASON_NOT_A_LIST })
        expect(oneFault(source({ keys: {} }))).toMatchObject({ field: 'keys', reason: REASON_NOT_A_LIST })
        expect(oneFault(source({ keys: [] }))).toMatchObject({ field: 'keys', reason: REASON_OUT_OF_LIMITS, message: '"keys" has 0 keys; it takes 1 to 6' })
        expect(oneFault(source({ keys: Array.from({ length: 7 }, () => key()) }))).toMatchObject({ field: 'keys', reason: REASON_OUT_OF_LIMITS })
    })

    it('a key that is not a map', () => {
        expect(oneFault(source({ keys: ['duration'] }))).toMatchObject({ field: 'keys[0]', reason: REASON_NOT_A_MAP })
        expect(oneFault(source({ keys: [key(), null] }))).toMatchObject({ field: 'keys[1]', reason: REASON_NOT_A_MAP })
    })

    it('signals: not a list, none, more than 3, one the app does not have, one twice', () => {
        expect(oneFault(source({ keys: [key({ signals: 'duration' })] }))).toMatchObject({ field: 'keys[0].signals', reason: REASON_NOT_A_LIST })
        expect(oneFault(source({ keys: [key({ signals: [] })] }))).toMatchObject({ field: 'keys[0].signals', reason: REASON_OUT_OF_LIMITS })
        expect(oneFault(source({ keys: [key({ signals: ['duration', 'ownRank', 'acclaimRank', 'acclaimScore'] })] }))).toMatchObject({ field: 'keys[0].signals', reason: REASON_OUT_OF_LIMITS })
        const unknown = oneFault(source({ keys: [key({ signals: ['duration', 'appleMusicPlays'] })] }))
        expect(unknown).toMatchObject({ field: 'keys[0].signals[1]', reason: REASON_NOT_IN_LANGUAGE })
        expect(unknown.message).toContain(`must be one of the signals the app has: 'albumPosition', 'duration'`)
        expect(oneFault(source({ keys: [key({ signals: ['duration', 'duration'] })] }))).toMatchObject({ field: 'keys[0].signals', reason: REASON_REPEATED })
        expect(oneFault(source({ keys: [key({ signals: [{ toString: () => 'duration' }] })] }))).toMatchObject({ field: 'keys[0].signals[0]', reason: REASON_NOT_IN_LANGUAGE })
    })

    it('a direction that is not one of the two', () => {
        expect(oneFault(source({ keys: [key({ direction: 'up' })] }))).toMatchObject({ field: 'keys[0].direction', reason: REASON_NOT_IN_LANGUAGE, message: `"keys[0].direction" must be 'asc', 'desc'` })
        expect(oneFault(source({ keys: [{ signals: ['duration'] }] }))).toMatchObject({ field: 'keys[0].direction' })
    })

    it.each([['a word of another form', 'exclude'], ['a number as text', '5'], ['not a number', NaN], ['infinite', Infinity], ['out of the limit', 1000001], ['null', null]])(
        'missing as %s', (_name, missing) => {
            expect(oneFault(source({ keys: [key({ missing })] }))).toMatchObject({ field: 'keys[0].missing', reason: REASON_NOT_IN_LANGUAGE })
        })

    it('every fault is told, one message each, and nothing of the definition is read', () => {
        const errors = faultsOf(source({ extra: 1, keys: [key({ direction: 'up', missing: 'never' }), key({ signals: ['plays'] })] }))
        expect(errors.map(error => error.field)).toEqual(['extra', 'keys[0].direction', 'keys[0].missing', 'keys[1].signals[0]'])
        errors.forEach(error => expect(error.message.length).toBeGreaterThan(20))
    })
})

describe('what a definition tells whoever generates', () => {
    const balanced = validateRankingSource(BALANCED_AS_SOURCE).definition
    const byLength = validateRankingSource(source({ keys: [key({ direction: 'desc' }), key({ signals: ['albumPosition'] })] })).definition
    const none = Object.fromEntries(RANKING_SIGNAL_NAMES.map(name => [name, null]))

    it('the signals it reads, each once, in the order it names them', () => {
        expect(signalsReadBy(balanced)).toEqual(['acclaimRank', 'acclaimRating', 'spotifyPopularity'])
        expect(signalsReadBy(validateRankingSource(source({ keys: [key(), key({ signals: ['ownRank', 'duration'] })] })).definition)).toEqual(['duration', 'ownRank'])
    })

    it('the enrichment sources to wait for: the ones of the «equilibrada» of today; none for what the album itself has', () => {
        expect(enrichmentSourcesOf(balanced)).toEqual(['acclaim', 'popularity'])
        expect(enrichmentSourcesOf(byLength)).toEqual([])
        expect(enrichmentSourcesOf(validateRankingSource(source({ keys: [key({ signals: ['ownRank'] })] })).definition)).toEqual(['userRanking'])
    })

    it('«the track has data»: it has at least one of the signals the definition reads', () => {
        expect(trackHasData(balanced, { ...none, spotifyPopularity: 0 })).toBe(true)
        expect(trackHasData(balanced, { ...none, acclaimRank: 3 })).toBe(true)
        expect(trackHasData(balanced, { ...none, duration: 200, albumPosition: 1, ownRank: 1 })).toBe(false)
        expect(trackHasData(balanced, none)).toBe(false)
        expect(trackHasData(balanced, undefined)).toBe(false)
        expect(trackHasData(byLength, { ...none, duration: 200 })).toBe(true)
    })
})
