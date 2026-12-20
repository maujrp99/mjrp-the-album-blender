/** F111 (S-85) - the genres of an item: what was read, what the person wrote, what is read again, the filter and the sections. */
import { describe, it, expect } from 'vitest'
import { genreReadFromAlbum, genreReadFromAnswer, genresOfItem, needsGenreRead, genresFromText, matchesGenre, genreChoices, ALL_GENRES, NO_GENRE } from '../../public/js/models/inventoryGenre.js'
import { groupByGenre } from '../../public/js/models/inventoryGroups.js'
import { filterInventory, statusCountsFor } from '../../public/js/models/inventoryFilter.js'
import { readServerResult } from '../../public/js/api/serverResult.js'

const AT = '2026-12-19T12:00:00.000Z'
const read = (genres, source = 'first', catalog = 'found', styles = []) => ({ genres, styles, source, catalog, readAt: AT })
const item = (id, extra = {}) => ({ id, title: id, artist: 'A', owned: true, ...extra })

describe('what an item keeps of the genres', () => {
    it('the album brought Apple Music genres: kept without «Music», as read from Apple Music, Discogs not asked yet', () => {
        expect(genreReadFromAlbum({ raw: { attributes: { genreNames: ['Rock', 'Music'] } } }, AT)).toEqual(read(['Rock'], 'second', 'not_asked'))
        expect(genreReadFromAlbum({ genres: ['Jazz'] }, AT)).toMatchObject({ genres: ['Jazz'], source: 'second' })
        expect(genreReadFromAlbum({ title: 'x' }, AT)).toBeNull()
    })

    it('an answer of the server: found, not found (kept, so it is not asked again), or a failure (nothing kept)', () => {
        expect(genreReadFromAnswer({ kind: 'found', data: { genres: ['Rock'], styles: ['Prog Rock'], source: 'first', catalog: 'found' } }, AT))
            .toEqual({ ...read(['Rock'], 'first', 'found', ['Prog Rock']), reference: 'failed' })
        expect(genreReadFromAnswer({ kind: 'not_found', data: { catalog: 'not_found' } }, AT)).toEqual({ genres: [], styles: [], source: null, catalog: 'not_found', reference: 'failed', readAt: AT })
        // F124: Wikipedia first; a server before it says nothing of the reference, read as «failed» so the item is read again
        expect(genreReadFromAnswer({ kind: 'found', data: { genres: ['Alternative pop'], styles: [], source: 'reference', catalog: 'not_asked', reference: 'found' } }, AT))
            .toEqual({ genres: ['Alternative pop'], styles: [], source: 'reference', catalog: 'not_asked', reference: 'found', readAt: AT })
        expect(genreReadFromAnswer({ kind: 'failed', code: 'upstream_busy' }, AT)).toBeNull()
    })

    it('the answer as the server writes it and the one reader of the app reads it (the shape the browser proof found missing)', async () => {
        const answer = (status, body) => ({ ok: status < 400, status, headers: new Headers(), json: async () => body })
        const found = await readServerResult(answer(200, { data: { genres: ['Rock'], styles: ['Grunge'], source: 'first', catalog: 'found' }, outcome: 'found' }))
        expect(genreReadFromAnswer(found, AT)).toEqual({ ...read(['Rock'], 'first', 'found', ['Grunge']), reference: 'failed' })
        const none = await readServerResult(answer(200, { data: { catalog: 'not_found', reference: 'not_found' }, outcome: 'not_found' }))
        expect(genreReadFromAnswer(none, AT)).toEqual({ genres: [], styles: [], source: null, catalog: 'not_found', reference: 'not_found', readAt: AT })
        const busy = await readServerResult(answer(503, { error: { code: 'upstream_failed', retryable: true } }))
        expect(genreReadFromAnswer(busy, AT)).toBeNull()
    })
})

