/**
 * F111 (S-85, REQ-01, REQ-04) - the item keeps the genres its album brought, apart from the ones the
 * person writes; the written ones are checked at the one door to the cloud.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'

const firestore = vi.hoisted(() => {
    const state = { batches: [], nextId: 0 }
    return {
        state,
        collection: vi.fn((db, path) => ({ path })),
        doc: vi.fn((collectionRef, id) => ({ id: id || `auto-${++state.nextId}`, path: collectionRef.path })),
        serverTimestamp: vi.fn(() => 'SERVER_TIME'),
        writeBatch: vi.fn(() => {
            const batch = { sets: [], set: vi.fn((ref, data) => batch.sets.push({ ref, data })), commit: vi.fn(async () => { }) }
            state.batches.push(batch)
            return batch
        }),
        getDoc: vi.fn(), getDocs: vi.fn(async () => ({ docs: [] })), setDoc: vi.fn(), updateDoc: vi.fn(), deleteDoc: vi.fn(),
        query: vi.fn(), where: vi.fn(), orderBy: vi.fn(), limit: vi.fn()
    }
})
vi.mock('firebase/firestore', () => firestore)

import { InventoryRepository } from '../../shared/data/InventoryRepository.js'
import { firestoreStore } from '../../public/js/repositories/firestoreStore.js'

const READ = { genres: ['Rock'], styles: [], source: 'second', catalog: 'not_asked', readAt: '2026-12-19T12:00:00.000Z' }
const build = () => new InventoryRepository(firestoreStore({}), { get: vi.fn(async () => null), set: vi.fn(), invalidate: vi.fn() }, 'user-1')
const ALBUM = { id: '1065973699', title: 'The Dark Side of the Moon', artist: 'Pink Floyd' }

describe('the genres an item keeps', () => {
    beforeEach(() => {
        firestore.state.batches.length = 0
        vi.clearAllMocks()
    })

    it('a batch keeps the genres each album brought, and nothing for an album that brought none', async () => {
        const repository = build()
        await repository.addBatch([ALBUM, { ...ALBUM, id: '2', title: 'Animals' }], { genreReadOf: (album) => (album.id === '2' ? null : READ) })
        const [first, second] = firestore.state.batches[0].sets.map(set => set.data)
        expect(first.genreRead).toEqual(READ)
        expect(second).not.toHaveProperty('genreRead')
    })

    it('the genres the person writes are a short list of names, or null to go back to the read ones', async () => {
        const repository = build()
        const update = vi.spyOn(repository, 'update').mockResolvedValue('item-1')
        await repository.updateAlbum('item-1', { genresWritten: [' MPB ', 'Bossa Nova'] })
        expect(update).toHaveBeenLastCalledWith('item-1', { genresWritten: ['MPB', 'Bossa Nova'] })
        await repository.updateAlbum('item-1', { genresWritten: [] })
        expect(update).toHaveBeenLastCalledWith('item-1', { genresWritten: null })
        await repository.updateAlbum('item-1', { genresWritten: null })
        expect(update).toHaveBeenLastCalledWith('item-1', { genresWritten: null })
    })

    it('anything else written as genres is refused before the cloud', async () => {
        const repository = build()
        const update = vi.spyOn(repository, 'update').mockResolvedValue('item-1')
        await expect(repository.updateAlbum('item-1', { genresWritten: 'Rock' })).rejects.toThrow()
        await expect(repository.updateAlbum('item-1', { genresWritten: [''] })).rejects.toThrow()
        await expect(repository.updateAlbum('item-1', { genresWritten: Array(11).fill('Rock') })).rejects.toThrow()
        await expect(repository.updateAlbum('item-1', { genresWritten: ['x'.repeat(61)] })).rejects.toThrow()
        expect(update).not.toHaveBeenCalled()
    })
})
