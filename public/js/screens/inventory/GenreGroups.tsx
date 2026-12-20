/**
 * The inventory by genre (F111, S-85): the third view beside the grid and the list (REQ-06), the run of «Read genres» (REQ-03) and «Create a series»
 * of each genre (REQ-07). Each section is a genre present in what the filters let through, the biggest first, with its name, how many albums, the sum
 * of their values, and a button that takes its albums to the Start screen, named after the genre (the way of «Build a series», F110). An album of two
 * genres is in both sections (F119: each album is in the section of its one genre; Rock, Electronic, Hip Hop and Brasil split in the families of the map of genres, each in its subgenres); the albums with no genre yet are in the last one. A section folds and unfolds (its header is a button); on the computer
 * the folding is the screen's (ui/folding.tsx, F114), so «Collapse all» of the bar folds the genres as it folds the statuses.
 *
 * The rules are the models' (models/inventoryGroups.js, models/inventoryGenre.js); the albums of a section are drawn by the caller (the cards of the
 * computer, the rows of the phone), so this file draws no album of its own. Every genre is text from outside: written as text.
 */
import { useId, useState, type ReactNode } from 'react'
import { getLocale, t, tPlural } from '../../i18n/t.js'
import { familyLabel, genreLabel } from '../../models/genreFamilies.js'
import { ALL_GENRES, NO_GENRE, wantedGenres } from '../../models/inventoryGenre.js'
import { groupByGenre, seriesItemsOfSection } from '../../models/inventoryGroups.js'
import { totalText } from '../../models/inventoryCard.js'
import { seriesAlbumsOfPick } from '../../models/inventorySeries.js'
import { handSeriesAlbums } from '../../stores/seriesHandoff.js'
import { navigate } from '../../react-bridge/navigation'
import { START_ROUTE } from './SeriesPick'
import type { FoldState } from '../../ui/folding'
import { Icon } from '../../ui/Icon'
import { Tip } from '../../ui/Tip'
import type { InventoryController, InventoryItem, InventoryState } from './types'
import '../../i18n/genreTexts.js'

type Subgroup = { subgenre: string | null; items: InventoryItem[] }
type Family = { family: string; items: InventoryItem[]; count: number; usd: number; valued: number; subgenres: Subgroup[] }
type Group = { genre: string; items: InventoryItem[]; count: number; usd: number; valued: number; families?: Family[] }

/** The id a genre's section folds by: apart from the ids of the statuses, whatever the genre is called. */
const sectionId = (genre: string): string => `genre:${genre}`

function groupsOf(state: InventoryState): Group[] {
    const usdOf = (item: InventoryItem): number | null => {
        const value = state.value?.usdOf?.(item)
        return typeof value === 'number' ? value : null
    }
    return groupByGenre(state.filteredAlbums, usdOf as (item: object) => number | null) as Group[]
}

/** The id a family folds by (F119). */
const familyId = (family: string): string => `genre:family/${family}`

/** The id a subgenre folds by (F126): inside its family, so the same name in two families folds apart. */
const subgenreId = (family: string, subgenre: string | null): string => `genre:sub/${family}/${subgenre ?? ''}`

/** The ids of the sections by genre on screen, in their order, with the families of rock: what «Collapse all» folds. */
export const genreSectionIds = (state: InventoryState): string[] =>
    groupsOf(state).flatMap(group => [
        sectionId(group.genre),
        ...(group.families ?? []).flatMap(one => [familyId(one.family), ...one.subgenres.map(sub => subgenreId(one.family, sub.subgenre))])
    ])

const familyName = (family: string): string => familyLabel(family, getLocale()) ?? t('inventory.genre.family.other')

export const genreName = (genre: string): string => (genre === NO_GENRE ? t('inventory.genre.none') : genreLabel(genre, getLocale()))

/** Takes every album of a section (as the filters show it) to the Start screen, named after the genre (none for «No genre yet»). */
export function createSeriesOfGenre(genre: string, items: InventoryItem[], go: (path: string) => void = navigate): void {
    const chosen = seriesItemsOfSection(items) as InventoryItem[]
    const albums = seriesAlbumsOfPick(chosen.map(item => String(item.id)), chosen)
    if (!albums.length) return
    handSeriesAlbums(albums, { name: genre === NO_GENRE ? '' : genre })
    go(START_ROUTE)
}