describe('the genres shown and who reads them again', () => {
    it('what the person wrote wins; else what was read', () => {
        expect(genresOfItem(item('a', { genreRead: read(['Rock'], 'first', 'found', ['Prog Rock']), genresWritten: ['Art Rock'] })))
            .toEqual({ genres: ['Art Rock'], styles: ['Prog Rock'], source: 'you' })
        expect(genresOfItem(item('a', { genreRead: read(['Rock']) }))).toEqual({ genres: ['Rock'], styles: [], source: 'first' })
        expect(genresOfItem(item('a'))).toEqual({ genres: [], styles: [], source: null })
    })

    it('read again: never written ones nor Discogs ones; Apple Music ones while Discogs did not say «no such album»', () => {
        const after = (genreRead) => ({ ...genreRead, reference: 'not_found' }) // read after F124: Wikipedia had no page
        expect(needsGenreRead(item('a'))).toBe(true)
        expect(needsGenreRead(item('a', { genresWritten: ['Rock'] }))).toBe(false)
        expect(needsGenreRead(item('a', { genreRead: after(read(['Rock'])) }))).toBe(false)
        expect(needsGenreRead(item('a', { genreRead: after(read(['Rock'], 'second', 'not_asked')) }))).toBe(true)
        expect(needsGenreRead(item('a', { genreRead: after(read(['Rock'], 'second', 'failed')) }))).toBe(true)
        expect(needsGenreRead(item('a', { genreRead: after(read(['Rock'], 'second', 'not_found')) }))).toBe(false)
        expect(needsGenreRead(item('a', { genreRead: after({ genres: [], styles: [], source: null, catalog: 'not_found', readAt: AT }) }))).toBe(false)
    })

    it('F124: a reading made before Wikipedia, or when Wikipedia did not answer, is read again; one from Wikipedia is not', () => {
        expect(needsGenreRead(item('a', { genreRead: read(['Rock']) }))).toBe(true)
        expect(needsGenreRead(item('a', { genreRead: { ...read(['Rock']), reference: 'failed' } }))).toBe(true)
        expect(needsGenreRead(item('a', { genreRead: { ...read(['Alternative pop'], 'reference', 'not_asked'), reference: 'found' } }))).toBe(false)
        expect(needsGenreRead(item('a', { genreRead: read(['Rock']), genresWritten: ['Rock'] }))).toBe(false)
    })

    it('what the person writes: separated by commas, trimmed, no repeats', () => {
        expect(genresFromText(' MPB, Bossa Nova ,mpb,, ')).toEqual(['MPB', 'Bossa Nova'])
        expect(genresFromText('')).toEqual([])
    })
})

describe('the filter and the sections by genre', () => {
    const rock = item('rock', { genreRead: read(['Rock']), owned: true })
    const both = item('both', { genreRead: read(['Rock', 'Jazz']), owned: null })
    const jazz = item('jazz', { genresWritten: ['Jazz'], owned: true })
    const bare = item('bare', { owned: true })
    const items = [rock, both, jazz, bare]

    it('the choices: the biggest first, a tie alphabetical, «no genre» last', () => {
        // F119: one genre per item (the first known name: «both» is Rock)
        expect(genreChoices(items)).toEqual([{ genre: 'rock', count: 2 }, { genre: 'jazz', count: 1 }, { genre: NO_GENRE, count: 1 }])
    })

    it('a genre lets through the items that have it (case aside); none, the ones without; all, every one', () => {
        expect(items.filter(one => matchesGenre(one, 'rock')).map(one => one.id)).toEqual(['rock', 'both'])
        expect(items.filter(one => matchesGenre(one, NO_GENRE)).map(one => one.id)).toEqual(['bare'])
        expect(items.filter(one => matchesGenre(one, ALL_GENRES))).toHaveLength(4)
    })

    it('several genres at once (F114: a group of the funnel keeps several values): an item with any of them passes', () => {
        expect(items.filter(one => matchesGenre(one, ['rock', NO_GENRE])).map(one => one.id)).toEqual(['rock', 'both', 'bare'])
        expect(items.filter(one => matchesGenre(one, []))).toHaveLength(4)
        expect(items.filter(one => matchesGenre(one, [ALL_GENRES]))).toHaveLength(4)
    })

    it('the genre adds to the other filters and to the counts of the statuses', () => {
        expect(filterInventory(items, { genre: 'Jazz', ownership: 'owned' }).map(one => one.id)).toEqual(['jazz'])
        expect(statusCountsFor(items, { genre: 'Rock' })).toMatchObject({ owned: 1, 'not-owned': 1 })
    })

    it('sections: each item in the section of its one genre (F119), the order kept inside, the values summed, «no genre» last', () => {
        const usd = { rock: 10, both: 5, jazz: null, bare: 3 }
        const groups = groupByGenre(items, (one) => usd[one.id])
        expect(groups.map(group => [group.genre, group.items.map(one => one.id), group.usd, group.valued])).toEqual([
            ['rock', ['rock', 'both'], 15, 2],
            ['jazz', ['jazz'], 0, 0],
            [NO_GENRE, ['bare'], 3, 1]
        ])
    })
})
