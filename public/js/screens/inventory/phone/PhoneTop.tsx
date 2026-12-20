/**
 * The top of the inventory on the phone, «Transformar» (F128, S-97; prototype https://claude.ai/artifact/4JW4fBUFGjQSDPVQFhLxcd, chosen by the
 * MJRP on 2026-12-20 08:50): the collection is the screen. Above the wall one line, «Acervo» with how many albums, what the owned ones
 * are worth and «⋯»; under it the three views and «Filters»: «Covers» (the wall), «Genres» (a row of genre cards that slides sideways and
 * filters the wall under it) and «Value» (a sheet with the totals, the currency, the notices of the values and the downloads). Corrected to the
 * prototype on 2026-12-20 10:52 (MJRP: «o transformar para o iphone nao está como no prototipo»).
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
import { coverOf, MoreIcon } from './PhoneRow'
import { genreName } from '../GenreGroups'
import { ALL_GENRES, NO_GENRE, genreOfItem, subgenreKeyOf, wantedGenres } from '../../../models/inventoryGenre.js'
import type { InventoryItem } from '../types'

/** How many albums wait for a value: the dot of attention on «⋯». */
const waitingValues = (state: InventoryState): number => (state.value?.source === 'on' ? state.value.waiting || 0 : 0)

/**
 * «Acervo · 309 · R$ 8.038,55» and, on the wall and the genres, «⋯» beside it (the actions of the collection, with a dot while values wait, as the
 * prototype). The list keeps its own bar with «⋯», so the top has none then.
 */
export function PhoneHero({ state, onActions }: { state: InventoryState; onActions?: () => void }) {
    const total = state.stats?.totalCount || 0
    const owned = state.value?.totals?.owned
    const waiting = waitingValues(state)
    return (
        <div className="inv-hero" data-role="inventory-hero">
            <h1 className="inv-hero__title">{t('inventory.wall.title')}</h1>
            <span className="inv-hero__sum" data-role="hero-sum">
                {String(total)}
                {owned && owned.valued > 0 ? <>{' · '}<span data-role="hero-owned">{totalText(owned, state.value.money)}</span></> : null}
            </span>
            {onActions ? (
                <button type="button" className="inv-hero__more" data-phone-action="actions" aria-label={waiting > 0 ? t('inventory.wall.actionsWaiting', { count: waiting }) : t('inventory.phone.collectionActions')} onClick={onActions}>
                    <MoreIcon />{waiting > 0 ? <span className="inv-hero__dot" data-role="hero-dot" aria-hidden="true" /> : null}
                </button>
            ) : null}
        </div>
    )
}

/**
 * «Covers · Genres · Value»: the views of the phone. «Value» opens the sheet of the value and the wall stays; leaving «Genres» lets go of the
 * genre chosen on its cards. A person who chose the list in «Filters» sees none of the first two pressed.
 */
/** Leaving «Genres» or «Subgenres» shows every album again: the card chosen there filtered the wall. */
export function clearCardFilters(state: InventoryState, controller: InventoryController): void {
    if (wantedGenres(state.filters.genre).length > 0) controller.handleFilterChange('genre', ALL_GENRES)
    if (state.filters.subgenre && state.filters.subgenre !== ALL_GENRES) controller.handleFilterChange('subgenre', ALL_GENRES)
}

export function PhoneViews({ state, controller, onValue }: { state: InventoryState; controller: InventoryController; onValue: () => void }) {
    const view = viewForPhone(state)
    const choose = (mode: string) => () => {
        if (view === mode) return
        clearCardFilters(state, controller)
        controller.handleViewModeChange(mode)
    }
    // MJRP, 2026-12-20: «Capas» is «Álbuns», and «Subgêneros» comes after «Gêneros»
    const views: Array<[string, string, boolean, () => void]> = [
        [ViewMode.GRID, 'inventory.wall.covers', view === ViewMode.GRID, choose(ViewMode.GRID)],
        [ViewMode.GENRE, 'inventory.wall.genres', view === ViewMode.GENRE, choose(ViewMode.GENRE)],
        [ViewMode.SUBGENRE, 'inventory.wall.subgenres', view === ViewMode.SUBGENRE, choose(ViewMode.SUBGENRE)],
        [VALUE_VIEW, 'inventory.wall.value', false, onValue]
    ]
    return (
        <div className="inv-views" role="group" aria-label={t('inventory.wall.views')}>
            {views.map(([mode, key, pressed, press]) => (
                <button key={mode} type="button" className="inv-views__option" data-wall-view={mode} aria-pressed={mode === VALUE_VIEW ? undefined : pressed} aria-haspopup={mode === VALUE_VIEW ? 'dialog' : undefined} onClick={press}>{t(key)}</button>
            ))}
        </div>
    )
}

