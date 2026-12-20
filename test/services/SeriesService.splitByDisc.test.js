/**
 * F122 - «Split by disc»: the query of the whole album gives way, in its place in the series, to one
 * query per disc; an album of one disc, or one the series does not ask for, changes nothing.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'

const repository = vi.hoisted(() => ({ update: vi.fn(async () => { }) }))
vi.mock('../../shared/data/SeriesRepository.js', () => ({ SeriesRepository: vi.fn().mockImplementation(() => repository) }))

import { SeriesService } from '../../public/js/services/SeriesService.js'
import { albumSeriesStore } from '../../public/js/stores/albumSeries.js'

const storage = { save: vi.fn(), load: vi.fn(() => null), remove: vi.fn() }
const MISFITS = { id: 'a1', artist: 'Misfits', title: 'The Misfits', year: '1996', coverUrl: 'c', metadata: { sourceId: '123', discCount: 4 } }

describe('SeriesService.splitAlbumByDisc', () => {
    let service
    const withQueries = (albumQueries) => albumSeriesStore.setSeries([{ id: 's1', name: 'Punk', albumQueries }])
    const queriesNow = () => albumSeriesStore.getById('s1').albumQueries

    beforeEach(() => {
        vi.clearAllMocks()
        albumSeriesStore.reset()
        service = new SeriesService({}, 'user-1', storage, { handleUserChange: vi.fn() })
        vi.spyOn(console, 'log').mockImplementation(() => { })
    })

    it('puts one query per disc in the place of the album, in disc order', async () => {
        const whole = { artist: 'Misfits', title: 'The Misfits', appleMusicId: '123', year: '1996', coverUrl: 'c' }
        withQueries(['Ramones - Ramones', whole, 'Pearl Jam - Ten'])

        const count = await service.splitAlbumByDisc('s1', MISFITS)

        expect(count).toBe(4)
        expect(queriesNow()).toEqual(['Ramones - Ramones', ...[1, 2, 3, 4].map(disc => ({ ...whole, disc })), 'Pearl Jam - Ten'])
        expect(repository.update).toHaveBeenCalledWith('s1', expect.objectContaining({ albumQueries: queriesNow() }))
    })

    it('an album of one disc is not split', async () => {
        withQueries(['Misfits - The Misfits'])
        await expect(service.splitAlbumByDisc('s1', { ...MISFITS, metadata: { sourceId: '123' } })).rejects.toThrow(/single disc/)
        expect(repository.update).not.toHaveBeenCalled()
    })

    it('an album the series does not ask for changes nothing', async () => {
        withQueries(['Ramones - Ramones'])
        await expect(service.splitAlbumByDisc('s1', MISFITS)).rejects.toThrow(/Could not find/)
        expect(queriesNow()).toEqual(['Ramones - Ramones'])
    })
})
