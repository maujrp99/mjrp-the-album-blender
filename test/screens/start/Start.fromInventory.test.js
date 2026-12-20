/**
 * F110 - albums picked on the inventory arrive in the dock of /start, in their order, with the suggested name; «Create series» writes the query
 * each one brought (an album with no Apple Music id is asked for by name); a second visit starts empty.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'

const service = vi.hoisted(() => ({ scanArtist: vi.fn(), search: vi.fn() }))
const series = vi.hoisted(() => ({ createSeries: vi.fn() }))

vi.mock('../../../public/js/services/album-search/AlbumSearchService.js', () => ({ albumSearchService: service }))
vi.mock('../../../public/js/services/SeriesService.js', () => ({ getSeriesService: vi.fn(() => series) }))
vi.mock('../../../public/js/router.js', () => ({ router: { navigate: vi.fn() } }))
vi.mock('../../../public/js/stores/toasts.js', () => ({ default: { warning: vi.fn(), error: vi.fn(), success: vi.fn(), info: vi.fn() } }))

import { HomeView, flush } from '../../support/startHarness.js'
import { albumSeriesStore } from '../../../public/js/stores/albumSeries.js'
import { handSeriesAlbums } from '../../../public/js/stores/seriesHandoff.js'
import { seriesAlbumOfItem } from '../../../public/js/models/inventorySeries.js'

const vitalogy = seriesAlbumOfItem({ id: 'inv-vit', title: 'Vitalogy', artist: 'Pearl Jam', albumData: {} })
const ten = seriesAlbumOfItem({ id: 'inv-ten', title: 'Ten', artist: 'Pearl Jam', year: 1991, albumData: { appleMusicId: '1053135953' } })

describe('Start: a series brought from the inventory (F110)', () => {
    let app, view
    const open = async () => {
        view = new HomeView()
        app.appendChild(await view.render({}))
        await view.mount({})
        await flush()
    }

    beforeEach(() => {
        app = document.createElement('div')
        app.id = 'app'
        document.body.appendChild(app)
        vi.spyOn(albumSeriesStore, 'getDb').mockReturnValue({})
        vi.spyOn(albumSeriesStore, 'getUserId').mockReturnValue('u1')
        series.createSeries.mockReset()
    })
    afterEach(() => {
        view?.destroy()
        document.body.removeChild(app)
        vi.restoreAllMocks()
    })

    it('the albums are in the dock in the order they were picked, with the suggested name', async () => {
        handSeriesAlbums([vitalogy, ten])
        await open()
        expect(view.controller.albums().map(album => album.title)).toEqual(['Vitalogy', 'Ten'])
        expect(document.getElementById('seriesNameInput').value).toBe('Pearl Jam selection')
    })

    it('«Create series» writes the query each album brought, one album is enough', async () => {
        series.createSeries.mockResolvedValue({ id: 's1' })
        handSeriesAlbums([vitalogy])
        await open()
        await view.controller.createSeries()
        expect(series.createSeries).toHaveBeenCalledWith({
            name: 'Pearl Jam selection',
            albumQueries: [{ artist: 'Pearl Jam', title: 'Vitalogy', appleMusicId: null, year: null, coverUrl: null }],
            status: 'pending'
        })
    })

    it('a visit with nothing handed starts with an empty dock', async () => {
        await open()
        expect(view.controller.albums()).toEqual([])
    })
})
