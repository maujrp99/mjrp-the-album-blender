/**
 * F121 - the panel «Your series» of the computer: each row has a grip and can be dragged to another place, as in «Edit series» (F109); the arrows
 * stay. A drag puts the album where it was dropped and the others keep their order; let go on its own row, it changes nothing. The phone's
 * sheet keeps the arrows only.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { act } from 'react'

const service = vi.hoisted(() => ({ scanArtist: vi.fn(), search: vi.fn() }))

vi.mock('../../../public/js/services/album-search/AlbumSearchService.js', () => ({ albumSearchService: service }))
vi.mock('../../../public/js/services/SeriesService.js', () => ({ getSeriesService: vi.fn() }))
vi.mock('../../../public/js/stores/toasts.js', () => ({ default: { warning: vi.fn(), error: vi.fn(), success: vi.fn(), info: vi.fn() } }))

import { HomeView, flush } from '../../support/startHarness.js'
import { userStore } from '../../../public/js/stores/UserStore.js'

const TITLES = ['The Endless River', 'The Division Bell', 'A Momentary Lapse of Reason', 'The Final Cut']
const albums = TITLES.map((title, i) => ({ id: `a${i}`, title, artist: 'Pink Floyd', type: 'Album', year: String(2014 - i * 3), releaseDate: `${2014 - i * 3}-01-01` }))

/** A drag event as the browser sends it to a row: jsdom has no DragEvent, the row reads only `dataTransfer`. */
async function drag(type, row) {
    const event = new Event(type, { bubbles: true, cancelable: true })
    Object.assign(event, { dataTransfer: { effectAllowed: '', setData: () => { } } })
    await act(async () => { row.dispatchEvent(event) })
    return event
}

describe('Your series: drag a row to change the order (F121)', () => {
    let app, view
    const $ = (selector) => app.querySelector(selector)
    const rows = () => [...app.querySelectorAll('#homeSeriesPanel .home-rows li')]
    const chosen = () => view.controller.stagingController.getSelectedAlbums().map(a => a.id)

    beforeEach(async () => {
        app = document.createElement('div')
        app.id = 'app'
        document.body.appendChild(app)
        vi.spyOn(console, 'warn').mockImplementation(() => {})
        userStore.setUser?.({ uid: 'u1', isAnonymous: false })
        view = new HomeView()
        app.appendChild(await view.render({}))
        await view.mount({})
        service.scanArtist.mockResolvedValue({ albums, reclassified: null })
        $('#artistScanInput').value = 'Pink Floyd'
        $('#btnScanArtist').click()
        await flush()
        ;[0, 1, 2, 3].forEach(i => $(`#discographyGrid [data-id="a${i}"]`).click())
        $('#btnEditOrder').click()
    })

    afterEach(() => {
        view.destroy()
        document.body.removeChild(app)
        vi.restoreAllMocks()
    })

    it('each row has a grip, can be dragged, and keeps its arrows; the sentence names the drag', () => {
        expect(rows()).toHaveLength(4)
        expect(rows().every(row => row.getAttribute('draggable') === 'true' && row.querySelector('.home-grip[aria-hidden="true"]'))).toBe(true)
        expect(rows()[0].querySelector('.home-grip').title).toBe('Drag to change the order')
        expect(rows().every(row => row.querySelectorAll('.home-rbtn button').length === 3)).toBe(true)
        expect($('#homeSeriesPanel .home-order').textContent).toContain('Drag by the grip or use ↑ ↓ to change it.')
    })

    it('a drag down puts the album where it was dropped, marks it, and the others keep their order', async () => {
        await drag('dragstart', rows()[0])
        const over = await drag('dragover', rows()[2])
        expect(over.defaultPrevented).toBe(true)
        expect(rows()[2].getAttribute('data-over')).toBe('true')
        await drag('drop', rows()[2])
        expect(chosen()).toEqual(['a1', 'a2', 'a0', 'a3'])
        expect(rows().map(row => row.querySelector('.home-num').textContent)).toEqual(['1', '2', '3', '4'])
        expect(rows()[2].className).toContain('is-moved')
        expect(rows()[2].textContent).toContain('moved down')
        expect(rows().some(row => row.hasAttribute('data-over'))).toBe(false)
    })

    it('a drag up works the same; the suggested name and the series in the dock follow', async () => {
        await drag('dragstart', rows()[3])
        await drag('dragover', rows()[0])
        await drag('drop', rows()[0])
        expect(chosen()).toEqual(['a3', 'a0', 'a1', 'a2'])
        expect(rows()[0].textContent).toContain('moved up')
        expect([...app.querySelectorAll('.home-dock .home-dn')].map(n => n.textContent)).toEqual(['1', '2', '3', '4'])
    })

    it('let go on its own row, or a drag that did not start on a row, changes nothing', async () => {
        await drag('dragstart', rows()[1])
        await drag('dragover', rows()[1])
        await drag('drop', rows()[1])
        expect(chosen()).toEqual(['a0', 'a1', 'a2', 'a3'])
        const stray = await drag('dragover', rows()[2])
        expect(stray.defaultPrevented).toBe(false)
        await drag('drop', rows()[2])
        expect(chosen()).toEqual(['a0', 'a1', 'a2', 'a3'])
    })
})