/** «Value» is not a kept view: it opens the sheet of the value over the wall. */
export const VALUE_VIEW = 'value'

/** The first four covers of a genre, for the mosaic of its card (fewer albums leave squares empty). */
const mosaicOf = (items: InventoryItem[], genre: string): InventoryItem[] =>
    items.filter(item => (genre === NO_GENRE ? genreOfItem(item) === null : genreOfItem(item)?.genre.toLowerCase() === genre.toLowerCase())).slice(0, 4)

/** One card of the row: a mosaic of four covers, the name and how many albums; pressed while its filter is on. */
function MosaicCard({ id, attr, name, count, covers, on, onPress }: { id: string; attr: string; name: string; count: number; covers: InventoryItem[]; on: boolean; onPress: () => void }) {
    return (
        <button type="button" className="inv-genre-card" {...{ [attr]: id }} aria-pressed={on} onClick={onPress}>
            <span className="inv-genre-card__mosaic" aria-hidden="true">
                {[0, 1, 2, 3].map(index => (covers[index] ? <span key={index} className="inv-genre-card__cell">{coverOf(covers[index], 'inv-genre-card__cover')}</span> : <span key={index} className="inv-genre-card__cell" />))}
            </span>
            <span className="inv-genre-card__name">{name}</span>
            <span className="inv-genre-card__count">{tPlural('inventory.count', count, { count })}</span>
        </button>
    )
}

/**
 * The view «Genres»: a row of cards that slides sideways, one per genre, each with a mosaic of four of its covers, the name and how many albums;
 * a tap on a card filters the wall under it to that genre, and a second tap shows them all again.
 */
export function GenreCards({ state, controller }: { state: InventoryState; controller: InventoryController }) {
    const choices = state.genres?.choices ?? []
    if (choices.length === 0) return null
    const wanted = wantedGenres(state.filters.genre)
    return (
        <div className="inv-genre-cards" role="group" aria-label={t('inventory.genre.label')}>
            {choices.map(({ genre, count }) => {
                const on = wanted.includes(genre)
                return <MosaicCard key={genre} id={genre} attr="data-genre-card" name={genreName(genre)} count={count} covers={mosaicOf(state.albums, genre)} on={on} onPress={() => controller.handleFilterChange('genre', on ? ALL_GENRES : genre)} />
            })}
        </div>
    )
}

/**
 * The view «Subgenres» (MJRP, 2026-12-20): the same row of cards, one per subgenre; a tap filters the wall to it, a second tap shows all.
 * With `genre`, only the subgenres of that genre: the computer shows them above the covers once a genre is chosen in the side panel (F131).
 */
export function SubgenreCards({ state, controller, genre }: { state: InventoryState; controller: InventoryController; genre?: string }) {
    const choices = (state.genres?.subgenres ?? []).filter(one => !genre || one.genre.toLowerCase() === genre.toLowerCase())
    if (choices.length === 0) return null
    const chosen = state.filters.subgenre ?? ALL_GENRES
    return (
        <div className="inv-genre-cards" role="group" aria-label={t('inventory.wall.subgenres')}>
            {choices.map(({ key, subgenre, count }) => {
                const on = chosen === key
                return <MosaicCard key={key} id={key} attr="data-subgenre-card" name={subgenre} count={count} covers={state.albums.filter(item => subgenreKeyOf(item) === key).slice(0, 4)} on={on} onPress={() => controller.handleFilterChange('subgenre', on ? ALL_GENRES : key)} />
            })}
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
