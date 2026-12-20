/**
 * F111 - the genres of an album for the inventory: Discogs first, Apple Music when Discogs has none,
 * is off for who asks, or fails. No network: both sources are doubles.
 */
import { describe, it, expect, vi } from 'vitest'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { createGenreService, appleGenresOf } = require('../../server/lib/services/genreService.js')
const { createValueHandlers } = require('../../server/routes/handlers/values.js')
const { UpstreamError } = require('../../server/lib/outcome.js')

const quiet = { info: vi.fn(), warn: vi.fn(), error: vi.fn() }
const USER = { uid: 'owner-uid', anonymous: false }
const BODY = { artist: 'Pink Floyd', title: 'The Dark Side of the Moon', year: 1973 }
const APPLE_ALBUM = { id: '1065973699', attributes: { name: 'The Dark Side of the Moon', artistName: 'Pink Floyd', releaseDate: '1973-03-01', genreNames: ['Rock', 'Music'] } }

const discogsThat = (answer) => ({ askGenres: vi.fn(async () => { if (answer instanceof Error) throw answer; return answer }) })
const appleThat = ({ byId = { ok: true, albums: [APPLE_ALBUM] }, search = { ok: true, albums: [APPLE_ALBUM] } } = {}) => ({
    albumById: vi.fn(async () => byId), searchAlbums: vi.fn(async () => search)
})
const switchesThat = (discogs) => ({ valueSources: vi.fn(async () => ({ ok: true, data: { discogs } })) })
const serviceWith = ({ discogs = discogsThat({ outcome: 'not_found' }), apple = appleThat(), state = 'on' } = {}) =>
    createGenreService({ discogs, apple, switches: switchesThat(state), logger: quiet })

describe('the genres Apple Music gives', () => {
    it('without «Music», trimmed, no repeats', () => {
        expect(appleGenresOf(['Rock', 'Music', ' Rock ', 'Alternative'])).toEqual(['Rock', 'Alternative'])
        expect(appleGenresOf(undefined)).toEqual([])
    })
})

describe('the genres of one album', () => {
    it('Discogs found: genres and styles from Discogs, Apple Music is not asked', async () => {
        const apple = appleThat()
        const result = await serviceWith({ discogs: discogsThat({ outcome: 'found', genres: ['Rock'], styles: ['Prog Rock'] }), apple }).albumGenres(BODY, USER)
        expect(result).toMatchObject({ ok: true, outcome: 'found', data: { genres: ['Rock'], styles: ['Prog Rock'], source: 'first', catalog: 'found' } })
        expect(apple.albumById).not.toHaveBeenCalled()
        expect(apple.searchAlbums).not.toHaveBeenCalled()
    })

    it('Discogs has no such album: Apple Music, by its id when the app sends it', async () => {
        const apple = appleThat()
        const result = await serviceWith({ apple }).albumGenres({ ...BODY, appleMusicId: '1065973699' }, USER)
        expect(result).toMatchObject({ ok: true, outcome: 'found', data: { genres: ['Rock'], styles: [], source: 'second', catalog: 'not_found' } })
        expect(apple.albumById).toHaveBeenCalledWith('1065973699', { storefront: 'us' })
        expect(apple.searchAlbums).not.toHaveBeenCalled()
    })

    it('with no Apple id, the search, and only the album the identity rule accepts', async () => {
        const other = { id: '1', attributes: { name: 'Wish You Were Here', artistName: 'Pink Floyd', genreNames: ['Rock'] } }
        const found = await serviceWith({ apple: appleThat({ search: { ok: true, albums: [other, APPLE_ALBUM] } }) }).albumGenres(BODY, USER)
        expect(found).toMatchObject({ outcome: 'found', data: { source: 'second' } })
        const missed = await serviceWith({ apple: appleThat({ search: { ok: true, albums: [other] } }) }).albumGenres(BODY, USER)
        expect(missed).toMatchObject({ ok: true, outcome: 'not_found', data: { catalog: 'not_found' } })
    })

    it('Discogs off for who asks: not asked at all', async () => {
        const discogs = discogsThat({ outcome: 'found', genres: ['Rock'], styles: [] })
        const result = await serviceWith({ discogs, state: 'off' }).albumGenres(BODY, USER)
        expect(discogs.askGenres).not.toHaveBeenCalled()
        expect(result).toMatchObject({ outcome: 'found', data: { source: 'second', catalog: 'off' } })
    })

    it('Discogs failed: Apple Music answers; when it cannot either, the failure of Discogs, with its wait', async () => {
        const busy = new UpstreamError('upstream_busy', 'Discogs: asked to wait', { retryAfterMs: 30000 })
        const saved = await serviceWith({ discogs: discogsThat(busy) }).albumGenres(BODY, USER)
        expect(saved).toMatchObject({ outcome: 'found', data: { source: 'second', catalog: 'failed' } })
        const failed = await serviceWith({ discogs: discogsThat(busy), apple: appleThat({ byId: { ok: false }, search: { ok: false } }) }).albumGenres(BODY, USER)
        expect(failed).toMatchObject({ ok: false, code: 'upstream_busy', retryAfterSeconds: 30 })
    })

    it('a request without the names is invalid', async () => {
        expect(await serviceWith().albumGenres({ artist: 'x' }, USER)).toMatchObject({ ok: false, code: 'invalid_request' })
        expect(await serviceWith().albumGenres({ ...BODY, releaseId: 'abc' }, USER)).toMatchObject({ ok: false, code: 'invalid_request' })
    })

    it('the handler answers through the contract and logs no album', async () => {
        const info = vi.fn()
        const handlers = createValueHandlers({ valueService: {}, exchangeRates: {}, genreService: serviceWith(), logger: { info } })
        const res = { status: vi.fn(function () { return this }), json: vi.fn(function () { return this }), set: vi.fn(function () { return this }) }
        await handlers.albumGenres({ body: BODY, user: USER }, res)
        expect(res.json).toHaveBeenCalled()
        expect(JSON.stringify(info.mock.calls)).not.toContain('Pink Floyd')
    })
})

