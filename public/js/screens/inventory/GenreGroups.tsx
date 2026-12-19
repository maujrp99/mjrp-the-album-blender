/**
 * The inventory by genre (F111, S-85): the third view beside the grid and the list (REQ-06), the run of «Read genres» (REQ-03) and «Create a series»
 * of each genre (REQ-07). Each section is a genre present in what the filters let through, the biggest first, with its name, how many albums, the sum
 * of their values, and a button that takes its albums to the Start screen, named after the genre (the way of «Build a series», F110). An album of two
 * genres is in both sections; the albums with no genre yet are in the last one. A section folds and unfolds (its header is a button).
 *
 * The rules are the models' (models/inventoryGroups.js, models/inventoryGenre.js); the albums of a section are drawn by the caller (the cards of the
 * computer, the rows of the phone), so this file draws no album of its own. Every genre is text from outside: written as text.
 */
import { useId, useState, type ReactNode } from 'react'
import { t, tPlural } from '../../i18n/t.js'
import { ALL_GENRES, NO_GENRE } from '../../models/inventoryGenre.js'
import { groupByGenre, seriesItemsOfSection } from '../../models/inventoryGroups.js'
import { totalText } from '../../models/inventoryCard.js'
import { seriesAlbumsOfPick } from '../../models/inventorySeries.js'
import { handSeriesAlbums } from '../../stores/seriesHandoff.js'
import { navigate } from '../../react-bridge/navigation'
import { START_ROUTE } from './SeriesPick'
import type { InventoryController, InventoryItem, InventoryState } from './types'
import '../../i18n/genreTexts.js'

const genreName = (genre: string): string => (genre === NO_GENRE ? t('inventory.genre.none') : genre)

/** Takes the albums of a section to the Start screen, named after the genre (none for «No genre yet»). */
export function createSeriesOfGenre(genre: string, items: InventoryItem[], go: (path: string) => void = navigate): void {
    const chosen = seriesItemsOfSection(items).items as InventoryItem[]
    const albums = seriesAlbumsOfPick(chosen.map(item => String(item.id)), chosen)
    if (!albums.length) return
    handSeriesAlbums(albums, { name: genre === NO_GENRE ? '' : genre })
    go(START_ROUTE)
}

function Section({ genre, items, count, total, children, phone, go }: { genre: string; items: InventoryItem[]; count: number; total: string; children: ReactNode; phone: boolean; go?: (path: string) => void }) {
    const [open, setOpen] = useState(true)
    const name = genreName(genre)
    const id = useId()
    const { ownedOnly } = seriesItemsOfSection(items)
    return (
        <section className="genre-section" data-phone={phone ? 'true' : undefined} data-role="genre-section" data-genre={genre}>
            <div className="genre-section__header flex items-center gap-3 py-3 border-b border-white/10">
                <button type="button" className="genre-section__toggle flex items-center gap-2 flex-1 text-left" aria-expanded={open} aria-controls={id} onClick={() => setOpen(current => !current)}>
                    <span className="genre-section__chevron" aria-hidden="true">{open ? '▾' : '▸'}</span>
                    <span className="genre-section__name text-lg font-semibold text-white" data-role="genre-name">{name}</span>
                    <span className="genre-section__count text-sm text-muted" data-role="genre-count">{tPlural('inventory.group.count', count, { count })}</span>
                    <span className="genre-section__value text-sm text-gray-300" data-role="genre-value">{total}</span>
                </button>
                <button
                    type="button"
                    className="btn btn-secondary btn-sm whitespace-nowrap"
                    data-action="genre-series"
                    title={ownedOnly ? t('inventory.group.createSeriesHint', { genre: name }) : t('inventory.group.noOwned', { genre: name })}
                    onClick={() => createSeriesOfGenre(genre, items, go)}
                >
                    {t('inventory.group.createSeries')}
                </button>
            </div>
            <div id={id} className="genre-section__items pt-4 pb-6" hidden={!open}>{children}</div>
        </section>
    )
}

