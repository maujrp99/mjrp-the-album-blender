/**
 * F99 (REQ-01, REQ-03): the Painel's port to the draft route, the storage of the sources and the preview's model. The route is never
 * called: `post` is a function of the test. A drafted definition is judged AGAIN here by the one validator; a refusal and a failure are
 * never mixed up; an answer out of its shape is a failure, never a guess.
 */
import { describe, it, expect } from 'vitest'
import { answerOf, draftSource, failureOf } from '../../../public/js/screens/admin/sourceDraft'
import { sourcesOf, sourcesStore, type SourcesRepository } from '../../../public/js/screens/admin/sourcesStore'
import { previewOf, stepsOf, whyOf, type SourceDefinition, type SourceStrategy } from '../../../public/js/screens/admin/sourceModel'
import { SAMPLE_ALBUMS } from '../../../public/js/screens/admin/sourceSample'
import { createOwnRankingStrategy } from '../../../public/js/ranking/index.js'
import { BALANCED_AS_SOURCE, validateRankingSource } from '../../../shared/content/rankingSource.js'

const definition = { lang: 1, kind: 'order', keys: [{ signals: ['duration'], direction: 'desc' }] }
const written = (input: object): SourceDefinition => (validateRankingSource(input) as { definition: SourceDefinition }).definition
const ok = (data: object) => ({ status: 200, body: { data, outcome: 'ok' } })

describe('the draft port', () => {
    it('posts the message and, when there is one, the rule of now; a drafted definition comes back as the validator writes it', async () => {
        const asked: Array<{ path: string; body: unknown }> = []
        const post = async (path: string, body: unknown) => { asked.push({ path, body }); return ok({ status: 'drafted', definition, explanation: 'The longest first.', suggestedName: 'The longest first', reads: ['duration'], waitsFor: [] }) }
        const answer = await draftSource({ post }, { message: 'the longest first', draft: written(definition) })
        expect(asked).toEqual([{ path: '/api/admin/ranking-sources/draft', body: { message: 'the longest first', draft: written(definition) } }])
        expect(answer).toEqual({ kind: 'drafted', definition: written(definition), explanation: 'The longest first.', name: 'The longest first' })
        await draftSource({ post }, { message: 'first message' })
        expect(asked[1].body).toEqual({ message: 'first message' })
    })

    it('an answer with no name (or a name that is not text) has the name \'\': the owner names it', () => {
        expect(answerOf(ok({ status: 'drafted', definition, explanation: 'x' }).body)).toMatchObject({ kind: 'drafted', name: '' })
        expect(answerOf(ok({ status: 'drafted', definition, explanation: 'x', suggestedName: 7 }).body)).toMatchObject({ kind: 'drafted', name: '' })
    })

    it('a «drafted» answer whose definition does not pass HERE is a refusal, never a preview: not of the language, or a later version', () => {
        expect(answerOf(ok({ status: 'drafted', definition: { ...definition, keys: [] }, explanation: 'x' }).body)).toMatchObject({ kind: 'refused', why: 'not_in_language', from: 'answer' })
        expect(answerOf(ok({ status: 'drafted', definition: { ...definition, lang: 2 }, explanation: 'x' }).body)).toMatchObject({ kind: 'refused', why: 'unknown_version', from: 'answer' })
        expect(answerOf(ok({ status: 'drafted', definition: 'return 1', explanation: 'x' }).body)).toMatchObject({ kind: 'refused', why: 'not_in_language' })
    })

    it('the three refusals of the route come with what they say', () => {
        expect(answerOf(ok({ status: 'refused', from: 'request', why: 'out_of_language', errors: [], unmet: ['plays on Apple Music', '', 7], explanation: 'Not yet.' }).body))
            .toEqual({ kind: 'refused', why: 'out_of_language', from: 'request', errors: [], unmet: ['plays on Apple Music'], explanation: 'Not yet.' })
        expect(answerOf(ok({ status: 'refused', from: 'answer', why: 'not_in_language', errors: [{ field: 'keys', reason: 'out_of_limits', message: 'm' }], unmet: [], explanation: null }).body))
            .toEqual({ kind: 'refused', why: 'not_in_language', from: 'answer', errors: [{ field: 'keys', reason: 'out_of_limits', message: 'm' }], unmet: [], explanation: '' })
        expect(answerOf(ok({ status: 'refused', from: 'draft', why: 'unknown_version', errors: [], unmet: [] }).body)).toMatchObject({ kind: 'refused', why: 'unknown_version', from: 'draft' })
    })

    it('an answer out of its shape is a failure (`unusable`), never a guess', () => {
        for (const body of [null, {}, { data: {} }, { data: { status: 'done' } }, { data: { status: 'refused', why: 'because', from: 'answer' } }]) expect(answerOf(body)).toEqual({ kind: 'failed', reason: 'unusable' })
    })

    it('each failure has its name: the server\'s reason first, the status after, «did not answer» last', async () => {
        const names: Array<[string, string]> = [
            ['session-expired', 'session'], ['not-an-administrator', 'notAdmin'], ['draft-not-configured', 'notConfigured'], ['credit-exhausted', 'credit'],
            ['service-unavailable', 'service'], ['draft-unusable', 'unusable'], ['too-many-requests', 'tooMany'], ['daily-draft-limit-reached', 'dailyLimit'],
            ['message-too-long', 'tooLong'], ['invalid-request', 'invalid'],
        ]
        for (const [reason, name] of names) expect(failureOf(502, { error: { reason } })).toBe(name)
        expect(failureOf(429, { error: { reason: 'daily-draft-limit-reached' } })).toBe('dailyLimit')
        expect(failureOf(429, null)).toBe('tooMany')
        expect(failureOf(401, {})).toBe('session')
        expect(failureOf(500, 'oops')).toBe('service')
        expect(await draftSource({ post: async () => ({ status: 503, body: { error: { reason: 'draft-not-configured' } } }) }, { message: 'x' })).toEqual({ kind: 'failed', reason: 'notConfigured' })
        expect(await draftSource({ post: async () => { throw new Error('offline') } }, { message: 'x' })).toEqual({ kind: 'failed', reason: 'service' })
    })
})

