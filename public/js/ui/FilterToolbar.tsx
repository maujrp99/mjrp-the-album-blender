/**
 * FilterToolbar - the search, filter and sort bar of the lists, the way the Mauctus products draw it (F114; before it, F83 wave 5a's port
 * of the hand-made bar). It is on the saved playlists screen, on the albums screen and on the inventory of the computer.
 *
 * The computer: the filters that are on as chips with ✕ (and «Clear all» with two or more), then the search, folded into an icon and opened in
 * place (it stays open while it holds text), a funnel button with the number of filters on that opens a panel (the order and every group of
 * filters), the screen's own buttons (`extra`), Refresh and the two views as icon buttons. A group of up to eight values is a row of buttons;
 * a longer one is a field that finds and a list in alphabetical order with the chosen values on top (REQ-02). Several values per group
 * (MJRP, 2026-12-19 20:08): a press marks a value or lets it go; the group hands its screen one value as a text (as before) and two or
 * more as a list, and 'all' when none is left. Each chosen value is a chip of its own.
 *
 * The phone (`filtersInSheet`): the search field, the funnel button with the count and the chips; the panel opens in the sheet from below.
 *
 * What it kept from the bar before it: the search field is one element for as long as the screen lives (a person typing in it never loses
 * the focus: UAT-179), it hears the event `input` by hand, and it is written to only when it does not hold the focus. Its own texts are the
 * dictionary's (`ui.filter.*`); the texts the screen gives it (titles, labels, options, the words of the sheet) come from the screen.
 */
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { t } from '../i18n/t.js'
import { usePhone } from '../react-bridge/usePhone'
import { Icon } from './Icon'
import { IconButton } from './IconButton'
import { useSheetWindow } from './SheetWindow'

export interface FilterOption {
    value: string
    label: string
}

export interface FilterGroupProps {
    id: string
    title?: string
    label: string
    /** 'all' (or empty) for none, one value, or a list of values. */
    value: string | string[]
    options: FilterOption[]
    /** 'all' for none, one value as a text, two or more as a list. */
    onChange: (value: string | string[]) => void
    icon?: string
}

export interface FilterToolbarProps {
    searchQuery: string
    onSearch: (value: string) => void
    sortOptions: FilterOption[]
    currentSort: string
    onSort: (value: string) => void
    filtersInSheet?: boolean
    sheetText?: { reload: string; done: string }
    filterGroups: FilterGroupProps[]
    onRefresh?: () => void
    viewMode?: string | null
    onToggleView?: () => void
    /** A view of the screen's own beside the grid and the list (the inventory's «By genre», F111): while one is pressed, neither of the two is. */
    moreViews?: Array<{ id: string; icon: string; label: string; pressed: boolean; onClick: () => void }>
    /** Goes to one view by name, for a screen with more than two (with `moreViews`); without it, a press toggles between the two. */
    onView?: (mode: 'compact' | 'expanded') => void
    /** The screen's own buttons, after the funnel (Collapse all, Build a series, More actions). */
    extra?: ReactNode
    /** The words of the search field; the dictionary's by default. */
    searchLabel?: string
    /** The id of the search field (`genericSearch` by default; the inventory keeps its own, `inventorySearch`). */
    searchId?: string
}

/** A group of more values than this is a field that finds and a list, not a row of buttons (REQ-02). */
export const LONG_LIST = 8

const OFF = new Set(['', 'all', 'null', 'undefined'])
/** The values a group has on now, as texts; none for 'all'. */
export const valuesOf = (value: FilterGroupProps['value'] | null | undefined): string[] =>
    (Array.isArray(value) ? value : [value]).map(item => String(item ?? '')).filter(item => !OFF.has(item))
