/**
 * What the inventory screen asks of the windows and dialogs outside it (F83 waves 6a and 6b): the question before removing an item, the two questions
 * of the actions of the collection, and the two windows (the album window with its value section, and the window to edit an item: ./inventoryWindows).
 * Each window is asked for by `import()` when pressed, as the hand-made screen did: none is in the first download of the screen.
 */
import { t, tPlural } from '../../i18n/t.js'
import { dialogService, type ConfirmOptions } from '../../ui/dialogs/dialogs'
import toast from '../../stores/toasts.js'
import type { InventoryBridge } from './InventoryBridge'
import type { InventoryController, InventoryItem } from './types'

const find = (controller: InventoryController, albumId: string): InventoryItem | null => controller.state.albums.find(item => item.id === albumId) ?? null

const confirmWith = { confirm: (options: object) => dialogService.confirm(options as ConfirmOptions) }

export async function addSeriesAlbums(controller: InventoryController): Promise<void> {
    await controller.handleAddSeriesAlbums(confirmWith)
}

export async function updateRatings(controller: InventoryController): Promise<void> {
    await controller.handleUpdateRatings(confirmWith)
}

export async function removeItem(controller: InventoryController, albumId: string): Promise<void> {
    const album = find(controller, albumId)
    if (!album) return
    const confirmed = await dialogService.confirm({
        title: t('inventory.remove.title'),
        message: t('inventory.remove.message', { title: album.title ?? '' }),
        confirmText: t('inventory.remove.confirm'),
        variant: 'danger'
    })
    if (confirmed) await controller.handleDelete(albumId)
}

export async function editItem(controller: InventoryController, albumId: string): Promise<void> {
    const album = find(controller, albumId)
    if (!album) return
    const { openInventoryEdit } = await import('../../ui/inventoryItem/inventoryWindows')
    await openInventoryEdit(album, async (id: string, updates: object) => { await controller.handleUpdateAlbum(id, updates) }, toast)
}

/** The window of the album: what the item keeps, the album of now from the album load, and the value section the controller answers for. */
export async function viewItem(controller: InventoryController, bridge: InventoryBridge, albumId: string): Promise<void> {
    const album = find(controller, albumId)
    if (!album) return
    const { openInventoryView } = await import('../../ui/inventoryItem/inventoryWindows')
    bridge.openWindow = await openInventoryView(album, {
        loadAlbum: (signal: AbortSignal) => controller.albumOfItem(album, signal),
        value: {
            view: () => controller.valueViewOf(albumId),
            onWrite: (text: string) => controller.handleWriteValue(albumId, text),
            onForget: () => controller.handleForgetValue(albumId),
            onRead: () => controller.handleReadValue(albumId)
        },
        genres: {
            view: () => controller.genresViewOf(albumId),
            onRead: () => controller.handleReadGenresOne(albumId),
            onWrite: (text: string) => controller.handleWriteGenres(albumId, text),
            onForget: () => controller.handleForgetGenres(albumId)
        }
    })
}

/** The words a code of the table is said with (F127): the statuses, the formats, where a genre or a value came from. */
function exportWords(kind: string, code: string): string {
    const keys: Record<string, Record<string, string>> = {
        status: { owned: 'inventory.status.owned', 'not-owned': 'inventory.status.notOwned', wishlist: 'inventory.status.wishlist' },
        format: { cd: 'inventory.format.cd', vinyl: 'inventory.format.vinyl', digital: 'inventory.format.digital' },
        genreSource: { first: 'inventory.export.source.first', second: 'inventory.export.source.second', you: 'inventory.export.source.you', wikipedia: 'inventory.export.source.wikipedia' },
        valueOrigin: { yours: 'inventory.export.origin.yours', suggestion: 'inventory.export.origin.suggestion', lowest_for_sale: 'inventory.export.origin.lowestForSale' }
    }
    const key = keys[kind]?.[code]
    return key ? t(key) : code
}

/**
 * «Download spreadsheet» and «Download CSV» (F127, S-95): every album of the inventory, the filters aside, in a file made on the page. The table
 * and the spreadsheet writer are asked for by `import()` when pressed: none is in the first download of the screen.
 */
export async function downloadInventory(controller: InventoryController, format: 'xlsx' | 'csv'): Promise<void> {
    const items = controller.state.albums
    if (items.length === 0) { toast.info(t('inventory.export.empty')); return }
    try {
        const [{ exportTable, toCsv, exportFileName, EXPORT_COLUMNS }, { downloadFile }] = await Promise.all([import('../../models/inventoryExport.js'), import('../../utils/downloadFile.js')])
        const known = controller.state.value
        const table = exportTable(items, {
            valueOf: (item: object) => known?.values?.get((item as InventoryItem).id) ?? null,
            money: known?.money ?? null,
            words: exportWords
        })
        const titles = (EXPORT_COLUMNS as readonly string[]).map(code => t(`inventory.export.column.${code}`))
        const name = exportFileName(t('inventory.export.file'), format)
        if (format === 'csv') {
            downloadFile(name, toCsv(titles, table.rows), 'text/csv;charset=utf-8')
        } else {
            const { xlsxFile, XLSX_TYPE } = await import('../../utils/xlsxFile.js')
            downloadFile(name, xlsxFile(t('inventory.export.sheet'), titles, table.rows), XLSX_TYPE)
        }
        toast.success(tPlural('inventory.export.done', items.length, { count: items.length }))
    } catch (error) {
        console.error('[inventory] the download failed', error)
        toast.error(t('inventory.export.failed'))
    }
}