describe('F124: Wikipedia first', () => {
    const referenceThat = (answer) => ({ askGenres: vi.fn(async () => { if (answer instanceof Error) throw answer; return answer }) })
    const withReference = (reference, discogs = discogsThat({ outcome: 'found', genres: ['Rock'], styles: ['Soft Rock'] }), apple = appleThat()) =>
        ({ service: createGenreService({ reference, discogs, apple, switches: switchesThat('on'), logger: quiet }), discogs, apple })

    it('Wikipedia found: its genres, Discogs and Apple Music are not asked', async () => {
        const { service, discogs, apple } = withReference(referenceThat({ outcome: 'found', genres: ['Alternative pop'], page: 'When the Pawn...' }))
        expect(await service.albumGenres(BODY, USER)).toMatchObject({ ok: true, outcome: 'found', data: { genres: ['Alternative pop'], styles: [], source: 'reference', catalog: 'not_asked', reference: 'found' } })
        expect(discogs.askGenres).not.toHaveBeenCalled()
        expect(apple.searchAlbums).not.toHaveBeenCalled()
    })

    it('Wikipedia has no such album: Discogs, and the answer says Wikipedia had none', async () => {
        const { service } = withReference(referenceThat({ outcome: 'not_found' }))
        expect(await service.albumGenres(BODY, USER)).toMatchObject({ data: { styles: ['Soft Rock'], source: 'first', catalog: 'found', reference: 'not_found' } })
    })

    it('Wikipedia fails: Discogs, never a failure of the answer', async () => {
        const { service } = withReference(referenceThat(new UpstreamError('upstream_busy', 'Wikipedia: HTTP 429')))
        expect(await service.albumGenres(BODY, USER)).toMatchObject({ ok: true, data: { source: 'first', reference: 'failed' } })
    })

    it('none has it: not found, with what each said', async () => {
        const { service } = withReference(referenceThat({ outcome: 'not_found' }), discogsThat({ outcome: 'not_found' }), appleThat({ search: { ok: true, albums: [] } }))
        expect(await service.albumGenres(BODY, USER)).toMatchObject({ ok: true, outcome: 'not_found', data: { catalog: 'not_found', reference: 'not_found' } })
    })
})
