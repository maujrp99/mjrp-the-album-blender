/**
 * F133 (S-100) - the inventory on the computer, «Elevar» (MJRP, 2026-12-20 10:51): a side panel at the left holds the value (the totals and the
 * currency, upright), the status (All · Owned · Not Owned · Wishlist with their counts), the genre (with «Sync genres») and the two downloads;
 * the title row has the title and the count only; the bar and the albums take the column beside the panel. The phone does not change.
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

import { openInventory, press } from '../../support/inventoryHost'
import { inventoryStore } from '../../../public/js/stores/inventory.js'

const many = (count) => Array.from({ length: count }, (_, i) => ({
    id: `inv-${String(i).padStart(3, '0')}`,
    title: `Album ${i}`,
    artist: `Artist ${i}`,
    format: 'cd',
    owned: i % 3 === 0 ? true : (i % 3 === 1 ? null : false),
    genresWritten: i % 2 === 0 ? ['Rock'] : ['Jazz'],
    albumData: { coverUrl: `https://example.com/${i}.jpg` }
}))

const text = (node) => node.textContent.replace(/\s+/g, ' ').trim()
const box = (id) => document.querySelector(`.inv-side [data-side-box="${id}"]`)
const cards = () => [...document.querySelectorAll('.inventory-card-wrapper')]

describe('the inventory on the computer, the side panel (F131)', () => {
    let view
    beforeEach(() => { vi.clearAllMocks(); window.scrollTo = vi.fn(); localStorage.clear() })
    afterEach(async () => {
        await view?.destroy()
        inventoryStore.reset()
        document.body.innerHTML = ''
        localStorage.clear()
    })

    it('the panel has «Value», «Status», «Download» and «Genre», beside the column of the bar and the albums', async () => {
        view = await openInventory(many(6), { phone: false })
        const side = document.querySelector('.inv-split > aside.inv-side')
        expect(side).not.toBeNull()
        expect([...side.querySelectorAll('.inv-side__title')].map(text)).toEqual(['Value', 'Status', 'Download', 'Genre'])
        expect(box('value').querySelector('#inventoryTotals')).not.toBeNull()
        expect(box('value').querySelector('#currencySelector')).not.toBeNull()
        expect(document.querySelector('.inv-split > .inv-main #inventorySearch, .inv-split > .inv-main .fbar')).not.toBeNull()
        expect(document.querySelector('.inv-split > .inv-main #inventory-grid-container')).not.toBeNull()
        expect(cards()).toHaveLength(6)
    })

    it('the title row is the title and the count: the statuses live in the panel', async () => {
        view = await openInventory(many(6), { phone: false })
        const row = document.querySelector('.header-title-row')
        expect(text(row)).toContain('6 albums')
        expect(row.querySelector('[data-status-count]')).toBeNull()
        expect([...box('status').querySelectorAll('[data-status-count]')].map(text)).toEqual(['All6', 'Owned2', 'Not Owned2', 'Wishlist2'])
    })

    it('a status in the panel shows only its albums; pressed again, all of them', async () => {
        view = await openInventory(many(6), { phone: false })
        await press(box('status').querySelector('[data-status-count="owned"]'))
        expect(cards()).toHaveLength(2)
        expect(box('status').querySelector('[data-status-count="owned"]').getAttribute('aria-pressed')).toBe('true')
        await press(box('status').querySelector('[data-status-count="owned"]'))
        expect(cards()).toHaveLength(6)
        expect(box('status').querySelector('[data-status-count="all"]').getAttribute('aria-pressed')).toBe('true')
    })

    it('a genre in the panel shows only its albums; pressed again, all of them; «Sync genres» is under them', async () => {
        view = await openInventory(many(6), { phone: false })
        const genres = () => [...box('genre').querySelectorAll('[data-side-genre]')]
        expect(genres().map(text)).toEqual(['Jazz3', 'Rock3'])
        await press(genres()[1])
        expect(cards()).toHaveLength(3)
        expect(genres()[1].getAttribute('aria-pressed')).toBe('true')
        await press(genres()[1])
        expect(cards()).toHaveLength(6)
        expect(box('genre').querySelector('[data-action="read-genres"]')).not.toBeNull()
    })

    it('the two downloads are in the panel, and each card has the colour of its status', async () => {
        view = await openInventory(many(3), { phone: false })
        expect([...box('download').querySelectorAll('[data-side-download]')].map(button => [button.dataset.sideDownload, text(button)])).toEqual([['xlsx', 'Excel spreadsheet'], ['csv', 'CSV']])
        expect(cards().map(card => card.querySelector('.inv-tile__dot').dataset.status).sort()).toEqual(['not-owned', 'owned', 'wishlist'])
    })

    it('a genre chosen in the panel shows its subgenres above the covers; a subgenre filters further, and goes with the genre (MJRP, 2026-12-20)', async () => {
        const items = many(6).map((item, i) => ({ ...item, genresWritten: [['Blues Rock'], ['Hard Rock'], ['Blues Rock'], ['Jazz'], ['Blues Rock'], ['Hard Rock']][i] }))
        view = await openInventory(items, { phone: false })
        const subs = () => [...document.querySelectorAll('.inv-main [data-subgenre-card]')]
        expect(subs()).toHaveLength(0)
        await press(box('genre').querySelector('[data-side-genre="rock"]'))
        expect(cards()).toHaveLength(5)
        expect(subs().map(card => text(card.querySelector('.inv-genre-card__name')))).toEqual(['Blues Rock', 'Hard Rock'])
        await press(subs()[1])
        expect(cards()).toHaveLength(2)
        await press(subs()[1])
        expect(cards()).toHaveLength(5)
        await press(subs()[0])
        expect(cards()).toHaveLength(3)
        await press(box('genre').querySelector('[data-side-genre="rock"]'))
        expect(cards()).toHaveLength(6)
        expect(subs()).toHaveLength(0)
    })

    it('a note of the values is behind its icon, the same element in a balloon', async () => {
        view = await openInventory(many(3), { phone: false })
        const tip = box('value').querySelector('[data-total="owned"] .inv-tip')
        expect(tip.querySelector('.inv-tip__icon').getAttribute('aria-label')).toBe(text(tip.querySelector('[data-role="count"]')))
        expect(tip.querySelector('.inv-tip__bubble [data-role="count"]')).not.toBeNull()
        await press(tip.querySelector('.inv-tip__icon'))
        expect(tip.classList.contains('is-open')).toBe(true)
        expect(tip.querySelector('.inv-tip__icon').getAttribute('aria-expanded')).toBe('true')
    })

    it('the phone has no side panel', async () => {
        view = await openInventory(many(3))
        expect(document.querySelector('.inv-side')).toBeNull()
    })
})
