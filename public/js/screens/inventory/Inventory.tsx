/**
 * The inventory screen (/inventory) in React (F83 wave 6a; the old InventoryView and the pieces under it). One screen, drawn for the computer or for
 * the phone (the phone has its own top, its own bar and its own rows, F76 TASK-07, F89).
 *
 * The state, the filters, the order, the stats and the values are the controller's (controllers/InventoryController.js, one for each visit, kept in
 * JavaScript); it tells this screen «draw again» through the bridge (InventoryBridge) and the screen reads the controller at the moment it draws: the
 * lists are made anew each time, never kept (the controller changes them in place). Like the hand-made screen, the albums are drawn anew at each
 * full notice (the box has a new `key`: the focus on a card goes back to the page, the covers are asked again), a card whose value moved is swapped
 * alone, and the search field is the one thing that is kept.
 */
import { useEffect, useSyncExternalStore } from 'react'
import { showDiscogsNotice } from '../../stores/discogsNotice.js'
import { SourceState } from '../../models/inventoryValue.js'
import { navigate } from '../../react-bridge/navigation'
import { useFocusLikeAfterAnewDraw } from '../../react-bridge/useFocusLikeAfterAnewDraw'
import { useLocale } from '../../react-bridge/useLocale'
import { usePhone } from '../../react-bridge/usePhone'
import { Breadcrumb, inventoryTrail } from '../../ui/Breadcrumb'
import { Filters } from './Filters'
import { Grid, sectionsOnScreen } from './Grid'
import { useFolding } from '../../ui/folding'
import { Header } from './Header'
import { useFeaturePieces } from '../../react-bridge/useFeaturePieces'
import type { DiscogsPieces } from '../../features/discogs/pieces'
import { Totals } from './Totals'
import { editItem, removeItem, viewItem } from './inventoryActions'
import type { InventoryBridge } from './InventoryBridge'
import type { ItemActions } from './ItemCard'
import { PhoneBar } from './phone/PhoneBar'
import { GenreCards, SubgenreCards, PhoneHero, PhoneValuePanel, PhoneViews } from './phone/PhoneTop'
import { ViewMode, viewForPhone } from '../../models/inventoryViewMode.js'
import { PhoneList } from './phone/PhoneList'
import type { PhoneActions } from './phone/PhoneRow'
import { usePhoneSheets } from './phone/Sheets'
import type { InventoryController, InventoryState } from './types'
import { PickBar, PickContext, useSeriesPick } from './SeriesPick'
import { GenreRun } from './GenreGroups'
import { SidePanel } from './SidePanel'
import { NO_GENRE, wantedGenres } from '../../models/inventoryGenre.js'

interface Props {
    controller: InventoryController
    bridge: InventoryBridge
}

export function Inventory({ controller, bridge }: Props) {
    useSyncExternalStore(bridge.subscribe, bridge.getVersion)
    // the hand-made screen drew everything anew when the controller said `render`, and let the focus go (the search field kept it); a sheet that closes
    // and gives the focus back to its opener, or a value that moves in place, is not a full draw
    useFocusLikeAfterAnewDraw({ keep: (held) => held.id === 'inventorySearch', letGo: (held) => held.matches('#formatFilter, #inventorySort'), after: bridge.drawn })
    useLocale()
    const phone = usePhone()
    // «Build a series» (F110): while picking is on, a tap on an album picks it instead of opening its window
    const pick = useSeriesPick()
    const sheets = usePhoneSheets(controller, bridge, pick)
    const state = controller.state
    const sourceOn = state.value?.source === SourceState.ON
    // the pieces of the feature «Discogs values» (F93): none while it is not on, and then its places draw nothing
    const discogs = useFeaturePieces<DiscogsPieces>('discogsValues')
    // F114: the computer's sections (one per status) fold one by one or all at once from the bar; kept here, above the box drawn anew
    const folding = useFolding(sectionsOnScreen(state, phone))

    // the app says it uses the Discogs API while the Discogs values are on (the footer of the shell reads this small store); never while drawing
    useEffect(() => { showDiscogsNotice(sourceOn) }, [sourceOn])

    const items: ItemActions = {
        onView: (id) => { if (pick.on) pick.toggle(id); else void viewItem(controller, bridge, id) },
        onEdit: (id) => { void editItem(controller, id) },
        onDelete: (id) => { void removeItem(controller, id) },
        onStatus: (id, status) => { void controller.handleStatusChange(id, status) }
    }
    const rows: PhoneActions = { onView: items.onView, onStatus: sheets.openStatus, onMore: sheets.openItem }

    // the sheets of the phone are drawn from here whatever the layout: the layer stays in one place of the tree, so a sheet open when the screen stops being a phone
    // is closed by the motor, not remounted (a layer that moved from one box to the other would be drawn again: its slide in would run once more before the slide out)
    const layer = sheets.layer
    if (phone) {
        return (
            <>
            <PickContext.Provider value={pick}>
            <PhoneInventory state={state} controller={controller} bridge={bridge} sheets={sheets} discogs={discogs} rows={rows} pick={pick.on} sourceOn={sourceOn} />
            <PickBar pick={pick} items={state.albums} phone />
            </PickContext.Provider>
            {layer}
            </>
        )
    }
    return (
        <>
        <PickContext.Provider value={pick}>
        <div className={`inventory-view inv-desk container pb-20${pick.on ? ' is-picking' : ''}`}>
            {/* F131 («Elevar»): the title in one line; the value, the status, the genre and the downloads in the side panel; the covers keep the rest */}
            <header className="view-header mb-8 fade-in">
                <Breadcrumb crumbs={inventoryTrail()} onNavigate={navigate} />
                <Header state={state} controller={controller} segmented statuses={false} />
            </header>
            <div className="inv-split">
                <SidePanel state={state} controller={controller} value={(
                    <>
                    <Totals key={bridge.valuesKey()} known={state.value} controller={controller} />
                    <div id="inventoryNotices">{discogs ? <discogs.Notices key={bridge.valuesKey()} known={state.value} controller={controller} /> : null}</div>
                    </>
                )} />
                <div className="inv-main">
                    <Filters state={state} controller={controller} pick={pick} folding={folding} />
                    {/* F133 REQ-05 (MJRP, 2026-12-20): a genre chosen in the panel shows its subgenres above the covers, as on the phone, to filter further */}
                    {oneGenre(state) ? <SubgenreCards state={state} controller={controller} genre={oneGenre(state)!} /> : null}
                    <div id="inventory-grid-container" key={bridge.gridKey()}><Grid state={state} bridge={bridge} actions={items} folding={folding} /></div>
                </div>
            </div>
        </div>
        <PickBar pick={pick} items={state.albums} phone={false} />
        </PickContext.Provider>
        {layer}
        </>
    )
}

