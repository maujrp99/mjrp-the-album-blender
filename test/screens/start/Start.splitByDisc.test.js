/**
 * F122 - on the Start screen, a chosen album of two or more discs is offered «Split by disc» right in the dock, before the series
 * exists: one tap puts «<album> Disc 1» … «Disc N» in its place, and «Create series» writes one query per disc. An album of one
 * disc is offered nothing. The catalog is replaced: nothing is asked of Apple Music, nothing is written anywhere.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'

const service = vi.hoisted(() => ({ scanArtist: vi.fn(), search: vi.fn() }))
const series = vi.hoisted(() => ({ createSeries: vi.fn() }))
const discs = vi.hoisted(() => ({ discCountOfCatalogAlbum: vi.fn() }))

vi.mock('../../../public/js/services/album-search/AlbumSearchService.js', () => ({ albumSearchService: service }))
vi.mock('../../../public/js/services/SeriesService.js', () => ({ getSeriesService: vi.fn(() => series) }))
vi.mock('../../../public/js/services/albums/albumLoading.js', () => discs)
vi.mock('../../../public/js/router.js', () => ({ router: { navigate: vi.fn() } }))
vi.mock('../../../public/js/stores/toasts.js', () => ({
    default: { warning: vi.fn(), error: vi.fn(), success: vi.fn(), info: vi.fn() }
}))

import { HomeView, flush } from '../../support/startHarness.js'
import { albumSeriesStore } from '../../../public/js/stores/albumSeries.js'

const albums = [
    { id: '1497229980', title: 'The Misfits Box Set', artist: 'The Misfits', type: 'Album', year: '1996', releaseDate: '1996-10-01' },
    { id: '111', title: 'Walk Among Us', artist: 'The Misfits', type: 'Album', year: '1982', releaseDate: '1982-03-01' }
]

describe('Start: «Split by disc» before the series exists (F122)', () => {
    let app, view
    const $ = (selector) => app.querySelector(selector)
    const card = (id) => $(`#discographyGrid [data-id="${id}"]`)
    const offer = () => $('.home-discs')

    beforeEach(async () => {
        app = document.createElement('div')
        app.id = 'app'
        document.body.appendChild(app)
        vi.spyOn(console, 'error').mockImplementation(() => {})
        vi.spyOn(console, 'warn').mockImplementation(() => {})
        vi.spyOn(albumSeriesStore, 'getDb').mockReturnValue({})
        vi.spyOn(albumSeriesStore, 'getUserId').mockReturnValue('u1')
        series.createSeries.mockReset().mockResolvedValue({ id: 's1' })
        discs.discCountOfCatalogAlbum.mockReset().mockImplementation(async (id) => (id === '1497229980' ? 4 : 1))
        view = new HomeView()
        app.appendChild(await view.render({}))
        await view.mount({})
        service.scanArtist.mockResolvedValue({ albums, reclassified: null })
        $('#artistScanInput').value = 'The Misfits'
        $('#btnScanArtist').click()
        await flush()
    })

    afterEach(() => {
        view.destroy()
        document.body.removeChild(app)
        vi.restoreAllMocks()
    })

    it('an album of one disc is offered nothing', async () => {
        card('111').click()
        await vi.waitFor(() => expect(discs.discCountOfCatalogAlbum).toHaveBeenCalledWith('111'))
        await flush()
        expect(offer()).toBeNull()
    })

    it('the box set is offered the split in the dock, and one tap puts Disc 1 to Disc 4 in its place', async () => {
        card('111').click()
        card('1497229980').click()
        await flush()

        await vi.waitFor(() => expect(offer()).not.toBeNull())
        expect(offer().textContent).toContain('«The Misfits Box Set» has 4 discs.')
        offer().querySelector('[data-dock="split-discs"]').click()
        await flush()

        expect(offer()).toBeNull()
        expect($('.home-dock').textContent).toContain('5 albums')
        expect(discs.discCountOfCatalogAlbum).toHaveBeenCalledTimes(2) // each album asked once; the discs are not asked again
    })

    it('«Create series» writes one query per disc, in the box set\'s place', async () => {
        card('1497229980').click()
        card('111').click()
        await vi.waitFor(() => expect(offer()).not.toBeNull())
        offer().querySelector('[data-dock="split-discs"]').click()
        await flush()

        $('#btnCreateSeries').click()
        await flush()

        const queries = series.createSeries.mock.calls[0][0].albumQueries
        expect(queries.map(query => `${query.title}${query.disc ? ` #${query.disc}` : ''}`)).toEqual([
            'The Misfits Box Set #1', 'The Misfits Box Set #2', 'The Misfits Box Set #3', 'The Misfits Box Set #4', 'Walk Among Us'
        ])
        expect(queries[0]).toMatchObject({ artist: 'The Misfits', appleMusicId: '1497229980', disc: 1 })
    })
})
