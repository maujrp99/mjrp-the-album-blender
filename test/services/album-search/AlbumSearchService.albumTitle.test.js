/**
 * F115 (REQ-01) - the search of the Album side: the albums with a name, of any artist, in the order the catalog ranks them, classified with
 * no AI list (nothing paid is asked) and their variants grouped; the catalog has the deadline of the scan of an artist.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'

vi.mock('../../../public/js/services/MusicKitService.js', () => ({
    musicKitService: { searchAlbumsByTitle: vi.fn(), getArtworkUrl: () => null }
}))
vi.mock('../../../public/js/api/serverFetch.js', () => ({ serverFetch: vi.fn() }))
import { musicKitService } from '../../../public/js/services/MusicKitService.js'
import { serverFetch } from '../../../public/js/api/serverFetch.js'
import { AlbumSearchService } from '../../../public/js/services/album-search/AlbumSearchService.js'
import { CATALOG_DEADLINE_MS } from '../../../public/js/models/scanState.js'
import { isDeadlineError } from '../../../public/js/utils/deadline.js'

const raw = (title, artist, genre = 'Rock') => ({
    appleMusicId: `${artist}-${title}`, title, artist, year: '1971', trackCount: 10,
    raw: { attributes: { name: title, trackCount: 10, genreNames: [genre, 'Music'] } }
})

describe('AlbumSearchService.scanAlbumTitle (F115)', () => {
    let service

    beforeEach(() => {
        musicKitService.searchAlbumsByTitle.mockReset()
        serverFetch.mockReset()
        service = new AlbumSearchService({ mayUsePaidRoutes: () => true })
    })
    afterEach(() => { vi.useRealTimers() })

    it('gives the albums with the name, of many artists, in the order of the catalog, and asks for no AI list', async () => {
        musicKitService.searchAlbumsByTitle.mockResolvedValue([raw('Blue', 'Joni Mitchell'), raw('Kind of Blue', 'Miles Davis'), raw('Blue Lines', 'Massive Attack', 'Electronic')])
        const { albums, reclassified } = await service.scanAlbumTitle('  Blue ')
        expect(musicKitService.searchAlbumsByTitle).toHaveBeenCalledWith('Blue')
        expect(albums.map(a => [a.title, a.artist])).toEqual([['Blue', 'Joni Mitchell'], ['Kind of Blue', 'Miles Davis'], ['Blue Lines', 'Massive Attack']])
        expect(albums.every(a => typeof a.type === 'string')).toBe(true)
        expect(reclassified).toBeNull()
        expect(serverFetch).not.toHaveBeenCalled()
    })

    it('groups the editions of one album of one artist under the first', async () => {
        musicKitService.searchAlbumsByTitle.mockResolvedValue([raw('Abbey Road', 'The Beatles'), raw('Abbey Road (Super Deluxe Edition)', 'The Beatles'), raw('Abbey Road', 'Booker T.')])
        const { albums } = await service.scanAlbumTitle('Abbey Road')
        expect(albums.map(a => a.artist)).toEqual(['The Beatles', 'Booker T.'])
        expect(albums[0].variants).toHaveLength(2)
    })

    it('answers no albums when the catalog has none', async () => {
        musicKitService.searchAlbumsByTitle.mockResolvedValue([])
        expect(await service.scanAlbumTitle('xyzzz')).toEqual({ albums: [], reclassified: null })
    })

    it('fails with the deadline of the catalog when it does not answer in time', async () => {
        vi.useFakeTimers()
        musicKitService.searchAlbumsByTitle.mockReturnValue(new Promise(() => {}))
        const asked = service.scanAlbumTitle('Blue').catch(error => error)
        await vi.advanceTimersByTimeAsync(CATALOG_DEADLINE_MS + 1)
        expect(isDeadlineError(await asked)).toBe(true)
    })
})
