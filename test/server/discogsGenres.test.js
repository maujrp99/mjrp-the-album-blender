/**
 * F111 - the genres of an album from Discogs: the master the identity rule accepts (its own page when
 * the search result names no genre), the CD release when there is no master, or a known edition.
 * No network: the HTTP client is a double that answers from the F75 fixtures.
 */
import { describe, it, expect, vi } from 'vitest'
import { createRequire } from 'node:module'
import searchMaster from '../fixtures/discogs/search-master.json'
import searchRelease from '../fixtures/discogs/search-release.json'

const require = createRequire(import.meta.url)
const { createDiscogsSource } = require('../../server/lib/valueSources/discogsSource.js')
const { genresOf, candidatesOf } = require('../../server/lib/valueSources/discogsParse.js')
const { noPace } = require('../../server/lib/politeQueue.js')

const ENV = { DISCOGS_TOKEN: 'test-token' }
const NOW = Date.parse('2026-12-19T12:00:00Z')
const DARK_SIDE = { artist: 'Pink Floyd', title: 'The Dark Side of the Moon' }
const MASTER_PAGE = { id: 10362, genres: ['Rock'], styles: ['Prog Rock', 'Psychedelic Rock'] }

function httpWith(routes) {
    const get = vi.fn(async (url, config = {}) => {
        const route = routes.find(([part, , when]) => url.includes(part) && (!when || when(config)))
        if (!route) throw new Error(`no route for ${url}`)
        const answer = typeof route[1] === 'function' ? route[1](config) : route[1]
        if (answer instanceof Error) throw answer
        return { status: 200, data: answer, headers: {} }
    })
    return { get }
}
const isMaster = (config) => config.params.type === 'master'
const isRelease = (config) => config.params.type === 'release'
const sourceWith = (http, env = ENV) => createDiscogsSource({ http, pace: noPace, env, now: () => NOW, logger: { warn: vi.fn() } })
const askGenres = (source, album = DARK_SIDE) => source.askGenres(album, { deadlineAt: NOW + 20000 })
const withGenres = (body, genre, style) => ({ ...body, results: body.results.map(one => ({ ...one, genre, style })) })

describe('reading genres in the answers of Discogs', () => {
    it('a master or a release says genres and styles; a result of the search says genre and style', () => {
        expect(genresOf(MASTER_PAGE)).toEqual({ genres: ['Rock'], styles: ['Prog Rock', 'Psychedelic Rock'] })
        expect(genresOf({ genre: ['Jazz', ' Jazz', ''], style: ['Bossa Nova'] })).toEqual({ genres: ['Jazz'], styles: ['Bossa Nova'] })
        expect(genresOf(null)).toEqual({ genres: [], styles: [] })
        expect(genresOf({ genres: 'Rock' })).toEqual({ genres: [], styles: [] })
    })

    it('every candidate of the search carries its genres, empty when the result names none', () => {
        const listed = candidatesOf(withGenres(searchMaster, ['Rock'], ['Prog Rock']), 'master')
        expect(listed.length).toBeGreaterThan(0)
        listed.forEach(one => expect(one).toMatchObject({ genres: ['Rock'], styles: ['Prog Rock'] }))
        candidatesOf(searchMaster, 'master').forEach(one => expect(one).toMatchObject({ genres: [], styles: [] }))
    })
})

describe('the genres of one album', () => {
    it('the master accepted names its genres in the search: one request only', async () => {
        const http = httpWith([['/database/search', withGenres(searchMaster, ['Rock'], ['Prog Rock']), isMaster]])
        expect(await askGenres(sourceWith(http))).toEqual({ outcome: 'found', genres: ['Rock'], styles: ['Prog Rock'] })
        expect(http.get).toHaveBeenCalledTimes(1)
    })

    it('a master whose search result names no genre is read on its own page', async () => {
        const http = httpWith([['/database/search', searchMaster, isMaster], ['/masters/10362', MASTER_PAGE]])
        expect(await askGenres(sourceWith(http))).toEqual({ outcome: 'found', genres: ['Rock'], styles: ['Prog Rock', 'Psychedelic Rock'] })
    })

    it('with no master accepted, the CD release is read, with its edition', async () => {
        const http = httpWith([
            ['/database/search', { results: [] }, isMaster],
            ['/database/search', withGenres(searchRelease, ['Rock'], ['Prog Rock']), isRelease]
        ])
        const answer = await askGenres(sourceWith(http), { artist: 'Joni Mitchell', title: 'Hejira' })
        expect(answer).toMatchObject({ outcome: 'found', genres: ['Rock'], styles: ['Prog Rock'] })
        expect(answer.release.url).toMatch(/^https:\/\/www\.discogs\.com\/release\/\d+$/)
    })

    it('a known edition asks only its page', async () => {
        const http = httpWith([['/releases/5012948', { genres: ['Rock'], styles: ['Prog Rock'] }]])
        expect(await askGenres(sourceWith(http), { ...DARK_SIDE, releaseId: 5012948 })).toMatchObject({ outcome: 'found', genres: ['Rock'] })
        expect(http.get).toHaveBeenCalledTimes(1)
    })

    it('no album, or a page with no genre, is not_found', async () => {
        const none = httpWith([['/database/search', { results: [] }]])
        expect(await askGenres(sourceWith(none))).toEqual({ outcome: 'not_found' })
        const empty = httpWith([['/database/search', searchMaster, isMaster], ['/masters/10362', { id: 10362 }]])
        expect(await askGenres(sourceWith(empty))).toEqual({ outcome: 'not_found' })
    })

    it('the switch off asks nothing', async () => {
        const http = httpWith([])
        expect(await askGenres(sourceWith(http, { DISCOGS_TOKEN: 't', DISCOGS_VALUES: 'off' }))).toEqual({ outcome: 'not_configured' })
        expect(http.get).not.toHaveBeenCalled()
    })
})
