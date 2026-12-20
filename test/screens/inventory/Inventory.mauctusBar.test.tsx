/**
 * F114, REQ-07: the inventory of the computer the Mauctus way. The bar of the other lists (the search in an icon that keeps the field
 * `inventorySearch`, the funnel with the order and the formats, the views as icons), «Collapse all», «Build series» as an icon and its word,
 * and the actions of the collection behind «More actions»; the albums in one section per status (Owned, Wishlist, Not Owned), each folding
 * away by its chevron; the bin of a card neutral. The segmented control of the statuses is proven by Inventory.statusAndSeries.test.js.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

const service = vi.hoisted(() => ({ updateAlbum: vi.fn(), planSeriesAlbums: vi.fn(), addAlbumsAsNotOwned: vi.fn(), updateAverages: vi.fn() }))
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() }))
const dialogService = vi.hoisted(() => ({ confirm: vi.fn() }))

vi.mock('../../../public/js/services/inventory/inventoryWiring.js', () => ({ inventoryService: service, readSeriesOfThePerson: vi.fn() }))
vi.mock('../../../public/js/services/inventory/inventoryValueWiring.js', async () => ({ inventoryValues: (await import('../../helpers/inventoryValuesStub.js')).valuesOff() }))
vi.mock('../../../public/js/services/OptimizedAlbumLoader.js', () => ({ optimizedAlbumLoader: { load: vi.fn(async () => { }) } }))
vi.mock('../../../public/js/stores/toasts.js', () => ({ default: toast, toast }))
vi.mock('../../../public/js/ui/dialogs/dialogs', () => ({ dialogService }))

import { openInventory, press } from '../../support/inventoryHost'
import { inventoryStore } from '../../../public/js/stores/inventory.js'

const item = (id: string, artist: string, owned: boolean | null, format: string | null = null) => ({ id, artist, title: id, owned, format, albumData: { id } })
const ITEMS = [item('a-wish', 'Abba', false), item('b-own', 'Beatles', true, 'vinyl'), item('c-not', 'Cream', null), item('d-own', 'Doors', true, 'cd')]

const sections = () => [...document.querySelectorAll<HTMLElement>('[data-status-section]')].map(section => [section.dataset.statusSection, [...section.querySelectorAll<HTMLElement>('.inventory-card-wrapper')].map(card => card.dataset.albumId)])
const click = (selector: string) => press(() => document.querySelector<HTMLElement>(selector)!.click())

describe('the inventory of the computer, the Mauctus way (F114)', () => {
    let view: Awaited<ReturnType<typeof openInventory>>

    beforeEach(async () => {
        vi.clearAllMocks()
        view = await openInventory(ITEMS, { phone: false })
    })
    afterEach(async () => {
        await view.destroy()
        inventoryStore.reset()
        document.body.innerHTML = ''
    })

    it('shows one section per status, Owned, Wishlist, Not Owned, with the order of the sort inside each', () => {
        expect(sections()).toEqual([['owned', ['b-own', 'd-own']], ['wishlist', ['a-wish']], ['not-owned', ['c-not']]])
        expect([...document.querySelectorAll('.inv-section__name')].map(name => name.textContent)).toEqual(['Owned', 'Wishlist', 'Not Owned'])
        expect([...document.querySelectorAll('.inv-section__count')].map(count => count.textContent)).toEqual(['2', '1', '1'])
    })

    it('folds a section by its chevron, and all of them by the icon on the bar; the fold outlives a new draw', async () => {
        await click('[data-action="fold-section"][data-status="owned"]')
        expect(sections()).toEqual([['owned', []], ['wishlist', ['a-wish']], ['not-owned', ['c-not']]])
        expect(document.querySelector('[data-action="fold-section"][data-status="owned"]')!.getAttribute('aria-label')).toBe('Expand Owned')

        inventoryStore.setAlbums([...ITEMS]) // the store changed: the box of the albums is drawn anew
        await press(() => {})
        expect(sections()[0]).toEqual(['owned', []])

        const all = () => document.querySelector<HTMLButtonElement>('#inventoryFoldAll')!
        expect(all().closest('.fbar')).not.toBeNull()
        await click('#inventoryFoldAll')
        expect(sections().every(([, cards]) => (cards ?? []).length === 0)).toBe(true)
        expect(all().getAttribute('aria-label')).toBe('Expand all')
        await click('#inventoryFoldAll')
        expect(sections().every(([, cards]) => (cards ?? []).length > 0)).toBe(true)
    })

    it('the bar: the search field in an icon with its own id, the formats and the order in the funnel, the views as icons', async () => {
        expect(document.querySelector('#inventorySearch')!.closest('.fbar__field')!.hasAttribute('hidden')).toBe(true)
        await click('#filtersButton')
        expect([...document.querySelectorAll('#filtersPanel [data-filter-group="format"]')].map(option => option.textContent)).toEqual(['CD', 'Vinyl', 'Digital'])
        await click('#filtersPanel [data-filter-group="format"][data-value="vinyl"]')
        expect(sections()).toEqual([['owned', ['b-own']]])
        expect(document.querySelector('#filtersButton .icon-button__count')!.textContent).toBe('1')
        await click('#viewModeList')
        expect(view.controller.state.viewMode).toBe('list')
        expect(document.querySelector('[data-status-section="owned"] .albums-list')).not.toBeNull()
    })

    it('«Build series» is an icon and its word; the actions of the collection are behind «More actions», which closes with Esc', async () => {
        expect(document.querySelector('#buildSeriesBtn [data-role="label"]')!.textContent).toBe('Build series')
        const menu = () => document.querySelector<HTMLElement>('.more-menu')!
        expect(menu().hidden).toBe(true)
        await click('#inventoryMoreActions')
        expect(menu().hidden).toBe(false)
        expect([...menu().querySelectorAll('button')].map(button => button.id)).toEqual(['addSeriesAlbumsBtn', 'updateRatingsBtn', 'downloadXlsxBtn', 'downloadCsvBtn']) // the downloads last (F127)
        await press(() => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })) })
        expect(menu().hidden).toBe(true)
        expect(document.activeElement).toBe(document.querySelector('#inventoryMoreActions'))
        await click('#inventoryMoreActions')
        await press(() => { document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true })) })
        expect(menu().hidden).toBe(true)
    })

    it('the bin of a card is neutral, not red', () => {
        const bins = [...document.querySelectorAll('.delete-album-btn')]
        expect(bins).toHaveLength(4)
        expect(bins.every(bin => bin.classList.contains('btn-trash') && !bin.classList.contains('text-red-400'))).toBe(true)
    })
})