const isOn = (group: FilterGroupProps): boolean => valuesOf(group.value).length > 0
const filterName = (group: FilterGroupProps): string => group.title || group.id.charAt(0).toUpperCase() + group.id.slice(1)
const choices = (group: FilterGroupProps): FilterOption[] => group.options.filter(option => !OFF.has(String(option.value)))
const byLabel = (a: FilterOption, b: FilterOption): number => String(a.label ?? '').localeCompare(String(b.label ?? ''), undefined, { sensitivity: 'base', numeric: true })
const fold = (text: string): string => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

interface Chosen {
    group: FilterGroupProps
    name: string
    code: string
    value: string
}

/** Every value on, one entry each, in the order of the groups and of their options. */
function activeFilters(groups: FilterGroupProps[]): Chosen[] {
    return groups.flatMap(group => valuesOf(group.value).map(code => {
        const option = group.options.find(item => String(item.value) === code)
        return { group, name: filterName(group), code, value: option ? option.label : code }
    }))
}

/** What the group hands its screen for a set of values: 'all', one text, or a list. */
const handOver = (values: string[]): string | string[] => (values.length === 0 ? 'all' : values.length === 1 ? values[0] : values)

const clearFilters = (groups: FilterGroupProps[]): void => groups.filter(isOn).forEach(group => group.onChange('all'))

/** A press on a value: it marks it, or lets it go when it was marked; the others stay. */
const press = (group: FilterGroupProps, value: string): void => {
    const now = valuesOf(group.value)
    group.onChange(handOver(now.includes(value) ? now.filter(item => item !== value) : [...now, value]))
}
const isChosen = (group: FilterGroupProps, value: string): boolean => valuesOf(group.value).includes(String(value))

function Heading({ icon, children }: { icon?: string; children: ReactNode }) {
    return <p className="filter-panel__heading">{icon ? <Icon name={icon} className="filter-panel__heading-icon" /> : null}{children}</p>
}

function ButtonRow({ group }: { group: FilterGroupProps }) {
    return (
        <div className="filter-panel__options" role="group" aria-label={filterName(group)}>
            {choices(group).map(option => (
                <button key={option.value} type="button" className="filter-panel__option" data-filter-group={group.id} data-value={option.value} aria-pressed={isChosen(group, String(option.value))} onClick={() => press(group, String(option.value))}>
                    {option.label}
                </button>
            ))}
        </div>
    )
}

/** A long group: a field that finds and a list in alphabetical order, the chosen value on top, scrolling inside the panel (REQ-02). */
function LongList({ group }: { group: FilterGroupProps }) {
    const [query, setQuery] = useState('')
    const wanted = fold(query.trim())
    const on = (option: FilterOption): number => Number(isChosen(group, String(option.value)))
    const shown = choices(group)
        .filter(option => !wanted || fold(option.label).includes(wanted))
        .sort((a, b) => on(b) - on(a) || byLabel(a, b))
    const name = filterName(group)
    return (
        <div className="filter-panel__long">
            <label className="filter-panel__find">
                <Icon name="Search" className="filter-panel__find-icon" />
                <input id={`filterFind_${group.id}`} type="search" value={query} placeholder={t('ui.filter.find', { name: name.toLowerCase() })} aria-label={t('ui.filter.find', { name: name.toLowerCase() })} onChange={(event) => setQuery(event.target.value)} />
            </label>
            <div className="filter-panel__list" role="group" aria-label={name}>
                {shown.length ? shown.map(option => {
                    const marked = isChosen(group, String(option.value))
                    return (
                        <button key={option.value} type="button" className="filter-panel__row" data-filter-group={group.id} data-value={option.value} aria-pressed={marked} onClick={() => press(group, String(option.value))}>
                            <span className="filter-panel__box" aria-hidden="true">{marked ? <Icon name="Check" className="filter-panel__box-icon" /> : null}</span>
                            <span className="filter-panel__row-text">{option.label}</span>
                        </button>
                    )
                }) : <p className="filter-panel__nothing">{t('ui.filter.nothing', { text: query.trim() })}</p>}
            </div>
        </div>
    )
}

