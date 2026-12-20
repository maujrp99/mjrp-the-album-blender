/**
 * F115 (REQ-01, REQ-02) - «Artist | Album» on the Start screen: inside the field on the computer, in a row above it on the phone. On the
 * Album side the field asks for an album name, the results are «Albums named …» with the artist on each cover, no type chips and no «Add
 * all»; a cover goes into the series as on the Artist side. Nothing found offers the other side.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'

const service = vi.hoisted(() => ({ scanArtist: vi.fn(), scanAlbumTitle: vi.fn(), search: vi.fn() }))

vi.mock('../../../public/js/services/album-search/AlbumSearchService.js', () => ({ albumSearchService: service }))
vi.mock('../../../public/js/services/SeriesService.js', () => ({ getSeriesService: vi.fn() }))
vi.mock('../../../public/js/stores/toasts.js', () => ({
    default: { warning: vi.fn(), error: vi.fn(), success: vi.fn(), info: vi.fn() }
}))

import toast from '../../../public/js/stores/toasts.js'
import { HomeView, flush } from '../../support/startHarness.js'
import { userStore } from '../../../public/js/stores/UserStore.js'

const album = (title, artist, year) => ({ id: `${artist}-${title}`, title, artist, type: 'Album', year, releaseDate: `${year}-01-01` })
const BY_TITLE = [album('Blue', 'Joni Mitchell', '1971'), album('Kind of Blue', 'Miles Davis', '1959'), album('Blue Lines', 'Massive Attack', '1991')]
const DISCOGRAPHY = [album('Blue', 'Joni Mitchell', '1971'), album('Hejira', 'Joni Mitchell', '1976')]

function screenIs(phone) {
    window.matchMedia = (query) => ({ matches: query.includes('max-width') ? phone : false, addEventListener: () => {}, removeEventListener: () => {} })
}

describe('«Artist | Album» on the Start screen (F115)', () => {
    let app, view
    const $ = (selector) => app.querySelector(selector)
    const side = (kind) => app.querySelector(`#homeSearchKind [data-search-kind="${kind}"]`)
    const field = () => $('#artistScanInput')
    const search = async (text) => { field().value = text; $('#btnScanArtist').click(); await flush() }

    const open = async (phone = false) => {
        screenIs(phone)
        userStore.setUser({ uid: 'u', isAnonymous: false })
        app = document.createElement('div')
        app.id = 'app'
        document.body.appendChild(app)
        view = new HomeView()
        app.appendChild(await view.render({}))
        await view.mount({})
        await flush()
    }

    beforeEach(() => {
        localStorage.clear()
        service.scanArtist.mockReset().mockResolvedValue({ albums: DISCOGRAPHY, reclassified: null })
        service.scanAlbumTitle.mockReset().mockResolvedValue({ albums: BY_TITLE, reclassified: null })
        toast.warning.mockClear()
        vi.spyOn(console, 'log').mockImplementation(() => {})
    })
    afterEach(() => {
        view.destroy()
        app.remove()
        vi.restoreAllMocks()
    })

    it('opens on Artist, inside the field on the computer, as the screen always searched', async () => {
        await open()
        expect($('#homeField #homeSearchKind')).not.toBeNull()
        expect(side('artist').getAttribute('aria-checked')).toBe('true')
        expect(field().getAttribute('placeholder')).toBe('Type an artist')
        await search('Joni Mitchell')
        expect(service.scanArtist).toHaveBeenCalledWith('Joni Mitchell')
        expect($('#home-toolbar')).not.toBeNull()
    })

    it('on Album the field asks for an album, and the results are the albums with the name, with their artists', async () => {
        await open()
        side('album').click()
        await flush()
        expect(side('album').getAttribute('aria-checked')).toBe('true')
        expect(field().getAttribute('placeholder')).toBe('Type an album name')
        await search('Blue')
        expect(service.scanAlbumTitle).toHaveBeenCalledWith('Blue')
        expect($('#homeArtistName').textContent).toBe('Albums named «Blue»')
        expect($('#statusArtistName').textContent).toBe('3 albums by 3 artists · closest first')
        expect([...app.querySelectorAll('.home-card__artist')].map(a => a.textContent)).toEqual(['Joni Mitchell', 'Miles Davis', 'Massive Attack'])
        expect($('#home-toolbar')).toBeNull()
        expect($('#btnAddAll').hidden).toBe(true)
    })

    it('a cover of the Album side goes into the series', async () => {
        await open()
        side('album').click()
        await search('Blue')
        app.querySelector('[data-action="pick-album"][data-id="Miles Davis-Kind of Blue"]').click()
        await flush()
        expect(view.controller.albums().map(a => a.title)).toEqual(['Kind of Blue'])
    })

    it('turning the side searches the text of the field again', async () => {
        await open()
        await search('Blue')
        expect(service.scanArtist).toHaveBeenCalledWith('Blue')
        side('album').click()
        await flush()
        expect(service.scanAlbumTitle).toHaveBeenCalledWith('Blue')
        expect($('#homeArtistName').textContent).toBe('Albums named «Blue»')
    })

    it('nothing found on Album offers to search as an artist, and nothing found on Artist offers Album', async () => {
        service.scanAlbumTitle.mockResolvedValue({ albums: [], reclassified: null })
        service.scanArtist.mockResolvedValue({ albums: [], reclassified: null })
        await open()
        side('album').click()
        await search('Joni Mitchell')
        expect($('#homeMessage').textContent).toContain('No album named «Joni Mitchell».')
        $('#homeMessage [data-search-kind="artist"]').click()
        await flush()
        expect(service.scanArtist).toHaveBeenCalledWith('Joni Mitchell')
        expect($('#homeMessage').textContent).toContain('No albums found for «Joni Mitchell».')
        expect($('#homeMessage [data-search-kind="album"]')).not.toBeNull()
    })

    it('an empty field on Album says the album name is missing', async () => {
        await open()
        side('album').click()
        await search('')
        expect(toast.warning).toHaveBeenCalledWith('Type an album name first.')
    })

    it('the arrows move the choice, as a radio group', async () => {
        await open()
        side('artist').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
        await flush()
        expect(side('album').getAttribute('aria-checked')).toBe('true')
        expect(side('album').tabIndex).toBe(0)
        expect(side('artist').tabIndex).toBe(-1)
    })

    it('on the phone the two sides stand in a row above the field', async () => {
        await open(true)
        expect($('.home-kind-row #homeSearchKind')).not.toBeNull()
        expect($('#homeField #homeSearchKind')).toBeNull()
    })

    it('the next visit opens on the side chosen last', async () => {
        await open()
        side('album').click()
        await flush()
        view.destroy()
        app.remove()
        await open()
        expect(side('album').getAttribute('aria-checked')).toBe('true')
    })
})
