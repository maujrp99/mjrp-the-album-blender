/**
 * F122 - an album of several discs from Apple Music: its own order is disc by disc (the track number
 * restarts on each disc; before, the discs came mixed: 1-1, 2-1, 1-2...), it says how many discs it
 * has, and a query of one disc gives the album of that disc alone. The ratings of a disc are asked for
 * under the whole album's title.
 */
import { describe, it, expect, vi } from 'vitest'
import { CatalogAdapter } from '../../../public/js/services/albums/adapters/CatalogAdapter.js'
import { AcclaimEnricher } from '../../../public/js/services/albums/adapters/enrichers.js'
import { SpotifyPopularitySource } from '../../../public/js/services/albums/adapters/spotifyPopularitySource.js'

const tracksOf = (discs, perDisc) => Array.from({ length: discs * perDisc }, (_, index) => {
    const discNumber = (index % discs) + 1 // Apple's list as it may come: the discs mixed
    const trackNumber = Math.floor(index / discs) + 1
    return { id: `t${discNumber}-${trackNumber}`, title: `Song ${discNumber}-${trackNumber}`, trackNumber, discNumber, duration: 100 }
})
const MISFITS = { id: '123', title: 'The Misfits', artist: 'Misfits', year: '1996', artworkTemplate: 'tpl', tracks: tracksOf(4, 3) }
const ABBEY = { id: '9', title: 'Abbey Road', artist: 'The Beatles', year: '1969', artworkTemplate: 'tpl', tracks: [{ id: 'a1', title: 'Come Together', trackNumber: 1, duration: 1 }] }

const build = () => new CatalogAdapter({
    musicKit: {
        searchAlbums: vi.fn(async () => []),
        getAlbumDetails: vi.fn(async (id) => ({ 123: MISFITS, 9: ABBEY })[id] || null),
        getArtworkUrl: () => 'https://cover/600'
    },
    fetchFromServer: vi.fn(async () => null),
    retryWaitsMs: [1],
    generateAlbumId: ({ title, artist }) => `${artist}_${title}`.toLowerCase()
})

const titles = (tracks) => tracks.map(item => item.title)

describe('CatalogAdapter: an album of several discs', () => {
    it('keeps its own order disc by disc, and says how many discs it has', async () => {
        const album = await build().find({ artist: 'Misfits', title: 'The Misfits', appleMusicId: '123' })

        expect(album.title).toBe('The Misfits')
        expect(titles(album.tracksOriginalOrder).slice(0, 4)).toEqual(['Song 1-1', 'Song 1-2', 'Song 1-3', 'Song 2-1'])
        expect(album.tracksOriginalOrder.at(-1).title).toBe('Song 4-3')
        expect(album.tracksOriginalOrder[3].discNumber).toBe(2)
        expect(album.metadata.discCount).toBe(4)
        expect(album.metadata.disc).toBeUndefined()
    })

    it('an album of one disc says nothing about discs', async () => {
        const album = await build().find({ artist: 'The Beatles', title: 'Abbey Road', appleMusicId: '9' })
        expect(album.metadata).toEqual({ source: 'Apple Music', sourceId: '9', identityReason: 'exact-title' })
    })

    it('a query of one disc gives the album of that disc alone, titled «<album> Disc N», with an id of its own', async () => {
        const adapter = build()
        const two = await adapter.find({ artist: 'Misfits', title: 'The Misfits', appleMusicId: '123', disc: 2 })
        const three = await adapter.find({ artist: 'Misfits', title: 'The Misfits', appleMusicId: '123', disc: 3 })

        expect(two.title).toBe('The Misfits Disc 2')
        expect(titles(two.tracksOriginalOrder)).toEqual(['Song 2-1', 'Song 2-2', 'Song 2-3'])
        expect(two.tracks.every(item => item.album === 'The Misfits Disc 2')).toBe(true)
        expect(two.metadata.disc).toEqual({ number: 2, of: 4, title: 'The Misfits' })
        expect(two.id).not.toBe(three.id)
    })
})

describe('the sources of the ratings, for the album of one disc', () => {
    const disc = { title: 'The Misfits Disc 2', artist: 'Misfits', tracks: [{ title: 'Song 2-1' }], metadata: { disc: { number: 2, of: 4, title: 'The Misfits' } } }

    it('BestEverAlbums is asked for the whole album, with the tracks of the disc', async () => {
        const requestRatings = vi.fn(async () => ({ kind: 'not_found' }))
        await new AcclaimEnricher({ requestRatings, applyRatings: vi.fn() }).enrich(disc)
        expect(requestRatings).toHaveBeenCalledWith({ title: 'The Misfits', artist: 'Misfits', tracks: disc.tracks })
    })

    it('Spotify is asked for, and its answer kept under, the whole album', async () => {
        const store = { get: vi.fn(async () => null), save: vi.fn(async () => { }) }
        const spotify = { albumPopularity: vi.fn(async () => ({ found: true, data: { spotifyId: 's' } })) }
        await new SpotifyPopularitySource({ store, spotify, isConnected: () => true }).read(disc)
        expect(store.get).toHaveBeenCalledWith('Misfits', 'The Misfits')
        expect(spotify.albumPopularity).toHaveBeenCalledWith('Misfits', 'The Misfits')
        expect(store.save).toHaveBeenCalledWith('Misfits', 'The Misfits', { spotifyId: 's' })
    })
})
