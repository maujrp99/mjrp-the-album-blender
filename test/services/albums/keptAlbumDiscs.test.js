/**
 * F122, second slice - an album kept in the browser from before F122 does not know its discs (its tracks carry no `discNumber`), so
 * «Split by disc» never showed for it (the MJRP's Misfits Box Set, 2026-12-20). The load asks the catalog for its discs once, keeps
 * them with the album and asks no source again: the ratings and what each source answered stay.
 */
import { describe, it, expect, vi } from 'vitest'
import { AlbumLoadService } from '../../../public/js/services/albums/AlbumLoadService.js'
import { AlbumLoadStore } from '../../../public/js/stores/albumLoad.js'
import { queryKey } from '../../../public/js/models/albumLoadState.js'
import { Album } from '../../../public/js/models/Album.js'
import { AlbumCacheAdapter } from '../../../public/js/services/albums/adapters/AlbumCacheAdapter.js'
import { CatalogAdapter } from '../../../public/js/services/albums/adapters/CatalogAdapter.js'
import { canSplitByDisc, discsUnknown, withDiscNumbers } from '../../../public/js/models/albumDiscs.js'

const OLD = () => new Album({
    id: 'misfits', title: 'The Misfits Box Set', artist: 'The Misfits', year: '1996',
    tracks: [{ id: 'b', appleMusicId: 'b', title: 'Song B', position: 1, rating: 90 }, { id: 'a', appleMusicId: 'a', title: 'Song A', position: 1, rating: 80 }],
    tracksOriginalOrder: [{ id: 'a', appleMusicId: 'a', title: 'Song A', position: 1 }, { id: 'b', appleMusicId: 'b', title: 'Song B', position: 1 }],
    bestEverUrl: 'https://bea', metadata: { source: 'Apple Music', sourceId: '1497229980', identityReason: 'exact-title' }
})
// Apple: Song B is track 1 of disc 1, Song A is track 1 of disc 2 (the old order had them mixed)
const DETAILS = { id: '1497229980', tracks: [{ id: 'b', discNumber: 1, trackNumber: 1 }, { id: 'a', discNumber: 2, trackNumber: 1 }] }

