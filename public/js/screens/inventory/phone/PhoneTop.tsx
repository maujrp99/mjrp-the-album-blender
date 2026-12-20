/**
 * The top of the inventory on the phone, «Transformar» (F128, S-97; prototype https://claude.ai/artifact/4JW4fBUFGjQSDPVQFhLxcd, chosen by the
 * MJRP on 2026-12-20 08:50): the collection is the screen. Above the wall only one line, the title with how many albums and what the owned
 * ones are worth, and a mark of attention when something waits; under the bar, the three views: «Covers» (the wall), «Genres» (the wall in
 * one section per genre) and «Value» (the totals, the currency, the notices of the values and the downloads, where the wall was).
 *
 * The texts that inform carry the info icon; the ones that ask for attention carry the warning icon (MJRP's rule for the whole site, 2026-12-20).
 */
import { t, tPlural } from '../../../i18n/t.js'
import { Icon } from '../../../ui/Icon'
import { ViewMode, viewForPhone } from '../../../models/inventoryViewMode.js'
import { totalText } from '../../../models/inventoryCard.js'
import type { ReactNode } from 'react'
import { CollectionActions, ACTION_IDS } from '../CollectionActions'
import { PhoneTotals } from '../Totals'
import type { InventoryController, InventoryState } from '../types'
import { ValuesDetails } from './Sheets'

/** The third view lives only on the phone and only for this visit: it is not one of the kept views (grid, list, genre). */
export const VALUE_VIEW = 'value'

/** How many albums wait for a value: the mark of attention of the top. */
const waitingValues = (state: InventoryState): number => (state.value?.source === 'on' ? state.value.waiting || 0 : 0)

/** «Minha coleção · 309 · R$ 8.038,55» and, when values wait, «⚠ 50 sem valor», which opens the view «Value». */
export function PhoneHero({ state, onValue }: { state: InventoryState; onValue: () => void }) {
    const total = state.stats?.totalCount || 0
    const owned = state.value?.totals?.owned
    const waiting = waitingValues(state)
    return (
        <div className="inv-hero" data-role="inventory-hero">
            <h1 className="inv-hero__title">{t('inventory.title')}</h1>
            <span className="inv-hero__sum" data-role="hero-sum">
                {tPlural('inventory.count', total, { count: total })}
                {owned && owned.valued > 0 ? <>{' · '}<span data-role="hero-owned">{totalText(owned, state.value.money)}</span></> : null}
            </span>
            {waiting > 0 ? (
                <button type="button" className="inv-hero__attention" data-phone-action="hero-attention" onClick={onValue}>
                    <Icon name="AlertTriangle" className="inv-hero__attention-icon" />{tPlural('inventory.wall.waiting', waiting, { count: waiting })}
                </button>
            ) : null}
        </div>
    )
}

/** «Covers · Genres · Value»: the views of the phone. A person who chose the list in «Filters» sees none of the first two pressed. */
export function PhoneViews({ state, controller, value, onValue }: { state: InventoryState; controller: InventoryController; value: boolean; onValue: (on: boolean) => void }) {
    const view = viewForPhone(state)
    const choose = (mode: string) => () => {
        onValue(false)
        if (view !== mode) controller.handleViewModeChange(mode)
    }
    const views: Array<[string, string, boolean, () => void]> = [
        [ViewMode.GRID, 'inventory.wall.covers', !value && view === ViewMode.GRID, choose(ViewMode.GRID)],
        [ViewMode.GENRE, 'inventory.wall.genres', !value && view === ViewMode.GENRE, choose(ViewMode.GENRE)],
        [VALUE_VIEW, 'inventory.wall.value', value, () => onValue(true)]
    ]
    return (
        <div className="inv-views" role="group" aria-label={t('inventory.wall.views')}>
            {views.map(([mode, key, pressed, press]) => (
                <button key={mode} type="button" className="inv-views__option" data-wall-view={mode} aria-pressed={pressed} onClick={press}>{t(key)}</button>
            ))}
        </div>
    )
}

/** The view «Value»: the totals with the currency, the notices of the values, what the values are, and the two downloads. */
export function PhoneValuePanel({ state, controller, onAbout, valuesKey, notices }: { state: InventoryState; controller: InventoryController; onAbout: () => void; valuesKey: string; notices: ReactNode }) {
    return (
        <section className="inv-value-panel" data-role="value-panel" aria-label={t('inventory.wall.value')}>
            <PhoneTotals key={valuesKey} known={state.value} controller={controller} onAbout={onAbout} />
            {/* the notices of the values come from their feature, drawn by the screen (F93: one gate names it) */}
            <div id="inventoryNotices">{notices}</div>
            <ValuesDetails known={state.value} />
            <div className="inv-value-panel__downloads">
                <p className="inv-sheet__heading">{t('inventory.wall.download')}</p>
                <CollectionActions state={state} controller={controller} extraClass="inv-collection-action" only={ACTION_IDS.xlsx} />
                <CollectionActions state={state} controller={controller} extraClass="inv-collection-action" only={ACTION_IDS.csv} />
                <p className="inv-sheet__note inv-note inv-note--info"><Icon name="Info" className="inv-note__icon" />{t('inventory.action.xlsx.about')}</p>
            </div>
        </section>
    )
}
