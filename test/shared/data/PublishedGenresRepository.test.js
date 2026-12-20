/**
 * F120 (S-93): the repository of the map of genres. The map lives in `published/genres`; the save is ONE transaction guarded by
 * `rev`; who saved and when go to cmsWork, never to the public document. Another device that saved in between is a conflict,
 * and nothing is written; the same map writes nothing; a map that does not pass the check never opens a transaction.
 */
import { describe, expect, it } from 'vitest'
import { GENRE_MAP } from '../../../shared/content/genreMap.js'
import { PublishedGenresRepository } from '../../../shared/data/PublishedGenresRepository.js'

function fakeStore(initial = {}) {
    const docs = new Map(Object.entries(initial))
    const log = []
    const snapshot = (path) => ({ exists: () => docs.has(path), data: () => docs.get(path) })
    return {
        db: {}, docs, log,
        doc: (db, ...segments) => ({ path: segments.join('/') }),
        getDoc: async (ref) => { log.push(['getDoc', ref.path]); return snapshot(ref.path) },
        serverTimestamp: () => '<server time>',
        runTransaction: async (db, body) => {
            log.push(['tx'])
            const writes = []
            const result = await body({ get: async (ref) => snapshot(ref.path), set: (ref, data) => { writes.push([ref.path, data]) } })
            writes.forEach(([path, data]) => docs.set(path, data))
            return result
        }
    }
}
const copy = () => JSON.parse(JSON.stringify(GENRE_MAP))

describe('the map of genres in the published content (F120)', () => {
    it('is read from published/genres', async () => {
        const store = fakeStore()
        expect(await new PublishedGenresRepository(store).readGenres()).toEqual({ exists: false })
        expect(store.log).toEqual([['getDoc', 'published/genres']])
    })

    it('the first save writes rev 1 with the map, and who saved and which parts go to cmsWork', async () => {
        const store = fakeStore()
        const map = copy(); map.others.pop()
        const answer = await new PublishedGenresRepository(store).saveGenres({ loadedRev: 0, map, updatedBy: 'owner' })
        expect(answer).toMatchObject({ status: 'saved', rev: 1 })
        expect(store.docs.get('published/genres')).toEqual({ _schemaVersion: 1, rev: 1, map: answer.map })
        expect(JSON.stringify(store.docs.get('published/genres'))).not.toContain('owner')
        expect(store.docs.get('cmsWork/save_genres')).toEqual({ _schemaVersion: 1, doc: 'genres', rev: 1, keys: ['others'], updatedBy: 'owner', updatedAt: '<server time>' })
    })

    it('another rev than the one loaded is a conflict with the live map, and the same map is unchanged: nothing is written', async () => {
        const live = { _schemaVersion: 1, rev: 3, map: GENRE_MAP }
        const store = fakeStore({ 'published/genres': live })
        const repository = new PublishedGenresRepository(store)
        const map = copy(); map.others.pop()
        expect(await repository.saveGenres({ loadedRev: 2, map, updatedBy: 'owner' })).toMatchObject({ status: 'conflict', rev: 3 })
        expect(await repository.saveGenres({ loadedRev: 2, map: copy(), updatedBy: 'owner' })).toMatchObject({ status: 'unchanged', rev: 3 })
        expect(store.docs.get('published/genres')).toBe(live)
        expect(store.docs.has('cmsWork/save_genres')).toBe(false)
    })

    it('a map that does not pass the check, or no one saving, throws before the database is asked', async () => {
        const store = fakeStore()
        const repository = new PublishedGenresRepository(store)
        const map = copy(); map.brazil.families = []
        await expect(repository.saveGenres({ loadedRev: 0, map, updatedBy: 'owner' })).rejects.toThrow(/does not pass the check/)
        await expect(repository.saveGenres({ loadedRev: 0, map: copy(), updatedBy: '' })).rejects.toThrow(/updatedBy/)
        expect(store.log).toEqual([])
    })
})
