/** F111 (S-85) - the genres of an item: what was read, what the person wrote, what is read again, the filter and the sections. */
import { describe, it, expect } from 'vitest'
import { genreReadFromAlbum, genreReadFromAnswer, genresOfItem, needsGenreRead, genresFromText, matchesGenre, genreChoices, ALL_GENRES, NO_GENRE } from '../../public/js/models/inventoryGenre.js'
import { groupByGenre } from '../../public/js/models/inventoryGroups.js'
import { filterInventory, statusCountsFor } from '../../public/js/models/inventoryFilter.js'

const AT = '2026-12-19T12:00:00.000Z'
const read = (genres, source = 'discogs', discogs = 'found', styles = []) => ({ genres, styles, source, discogs, readAt: AT })
const item = (id, extra = {}) => ({ id, title: id, artist: 'A', owned: true, ...extra })

describe('what an item keeps of the genres', () => {
    it('the album brought Apple Music genres: kept without «Music», as read from Apple Music, Discogs not asked yet', () => {
        expect(genreReadFromAlbum({ raw: { attributes: { genreNames: ['Rock', 'Music'] } } }, AT)).toEqual(read(['Rock'], 'apple', 'not_asked'))
        expect(genreReadFromAlbum({ genres: ['Jazz'] }, AT)).toMatchObject({ genres: ['Jazz'], source: 'apple' })
        expect(genreReadFromAlbum({ title: 'x' }, AT)).toBeNull()
    })

    it('an answer of the server: found, not found (kept, so it is not asked again), or a failure (nothing kept)', () => {
        expect(genreReadFromAnswer({ ok: true, outcome: 'found', data: { genres: ['Rock'], styles: ['Prog Rock'], source: 'discogs', discogs: 'found' } }, AT))
            .toEqual(read(['Rock'], 'discogs', 'found', ['Prog Rock']))
        expect(genreReadFromAnswer({ ok: true, outcome: 'not_found', data: { discogs: 'not_found' } }, AT)).toEqual({ genres: [], styles: [], source: null, discogs: 'not_found', readAt: AT })
        expect(genreReadFromAnswer({ ok: false, code: 'upstream_busy' }, AT)).toBeNull()
    })
})

describe('the genres shown and who reads them again', () => {
    it('what the person wrote wins; else what was read', () => {
        expect(genresOfItem(item('a', { genreRead: read(['Rock'], 'discogs', 'found', ['Prog Rock']), genresWritten: ['Art Rock'] })))
            .toEqual({ genres: ['Art Rock'], styles: ['Prog Rock'], source: 'you' })
        expect(genresOfItem(item('a', { genreRead: read(['Rock']) }))).toEqual({ genres: ['Rock'], styles: [], source: 'discogs' })
        expect(genresOfItem(item('a'))).toEqual({ genres: [], styles: [], source: null })
    })

    it('read again: never written ones nor Discogs ones; Apple Music ones while Discogs did not say «no such album»', () => {
        expect(needsGenreRead(item('a'))).toBe(true)
        expect(needsGenreRead(item('a', { genresWritten: ['Rock'] }))).toBe(false)
        expect(needsGenreRead(item('a', { genreRead: read(['Rock']) }))).toBe(false)
        expect(needsGenreRead(item('a', { genreRead: read(['Rock'], 'apple', 'not_asked') }))).toBe(true)
        expect(needsGenreRead(item('a', { genreRead: read(['Rock'], 'apple', 'failed') }))).toBe(true)
        expect(needsGenreRead(item('a', { genreRead: read(['Rock'], 'apple', 'not_found') }))).toBe(false)
        expect(needsGenreRead(item('a', { genreRead: { genres: [], styles: [], source: null, discogs: 'not_found', readAt: AT } }))).toBe(false)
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
        expect(genreChoices(items)).toEqual([{ genre: 'Jazz', count: 2 }, { genre: 'Rock', count: 2 }, { genre: NO_GENRE, count: 1 }])
    })

    it('a genre lets through the items that have it (case aside); none, the ones without; all, every one', () => {
        expect(items.filter(one => matchesGenre(one, 'rock')).map(one => one.id)).toEqual(['rock', 'both'])
        expect(items.filter(one => matchesGenre(one, NO_GENRE)).map(one => one.id)).toEqual(['bare'])
        expect(items.filter(one => matchesGenre(one, ALL_GENRES))).toHaveLength(4)
    })

    it('the genre adds to the other filters and to the counts of the statuses', () => {
        expect(filterInventory(items, { genre: 'Jazz', ownership: 'owned' }).map(one => one.id)).toEqual(['jazz'])
        expect(statusCountsFor(items, { genre: 'Jazz' })).toMatchObject({ owned: 1, 'not-owned': 1 })
    })

    it('sections: an item of two genres in both, the order kept inside, the values summed, «no genre» last', () => {
        const usd = { rock: 10, both: 5, jazz: null, bare: 3 }
        const groups = groupByGenre(items, (one) => usd[one.id])
        expect(groups.map(group => [group.genre, group.items.map(one => one.id), group.usd, group.valued])).toEqual([
            ['Jazz', ['both', 'jazz'], 5, 1],
            ['Rock', ['rock', 'both'], 15, 2],
            [NO_GENRE, ['bare'], 3, 1]
        ])
    })
})