/** What the funnel opens: the order and every group; the same on the computer (a panel) and on the phone (the sheet). */
export function FilterPanelContent({ props }: { props: FilterToolbarProps }) {
    return (
        <>
            {props.sortOptions.length > 0 ? (
                <div className="filter-panel__section">
                    <Heading icon="ArrowUpDown">{t('ui.filter.sort')}</Heading>
                    <div className="filter-panel__options" role="group" aria-label={t('ui.filter.sort')}>
                        {props.sortOptions.map(option => (
                            <button key={option.value} type="button" className="filter-panel__option" data-sort={option.value} aria-pressed={props.currentSort === option.value} onClick={() => props.onSort(option.value)}>{option.label}</button>
                        ))}
                    </div>
                </div>
            ) : null}
            {props.filterGroups.map(group => (
                <div key={group.id} className="filter-panel__section" data-group={group.id}>
                    <Heading icon={group.icon}>{filterName(group)}</Heading>
                    {choices(group).length > LONG_LIST ? <LongList group={group} /> : <ButtonRow group={group} />}
                </div>
            ))}
        </>
    )
}

function Chips({ chosen, groups }: { chosen: Chosen[]; groups: FilterGroupProps[] }) {
    if (chosen.length === 0) return null
    return (
        <div className="filters-chips">
            {chosen.map(({ group, name, code, value }) => (
                <button key={`${group.id}:${code}`} type="button" className="filters-chip" data-chip-group={group.id} data-chip-value={code} aria-label={t('ui.filter.removeChip', { name, value })} onClick={() => press(group, code)}>
                    <span className="filters-chip__text"><span className="filters-chip__name">{`${name}:`}</span>{` ${value}`}</span>
                    <Icon name="X" className="filters-chip__x" />
                </button>
            ))}
            {chosen.length > 1 ? <button type="button" className="filters-chips__clear" onClick={() => clearFilters(groups)}>{t('ui.filter.clearAll')}</button> : null}
        </div>
    )
}

function ViewToggles({ props }: { props: FilterToolbarProps }) {
    const other = (props.moreViews ?? []).some(view => view.pressed)
    const compact = props.viewMode === 'compact' && !other
    const go = (mode: 'compact' | 'expanded') => {
        if (props.onView) props.onView(mode)
        else if ((props.viewMode === 'compact') !== (mode === 'compact')) props.onToggleView?.()
    }
    return (
        <span className="filters-views" role="group" aria-label={t('ui.filter.view')}>
            <IconButton id="viewModeGrid" icon="Grid" label={t('ui.filter.gridView')} pressed={compact} onClick={() => go('compact')} />
            <IconButton id="viewModeList" icon="List" label={t('ui.filter.listView')} pressed={!compact && !other} onClick={() => go('expanded')} />
            {(props.moreViews ?? []).map(view => <IconButton key={view.id} id={view.id} icon={view.icon} label={view.label} pressed={view.pressed} onClick={view.onClick} />)}
        </span>
    )
}

/** The panel of the computer: open from the funnel, closed by Esc (the focus back on the funnel) or by a press outside it. */
function useDesktopPanel() {
    const [open, setOpen] = useState(false)
    const box = useRef<HTMLSpanElement>(null)
    useEffect(() => {
        if (!open) return undefined
        const outside = (event: MouseEvent) => { if (box.current && !box.current.contains(event.target as Node)) setOpen(false) }
        const escape = (event: KeyboardEvent) => {
            if (event.key !== 'Escape') return
            setOpen(false)
            box.current?.querySelector<HTMLButtonElement>('#filtersButton')?.focus()
        }
        document.addEventListener('mousedown', outside)
        document.addEventListener('keydown', escape)
        return () => { document.removeEventListener('mousedown', outside); document.removeEventListener('keydown', escape) }
    }, [open])
    return { open, box, toggle: () => setOpen(current => !current) }
}

