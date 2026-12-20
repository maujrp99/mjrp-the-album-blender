/** F127 (S-95) - «Download spreadsheet (Excel)» and «Download CSV»: every album, the filters aside, in a file made on the page. */
import { describe, it, expect, vi, beforeEach } from 'vitest'

const saved: Array<{ name: string; content: unknown; type: string }> = []
vi.mock('../../../public/js/utils/downloadFile.js', () => ({ downloadFile: (name: string, content: unknown, type: string) => { saved.push({ name, content, type }) } }))
const toasts = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() }))
vi.mock('../../../public/js/stores/toasts.js', () => ({ default: toasts }))

import { downloadInventory } from '../../../public/js/screens/inventory/inventoryActions'
import type { InventoryController } from '../../../public/js/screens/inventory/types'

const controllerWith = (albums: object[]) => ({
    state: {
        albums,
        filteredAlbums: albums.slice(0, 1),
        value: { values: new Map([['a', { origin: 'yours', amount: 10, currency: 'USD' }]]), money: { currency: 'USD', rates: null } }
    }
}) as unknown as InventoryController

describe('downloading the inventory', () => {
    beforeEach(() => { saved.length = 0; vi.clearAllMocks() })

    it('the CSV holds every album, not only the filtered ones, with the titles of the dictionary', async () => {
        await downloadInventory(controllerWith([{ id: 'a', artist: 'B', title: 'Two', owned: true }, { id: 'b', artist: 'A', title: 'One' }]), 'csv')
        expect(saved).toHaveLength(1)
        expect(saved[0].name).toMatch(/^album-blender-inventory-\d{4}-\d{2}-\d{2}\.csv$/)
        const lines = String(saved[0].content).split('\r\n')
        expect(lines[0]).toBe('\uFEFFArtist;Album;Year;Status;Format;Genre;Family;Subgenre;Styles;Genre source;Value;Currency;Value source;Value read on;Price paid;Purchase date;Condition;Rating (BestEverAlbums);Notes;Added to inventory;Discogs link;Spotify link')
        expect(lines[1]).toMatch(/^A;One;;Not Owned;/)
        expect(lines[2]).toMatch(/^B;Two;;Owned;;;;;;;10;USD;Your value;/)
        expect(toasts.success).toHaveBeenCalledWith('Downloaded 2 albums.')
    })

    it('the spreadsheet is a zip of the Excel type', async () => {
        await downloadInventory(controllerWith([{ id: 'a', artist: 'B', title: 'Two', owned: true }]), 'xlsx')
        expect(saved[0].name).toMatch(/\.xlsx$/)
        expect(saved[0].type).toBe('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
        const bytes = saved[0].content as Uint8Array
        expect([...bytes.subarray(0, 4)]).toEqual([0x50, 0x4B, 0x03, 0x04])
        expect(toasts.success).toHaveBeenCalledWith('Downloaded 1 album.')
    })

    it('an empty inventory downloads nothing and says why', async () => {
        await downloadInventory(controllerWith([]), 'xlsx')
        expect(saved).toHaveLength(0)
        expect(toasts.info).toHaveBeenCalledWith('The inventory is empty: there is nothing to download.')
    })
})
