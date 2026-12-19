/**
 * F111 (S-85, REQ-03, REQ-04) - «Read genres»: one album at a time, each answer kept as it comes, a «Stop»
 * keeps what was read, a failure does not stop the run, a written genre is never read again.
 */
import { describe, it, expect, vi } from 'vitest'

vi.mock('../../public/js/services/usage/track.js', () => ({ track: vi.fn() }))

import { InventoryGenres, genreAskOf } from '../../public/js/controllers/InventoryGenres.js'

const FOUND = { ok: true, outcome: 'found', data: { genres: ['Rock'], styles: ['Prog Rock'], source: 'discogs', discogs: 'found' } }
const item = (id, extra = {}) => ({ id, title: `Title ${id}`, artist: 'Artist', albumData: { id: `10${id.length}` }, ...extra })

function build(items, answer = async () => FOUND) {
    const toast = { success: vi.fn(), error: vi.fn(), info: vi.fn() }
    const inventory = { setItemFields: vi.fn(async (writes) => writes.map(write => write.id)), updateAlbum: vi.fn(async () => 'x') }
    const api = { albumGenres: vi.fn(answer) }
    const host = { items: () => items, drawRun: vi.fn(), drawItem: vi.fn() }
    const genres = new InventoryGenres({ api, inventory, toast, host, leaving: new AbortController().signal, now: () => Date.parse('2026-12-19T12:00:00Z') })
    return { genres, api, inventory, toast, host }
}

describe('what the server is asked of an item', () => {
    it('the names, the year, the Discogs edition and the Apple Music id when the item knows them', () => {
        expect(genreAskOf(item('a', { year: 1973, discogs: { releaseId: 5012948 }, albumData: { id: '1065973699' } })))
            .toEqual({ artist: 'Artist', title: 'Title a', year: 1973, releaseId: 5012948, appleMusicId: '1065973699' })
        expect(genreAskOf(item('a', { albumData: { id: 'pink-floyd_animals' } }))).toEqual({ artist: 'Artist', title: 'Title a' })
    })
})

describe('«Read genres»', () => {
    it('reads only the items that need it, keeps each answer as it comes and says how it went', async () => {
        const items = [item('a'), item('b', { genresWritten: ['Jazz'] }), item('c', { genreRead: { genres: ['Rock'], styles: [], source: 'discogs', discogs: 'found' } }), item('d')]
        const { genres, api, inventory, toast } = build(items)
        const counts = await genres.readAll()
        expect(api.albumGenres).toHaveBeenCalledTimes(2)
        expect(inventory.setItemFields).toHaveBeenCalledTimes(2)
        expect(inventory.setItemFields.mock.calls[0][0]).toEqual([{ id: 'a', data: { genreRead: { genres: ['Rock'], styles: ['Prog Rock'], source: 'discogs', discogs: 'found', readAt: '2026-12-19T12:00:00.000Z' } } }])
        expect(counts).toEqual({ read: 2, notFound: 0, failed: 0, total: 2, stopped: false })
        expect(toast.success).toHaveBeenCalled()
        expect(genres.run.busy).toBe(false)
    })

    it('a failure is counted and the run goes on; nothing is kept for it', async () => {
        const answers = [{ ok: false, code: 'upstream_busy' }, FOUND]
        const { genres, inventory } = build([item('a'), item('b')], async () => answers.shift())
        expect(await genres.readAll()).toMatchObject({ read: 1, failed: 1 })
        expect(inventory.setItemFields).toHaveBeenCalledTimes(1)
    })

    it('«Stop» lets the album being read go and keeps what was read', async () => {
        let release
        const { genres, inventory } = build([item('a'), item('b'), item('c')], async (album, { signal }) => {
            if (album.title === 'Title a') return FOUND
            return new Promise(resolve => { release = resolve; signal.addEventListener('abort', () => resolve({ ok: false, code: 'dropped' })) })
        })
        const running = genres.readAll()
        await vi.waitFor(() => expect(release).toBeTypeOf('function'))
        genres.stop()
        expect(await running).toMatchObject({ read: 1, stopped: true })
        expect(inventory.setItemFields).toHaveBeenCalledTimes(1)
    })

    it('nothing to read: says so and asks nothing; a second press during a run does nothing', async () => {
        const { genres, api, toast } = build([item('a', { genresWritten: ['Rock'] })])
        expect(await genres.readAll()).toMatchObject({ total: 0 })
        expect(api.albumGenres).not.toHaveBeenCalled()
        expect(toast.info).toHaveBeenCalled()
        genres.run = { busy: true }
        expect(await genres.readAll()).toBeNull()
    })
})

describe('the genres the person writes', () => {
    it('are saved apart, as a list; an empty text or «use the genres read» saves null', async () => {
        const { genres, inventory } = build([])
        expect(await genres.write({ id: 'a' }, 'MPB, Bossa Nova')).toBe(true)
        expect(inventory.updateAlbum).toHaveBeenLastCalledWith('a', { genresWritten: ['MPB', 'Bossa Nova'] })
        await genres.write({ id: 'a' }, ' ')
        expect(inventory.updateAlbum).toHaveBeenLastCalledWith('a', { genresWritten: null })
        await genres.forget({ id: 'a' })
        expect(inventory.updateAlbum).toHaveBeenLastCalledWith('a', { genresWritten: null })
    })

    it('a write that fails says so and returns false', async () => {
        const { genres, inventory, toast } = build([])
        inventory.updateAlbum.mockRejectedValueOnce(new Error('offline'))
        expect(await genres.write({ id: 'a' }, 'Rock')).toBe(false)
        expect(toast.error).toHaveBeenCalled()
    })
})
