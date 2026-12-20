/**
 * The two windows the inventory screen opens (F83 wave 6b): the album window with the value of the item and where to buy it above its tracks, and the
 * window to edit an item. Each is asked for by `import()` when pressed (screens/inventory/inventoryActions.ts), so neither is in the first download
 * of the screen; the album window itself (ui/albumWindow/) is a file of its own that the albums screen asks for too. They live in ui/ because a screen
 * is loaded only at the route (test/architecture/lazyOnlyAtTheRoute.test.js), and a window is loaded when its button is pressed.
 */
import { isPhone } from '../../utils/isPhone.js'
import type { Notify } from '../notify'
import type { ItemLike } from './types'
import { createTicker, ValueAndBuy, type ValueHost } from './ValueSection'
import { GenreSection, type GenreHost } from './GenreSection'

type Item = ItemLike

/** What the screen holds of the window of the album it opened: it says «the value changed» and the window draws the section again. */
export interface InventoryViewHandle {
    redrawValue: () => void
    close: () => void
}

/**
 * The window of the album of an item: what it keeps, the album of now from the album load, and the value section the controller answers for.
 * @param options.loadAlbum - (signal) => Promise<album|null>: the album as the album load has it now
 * @param options.value - the host of the «Estimated value» section: { view, onWrite, onForget, onRead }
 * @param options.genres - the host of the «Genres» section (F111): { view, onRead, onWrite, onForget }; no section without it
 */
export async function openInventoryView(item: Item, options: { loadAlbum: (signal: AbortSignal) => Promise<unknown>; value: ValueHost; genres?: GenreHost }): Promise<InventoryViewHandle> {
    const { openAlbumWindow } = await import('../albumWindow/openAlbumWindow')
    const ticker = createTicker()
    const phone = isPhone()
    const parts = (
        <>
            <ValueAndBuy item={item} host={options.value} phone={phone} ticker={ticker} />
            {options.genres ? <GenreSection host={options.genres} folded={!phone} /> : null}
        </>
    )
    // F133 REQ-06: on the computer the value, the stores and the genres stand in one strip of one line each, so the tracks come near the top
    const above = phone ? parts : <div className="album-strip" data-role="album-strip">{parts}</div>
    const handle = await openAlbumWindow(item, { loadAlbum: options.loadAlbum, above })
    return { redrawValue: ticker.bump, close: handle.close }
}

/** The window to edit an item of the inventory; `onSave(id, updates)` is called when the person saves, and `notify` is the site's notices. */
export async function openInventoryEdit(item: Item, onSave: (id: string, updates: object) => Promise<void> | void, notify: Notify): Promise<void> {
    const [{ EditWindow }, { showWindow }] = await Promise.all([import('./EditWindow'), import('../windowLayer')])
    showWindow(close => <EditWindow item={item} onSave={onSave} notify={notify} close={close} />)
}
