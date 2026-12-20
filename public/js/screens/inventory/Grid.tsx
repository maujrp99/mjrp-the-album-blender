/**
 * The albums of the computer (F83 wave 6a; the port of InventoryGridRenderer.render): the grid of cards, the list of rows, the line that says the
 * inventory is loading, and the line that says nothing passes the filters. The whole box is made anew at each full draw (its `key`), as the hand-made
 * screen drew it anew: the covers are asked again, a status selector goes back to what the store holds. A card whose value moved is swapped alone.
 * Since F114 the computer shows one section per status (Owned, Wishlist, Not Owned), each folding away; the fold state lives in the screen,
 * above this box, so a new draw keeps it.
 */
import { t } from '../../i18n/t.js'
import { valuesOf } from '../../models/inventoryCard.js'
import { InventoryStatus, statusOf } from '../../models/inventoryStatus.js'
import { Icon } from '../../ui/Icon'
import type { FoldState } from '../../ui/folding'
import { ItemCard, type ItemActions } from './ItemCard'
import { ItemRow } from './ItemRow'
import type { InventoryBridge } from './InventoryBridge'
import type { InventoryItem, InventoryState } from './types'
import { GenreGroups, genreSectionIds } from './GenreGroups'

/** The order of the sections of the computer (F114, REQ-07): what the person has, what they want, what they do not have. */
export const SECTION_ORDER = [InventoryStatus.OWNED, InventoryStatus.WISHLIST, InventoryStatus.NOT_OWNED] as const

const SECTION_TEXT: Record<string, string> = {
    [InventoryStatus.OWNED]: 'inventory.status.owned',
    [InventoryStatus.NOT_OWNED]: 'inventory.status.notOwned',
    [InventoryStatus.WISHLIST]: 'inventory.status.wishlist'
}

/** The statuses that have albums on screen, in the order of the sections: the ids `useFolding` folds. */
export const sectionsOf = (items: InventoryItem[]): string[] => SECTION_ORDER.filter(status => items.some(item => statusOf(item) === status))

/** The sections the computer shows now: none on the phone, none while the inventory is loading. */
export const sectionsOnScreen = (state: InventoryState, phone: boolean): string[] => {
    if (phone || state.isLoading) return []
    // by genre (F111): the sections are the genres, and «Collapse all» folds them
    return state.viewMode === 'genre' ? genreSectionIds(state) : sectionsOf(state.filteredAlbums)
}

function Items({ items, state, bridge, actions }: { items: InventoryItem[]; state: InventoryState; bridge: InventoryBridge; actions: ItemActions }) {
    const known = valuesOf(state)
    return state.viewMode === 'list' ? (
        <div className="albums-list space-y-3 fade-in">
            {items.map(item => <ItemRow key={bridge.cardKey(item.id)} item={item} value={known.values.get(item.id)} money={known.money} actions={actions} />)}
        </div>
    ) : (
        <div className="albums-grid grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 fade-in">
            {items.map(item => <ItemCard key={bridge.cardKey(item.id)} item={item} value={known.values.get(item.id)} money={known.money} actions={actions} />)}
        </div>
    )
}

/** By genre (F111): the cards in one section per genre, folded by the same «Collapse all» as the sections by status. */
function ByGenre({ state, bridge, actions, folding }: { state: InventoryState; bridge: InventoryBridge; actions: ItemActions; folding?: FoldState }) {
    const known = valuesOf(state)
    return (
        <GenreGroups state={state} folding={folding} renderItems={(items) => (
            <div className="albums-grid grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {items.map(item => <ItemCard key={bridge.cardKey(item.id)} item={item} value={known.values.get(item.id)} money={known.money} actions={actions} />)}
            </div>
        )} />
    )
}

export function Grid({ state, bridge, actions, folding }: { state: InventoryState; bridge: InventoryBridge; actions: ItemActions; folding?: FoldState }) {
    const { filteredAlbums, isLoading } = state
    if (isLoading) return <div className="p-8 text-center text-muted">{t('inventory.loading')}</div>
    if (filteredAlbums.length === 0) return <div className="p-12 text-center text-muted border border-dashed border-white/10 rounded-xl">{t('inventory.empty.filtered')}</div>
    if (state.viewMode === 'genre') return <ByGenre state={state} bridge={bridge} actions={actions} folding={folding} />
    if (!folding) return <Items items={filteredAlbums} state={state} bridge={bridge} actions={actions} />
    // F114: one section per status, in the order of the sort inside each; a section folds its albums away and keeps its header
    return (
        <div className="inv-sections">
            {sectionsOf(filteredAlbums).map(status => {
                const items = filteredAlbums.filter(item => statusOf(item) === status)
                const folded = folding.isFolded(status)
                const name = t(SECTION_TEXT[status])
                const label = t(folded ? 'ui.filter.unfold' : 'ui.filter.fold', { name })
                return (
                    <section key={status} className={`inv-section${folded ? ' is-folded' : ''}`} data-status-section={status} aria-label={name}>
                        <div className="inv-section__head">
                            <button type="button" className="series-fold btn-icon text-white/60 hover:text-white transition-colors" data-action="fold-section" data-status={status} aria-expanded={!folded} aria-label={label} title={label} onClick={() => folding.toggle(status)}>
                                <Icon name={folded ? 'ChevronRight' : 'ChevronDown'} className="w-5 h-5" />
                            </button>
                            <h2 className="inv-section__name">{name}</h2>
                            <span className="inv-section__count">{String(items.length)}</span>
                        </div>
                        {folded ? null : <Items items={items} state={state} bridge={bridge} actions={actions} />}
                    </section>
                )
            })}
        </div>
    )
}