/** The one genre chosen, if one is: its subgenres come above the computer's covers. */
const oneGenre = (state: InventoryState): string | null => {
    const wanted = wantedGenres(state.filters.genre) as string[]
    return wanted.length === 1 && wanted[0] !== NO_GENRE ? wanted[0] : null
}

/** The line of «Read genres» on the phone: under the list as always; on the genres only while albums wait for one or a run goes on; never on the wall. */
const genreRunShown = (state: InventoryState, view: string): boolean =>
    view === ViewMode.LIST || ((view === ViewMode.GENRE || view === ViewMode.SUBGENRE) && Boolean(state.genres?.waiting || state.genres?.run.busy))

/** The phone's screen (F128, «Transformar», corrected to the prototype on 2026-12-20). */
function PhoneInventory({ state, controller, bridge, sheets, discogs, rows, pick, sourceOn }: {
    state: InventoryState; controller: InventoryController; bridge: InventoryBridge; sheets: ReturnType<typeof usePhoneSheets>
    discogs: DiscogsPieces | null; rows: PhoneActions; pick: boolean; sourceOn: boolean
}) {
    const phoneView = viewForPhone(state)
    const compact = phoneView !== ViewMode.LIST
    // F128: «Value» opens a sheet over the wall; it draws from the controller's state whenever the screen draws again
    const openValue = () => sheets.openPanel(() => (
        <PhoneValuePanel state={controller.state} controller={controller} onAbout={sheets.openValues} valuesKey={bridge.valuesKey()}
            notices={discogs ? <discogs.PhoneNotices key={bridge.valuesKey()} known={controller.state.value} controller={controller} /> : null} />
    ))
    return (
        <div className={`inventory-view inventory-view--phone inventory-view--wall${pick ? ' is-picking' : ''}`}>
            {/* F128 («Transformar», corrected to the prototype): «Acervo · 309 · value» with «⋯»; one row of views and «Filters»; «Value» is a sheet */}
            <header className="view-header inv-phone-header">
                <PhoneHero state={state} onActions={compact ? sheets.openActions : undefined} />
            </header>
            <PhoneBar state={state} controller={controller} compact={compact} actions={{ onJump: sheets.openJump, onFilters: sheets.openFilters, onActions: sheets.openActions }}
                views={<PhoneViews state={state} controller={controller} onValue={openValue} />} />
            {phoneView === ViewMode.GENRE ? <GenreCards state={state} controller={controller} /> : null}
            {phoneView === ViewMode.SUBGENRE ? <SubgenreCards state={state} controller={controller} /> : null}
            {genreRunShown(state, phoneView) ? <GenreRun state={state} controller={controller} /> : null}
            <div id="inventory-grid-container" key={bridge.gridKey()}><PhoneList state={state} bridge={bridge} controller={controller} actions={rows} /></div>
            {/* keyed with the box of the list (its own prefix: siblings never share a key): the hand-made screen rebuilt the notice on every draw; a notice that stays mounted under a box that is remounted is the anchor of Chromium's scroll anchoring, and «Show 50 more» throws the page to the end of the new chunk */}
            {sourceOn && discogs ? <discogs.ScreenNotice key={`notice.${bridge.gridKey()}`} /> : null}
        </div>
    )
}