describe('the storage of the sources', () => {
    const stored = { _schemaVersion: 1, rev: 2, sources: { 'source-10': { name: { pt: 'Dez' }, version: 1, definition }, 'source-2': { name: { en: 'Two' }, version: 3, definition }, 'source-3': { name: { pt: 'Futura' }, version: 1, definition: { lang: 2 } } } }
    const repository = (over: Partial<SourcesRepository> = {}): SourcesRepository => ({
        readSources: async () => ({ exists: true, data: stored }),
        saveSource: async (ask) => ({ status: 'saved', rev: 3, id: 'source-11', version: 1, stored: { ...stored, rev: 3, sources: { ...stored.sources, 'source-11': { name: ask.name, version: 1, definition: ask.definition } } } }),
        ...over,
    })

    it('reads the sources in the order of their numbers, the one it refuses left out alone and named', () => {
        const read = sourcesOf(stored)
        expect(read.state).toBe('read')
        expect(read.sources.map((source) => [source.id, source.version, source.name.pt || source.name.en])).toEqual([['source-2', 3, 'Two'], ['source-10', 1, 'Dez']])
        expect(read.rejected).toEqual([{ id: 'source-3', reason: 'unknown_version' }])
    })

    it('nothing published, a document out of shape and a read that fails are three different answers', async () => {
        const uid = () => 'admin'
        expect((await sourcesStore({ repository: async () => repository({ readSources: async () => ({ exists: false }) }), uid }).read()).state).toBe('none')
        expect((await sourcesStore({ repository: async () => repository({ readSources: async () => ({ exists: true, data: { sources: 'x' } }) }), uid }).read()).state).toBe('bad')
        expect((await sourcesStore({ repository: async () => repository({ readSources: async () => { throw new Error('offline') } }), uid }).read()).state).toBe('failed')
    })

    it('a save says who saves and answers the source saved and every source there is now', async () => {
        const asks: unknown[] = []
        const store = sourcesStore({ repository: async () => repository({ saveSource: async (ask) => { asks.push(ask); return repository().saveSource(ask) } }), uid: () => 'admin-uid' })
        const answer = await store.save({ name: { pt: 'Nova', en: '' }, definition: written(definition) })
        expect(asks).toEqual([{ name: { pt: 'Nova', en: '' }, definition: written(definition), updatedBy: 'admin-uid' }])
        expect(answer.saved).toMatchObject({ id: 'source-11', version: 1, name: { pt: 'Nova', en: '' } })
        expect(answer.all.sources.map((source) => source.id)).toEqual(['source-2', 'source-10', 'source-11'])
    })
})