const sheetTitle = (count: number): string => (count > 0 ? t('ui.filter.sheetTitleOn', { count }) : t('ui.filter.filters'))
const funnelLabel = (count: number): string => (count > 0 ? t('ui.filter.filtersOn', { count }) : t('ui.filter.filtersAndSort'))

/** The search folded in an icon: the field is one element for the whole visit, hears `input` by hand and is written only when it has no focus. */
function useSearchBox(props: FilterToolbarProps, latest: { current: FilterToolbarProps }, inSheet: boolean) {
    const field = useRef<HTMLInputElement>(null)
    const [opened, setOpened] = useState(false)
    // the field tells the screen on every `input` event, as the hand-made bar heard it (not through React's own change)
    useEffect(() => {
        const input = field.current
        if (!input) return undefined
        const heard = (event: Event) => latest.current.onSearch((event.target as HTMLInputElement).value)
        input.addEventListener('input', heard)
        return () => input.removeEventListener('input', heard)
    }, [latest])
    // the field is written to only when it does not hold the focus and says something else (what the bar was told to show)
    useLayoutEffect(() => {
        const input = field.current
        const wanted = props.searchQuery || ''
        if (input && document.activeElement !== input && input.value !== wanted) input.value = wanted
    })
    return {
        field,
        // the search shows while it was opened, while it holds text, or always on the phone
        shown: inSheet || opened || Boolean(props.searchQuery),
        open: () => { setOpened(true); requestAnimationFrame(() => field.current?.focus()) },
        close: () => {
            setOpened(false)
            if (field.current?.value) { field.current.value = ''; latest.current.onSearch('') }
        }
    }
}

function SearchBox({ props, box, inSheet }: { props: FilterToolbarProps; box: ReturnType<typeof useSearchBox>; inSheet: boolean }) {
    const words = props.searchLabel || t('ui.filter.search')
    return (
        <div className={`search-bar fbar__search${box.shown ? ' is-open' : ''}`}>
            {box.shown ? null : <IconButton icon="Search" label={props.searchLabel || t('ui.filter.openSearch')} className="fbar__search-open" onClick={box.open} />}
            <label className="fbar__field" hidden={!box.shown}>
                <Icon name="Search" className="fbar__field-icon" />
                <input ref={box.field} type="search" id={props.searchId || 'genericSearch'} placeholder={words} aria-label={props.searchLabel || t('ui.filter.openSearch')} className="form-control" />
                {inSheet ? null : <button type="button" className="fbar__field-close" aria-label={t('ui.filter.closeSearch')} onClick={box.close}><Icon name="X" className="fbar__field-close-icon" /></button>}
            </label>
        </div>
    )
}

/** The funnel and what it opens: the panel on the computer, the sheet on the phone. */
function Funnel({ props, count, inSheet, openSheet }: { props: FilterToolbarProps; count: number; inSheet: boolean; openSheet: () => void }) {
    const panel = useDesktopPanel()
    if (props.sortOptions.length === 0 && props.filterGroups.length === 0) return null
    return (
        <span className="fbar__panel-anchor" ref={panel.box}>
            <IconButton
                id="filtersButton"
                icon="Funnel"
                label={funnelLabel(count)}
                count={count}
                expanded={inSheet ? undefined : panel.open}
                className={inSheet ? 'filters-phone-button' : ''}
                attrs={inSheet ? { 'aria-haspopup': 'dialog' } : {}}
                onClick={inSheet ? openSheet : panel.toggle}
            />
            {!inSheet && panel.open ? <div id="filtersPanel" className="filter-panel" role="dialog" aria-label={t('ui.filter.filtersAndSort')}><FilterPanelContent props={props} /></div> : null}
        </span>
    )
}

