/**
 * «Build a series» from the inventory (F110): the person turns on picking, taps the albums the series will have (one is enough), in the order they
 * want them, and takes them to the Start screen, where the series is named and created with the dock that already does it (screens/start).
 *
 * While picking is on, a tap on a card, a row or a cover picks the album or lets it go, instead of opening its window; each picked album shows its
 * place in the series (1, 2, 3…). A bar at the bottom says how many are picked and has «Cancel» and «Build series». The search, the filters and the
 * order still work while picking: what was picked stays picked when it is filtered out of view.
 *
 * The state is the screen's (React), not the controller's: picking redraws only the cards, never the whole inventory.
 */
import { createContext, useCallback, useContext, useMemo, useState, type CSSProperties, type MouseEvent } from 'react'
import { t, tPlural } from '../../i18n/t.js'
import { Icon } from '../../ui/Icon'
import { seriesAlbumsOfPick, togglePick } from '../../models/inventorySeries.js'
import { handSeriesAlbums } from '../../stores/seriesHandoff.js'
import { navigate } from '../../react-bridge/navigation'
import type { InventoryItem } from './types'

export interface SeriesPick {
    on: boolean
    ids: string[]
    start: () => void
    cancel: () => void
    toggle: (id: string) => void
    /** The place of an album in the series (1, 2…), or 0 when it is not picked. */
    placeOf: (id: string) => number
    /** Takes the picked albums to the Start screen. */
    build: (items: InventoryItem[]) => void
}

/** The route of the Start screen, where the series is named and created. */
export const START_ROUTE = '/start'

export function useSeriesPick(go: (path: string) => void = navigate): SeriesPick {
    const [on, setOn] = useState(false)
    const [ids, setIds] = useState<string[]>([])
    const start = useCallback(() => { setOn(true); setIds([]) }, [])
    const cancel = useCallback(() => { setOn(false); setIds([]) }, [])
    const toggle = useCallback((id: string) => { setIds(before => togglePick(before, id) as string[]) }, [])
    const placeOf = useCallback((id: string) => ids.indexOf(String(id)) + 1, [ids])
    const build = useCallback((items: InventoryItem[]) => {
        const albums = seriesAlbumsOfPick(ids, items)
        if (!albums.length) return
        handSeriesAlbums(albums)
        setOn(false)
        setIds([])
        go(START_ROUTE)
    }, [ids, go])
    return useMemo(() => ({ on, ids, start, cancel, toggle, placeOf, build }), [on, ids, start, cancel, toggle, placeOf, build])
}

const OFF: Pick<SeriesPick, 'on' | 'placeOf'> = { on: false, placeOf: () => 0 }

/** What a card, a row or a cover asks while it draws: is picking on, and its place. */
export const PickContext = createContext<Pick<SeriesPick, 'on' | 'placeOf'>>(OFF)

export const usePickPlace = (id: string): { on: boolean; place: number } => {
    const pick = useContext(PickContext)
    return { on: pick.on, place: pick.on ? pick.placeOf(id) : 0 }
}

/**
 * The button that turns picking on: on the computer's row of filters it turns it off too; in the phone's sheet of actions it only turns it on, and
 * it does so as the press begins its way down (capture), because the sheet closes on that same press and, without motion, is gone before the
 * press reaches the button.
 */
export function PickStart({ pick, extraClass, inSheet = false }: { pick: SeriesPick; extraClass?: string; inSheet?: boolean }) {
    const press = inSheet ? { onClickCapture: pick.start } : { onClick: () => { if (pick.on) pick.cancel(); else pick.start() } }
    return (
        <button type="button" id="buildSeriesBtn" className={`btn btn-secondary flex items-center gap-2 whitespace-nowrap${extraClass ? ` ${extraClass}` : ''}`} title={t('inventory.pick.startTitle')} aria-pressed={pick.on} {...press}>
            <Icon name="ListMusic" className="w-4 h-4" /><span data-role="label">{t('inventory.pick.start')}</span>
        </button>
    )
}

/** The mark of a picked album: its place in the series. Nothing while it is not picked. */
export function PickMark({ place, className }: { place: number; className: string }) {
    if (!place) return null
    return <span className={className} data-role="pick-place" aria-hidden="true">{place}</span>
}

/** The round button on a card or a row of the computer, while picking: empty, or the place of the album in the series. */
export function PickToggle({ item, place, at, onToggle }: { item: InventoryItem; place: number; at: string; onToggle: (event: MouseEvent) => void }) {
    return (
        <button type="button" className={`absolute ${at} z-20 w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold border-2 border-white/70`} style={{ background: place ? '#f97316' : 'rgba(0,0,0,.55)', color: '#fff' }} data-pick-toggle={item.id} aria-pressed={place > 0} aria-label={t('inventory.pick.toggle', { title: item.title || '', artist: item.artist || '' })} onClick={onToggle}>
            <PickMark place={place} className="" />
        </button>
    )
}

/** The ring of a picked album on the computer. */
export const pickedRing = (place: number): CSSProperties | undefined => (place ? { outline: '2px solid #f97316', outlineOffset: '-2px' } : undefined)

/** The bar of picking, at the bottom of the screen: how many, «Cancel», «Build series». */
export function PickBar({ pick, items, phone }: { pick: SeriesPick; items: InventoryItem[]; phone: boolean }) {
    if (!pick.on) return null
    const n = pick.ids.length
    const note = n ? tPlural('inventory.pick.count', n, { count: n }) : t('inventory.pick.empty')
    const cancel = <button type="button" className="btn btn-secondary" data-pick-action="cancel" onClick={pick.cancel}>{t('inventory.pick.cancel')}</button>
    const build = <button type="button" className="btn btn-primary" data-pick-action="build" disabled={n === 0} onClick={() => pick.build(items)}>{t('inventory.pick.build')}</button>
    if (phone) {
        return (
            <div id="inventoryPickBar" className="phone-action-bar inv-pick-bar md:hidden" role="region" aria-label={t('inventory.pick.region')}>
                <span className="phone-action-bar__note" role="status" aria-live="polite">{note}</span>
                {cancel}
                {build}
            </div>
        )
    }
    return (
        <div id="inventoryPickBar" className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 glass-panel px-5 py-3 flex items-center gap-4 rounded-2xl shadow-2xl" style={{ background: 'rgba(15,15,20,.95)' }} role="region" aria-label={t('inventory.pick.region')}>
            <span className="text-sm text-white whitespace-nowrap" role="status" aria-live="polite">{note}</span>
            {cancel}
            {build}
        </div>
    )
}
