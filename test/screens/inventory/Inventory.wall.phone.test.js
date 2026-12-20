/**
 * F128 (S-97) - the inventory on the phone, «Transformar»: the collection is the screen. One line above the wall (the title, how many albums,
 * what the owned ones are worth, and a mark when values wait); the views «Covers · Genres · Value» under the search; the wall of covers, four a
 * row, with the mark of each status; a tap on a cover opens the sheet of the album, which changes its status; the status filter in «Filters»;
 * the list still there for someone who chooses it. Replaces the gallery of cards of F89. Corrected to the prototype on 2026-12-20 (MJRP: «o transformar para o iphone nao está como no prototipo»): «⋯» beside the title, one row of views and «Filters», genre cards that filter the wall, «Value» as a sheet.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

const service = vi.hoisted(() => ({ updateAlbum: vi.fn(async () => true), planSeriesAlbums: vi.fn(), addAlbumsAsNotOwned: vi.fn(), removeAlbum: vi.fn() }))
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() }))
const dialogService = vi.hoisted(() => ({ confirm: vi.fn(async () => false) }))
const editModal = vi.hoisted(() => ({ open: vi.fn() }))
const albumWindow = vi.hoisted(() => ({ show: vi.fn(async () => ({ redrawValue() { } })) }))

vi.mock('../../../public/js/services/inventory/inventoryWiring.js', () => ({ inventoryService: service, readSeriesOfThePerson: vi.fn(async () => []) }))
vi.mock('../../../public/js/services/inventory/inventoryValueWiring.js', async () => ({ inventoryValues: (await import('../../helpers/inventoryValuesStub.js')).valuesOff() }))
vi.mock('../../../public/js/services/OptimizedAlbumLoader.js', () => ({ optimizedAlbumLoader: { load: vi.fn(async () => { }) } }))
vi.mock('../../../public/js/stores/toasts.js', () => ({ default: toast, toast }))
vi.mock('../../../public/js/ui/dialogs/dialogs', () => ({ dialogService }))
vi.mock('../../../public/js/ui/inventoryItem/inventoryWindows', () => ({ openInventoryView: albumWindow.show, openInventoryEdit: editModal.open }))

import { openInventory, press, run } from '../../support/inventoryHost'
import { inventoryStore } from '../../../public/js/stores/inventory.js'
import { PHONE_CHUNK } from '../../../public/js/models/inventoryJump.js'

const ARTISTS = ['ABBA', 'Blur', 'Cream', 'Genesis', 'Pearl Jam', 'Queen', 'Rush', 'Yes']
const many = (count) => Array.from({ length: count }, (_, i) => ({
    id: `inv-${String(i).padStart(3, '0')}`,
    title: `Album ${i} <b>`,
    artist: ARTISTS[Math.floor(i * ARTISTS.length / count)],
    format: 'cd',
    owned: i % 3 === 0 ? true : (i % 3 === 1 ? null : false),
    genresWritten: i % 2 === 0 ? ['Rock'] : ['Jazz'],
    albumData: { coverUrl: `https://example.com/${i}.jpg` }
}))

const text = (node) => node.textContent.replace(/\s+/g, ' ').trim()
const covers = () => [...document.querySelectorAll('.inv-wall .inv-wall__item')]
const rows = () => [...document.querySelectorAll('.inv-row')]
const sheet = () => document.querySelector('.sheet:not(.sheet--closing)')
const views = () => [...document.querySelectorAll('[data-wall-view]')]
const pressed = () => views().map(button => `${button.dataset.wallView}:${button.getAttribute('aria-pressed')}`)
const genreCards = () => [...document.querySelectorAll('[data-genre-card]')]

describe('the inventory on the phone, the wall of covers (F128)', () => {
    let view
    beforeEach(() => { vi.clearAllMocks(); window.scrollTo = vi.fn(); localStorage.clear() })
    afterEach(async () => {
        await view?.destroy()
        document.querySelectorAll('.sheet').forEach(node => node.remove())
        inventoryStore.reset()
        document.body.innerHTML = ''
        localStorage.clear()
    })

    it('someone who never chose sees the wall: the first 50 covers, how many there are, and the views with «Covers» pressed', async () => {
        view = await open(120)
        expect(covers()).toHaveLength(PHONE_CHUNK)
        expect(rows()).toHaveLength(0)
        expect(text(document.querySelector('.inv-more'))).toBe('Showing 50 of 120Show 50 more')
        expect(views().map(text)).toEqual(['Albums', 'Genres', 'Subgenres', 'Value'])
        expect(pressed()).toEqual(['grid:true', 'genre:false', 'subgenre:false', 'value:null'])
    })

    it('as the prototype: «Inventory · 3» with «⋯» beside it, and one row with the views and «Filters»: no search row, no counts, no totals', async () => {
        view = await open(3)
        const hero = document.querySelector('[data-role="inventory-hero"]')
        expect(text(hero.querySelector('h1'))).toBe('Inventory')
        expect(text(hero.querySelector('[data-role="hero-sum"]'))).toBe('3')
        expect(hero.querySelector('[data-phone-action="actions"]')).not.toBeNull()
        expect(document.querySelectorAll('[data-phone-action="actions"]')).toHaveLength(1)
        const row = document.querySelector('.inv-bar__row--views')
        expect(row.querySelector('.inv-views')).not.toBeNull()
        expect(row.querySelector('[data-phone-action="filters"]')).not.toBeNull()
        expect(document.querySelector('#inventorySearch')).toBeNull()
        expect(document.querySelector('[data-phone-action="jump"]')).toBeNull()
        expect(document.querySelector('.inv-phone-header [data-status-count]')).toBeNull()
        expect(document.querySelector('#inventoryTotals')).toBeNull()
        expect(document.querySelector('[data-role="genre-run"]')).toBeNull()
    })

    it('the search of the wall is the first thing of «Filters», and it filters the wall', async () => {
        view = await open(6)
        await press(document.querySelector('[data-phone-action="filters"]'))
        const field = sheet().querySelector('#inventorySearch')
        expect(field).not.toBeNull()
        await run(() => view.controller.handleFilterChange('search', 'Album 5'))
        expect(covers().map(cover => cover.dataset.albumId)).toEqual(['inv-005'])
    })

    it('each cover: the picture, the mark of its status, and a name that says the album and the status', async () => {
        view = await open(3)
        const [owned, notOwned, wishlist] = covers()
        expect(owned.querySelector('img.inv-wall__cover').getAttribute('src')).toBe('https://example.com/0.jpg')
        expect([owned, notOwned, wishlist].map(cover => cover.querySelector('.inv-wall__mark').className)).toEqual([
            'inv-wall__mark inv-wall__mark--owned', 'inv-wall__mark inv-wall__mark--not-owned', 'inv-wall__mark inv-wall__mark--wishlist'
        ])
        expect(owned.querySelector('.inv-wall__open').getAttribute('aria-label')).toBe('Album 0 <b>, ABBA. Owned. Open')
    })

    it('a tap on a cover opens the sheet of the album; its status changes from there in two taps', async () => {
        view = await open(3)
        await press(covers()[1].querySelector('.inv-wall__open'))
        expect(sheet().id).toBe('inventoryItemSheet')
        const status = [...sheet().querySelectorAll('.inv-action')].find(button => text(button).startsWith('Status:'))
        expect(text(status)).toBe('Status: Not Owned. Change')
        await press(status)
        await vi.waitFor(() => expect(document.querySelector('#inventoryStatusSheet:not(.sheet--closing)')).not.toBeNull())
        const choices = [...document.querySelectorAll('#inventoryStatusSheet .inv-choice')]
        expect(choices.map(text)).toEqual(['Owned', 'Not Owned', 'Wishlist'])
        await press(choices[0])
        await vi.waitFor(() => expect(service.updateAlbum).toHaveBeenCalledWith('inv-001', { owned: true }))
    })

    it('«Open album» in the sheet opens the album window, as a tap did before', async () => {
        view = await open(2)
        await press(covers()[1].querySelector('.inv-wall__open'))
        await press([...sheet().querySelectorAll('.inv-action')].find(button => text(button) === 'Open album'))
        await vi.waitFor(() => expect(albumWindow.show).toHaveBeenCalled())
        expect(albumWindow.show.mock.calls[0][0].id).toBe('inv-001')
    })

    it('«Genres»: a row of cards, one per genre with a mosaic of its covers; a tap filters the wall under it, a second tap shows all', async () => {
        view = await open(4)
        await press(document.querySelector('[data-wall-view="genre"]'))
        expect(pressed()).toEqual(['grid:false', 'genre:true', 'subgenre:false', 'value:null'])
        expect(localStorage.getItem('mjrp_inventory_view_mode')).toBe('genre')
        expect(genreCards().map(card => text(card.querySelector('.inv-genre-card__name')))).toEqual(['Rock', 'Jazz'])
        expect(genreCards().map(card => card.querySelectorAll('.inv-genre-card__cover').length)).toEqual([3, 1])
        expect(covers()).toHaveLength(4)
        const rock = genreCards().find(card => text(card) .startsWith('Rock'))
        await press(rock)
        expect(rock.getAttribute('aria-pressed')).toBe('true')
        const count = parseInt(text(rock.querySelector('.inv-genre-card__count')), 10)
        expect(count).toBeGreaterThan(0)
        expect(covers()).toHaveLength(count)
        await press(genreCards().find(card => text(card).startsWith('Rock')))
        expect(covers()).toHaveLength(4)
    })

    it('«Subgenres» (MJRP, 2026-12-20): a row of cards, one per subgenre; a tap filters the wall, a second tap shows all; leaving lets go', async () => {
        const items = many(6).map((item, i) => ({ ...item, artist: `Artist ${i}`, genresWritten: [['Blues Rock'], ['Hard Rock'], ['Blues Rock'], ['Jazz'], ['Blues Rock'], ['Hard Rock']][i] }))
        view = await openInventory(items)
        await press(document.querySelector('[data-wall-view="subgenre"]'))
        expect(pressed()).toEqual(['grid:false', 'genre:false', 'subgenre:true', 'value:null'])
        const cards = () => [...document.querySelectorAll('[data-subgenre-card]')]
        expect(cards().map(card => text(card.querySelector('.inv-genre-card__name')))).toEqual(['Blues Rock', 'Hard Rock'])
        expect(cards().map(card => card.querySelectorAll('.inv-genre-card__cover').length)).toEqual([3, 2])
        expect(covers()).toHaveLength(6)
        await press(cards()[1])
        expect(covers()).toHaveLength(2)
        expect(cards()[1].getAttribute('aria-pressed')).toBe('true')
        await press(cards()[1])
        expect(covers()).toHaveLength(6)
        await press(cards()[0])
        expect(covers()).toHaveLength(3)
        await press(document.querySelector('[data-wall-view="grid"]'))
        expect(covers()).toHaveLength(6)
        expect(cards()).toHaveLength(0)
    })

    it('on «Genres» and «Subgenres» the sheet «Filters» has no genre group: the cards are the genre filter (MJRP, 2026-12-20)', async () => {
        view = await open(4)
        const genreGroup = () => [...(sheet()?.querySelectorAll('.inv-sheet__heading') ?? [])].map(text).includes('Genre')
        const groups = []
        for (const mode of ['grid', 'genre', 'subgenre']) {
            await press(document.querySelector(`[data-wall-view="${mode}"]`))
            await press(document.querySelector('[data-phone-action="filters"]'))
            groups.push(`${mode}:${genreGroup()}`)
            await press(sheet().querySelector('.sheet__close, [data-sheet-close], button[aria-label="Close"]'))
        }
        expect(groups).toEqual(['grid:true', 'genre:false', 'subgenre:false'])
    })

    it('leaving «Genres» for «Covers» lets go of the genre chosen on a card', async () => {
        view = await open(4)
        await press(document.querySelector('[data-wall-view="genre"]'))
        await press(genreCards().find(card => text(card).startsWith('Rock')))
        expect(covers().length).toBeLessThan(4)
        await press(document.querySelector('[data-wall-view="grid"]'))
        expect(covers()).toHaveLength(4)
        expect(genreCards()).toHaveLength(0)
    })

    it('«Value» opens a sheet over the wall with the totals, the currency, the two downloads and an ℹ note; the wall stays', async () => {
        view = await open(3)
        await press(document.querySelector('[data-wall-view="value"]'))
        expect(sheet().id).toBe('inventoryValuePanelSheet')
        expect(text(sheet().querySelector('.sheet__title'))).toBe('Value of the collection')
        const panel = sheet().querySelector('[data-role="value-panel"]')
        expect(panel.querySelector('#inventoryTotals')).not.toBeNull()
        expect(panel.querySelector('#currencySelector')).not.toBeNull()
        expect(['downloadXlsxBtn', 'downloadCsvBtn'].map(id => panel.querySelector(`#${id}`) !== null)).toEqual([true, true])
        expect(panel.querySelector('.inv-note--info svg')).not.toBeNull()
        expect(covers()).toHaveLength(3)
        expect(pressed()).toEqual(['grid:true', 'genre:false', 'subgenre:false', 'value:null'])
    })

    it('«About the values» in the sheet of «Value» opens the sheet of the values', async () => {
        view = await open(3)
        expect(document.querySelector('[data-values-about]')).toBeNull()
        await press(document.querySelector('[data-wall-view="value"]'))
        await press(sheet().querySelector('[data-values-about]'))
        const about = document.querySelector('#inventoryValuesSheet')
        expect(about).not.toBeNull()
        expect(text(about.querySelector('.sheet__title'))).toBe('About the values')
    })

    it('while the inventory loads, the wall shows twelve ghost covers, hidden from screen readers', async () => {
        view = await open(3)
        await run(() => { view.controller.state.isLoading = true; view.controller.refresh() })
        const ghosts = [...document.querySelectorAll('.inv-wall__item--ghost')]
        expect(ghosts).toHaveLength(12)
        expect(ghosts.every(ghost => ghost.getAttribute('aria-hidden') === 'true')).toBe(true)
    })

    it('the status is a group of «Filters»: choosing one filters the wall and counts as a filter on', async () => {
        view = await open(6)
        await press(document.querySelector('[data-phone-action="filters"]'))
        const choices = [...sheet().querySelectorAll('[data-ownership]')]
        expect(choices.map(text)).toEqual(['All', 'Owned', 'Not Owned', 'Wishlist'])
        await press(sheet().querySelector('[data-ownership="owned"]'))
        expect(covers().map(cover => cover.dataset.albumId)).toEqual(['inv-000', 'inv-003'])
        expect(document.querySelector('[data-phone-action="filters"]').getAttribute('aria-label')).toBe('Filters and order, 1 on')
    })

    it('the list is still there for someone who chooses it in «Filters»; then neither «Covers» nor «Genres» is pressed', async () => {
        view = await open(3)
        await press(document.querySelector('[data-phone-action="filters"]'))
        expect([...sheet().querySelectorAll('[data-view]')].map(text)).toEqual(['Covers', 'List', 'By genre'])
        await press(sheet().querySelector('[data-view="list"]'))
        expect(rows()).toHaveLength(3)
        expect(covers()).toHaveLength(0)
        expect(pressed()).toEqual(['grid:false', 'genre:false', 'subgenre:false', 'value:null'])
        // the list keeps its bar: the search, the jump and «⋯» there, none beside the title
        expect(document.querySelector('#inventoryPhoneBar #inventorySearch')).not.toBeNull()
        expect(document.querySelector('[data-role="inventory-hero"] [data-phone-action="actions"]')).toBeNull()
    })

    it('the computer keeps its own top: the status segments and the totals, no wall', async () => {
        view = await openInventory(many(3), { phone: false })
        expect(document.querySelector('[data-role="inventory-hero"]')).toBeNull()
        expect(document.querySelectorAll('[data-status-count]').length).toBe(4)
        expect(covers()).toHaveLength(0)
    })

    function open(count) { return openInventory(many(count)) }
})
