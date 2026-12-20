/**
 * F110 - «Build series» on the inventory: picking turns on, a tap picks an album (and shows its place) instead of opening its window, the bar says
 * how many, «Cancel» lets go, and «Build series» hands the albums to /start in the order they were picked. On the computer and on the phone.
 */
import { describe, it, expect, vi, afterEach } from 'vitest'

const service = vi.hoisted(() => ({ updateAlbum: vi.fn(), planSeriesAlbums: vi.fn(), addAlbumsAsNotOwned: vi.fn() }))
const router = vi.hoisted(() => ({ navigate: vi.fn(), redirect: vi.fn() }))
const openAlbumWindow = vi.hoisted(() => vi.fn())

vi.mock('../../../public/js/services/inventory/inventoryWiring.js', () => ({ inventoryService: service, readSeriesOfThePerson: vi.fn() }))
vi.mock('../../../public/js/services/inventory/inventoryValueWiring.js', async () => ({ inventoryValues: (await import('../../helpers/inventoryValuesStub.js')).valuesOff() }))
vi.mock('../../../public/js/services/OptimizedAlbumLoader.js', () => ({ optimizedAlbumLoader: { load: vi.fn(async () => { }) } }))
vi.mock('../../../public/js/router.js', () => ({ router }))
vi.mock('../../../public/js/ui/albumWindow/openAlbumWindow', () => ({ openAlbumWindow }))

import { openInventory, press, settle } from '../../support/inventoryHost'
import { inventoryStore } from '../../../public/js/stores/inventory.js'
import { takeSeriesAlbums } from '../../../public/js/stores/seriesHandoff.js'

const item = (id, title, appleMusicId) => ({ id, title, artist: 'Pearl Jam', format: 'cd', owned: true, albumData: { id: `pj_${id}`, title, artist: 'Pearl Jam', appleMusicId } })
const items = [item('inv-ten', 'Ten', '1'), item('inv-vs', 'Vs.', '2'), item('inv-vit', 'Vitalogy', null)]
const bar = () => document.getElementById('inventoryPickBar')
const barButton = (action) => bar().querySelector(`[data-pick-action="${action}"]`)

describe.each([['computer', false], ['phone', true]])('Build series from the inventory, on the %s (F110)', (_, phone) => {
    let view
    afterEach(async () => {
        await view.destroy()
        inventoryStore.reset()
        takeSeriesAlbums()
        document.body.innerHTML = ''
        vi.clearAllMocks()
    })

    const open = async () => {
        view = await openInventory(items, { phone, choice: phone ? null : 'grid' })
        if (phone) {
            await press(document.querySelector('[data-phone-action="actions"], .inv-bar__more'))
        }
        await press(document.getElementById('buildSeriesBtn'))
        await settle()
    }
    const tap = async (id) => {
        const target = phone
            ? document.querySelector(`li[data-album-id="${id}"]`).querySelector('.inv-row__open, .inv-tile__open, .inv-wall__open')
            : document.querySelector(`[data-pick-toggle="${id}"]`)
        await press(target)
    }
    const places = () => [...document.querySelectorAll('[data-role="pick-place"]')].map(mark => [mark.closest('[data-album-id]').dataset.albumId, mark.textContent])

    it('starts empty: the bar asks for albums and «Build series» waits', async () => {
        await open()
        expect(bar()).not.toBe(null)
        expect(bar().textContent).toContain('Tap the albums of the series')
        expect(barButton('build').disabled).toBe(true)
    })

    it('a tap picks the album, shows its place and opens no window; a second tap lets it go', async () => {
        await open()
        await tap('inv-vit')
        await tap('inv-ten')
        expect(places()).toEqual([['inv-ten', '2'], ['inv-vit', '1']])
        expect(bar().textContent).toContain('2 albums picked')
        expect(openAlbumWindow).not.toHaveBeenCalled()
        await tap('inv-vit')
        expect(places()).toEqual([['inv-ten', '1']])
        expect(bar().textContent).toContain('1 album picked')
    })

    it('«Build series» with one album hands it to /start and leaves picking', async () => {
        await open()
        await tap('inv-vs')
        await press(barButton('build'))
        await settle()
        expect(router.navigate).toHaveBeenCalledWith('/start', {})
        expect(bar()).toBe(null)
        expect(takeSeriesAlbums().map(album => album.query)).toEqual([{ artist: 'Pearl Jam', title: 'Vs.', appleMusicId: '2', year: null, coverUrl: null }])
    })

    it('the albums go in the order they were picked', async () => {
        await open()
        await tap('inv-vit')
        await tap('inv-ten')
        await press(barButton('build'))
        await settle()
        expect(takeSeriesAlbums().map(album => [album.id, album.title])).toEqual([['inventory:inv-vit', 'Vitalogy'], ['1', 'Ten']])
    })

    it('«Cancel» lets every album go and a tap opens the window again', async () => {
        await open()
        await tap('inv-ten')
        await press(barButton('cancel'))
        expect(bar()).toBe(null)
        expect(places()).toEqual([])
        expect(router.navigate).not.toHaveBeenCalled()
    })
})