function Section({ foldId, name, seriesName, genre, items, count, total, children, phone, go, folding, family }: { foldId: string; name: string; seriesName: string; genre: string; items: InventoryItem[]; count: number; total: string; children: ReactNode; phone: boolean; go?: (path: string) => void; folding?: FoldState; family?: string }) {
    const [openHere, setOpenHere] = useState(true)
    const open = folding ? !folding.isFolded(foldId) : openHere
    const toggle = () => (folding ? folding.toggle(foldId) : setOpenHere(current => !current))
    const id = useId()
    return (
        <section className={family ? 'genre-section genre-section--family pl-4' : 'genre-section'} data-phone={phone ? 'true' : undefined} data-role={family ? 'genre-family' : 'genre-section'} data-genre={genre} data-family={family}>
            <div className="genre-section__header flex items-center gap-3 py-3 border-b border-white/10">
                <button type="button" className="genre-section__toggle flex items-center gap-2 flex-1 text-left" aria-expanded={open} aria-controls={id} onClick={toggle}>
                    <span className="genre-section__chevron" aria-hidden="true">{open ? '▾' : '▸'}</span>
                    <span className={family ? 'genre-section__name text-base font-semibold text-white' : 'genre-section__name text-lg font-semibold text-white'} data-role={family ? 'family-name' : 'genre-name'}>{name}</span>
                    <span className="genre-section__count text-sm text-muted" data-role="genre-count">{tPlural('inventory.group.count', count, { count })}</span>
                    <span className="genre-section__value text-sm text-gray-300" data-role="genre-value">{total}</span>
                </button>
                <button
                    type="button"
                    className="btn btn-secondary btn-sm whitespace-nowrap"
                    data-action="genre-series"
                    title={t('inventory.group.createSeriesHint', { genre: name, count: items.length })}
                    onClick={() => createSeriesOfGenre(seriesName, items, go)}
                >
                    {t('inventory.group.createSeries')}
                </button>
            </div>
            <div id={id} className="genre-section__items pt-4 pb-6" hidden={!open}>{children}</div>
        </section>
    )
}

/** «Create a series» of a subgenre (F119): every album of it to Criar, named after the subgenre. */
function SubgenreSeries({ name, items, go }: { name: string; items: InventoryItem[]; go?: (path: string) => void }) {
    return (
        <button type="button" className="btn btn-secondary btn-xs whitespace-nowrap" data-action="subgenre-series"
            title={t('inventory.group.createSeriesHint', { genre: name, count: items.length })}
            onClick={() => createSeriesOfGenre(name, items, go)}>
            {t('inventory.group.createSeries')}
        </button>
    )
}

/** One subgenre: its name with the count, its series, and its albums, folding like the genre and the family (F126). */
function Subgenre({ family, group, renderItems, go, folding }: { family: string; group: Subgroup; renderItems: (items: InventoryItem[]) => ReactNode; go?: (path: string) => void; folding?: FoldState }) {
    const foldId = subgenreId(family, group.subgenre)
    const [openHere, setOpenHere] = useState(true)
    const open = folding ? !folding.isFolded(foldId) : openHere
    const toggle = () => (folding ? folding.toggle(foldId) : setOpenHere(current => !current))
    const id = useId()
    return (
        <div className="genre-subgenre pb-4" data-role="genre-subgenre" data-subgenre={group.subgenre ?? ''}>
            <div className="genre-subgenre__header flex items-center gap-3 pb-2">
                <button type="button" className="genre-subgenre__toggle flex items-center gap-2 flex-1 text-left" aria-expanded={open} aria-controls={id} onClick={toggle}>
                    <span className="genre-section__chevron" aria-hidden="true">{open ? '▾' : '▸'}</span>
                    <span className="genre-subgenre__name text-sm font-semibold text-gray-300">{group.subgenre ?? t('inventory.genre.noSubgenre')} <span className="text-muted font-normal">({group.items.length})</span></span>
                </button>
                {group.subgenre ? <SubgenreSeries name={group.subgenre} items={group.items} go={go} /> : null}
            </div>
            <div id={id} className="genre-subgenre__items" hidden={!open}>{renderItems(group.items)}</div>
        </div>
    )
}

