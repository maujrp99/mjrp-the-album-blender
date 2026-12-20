/**
 * The title of the inventory and the counts under it (F83 wave 6a; the port of InventoryView.renderTitleRow and renderStatusCounts): «My Collection»,
 * how many albums the search and the format let through, and «✓ n Owned», «n Not Owned», «♡ n Wishlist»: each count is a button that shows only the
 * albums of its status, and all of them again when it is pressed a second time (F75, REQ-02). On the computer the counts are one segmented
 * control, «All · Owned · Not Owned · Wishlist» (F114, REQ-07); the phone keeps its badges.
 */
import { t, tPlural } from '../../i18n/t.js'
import { Icon } from '../../ui/Icon'
import { InventoryStatus } from '../../models/inventoryStatus.js'
import { statusCountLabel } from '../../i18n/inventoryTexts.js'
import type { InventoryController, InventoryState } from './types'

/** The colour of each count. */
const COUNT_BADGE: Record<string, string> = {
    [InventoryStatus.OWNED]: 'badge badge-success text-xs',
    [InventoryStatus.NOT_OWNED]: 'badge badge-neutral text-xs',
    [InventoryStatus.WISHLIST]: 'badge badge-neutral text-xs'
}

/** The words of each status in the segmented control of the computer (F114). */
const SEGMENT_TEXT: Record<string, string> = {
    all: 'inventory.status.all',
    [InventoryStatus.OWNED]: 'inventory.status.owned',
    [InventoryStatus.NOT_OWNED]: 'inventory.status.notOwned',
    [InventoryStatus.WISHLIST]: 'inventory.status.wishlist'
}

/**
 * The computer's statuses as one segmented control (Mauctus `seg`; F114, REQ-07): All · Owned · Not Owned · Wishlist, each with its count.
 * A press on a status shows only its albums; «All», or the status chosen pressed again, shows them all (the controller's toggle, F75).
 */
function StatusSegments({ chosen, counts, controller }: { chosen: string | undefined; counts: Record<string, number | undefined>; controller: InventoryController }) {
    const on = chosen && chosen !== 'all' ? chosen : 'all'
    const total = Object.values(counts).reduce<number>((sum, count) => sum + (count || 0), 0)
    const press = (status: string) => {
        if (status === 'all') { if (on !== 'all') controller.handleStatusCount(on) } else controller.handleStatusCount(status)
    }
    const order = ['all', InventoryStatus.OWNED, InventoryStatus.NOT_OWNED, InventoryStatus.WISHLIST]
    return (
        <div className="seg-control inventory-status-seg" role="group" aria-label={t('inventory.statusGroup')}>
            {order.map(status => (
                <button key={status} type="button" data-status-count={status} aria-pressed={on === status} title={status === 'all' ? undefined : t('inventory.statusHint')} onClick={() => press(status)}>
                    <span>{t(SEGMENT_TEXT[status])}</span>
                    <span className="seg-control__count">{String(status === 'all' ? total : counts[status] || 0)}</span>
                </button>
            ))}
        </div>
    )
}

/** The computer's title row (F114): the title, the count and the segmented statuses; without the statuses since F131 (they live in the side panel). */
function SegmentedHeader({ state, controller, counts, chosen, statuses }: { state: InventoryState; controller: InventoryController; counts: Record<string, number | undefined>; chosen: string | undefined; statuses: boolean }) {
    const stats = state.stats || {}
    return (
        <div className="header-title-row mb-6 flex flex-col md:flex-row items-start md:items-center gap-4 justify-between">
            <h1 className="text-2xl md:text-4xl font-bold mb-0 flex items-center gap-3"><Icon name="Archive" className="w-8 h-8 text-accent-primary" />{` ${t('inventory.title')}`}</h1>
            <div className="stats-row flex flex-wrap items-center gap-4 text-sm md:text-lg w-full md:w-auto">
                <span className="text-accent-primary font-semibold">{tPlural('inventory.count', stats.totalCount || 0, { count: stats.totalCount || 0 })}</span>
                {/* F131: on the computer the statuses live in the side panel */}
                {statuses ? <StatusSegments chosen={chosen} counts={counts} controller={controller} /> : null}
            </div>
        </div>
    )
}

export function Header({ state, controller, segmented = false, statuses = true }: { state: InventoryState; controller: InventoryController; segmented?: boolean; statuses?: boolean }) {
    const stats = state.stats || {}
    const chosen = state.filters?.ownership
    const counts: Record<string, number | undefined> = {
        [InventoryStatus.OWNED]: stats.ownedCount,
        [InventoryStatus.NOT_OWNED]: stats.notOwnedCount,
        [InventoryStatus.WISHLIST]: stats.wishlistCount
    }
    if (segmented) return <SegmentedHeader state={state} controller={controller} counts={counts} chosen={chosen} statuses={statuses} />
    return (
        <div className="header-title-row mb-6 flex flex-col md:flex-row items-start md:items-center gap-4 justify-between">
            <h1 className="text-2xl md:text-4xl font-bold mb-0 flex items-center gap-3"><Icon name="Archive" className="w-8 h-8 text-accent-primary" />{` ${t('inventory.title')}`}</h1>
            <div className="stats-row flex flex-wrap items-center gap-4 text-sm md:text-lg w-full md:w-auto">
                <span className="text-accent-primary font-semibold">{tPlural('inventory.count', stats.totalCount || 0, { count: stats.totalCount || 0 })}</span>
                <div className="flex flex-wrap gap-2" role="group" aria-label={t('inventory.statusGroup')}>
                    {Object.keys(counts).map(status => {
                        const pressed = chosen === status
                        return (
                            <button
                                key={status}
                                type="button"
                                className={COUNT_BADGE[status]}
                                data-status-count={status}
                                title={t('inventory.statusHint')}
                                aria-pressed={pressed}
                                style={pressed ? { cursor: 'pointer', outline: '2px solid #f97316', outlineOffset: '1px' } : { cursor: 'pointer' }}
                                onClick={() => controller.handleStatusCount(status)}
                            >{statusCountLabel(status, counts[status] || 0)}</button>
                        )
                    })}
                </div>
            </div>
        </div>
    )
}