export function FilterToolbar(props: FilterToolbarProps) {
    const phone = usePhone()
    // what the sheet draws is read from here when the sheet's layer is made, below: it must hold THIS draw's props before the layer is made
    const latest = useRef(props)
    latest.current = props
    const sheet = useSheetWindow()
    const chosen = activeFilters(props.filterGroups)
    const inSheet = Boolean(props.filtersInSheet) && phone
    const search = useSearchBox(props, latest, inSheet)

    // the open sheet shows what changed: its title and its «Clear filters» follow the filters that are on
    useEffect(() => {
        if (sheet.isOpen()) sheet.setTitle(sheetTitle(chosen.length))
    })

    const openSheet = () => {
        if (sheet.isOpen()) return
        sheet.show({
            title: sheetTitle(activeFilters(latest.current.filterGroups).length),
            className: 'filter-sheet-window',
            closeLabel: t('ui.filter.close'),
            render: (close) => <SheetContent props={latest.current} close={close} />,
            footer: (close) => <SheetFooter latest={latest} close={close} />
        })
    }
    const computer = !inSheet

    return (
        <div className={`filters-section fbar fade-in relative${inSheet ? ' filters-section--sheet' : ''}`}>
            <div className="filters-row fbar__row">
                {computer ? <Chips chosen={chosen} groups={props.filterGroups} /> : null}
                <span className="fbar__space" />
                <SearchBox props={props} box={search} inSheet={inSheet} />
                <Funnel props={props} count={chosen.length} inSheet={inSheet} openSheet={openSheet} />
                {props.extra}
                {computer && props.onRefresh ? <IconButton id="genericRefresh" icon="RefreshCw" label={t('ui.filter.reloadTitle')} onClick={() => props.onRefresh?.()} /> : null}
                {computer && props.viewMode ? <ViewToggles props={props} /> : null}
            </div>
            {inSheet ? <Chips chosen={chosen} groups={props.filterGroups} /> : null}
            {sheet.layer}
        </div>
    )
}

function Segment({ props, mode, label, icon }: { props: FilterToolbarProps; mode: string; label: string; icon: string }) {
    return (
        <button type="button" className="filter-sheet__segment" data-view-mode={mode} aria-pressed={props.viewMode === mode} onClick={() => { if (props.viewMode !== mode) props.onToggleView?.() }}>
            <Icon name={icon} className="filter-sheet__segment-icon" /><span>{label}</span>
        </button>
    )
}

function SheetContent({ props, close }: { props: FilterToolbarProps; close: () => void }) {
    return (
        <div className="filter-sheet filter-panel--sheet">
            {props.viewMode && props.onToggleView ? (
                <div className="filter-panel__section">
                    <Heading>{t('ui.filter.view')}</Heading>
                    <div className="filter-sheet__segments" role="group" aria-label={t('ui.filter.view')}>
                        <Segment props={props} mode="compact" label={t('ui.filter.grid')} icon="Grid" />
                        <Segment props={props} mode="expanded" label={t('ui.filter.list')} icon="List" />
                    </div>
                </div>
            ) : null}
            <FilterPanelContent props={props} />
            {props.onRefresh ? (
                <button type="button" className="filter-sheet__reload" onClick={() => { close(); props.onRefresh?.() }}>
                    <Icon name="RefreshCw" className="filter-sheet__reload-icon" /><span>{props.sheetText?.reload || t('ui.filter.reloadDefault')}</span>
                </button>
            ) : null}
        </div>
    )
}

function SheetFooter({ latest, close }: { latest: { current: FilterToolbarProps }; close: () => void }) {
    const props = latest.current
    const none = activeFilters(props.filterGroups).length === 0
    return (
        <>
            <button type="button" className="btn btn-secondary filter-sheet__clear" disabled={none} onClick={() => clearFilters(latest.current.filterGroups)}>{t('ui.filter.clear')}</button>
            <button type="button" className="btn btn-primary" onClick={close}>{props.sheetText?.done || t('ui.filter.doneDefault')}</button>
        </>
    )
}
