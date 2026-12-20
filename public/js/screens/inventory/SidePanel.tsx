/**
 * The side panel of the computer (F131, «Elevar», chosen by the MJRP on 2026-12-20 10:51): fixed at the left of the covers, it holds what the top
 * of the screen used to stack above them. «Value» (the strip of the totals and the currency, and the notices of the Discogs values, the same
 * elements as before, drawn upright), «Status» (All · Owned · Not Owned · Wishlist, each with its count: the counts of the header, F75/F114),
 * «Download» (the two downloads of F127) and «Genre» (the genres with their counts, one press shows only that genre, a second press all of them;
 * «Sync genres» under them): the downloads before the genres, whose list grows. The covers keep the rest of the width.
 */
import type { ReactNode } from 'react'
import { t } from '../../i18n/t.js'
import { Icon } from '../../ui/Icon'
import { InventoryStatus } from '../../models/inventoryStatus.js'
import { ALL_GENRES, wantedGenres } from '../../models/inventoryGenre.js'
import { downloadInventory } from './inventoryActions'
import { GenreRun, genreName } from './GenreGroups'
import type { InventoryController, InventoryState } from './types'

const STATUS_TEXT: Record<string, string> = {
    all: 'inventory.status.all',
    [InventoryStatus.OWNED]: 'inventory.status.owned',
    [InventoryStatus.NOT_OWNED]: 'inventory.status.notOwned',
    [InventoryStatus.WISHLIST]: 'inventory.status.wishlist'
}
const STATUS_ORDER = ['all', InventoryStatus.OWNED, InventoryStatus.NOT_OWNED, InventoryStatus.WISHLIST]

function Box({ id, title, children }: { id: string; title: string; children: ReactNode }) {
    return (
        <section className="inv-side__box" data-side-box={id} aria-label={title}>
            <h2 className="inv-side__title">{title}</h2>
            {children}
        </section>
    )
}

function Option({ label, count, pressed, attrs, hint, onPress }: { label: string; count: number; pressed: boolean; attrs: Record<string, string>; hint?: string; onPress: () => void }) {
    return (
        <button type="button" className="inv-side__opt" aria-pressed={pressed} title={hint} onClick={onPress} {...attrs}>
            <span>{label}</span><small className="inv-side__count">{String(count)}</small>
        </button>
    )
}

/** «Status»: a press shows only that status; «All», or the status chosen pressed again, shows them all (the controller's toggle, F75). */
function Statuses({ state, controller }: { state: InventoryState; controller: InventoryController }) {
    const stats = state.stats || {}
    const counts: Record<string, number> = {
        [InventoryStatus.OWNED]: stats.ownedCount || 0,
        [InventoryStatus.NOT_OWNED]: stats.notOwnedCount || 0,
        [InventoryStatus.WISHLIST]: stats.wishlistCount || 0
    }
    const total = Object.values(counts).reduce((sum, count) => sum + count, 0)
    const chosen = state.filters?.ownership
    const on = chosen && chosen !== 'all' ? chosen : 'all'
    const press = (status: string) => {
        if (status === 'all') { if (on !== 'all') controller.handleStatusCount(on) } else controller.handleStatusCount(status)
    }
    return (
        <div role="group" aria-label={t('inventory.statusGroup')}>
            {STATUS_ORDER.map(status => (
                <Option key={status} label={t(STATUS_TEXT[status])} count={status === 'all' ? total : counts[status]} pressed={on === status} attrs={{ 'data-status-count': status }} hint={status === 'all' ? undefined : t('inventory.statusHint')} onPress={() => press(status)} />
            ))}
        </div>
    )
}

/** «Genre»: the genres the albums have, the most first; a press shows only that genre and a second one all of them. */
function Genres({ state, controller }: { state: InventoryState; controller: InventoryController }) {
    const choices = state.genres?.choices ?? []
    const chosen = wantedGenres(state.filters.genre) as string[]
    const press = (genre: string) => {
        // a subgenre chosen above the covers belongs to the genre that was chosen: it goes with it (F133 REQ-05)
        if (state.filters.subgenre && state.filters.subgenre !== ALL_GENRES) controller.handleFilterChange('subgenre', ALL_GENRES)
        controller.handleFilterChange('genre', chosen.length === 1 && chosen[0] === genre ? ALL_GENRES : genre)
    }
    return (
        <>
            {choices.length > 0 ? (
                <div role="group" aria-label={t('inventory.genre.label')}>
                    {choices.map(({ genre, count }) => (
                        <Option key={genre} label={genreName(genre)} count={count} pressed={chosen.includes(genre)} attrs={{ 'data-side-genre': genre }} onPress={() => press(genre)} />
                    ))}
                </div>
            ) : null}
            <GenreRun state={state} controller={controller} />
        </>
    )
}

/** «Download»: the whole inventory as a spreadsheet or as CSV (F127); the same files as «More actions». */
function Downloads({ controller }: { controller: InventoryController }) {
    return (
        <div className="inv-side__downloads">
            <button type="button" className="btn btn-secondary inv-side__download" data-side-download="xlsx" onClick={() => { void downloadInventory(controller, 'xlsx') }}><Icon name="Download" className="w-4 h-4" /><span>{t('inventory.side.xlsx')}</span></button>
            <button type="button" className="btn btn-secondary inv-side__download" data-side-download="csv" onClick={() => { void downloadInventory(controller, 'csv') }}><Icon name="FileText" className="w-4 h-4" /><span>{t('inventory.side.csv')}</span></button>
        </div>
    )
}

export function SidePanel({ state, controller, value }: { state: InventoryState; controller: InventoryController; value: ReactNode }) {
    return (
        <aside className="inv-side" aria-label={t('inventory.side.label')}>
            <Box id="value" title={t('inventory.side.value')}>{value}</Box>
            <Box id="status" title={t('inventory.side.status')}><Statuses state={state} controller={controller} /></Box>
            <Box id="download" title={t('inventory.side.download')}><Downloads controller={controller} /></Box>
            {state.genres && state.albums.length > 0 ? <Box id="genre" title={t('inventory.side.genre')}><Genres state={state} controller={controller} /></Box> : null}
        </aside>
    )
}
