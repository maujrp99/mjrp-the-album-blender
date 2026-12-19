/**
 * The row of filters of the computer (F83 wave 6a; the port of InventoryView.renderFilters): the search, the format, the order, the switch between
 * grid and list, and the three actions of the collection. The status is chosen with the counts of the header (F75, REQ-02), not here. Since F114 it
 * is the Mauctus bar shared with Album Series and Playlists (ui/FilterToolbar.tsx); the actions of the collection are behind «More actions». Since F111
 * the genre is a group of the funnel and «By genre» a third view beside the grid and the list.
 *
 * The search field is one element for the whole visit: the hand-made screen drew everything anew and gave the field back with its text and its caret,
 * and here the field is simply not made anew. It hears the event `input` by hand (an `onChange` of React does not hear a value written by script), and
 * when the controller changed the text (the phone's «Clear search and filters») the field is written to match.
 */
import { useEffect, useRef, useState } from 'react'
import { t } from '../../i18n/t.js'
import { FilterToolbar, type FilterGroupProps, type FilterToolbarProps } from '../../ui/FilterToolbar'
import { IconButton } from '../../ui/IconButton'
import { FoldAllButton, type FoldState } from '../../ui/folding'
import { choiceOf } from '../../models/inventorySort.js'
import { sortOptions } from '../../i18n/inventoryTexts.js'
import { CollectionActions } from './CollectionActions'
import type { InventoryController, InventoryState } from './types'
import { PickStart, type SeriesPick } from './SeriesPick'
import { genreFilterOptions } from './GenreGroups'

/** The field of the search, for the computer's row and the phone's bar: the same behaviour, the two drawings differ in what they put around it. */
export function useSearchField(controller: InventoryController, search: string) {
    const field = useRef<HTMLInputElement>(null)
    useEffect(() => {
        const input = field.current
        if (!input) return undefined
        const heard = () => controller.handleFilterChange('search', input.value)
        input.addEventListener('input', heard)
        return () => input.removeEventListener('input', heard)
    }, [controller])
    useEffect(() => {
        if (field.current && field.current.value !== search) field.current.value = search
    })
    return field
}

const FORMATS = ['cd', 'vinyl', 'digital']

/** The actions of the whole collection behind «More actions» (Mauctus `⋯`; F114, REQ-07): closes with Esc or a click outside. */
function MoreActions({ state, controller }: { state: InventoryState; controller: InventoryController }) {
    const [open, setOpen] = useState(false)
    const box = useRef<HTMLSpanElement>(null)
    useEffect(() => {
        if (!open) return undefined
        const outside = (event: MouseEvent) => { if (box.current && !box.current.contains(event.target as Node)) setOpen(false) }
        const escape = (event: KeyboardEvent) => {
            if (event.key !== 'Escape') return
            setOpen(false)
            box.current?.querySelector<HTMLButtonElement>('#inventoryMoreActions')?.focus()
        }
        document.addEventListener('mousedown', outside)
        document.addEventListener('keydown', escape)
        return () => { document.removeEventListener('mousedown', outside); document.removeEventListener('keydown', escape) }
    }, [open])
    // what a run says while it goes (« Updating ratings… 3/10 »): beside the icon, so it is seen with the menu closed
    const running = [state.seriesAdd, state.ratings, state.value?.run].find(action => action?.busy && action.text)
    return (
        <span className="fbar__panel-anchor more-actions" ref={box}>
            {running ? <span className="fbar__busy" role="status">{running.text}</span> : null}
            <IconButton id="inventoryMoreActions" icon="Ellipsis" label={t('inventory.more')} expanded={open} attrs={{ 'aria-haspopup': 'menu' }} onClick={() => setOpen(!open)} />
            {/* always drawn, hidden while closed: a run keeps its button (busy, disabled) whether the menu is open or not */}
            <div className="more-menu" role="menu" aria-label={t('inventory.more')} hidden={!open}>
                <CollectionActions state={state} controller={controller} extraClass="more-menu__item" />
            </div>
        </span>
    )
}

/**
 * The computer's bar (F114, REQ-07): the Mauctus bar of the other lists, with the search folded in an icon (the field keeps its id,
 * `inventorySearch`), the funnel with the order and the formats, then «Collapse all», «Build series» (an icon and its word) and «More actions».
 */
/** The genre as a group of the funnel (F111, REQ-05): none before any album has a genre. */
function genreGroup(state: InventoryState, controller: InventoryController): FilterGroupProps[] {
    const options = genreFilterOptions(state)
    if (!options) return []
    return [{
        id: 'genre', title: t('inventory.genre.label'), label: t('inventory.genre.all'), value: state.filters.genre, icon: 'Layers',
        options, onChange: (value) => controller.handleFilterChange('genre', value)
    }]
}

export function Filters({ state, controller, pick, folding }: { state: InventoryState; controller: InventoryController; pick?: SeriesPick; folding?: FoldState }) {
    const { filters, viewMode } = state
    const props: FilterToolbarProps = {
        searchId: 'inventorySearch',
        searchLabel: t('inventory.search.placeholder'),
        searchQuery: filters.search || '',
        onSearch: (value) => controller.handleFilterChange('search', value),
        sortOptions: sortOptions(),
        currentSort: choiceOf(state.sorting),
        onSort: (value) => controller.handleSortChoice(value),
        filterGroups: [{
            id: 'format', title: t('inventory.filter.format'), label: t('inventory.format.all'), value: filters.format || 'all', icon: 'Disc',
            options: FORMATS.map(code => ({ value: code, label: t(`inventory.format.${code}`) })),
            onChange: (value) => controller.handleFilterChange('format', value)
        }, ...genreGroup(state, controller)],
        viewMode: viewMode === 'list' ? 'expanded' : 'compact',
        onToggleView: () => controller.handleViewModeChange(viewMode === 'grid' ? 'list' : 'grid'),
        onView: (mode) => controller.handleViewModeChange(mode === 'compact' ? 'grid' : 'list'),
        moreViews: [{
            id: 'toggleGenreView', icon: 'Layers', label: t('inventory.view.genre'), pressed: viewMode === 'genre',
            onClick: () => controller.handleViewModeChange(viewMode === 'genre' ? 'grid' : 'genre')
        }],
        extra: (
            <>
                {folding ? <FoldAllButton state={folding} id="inventoryFoldAll" /> : null}
                {pick ? <PickStart pick={pick} /> : null}
                <MoreActions state={state} controller={controller} />
            </>
        )
    }
    return <FilterToolbar {...props} />
}