/**
 * The sections by genre of what the filters let through.
 * @param renderItems - draws the albums of one section (the cards, the rows)
 */
export function GenreGroups({ state, renderItems, phone = false, go }: { state: InventoryState; renderItems: (items: InventoryItem[]) => ReactNode; phone?: boolean; go?: (path: string) => void }) {
    const known = state.value
    const usdOf = (item: InventoryItem): number | null => {
        const value = known?.usdOf?.(item)
        return typeof value === 'number' ? value : null
    }
    const groups = groupByGenre(state.filteredAlbums, usdOf as (item: object) => number | null) as Array<{ genre: string; items: InventoryItem[]; count: number; usd: number; valued: number }>
    return (
        <div className="genre-groups fade-in" data-role="genre-groups">
            {groups.map(group => (
                <Section key={group.genre} genre={group.genre} items={group.items} count={group.count} total={known ? totalText({ sum: group.usd, valued: group.valued }, known.money) : '—'} phone={phone} go={go}>
                    {renderItems(group.items)}
                </Section>
            ))}
        </div>
    )
}

/**
 * «Read genres», the notice of the albums still with no genre, and the run with «Stop» (REQ-03). Drawn above the albums on the computer and on the
 * phone; nothing while the inventory is empty.
 */
export function GenreRun({ state, controller }: { state: InventoryState; controller: InventoryController }) {
    const genres = state.genres
    if (!genres || state.albums.length === 0) return null
    const { run, waiting } = genres
    if (run.busy) {
        return (
            <div className="genre-run flex items-center gap-3 text-sm text-gray-300 py-2" data-role="genre-run" role="status">
                <span data-role="genre-progress">{run.text}</span>
                <button type="button" className="btn btn-secondary btn-sm" data-action="stop-genres" onClick={() => controller.handleStopGenres()}>{t('inventory.genres.stop')}</button>
            </div>
        )
    }
    return (
        <div className="genre-run flex items-center gap-3 text-sm text-gray-300 py-2" data-role="genre-run">
            {waiting > 0 ? <span data-role="genre-waiting">{tPlural('inventory.genres.waiting', waiting, { count: waiting })}</span> : null}
            <button type="button" className="btn btn-secondary btn-sm" data-action="read-genres" onClick={() => { void controller.handleReadGenres() }}>
                {waiting > 0 ? t('inventory.genres.readNow') : t('inventory.genres.read')}
            </button>
        </div>
    )
}

/** How a choice of the genre filter is named: «All genres», «No genre yet», or the genre with how many albums have it. */
export function genreChoiceLabel(genre: string, count: number): string {
    if (genre === ALL_GENRES) return t('inventory.genre.all')
    return t('inventory.genre.choice', { genre: genreName(genre), count })
}

/** The genre filter of the computer's row (REQ-05): «All genres» and each genre present, with how many albums have it. Nothing before any genre. */
export function GenreFilter({ state, controller }: { state: InventoryState; controller: InventoryController }) {
    const choices = state.genres?.choices ?? []
    if (choices.length === 0 && state.filters.genre === ALL_GENRES) return null
    const known = choices.some(choice => choice.genre === state.filters.genre)
    return (
        <div className="filter-dropdown relative">
            <select id="genreFilter" className="form-control appearance-none cursor-pointer pr-8" aria-label={t('inventory.genre.label')} value={state.filters.genre} onChange={(event) => controller.handleFilterChange('genre', event.target.value)}>
                <option value={ALL_GENRES}>{t('inventory.genre.all')}</option>
                {choices.map(({ genre, count }) => <option key={genre} value={genre}>{genreChoiceLabel(genre, count)}</option>)}
                {/* a genre chosen that the inventory no longer has stays in the list, so the choice can be seen and undone */}
                {!known && state.filters.genre !== ALL_GENRES ? <option value={state.filters.genre}>{genreName(state.filters.genre)}</option> : null}
            </select>
        </div>
    )
}