describe('the preview on the sample series, by the one interpreter', () => {
    const strategyOf = (source: object) => createOwnRankingStrategy(source) as Promise<SourceStrategy>

    it('the «equilibrada» written in the language: the most acclaimed of each album first; every track has data', async () => {
        const balanced = written(BALANCED_AS_SOURCE)
        const preview = previewOf({ definition: balanced, strategy: await strategyOf(balanced) }, 3)
        expect(preview.albums.map((album) => album.rows.slice(0, 3).map((row) => row.title))).toEqual([
            ['Street Spirit (Fade Out)', 'Fake Plastic Trees', 'Just'],
            ['Paranoid Android', 'Karma Police', 'Let Down'],
            ['How to Disappear Completely', 'Everything in Its Right Place', 'The National Anthem'],
        ])
        expect(preview.albums.every((album) => album.rows.every((row) => row.fate !== 'nodata'))).toBe(true)
        expect(preview.playlist).toEqual({ tracks: 9, seconds: 252 + 290 + 234 + 383 + 261 + 299 + 356 + 251 + 351 })
    })

    it('a track with none of the signals the source reads never counts: it is listed last, «no data», with why', async () => {
        const bySpotify = written({ lang: 1, kind: 'order', keys: [{ signals: ['spotifyPopularity'], direction: 'desc', missing: 'first' }] })
        const kidA = previewOf({ definition: bySpotify, strategy: await strategyOf(bySpotify) }, 3).albums[2]
        expect(kidA.rows[0]).toMatchObject({ title: 'Everything in Its Right Place', place: 1, fate: 'in' })
        expect(kidA.rows.at(-1)).toMatchObject({ title: 'Treefingers', place: null, fate: 'nodata', why: { signal: null, lacks: 'spotifyPopularity' } })
        expect(kidA.taken).toBe(3)
    })

    it('how far a track moved since the version before; the same order twice moves nothing', async () => {
        const byLength = written(definition)
        const byPlace = written({ lang: 1, kind: 'order', keys: [{ signals: ['albumPosition'], direction: 'asc' }] })
        const now = { definition: byLength, strategy: await strategyOf(byLength) }
        const before = { definition: byPlace, strategy: await strategyOf(byPlace) }
        const okc = previewOf(now, 3, before).albums[1]
        expect(okc.rows[0]).toMatchObject({ title: 'Paranoid Android', moved: 1, position: 2, of: 12 })
        expect(previewOf(now, 3, now).albums.every((album) => album.rows.every((row) => row.moved === 0))).toBe(true)
        expect(previewOf(now, 3).albums[1].rows[0].moved).toBeNull()
        expect(SAMPLE_ALBUMS).toHaveLength(3)
    })

    it('why a track is where it is: the signal that placed it, and the one of the first key it lacks', () => {
        const chained = written({ lang: 1, kind: 'order', keys: [{ signals: ['ownRank', 'spotifyPopularity'], direction: 'asc' }, { signals: ['duration'], direction: 'desc' }] })
        const none = { albumPosition: null, duration: null, ownRank: null, spotifyPopularity: null, acclaimRank: null, acclaimRating: null, acclaimScore: null }
        expect(whyOf(chained, { ...none, ownRank: 2 })).toEqual({ signal: 'ownRank', value: 2, lacks: null })
        expect(whyOf(chained, { ...none, spotifyPopularity: 70 })).toEqual({ signal: 'spotifyPopularity', value: 70, lacks: 'ownRank' })
        expect(whyOf(chained, { ...none, duration: 200 })).toEqual({ signal: 'duration', value: 200, lacks: 'ownRank' })
        expect(whyOf(chained, none)).toEqual({ signal: null, value: null, lacks: 'ownRank' })
    })

    it('the rule in words is built from the rule: one line per key, with the stand-in, its direction and where a track with none goes', () => {
        const words = (key: string, vars?: Record<string, string | number>) => `${key}${vars ? JSON.stringify(vars) : ''}`
        const rule = written({ lang: 1, kind: 'order', keys: [{ signals: ['acclaimRank'], direction: 'asc' }, { signals: ['acclaimRating', 'spotifyPopularity'], direction: 'desc', missing: -1 }] })
        expect(stepsOf(rule, words)).toEqual([
            'admin.source.key.acclaimRank.asc admin.source.missing.last',
            'admin.source.key.acclaimRating.descadmin.source.standIn.desc{"signal":"admin.source.signal.spotifyPopularity.lower"} admin.source.missing.worth{"value":-1}',
        ])
    })
})