describe('an album kept from before F122', () => {
    it('is known by its tracks that do not say their disc; an album loaded since, or of another source, is not', () => {
        expect(discsUnknown(OLD())).toBe(true)
        const now = OLD()
        now.tracksOriginalOrder.forEach(track => { track.discNumber = null })
        expect(discsUnknown(now)).toBe(false)
        expect(discsUnknown(new Album({ title: 'X', tracks: [{ title: 't' }], metadata: { source: 'AI' } }))).toBe(false)
    })

    it('learns the disc of each track, its order disc by disc and how many discs it has; nothing else changes', () => {
        const old = OLD()
        const learned = withDiscNumbers(old, DETAILS)

        expect(learned.tracksOriginalOrder.map(track => `${track.discNumber}:${track.title}`)).toEqual(['1:Song B', '2:Song A'])
        expect(learned.tracks.map(track => track.rating)).toEqual([90, 80])
        expect(learned.bestEverUrl).toBe('https://bea')
        expect(learned.metadata).toEqual({ source: 'Apple Music', sourceId: '1497229980', identityReason: 'exact-title', discCount: 2 })
        expect(canSplitByDisc(learned)).toBe(true)
        expect(discsUnknown(old)).toBe(true) // the album given is not changed
    })

    it('the catalog asks Apple Music for the details by the id the album was loaded by', async () => {
        const getAlbumDetails = vi.fn(async () => DETAILS)
        const adapter = new CatalogAdapter({ musicKit: { getAlbumDetails }, fetchFromServer: vi.fn(), generateAlbumId: () => 'x' })
        const learned = await adapter.discsOf(OLD())
        expect(getAlbumDetails).toHaveBeenCalledWith('1497229980')
        expect(learned.metadata.discCount).toBe(2)
        expect(await adapter.discCountOf('1497229980')).toBe(2)
    })

    it('the load learns the discs once, keeps them with the album and asks no source again', async () => {
        const store = new AlbumLoadStore()
        const query = { artist: 'The Misfits', title: 'The Misfits Box Set', appleMusicId: '1497229980' }
        const records = new Map([[queryKey(query), { album: OLD(), enrichment: { acclaim: 'done', popularity: 'empty' } }]])
        const cache = {
            get: vi.fn(async (asked) => records.get(queryKey(asked)) || null),
            saveBase: vi.fn(), saveEnrichment: vi.fn(),
            saveAlbum: vi.fn(async (asked, album) => { records.set(queryKey(asked), { ...records.get(queryKey(asked)), album }) })
        }
        const catalog = { find: vi.fn(), discsOf: vi.fn(async (album) => withDiscNumbers(album, DETAILS)) }
        const enricher = () => ({ enrich: vi.fn(async (album) => ({ status: 'empty', album })) })
        const enrichers = { acclaim: enricher(), popularity: enricher(), userRanking: enricher() }
        const service = new AlbumLoadService({ store, catalog, enrichers, cache })

        service.load({ scopeKey: 'ALL', series: [{ id: 's1', albumQueries: [query] }] })
        await service.whenIdle()

        const [album] = store.getAlbums('s1')
        expect(canSplitByDisc(album)).toBe(true)
        expect(catalog.find).not.toHaveBeenCalled()
        expect(catalog.discsOf).toHaveBeenCalledTimes(1)
        expect(cache.saveAlbum).toHaveBeenCalledTimes(1)
        expect(enrichers.acclaim.enrich).not.toHaveBeenCalled()
        expect(records.get(queryKey(query)).enrichment).toEqual({ acclaim: 'done', popularity: 'empty' })
    })

    it('when the catalog fails, the album stays as it was kept and the load goes on', async () => {
        const store = new AlbumLoadStore()
        const query = 'The Misfits - The Misfits Box Set'
        const cache = { get: vi.fn(async () => ({ album: OLD(), enrichment: { acclaim: 'done', popularity: 'empty' } })), saveBase: vi.fn(), saveEnrichment: vi.fn(), saveAlbum: vi.fn() }
        const catalog = { find: vi.fn(), discsOf: vi.fn(async () => { throw new Error('429') }) }
        const enricher = () => ({ enrich: vi.fn(async (album) => ({ status: 'empty', album })) })
        vi.spyOn(console, 'warn').mockImplementation(() => {})
        const service = new AlbumLoadService({ store, catalog, enrichers: { acclaim: enricher(), popularity: enricher(), userRanking: enricher() }, cache })

        service.load({ scopeKey: 'ALL', series: [{ id: 's1', albumQueries: [query] }] })
        await service.whenIdle()

        expect(store.getAlbums('s1')[0].title).toBe('The Misfits Box Set')
        expect(cache.saveAlbum).not.toHaveBeenCalled()
    })
})

describe('AlbumCacheAdapter.saveAlbum', () => {
    it('changes the album of the record and keeps what each source answered; with no record it writes nothing', async () => {
        const kept = new Map()
        const cache = { get: vi.fn(async (key) => kept.get(key)), set: vi.fn(async (key, value) => { kept.set(key, value) }), peek: vi.fn(), invalidate: vi.fn() }
        const adapter = new AlbumCacheAdapter({ cache, createAlbum: (plain) => new Album(plain) })
        const query = 'The Misfits - The Misfits Box Set'
        await adapter.saveAlbum(query, OLD())
        expect(cache.set).not.toHaveBeenCalled()

        await adapter.saveEnrichment(query, OLD(), 'acclaim', 'done')
        await adapter.saveAlbum(query, withDiscNumbers(OLD(), DETAILS))
        const record = [...kept.values()][0]
        expect(record.album.metadata.discCount).toBe(2)
        expect(record.enrichment.acclaim.status).toBe('done')
    })
})
