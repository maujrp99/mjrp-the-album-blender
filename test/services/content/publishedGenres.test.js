/**
 * F120 (S-93): the inventory reads the map of genres the owner published, once a visit. What passes the check is taken; nothing
 * published, a document that does not pass, a failed or late read keep the map of the code.
 */
import { describe, expect, it, vi } from 'vitest'
import { GENRE_MAP } from '../../../shared/content/genreMap.js'
import { createGenreMapReader } from '../../../public/js/services/content/publishedGenres.js'

const published = (map) => ({ exists: true, data: { _schemaVersion: 1, rev: 2, map } })

describe('the published map of genres, as the inventory reads it (F120)', () => {
    it('takes a map that passes the check, and reads once a visit', async () => {
        const read = vi.fn(async () => published(GENRE_MAP))
        const use = vi.fn(() => true)
        const reader = createGenreMapReader({ read, use })
        expect(await reader.open()).toBe(true)
        expect(await reader.open()).toBe(true)
        expect(read).toHaveBeenCalledTimes(1)
        expect(use.mock.calls[0][0].mapped.map((genre) => genre.id)).toEqual(GENRE_MAP.mapped.map((genre) => genre.id))
    })

    it('keeps the map of the code with nothing published, a map that does not pass, or a failed read', async () => {
        for (const read of [async () => ({ exists: false }), async () => published({ mapped: 'no' }), async () => { throw new Error('offline') }]) {
            const use = vi.fn(() => true)
            expect(await createGenreMapReader({ read, use }).open()).toBe(false)
            expect(use).not.toHaveBeenCalled()
        }
    })

    it('a read that takes longer than the deadline is left behind', async () => {
        const use = vi.fn(() => true)
        const reader = createGenreMapReader({ read: () => new Promise(() => {}), use, deadlineMs: 5 })
        expect(await reader.open()).toBe(false)
    })
})