/** The albums of a family, under the name of each subgenre (F119); each subgenre folds (F126). */
function Subgenres({ family, subgenres, renderItems, go, folding }: { family: string; subgenres: Subgroup[]; renderItems: (items: InventoryItem[]) => ReactNode; go?: (path: string) => void; folding?: FoldState }) {
    return <>{subgenres.map(group => <Subgenre key={group.subgenre ?? ''} family={family} group={group} renderItems={renderItems} go={go} folding={folding} />)}</>
}

/**
 * The sections by genre of what the filters let through.
 * @param renderItems - draws the albums of one section (the cards, the rows)
 */
export function GenreGroups({ state, renderItems, phone = false, go, folding }: { state: InventoryState; renderItems: (items: InventoryItem[]) => ReactNode; phone?: boolean; go?: (path: string) => void; folding?: FoldState }) {
    const known = state.value
    const totalOf = (group: { usd: number; valued: number }): string => (known ? totalText({ sum: group.usd, valued: group.valued }, known.money) : '—')
    const groups = groupsOf(state)
    return (
        <div className="genre-groups fade-in" data-role="genre-groups">
            {groups.map(group => (
                <Section key={group.genre} foldId={sectionId(group.genre)} name={genreName(group.genre)} seriesName={group.genre === NO_GENRE ? NO_GENRE : genreName(group.genre)} genre={group.genre} items={group.items} count={group.count} total={totalOf(group)} phone={phone} go={go} folding={folding}>
                    {group.families
                        ? group.families.map(one => (
                            <Section key={one.family} family={one.family} foldId={familyId(one.family)} name={familyName(one.family)} seriesName={familyName(one.family)} genre={group.genre} items={one.items} count={one.count} total={totalOf(one)} phone={phone} go={go} folding={folding}>
                                {one.subgenres.length > 0 ? <Subgenres family={one.family} subgenres={one.subgenres} renderItems={renderItems} go={go} folding={folding} /> : renderItems(one.items)}
                            </Section>
                        ))
                        : renderItems(group.items)}
                </Section>
            ))}
        </div>
    )
}

/**
 * «Sync genres» (F125: one button, with the sync icon, in place of «Read genres» and «Read them now»), the notice of the albums still with no
 * genre, and the run with «Stop» (REQ-03). Drawn above the albums on the computer and on the phone; nothing while the inventory is empty.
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
            {/* the albums with no genre ask for attention: the warning icon (MJRP's rule, F128) */}
            {waiting > 0 ? (
                <Tip kind="warn" label={tPlural('inventory.genres.waiting', waiting, { count: waiting })} chip={t('inventory.genres.waitingChip', { count: waiting })}>
                    <span data-role="genre-waiting" className="inv-note inv-note--warn">{tPlural('inventory.genres.waiting', waiting, { count: waiting })}</span>
                </Tip>
            ) : null}
            <button type="button" className="btn btn-secondary btn-sm inline-flex items-center gap-2" data-action="read-genres" onClick={() => { void controller.handleReadGenres() }}>
                <Icon name="RefreshCw" className="w-4 h-4" />
                <span>{t('inventory.genres.sync')}</span>
            </button>
        </div>
    )
}

/** How a choice of the genre filter is named: «All genres», «No genre yet», or the genre with how many albums have it. */
export function genreChoiceLabel(genre: string, count: number): string {
    if (genre === ALL_GENRES) return t('inventory.genre.all')
    return t('inventory.genre.choice', { genre: genreName(genre), count })
}

/**
 * The genre filter as a group of the funnel of the computer's bar (REQ-05; F114's FilterToolbar): «All genres» and each genre present, with how many
 * albums have it; several can be chosen (F114); a genre chosen that the inventory no longer has stays, so the choice can be seen and undone. No group
 * before any genre.
 */
export function genreFilterOptions(state: InventoryState): Array<{ value: string; label: string }> | null {
    const choices = state.genres?.choices ?? []
    const chosen = wantedGenres(state.filters.genre) as string[]
    if (choices.length === 0 && chosen.length === 0) return null
    const options = choices.map(({ genre, count }) => ({ value: genre, label: genreChoiceLabel(genre, count) }))
    for (const gone of chosen.filter(one => !choices.some(choice => choice.genre === one))) options.push({ value: gone, label: genreName(gone) })
    return [{ value: ALL_GENRES, label: t('inventory.genre.all') }, ...options]
}
