/**
 * The Texts section of the Painel (F82, REQ-01, REQ-09): the texts of the site by screen, English and Portuguese side by
 * side; the search by word; the Portuguese texts that wait for the owner, approved one by one, the selected ones or all of
 * a screen; the save bar. Since F101 (REQ-01; the approved prototype A2) the screens are found by area, in a list beside the
 * texts (TextsNav.tsx) in place of the row of pills; the search and «só os que aguardam você» look at every screen and
 * answer grouped by screen; a screen shows its first 30 texts and «Ver mais». Since F100 it is a piece of the kit's shell (PanelShell.tsx), which holds the side menu, the
 * overview and the state of every section; this file keeps the section itself and what the Painel is given (`PanelProps`),
 * so a test hands it a storage of its own.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react'
import type { KitLocation, KitPorts } from '../../ui/admin-kit/index'
import { t, tPlural } from '../../i18n/t.js'
import { SaveBar } from './SaveBar'
import { TextRow, type RowDeps } from './TextRow'
import { ScreenList, ScreenPick, ScreenSheet, areaName, screenName, type ListProps } from './TextsNav'
import { arrange, foundIn, isPending, type AreaEntry, type Found, type Locale, type ScreenEntry } from './model'
import type { CrateDeps } from './useCrate'
import type { IdentityDeps } from './useIdentity'
import type { SwitchesDeps } from './useSwitches'
import type { GenresDeps } from './useGenres'
import type { RecipesDeps } from './useRecipes'
import type { SourcesDeps } from './useSources'
import { NOTES, OWNED } from './textsMap'
import type { Panel, PanelDeps } from './usePanel'

/** What the site shows of a language now, as its reader says (services/content). */
export interface SiteState {
    source: 'published' | 'copy' | 'code'
    /** Why: `read`, `copy`, `not_found`, `timeout`, `failed`, `bad_document`, or `not_read` while the read is still going. */
    reason: string
    rejected: Array<{ key: string; reason: string }>
}

export interface PanelProps extends PanelDeps, RowDeps {
    ports: KitPorts
    /** The crate of the entry page: its storage and the search of Apple Music's catalogue. */
    crate: CrateDeps
    /** The recipes of the Blend screen: their storage, the site's dictionary of a recipe of the code, the mark of a copy (F92). */
    recipes: RecipesDeps
    /** The owner's ranking sources: their storage, the draft by the AI and the strategy of a definition (F99; `published/sources`). */
    sources: SourcesDeps
    /** The identity of the app: the order of the menu, the titles of the tabs, the icon and the mark (F100; `published/identity`). */
    identity: IdentityDeps
    /** The switches of the features: their storage and the server's second lock (F93; `published/site`). */
    switches: SwitchesDeps
    /** The map of genres of the inventory: its storage (F120; `published/genres`). Without it, the section says it cannot read. */
    genres?: GenresDeps
    /** Hands the person a file to keep (the download of «Texto em arquivo»); without it, the browser's own download. */
    saveFile?: (name: string, content: string) => void
    /** Leaves the account (the foot of the side menu); without it the entry is not drawn. */
    signOut?: () => void
    siteState: (locale: Locale) => SiteState
    /** Be told when the site's reader changes state (the read ended, a text was refused); returns the way to stop. */
    onSiteState?: (listener: () => void) => () => void
    /** Asks before the person leaves the Painel with changes not saved; returns the way to stop asking (leaveGuard.ts). */
    guardLeave?: (unsaved: () => boolean) => () => void
}

/** The reader's reasons that mean the read could not be made. */
const UNREAD = ['timeout', 'failed', 'bad_document']

/** What the site's own read is doing or how it ended, when that is not «read»: reading, could not be read, nothing published. */
function SiteRead({ reason }: { reason: string }) {
    if (reason === 'not_read') return <span className="cms-soft" data-site-read="reading">{t('admin.site.reading')}</span>
    if (UNREAD.includes(reason)) return <span className="ak-badge warn" data-site-read="failed">{t('admin.site.unread', { why: t(`admin.site.why.${reason}`) })}</span>
    if (reason === 'not_found') return <span className="cms-soft" data-site-read="none">{t('admin.site.none')}</span>
    return null
}

export function SiteLine({ state }: { state: SiteState }) {
    const count = state.rejected.length
    return (
        <p className="cms-site" data-site={state.source}>
            <span className="cms-soft">{t('admin.site.label')}:</span> <b>{t(`admin.site.${state.source}`)}</b>
            <SiteRead reason={state.reason} />
            {count > 0 && <span className="ak-badge err" data-rejected={count}>{tPlural('admin.site.rejected', count, { count })}</span>}
        </p>
    )
}

function Empty({ query, onClear, onShowAll }: { query: string; onClear: () => void; onShowAll: () => void }) {
    if (query) {
        return (
            <div className="cms-empty" data-empty="search">
                <b>{t('admin.empty.search.title', { query })}</b>{t('admin.empty.search.body')}
                <button type="button" className="cms-lnk" onClick={onClear}>{t('admin.empty.search.clear')}</button>
            </div>
        )
    }
    return (
        <div className="cms-empty" data-empty="pending">
            <b>{t('admin.empty.pending.title')}</b>{t('admin.empty.pending.body')}
            <button type="button" className="cms-lnk" onClick={onShowAll}>{t('admin.empty.pending.showAll')}</button>
        </div>
    )
}

function Bulk({ panel, waiting, selected }: { panel: Panel; waiting: string[]; selected: string[] }) {
    if (!waiting.length) return null
    return (
        <div className="cms-bulk">
            <span>{tPlural('admin.texts.bulk', waiting.length, { count: waiting.length })}</span>
            <button type="button" className="ak-btn sm" data-act="approve-selected" disabled={!selected.length} onClick={() => panel.approve(selected)}>{t('admin.texts.approveSelected', { count: selected.length })}</button>
            <button type="button" className="ak-btn sm" data-act="approve-screen" onClick={() => panel.approve(waiting)}>{t('admin.texts.approveScreen')}</button>
        </div>
    )
}

/** What the read is doing, when there is nothing to edit yet: reading, could not read, or no permission. */
export function Gate({ panel }: { panel: Pick<Panel, 'phase' | 'read'> }) {
    if (panel.phase === 'reading') return <div className="ak-notice" role="status" data-read="reading">{t('admin.read.reading')}</div>
    if (panel.phase === 'failed') {
        return <div className="ak-notice err" role="alert" data-read="failed">{t('admin.read.failed')}<button type="button" className="ak-btn" onClick={panel.read}>{t('admin.read.retry')}</button></div>
    }
    return <div className="ak-notice warn" role="alert" data-read="denied"><b>{t('admin.noPermission.title')}</b> {t('admin.noPermission.body')}</div>
}

/** The section of the texts in the kit's shell, and the screen of the site its address names: `/admin/texts/blend` is `blend` (F100). */
export const TEXTS_PATH = 'texts'
const screenAt = (where: KitLocation): string => (where.path === TEXTS_PATH ? where.itemId ?? '' : '')

/** How many rows a screen shows before «Ver mais», and how many a group of a list across the screens does. */
const SCREEN_STEP = 30
const GROUP_STEP = 6
/** Where the list beside the texts sticks, under the top bar (admin-skin.css, `.tx-list`). */
const LIST_TOP = 92

interface RowsProps { keys: readonly string[]; id: string; step: number; limits: Record<string, number>; onMore: (id: string, limit: number) => void; row: (key: string) => ReactNode }

/** The rows of a list, the first ones; «Ver mais N · faltam M» brings the next ones (a screen has up to 300 texts). */
function Rows({ keys, id, step, limits, onMore, row }: RowsProps) {
    const limit = limits[id] ?? step
    const rest = keys.length - limit
    return (
        <div className="cms-rows">
            {keys.slice(0, limit).map(row)}
            {rest > 0 && <button type="button" className="ak-btn tx-more" data-act="more" onClick={() => onMore(id, limit + step)}>{t('admin.texts.more', { count: Math.min(rest, step), rest })}</button>}
        </div>
    )
}

/** The head of the screen on view: its name, the area it belongs to, how many texts it has and how many wait. */
function ScreenHead({ screen }: { screen: ScreenEntry }) {
    return (
        <div className="tx-head" data-screen-head={screen.id}>
            <h2>{screenName(screen.id)}</h2>
            <p>
                {areaName(screen.area)} · {tPlural('admin.texts.head.texts', screen.keys.length, { count: screen.keys.length })}
                {screen.waiting > 0 && <> · <b>{tPlural('admin.texts.head.waiting', screen.waiting, { count: screen.waiting })}</b></>}
            </p>
        </div>
    )
}

/** What a list across the screens found, in one line: how many texts, on how many screens. */
function Summary({ groups, query }: { groups: readonly Found[]; query: string }) {
    const total = groups.reduce((sum, group) => sum + group.keys.length, 0)
    const what = query ? tPlural('admin.texts.sum.search', total, { count: total, query }) : tPlural('admin.texts.sum.waiting', total, { count: total })
    return <p className="tx-sum" data-found={total}><b>{what}, {tPlural('admin.texts.sum.screens', groups.length, { count: groups.length })}</b></p>
}

/** The address of a screen's group inside a list across the screens (the list beside the texts jumps to it). */
const groupId = (screen: string): string => ['cms-g', screen].join('-')

/** The pieces a list of rows shares: the panel, what is picked, how to draw a row and how to bring more of them. */
interface ListOf { panel: Panel; picked: readonly string[]; limits: Record<string, number>; onMore: (id: string, limit: number) => void; row: (key: string) => ReactNode }

/** One screen of a list across the screens: its name, «N de M», the approval of what waits on it, the way to open it, its rows. */
function Group({ group, of, onOpen }: { group: Found; of: ListOf; onOpen: (screen: string) => void }) {
    const { screen, keys } = group
    const waiting = keys.filter((key) => isPending(of.panel.values, key))
    const selected = of.picked.filter((key) => waiting.includes(key))
    return (
        <section className="tx-g" id={groupId(screen.id)} data-group={screen.id}>
            <div className="tx-gh">
                <h3>{screenName(screen.id)}</h3>
                <span className="tx-c">{areaName(screen.area)} · {t('admin.texts.group.of', { shown: keys.length, total: screen.keys.length })}</span>
                {waiting.length > 0 && (
                    <>
                        <button type="button" className="ak-btn sm" data-act="approve-selected" disabled={!selected.length} onClick={() => of.panel.approve(selected)}>{t('admin.texts.approveSelected', { count: selected.length })}</button>
                        <button type="button" className="ak-btn sm" data-act="approve-screen" onClick={() => of.panel.approve(waiting)}>{t('admin.texts.approveScreen')}</button>
                    </>
                )}
                <button type="button" className="ak-btn sm" data-act="open-screen" onClick={() => onOpen(screen.id)}>{t('admin.texts.group.open')}</button>
            </div>
            <Rows keys={keys} id={`g:${screen.id}`} step={GROUP_STEP} limits={of.limits} onMore={of.onMore} row={of.row} />
        </section>
    )
}

/** The list beside the texts never passes the bottom of the window, wherever the page is scrolled, and brings the screen on view into sight. */
function useListFit(list: RefObject<HTMLElement | null>, current: string) {
    const fit = useCallback(() => {
        const el = list.current
        if (el) el.style.maxHeight = `${Math.max(200, window.innerHeight - Math.max(LIST_TOP, el.getBoundingClientRect().top) - 16)}px`
    }, [list])
    // after every draw too: a message that opens above the list (the confirmation, the conflict) pushes it down
    useEffect(fit)
    useEffect(() => {
        window.addEventListener('scroll', fit, { passive: true, capture: true })
        window.addEventListener('resize', fit)
        return () => { window.removeEventListener('scroll', fit, { capture: true }); window.removeEventListener('resize', fit) }
    }, [fit])
    useEffect(() => {
        const el = list.current
        const on = el?.querySelector('[aria-current="true"]')
        if (!el || !on || el.scrollHeight <= el.clientHeight) return
        const top = on.getBoundingClientRect().top - el.getBoundingClientRect().top + el.scrollTop
        if (top < el.scrollTop || top > el.scrollTop + el.clientHeight - 40) el.scrollTop = Math.max(0, top - el.clientHeight / 3)
    }, [list, current])
}

/** The top of the page, when a screen is opened: its head and its first texts are what the owner asked for. */
const toTop = () => { const page = document.scrollingElement; if (page) page.scrollTop = 0 }

/**
 * The note at the top of a screen that says who owns what (F101, REQ-02, REQ-03; TXT-10). Its text names screens of the
 * Painel by {placeholders}; each is drawn in bold, with the name the menu gives it.
 */
function Note({ screen }: { screen: string }) {
    const key = NOTES[screen]
    if (!key) return null
    const names: Record<string, string> = { identity: t('admin.nav.identity'), tab: t('admin.nav.tab'), menu: t('admin.nav.menu'), frame: t('admin.screens.shell') }
    return <p className="tx-note" data-note={screen}>{t(key).split(/\{(\w+)\}/).map((part, index) => (index % 2 ? <b key={part}>{names[part] ?? part}</b> : part))}</p>
}

/** A list across the screens: nothing found, or how many on how many screens and one group per screen. */
function Across({ groups, query, of, onOpen, onClear, onShowAll }: { groups: readonly Found[]; query: string; of: ListOf; onOpen: (screen: string) => void; onClear: () => void; onShowAll: () => void }) {
    if (!groups.length) return <Empty query={query} onClear={onClear} onShowAll={onShowAll} />
    return (
        <>
            <Summary groups={groups} query={query} />
            {groups.map((group) => <Group key={group.screen.id} group={group} of={of} onOpen={onOpen} />)}
        </>
    )
}

/** One screen on view: the button of the phone, its head, the approval of what waits on it, its rows. */
function OnScreen({ screen, of, onPick, pickRef }: { screen: ScreenEntry; of: ListOf; onPick: () => void; pickRef: RefObject<HTMLButtonElement | null> }) {
    const waiting = screen.keys.filter((key) => isPending(of.panel.values, key))
    return (
        <>
            <ScreenPick screen={screen} onOpen={onPick} pickRef={pickRef} />
            <ScreenHead screen={screen} />
            <Note screen={screen.id} />
            <Bulk panel={of.panel} waiting={waiting} selected={of.picked.filter((key) => waiting.includes(key))} />
            <Rows keys={screen.keys} id={`s:${screen.id}`} step={SCREEN_STEP} limits={of.limits} onMore={of.onMore} row={of.row} />
        </>
    )
}

/** The screen on view: the one the address names, or the first of the list; it follows the address when the shell moves it. */
function useScreen(navigation: KitPorts['navigation'], screens: readonly ScreenEntry[]) {
    const [screen, setScreen] = useState(() => screenAt(navigation.where()))
    useEffect(() => navigation.listen(() => setScreen((now) => screenAt(navigation.where()) || now)), [navigation])
    return { current: screens.find((entry) => entry.id === screen) ?? screens[0], setScreen }
}

/** What the owner asked the list for: a word, or only what waits; either one makes it a list across the screens. */
function useFilter(areas: readonly AreaEntry[], values: Panel['values']) {
    const [query, setQuery] = useState('')
    const [onlyPending, setOnlyPending] = useState(false)
    const across = Boolean(query.trim()) || onlyPending
    const groups = useMemo(() => (across ? foundIn(areas, values, { query, onlyPending }) : []), [across, areas, values, query, onlyPending])
    const hits = across ? Object.fromEntries(groups.map((group) => [group.screen.id, group.keys.length])) : null
    return { query, setQuery, onlyPending, setOnlyPending, across, groups, hits, clear: () => { setQuery(''); setOnlyPending(false) } }
}

/** What the section of the texts keeps while it is on screen: the screen on view, the filter, the open row, what is picked. */
export interface TextsState {
    props: PanelProps
    panel: Panel
    filter: ReturnType<typeof useFilter>
    total: number
    of: ListOf
    listOf: ListProps
    list: RefObject<HTMLElement | null>
    pick: RefObject<HTMLButtonElement | null>
    current: ScreenEntry | undefined
    sheet: boolean
    openSheet: () => void
    closeSheet: () => void
    go: (id: string) => void
}

/**
 * The state of the section, one for its two cards («Achar um texto» and «Os textos», UAT-339: the kit draws each card, so the state
 * lives above them). It is let go when the owner leaves the section (`active` false), as the section's own state was when it was one piece.
 */
export function useTexts(props: PanelProps, panel: Panel, active: boolean): TextsState {
    const navigation = props.ports.navigation
    const areas = useMemo(() => arrange(panel.values), [panel.values])
    const screens = useMemo(() => areas.flatMap((area) => area.screens), [areas])
    const { current, setScreen } = useScreen(navigation, screens)
    const filter = useFilter(areas, panel.values)
    const [open, setOpen] = useState<string | null>(null)
    const [picked, setPicked] = useState<readonly string[]>([])
    const [folded, setFolded] = useState<Record<string, boolean>>({})
    const [limits, setLimits] = useState<Record<string, number>>({})
    const [sheet, setSheet] = useState(false)
    const list = useRef<HTMLElement | null>(null)
    const pick = useRef<HTMLButtonElement | null>(null)
    const on = current?.id ?? ''
    useListFit(list, on)
    const { setQuery, setOnlyPending } = filter
    useEffect(() => {
        if (active) return
        setQuery(''); setOnlyPending(false); setOpen(null); setPicked([]); setFolded({}); setLimits({}); setSheet(false)
    }, [active, setQuery, setOnlyPending])
    const total = areas.reduce((sum, area) => sum + area.waiting, 0)
    const rejected = (key: string) => Object.fromEntries((['en', 'pt'] as const).map((locale) => [locale, props.siteState(locale).rejected.find((entry) => entry.key === key)?.reason]))
    // The Painel replaces its own address: «back» leaves the Painel (and asks first), it never redraws it over what was typed.
    const go = (id: string) => {
        filter.clear(); setFolded({}); setOpen(null); setSheet(false); setScreen(id)
        navigation.go({ path: TEXTS_PATH, itemId: id }, { replace: true })
        toTop()
    }
    const closeSheet = useCallback(() => { setSheet(false); pick.current?.focus() }, [])
    const jump = (id: string) => document.getElementById(groupId(id))?.scrollIntoView?.({ block: 'start' })
    // one owner per text (REQ-03): a text with a screen of its own in the Painel is opened there
    const ownerOf = (key: string) => (OWNED[key] ? { name: t(`admin.nav.${OWNED[key]}`), open: () => navigation.go({ path: OWNED[key] }, { replace: true }) } : undefined)
    const row = (key: string) => (
        <TextRow key={key} id={key} panel={panel} deps={props} open={open === key} onOpen={setOpen} rejected={rejected(key)} owner={ownerOf(key)}
            selected={picked.includes(key)} onSelect={(id, chosen) => setPicked((now) => (chosen ? [...now, id] : now.filter((other) => other !== id)))} />
    )
    const of: ListOf = { panel, picked, limits, row, onMore: (id, limit) => setLimits((now) => ({ ...now, [id]: limit })) }
    const listOf: ListProps = { areas, current: on, hits: filter.hits, folded, onFold: (area, isFolded) => setFolded((now) => ({ ...now, [area]: isFolded })), onGo: go, onJump: jump }
    return { props, panel, filter, total, of, listOf, list, pick, current, sheet, openSheet: () => setSheet(true), closeSheet, go }
}

/** Card 1, «Achar um texto»: the line about the site, the save bar, the search by a word and «só os que aguardam você». */
export function TextsFind({ texts, site }: { texts: TextsState; site: SiteState }) {
    const { panel, filter, total } = texts
    return (
        <div data-block="texts-find">
            <SaveBar panel={panel} />
            <SiteLine state={site} />
            <div className="cms-tools">
                <label className="ak-vh" htmlFor="cms-q">{t('admin.texts.search')}</label>
                <input id="cms-q" type="search" className="ak-input" placeholder={t('admin.texts.search')} value={filter.query} autoComplete="off" onChange={(event) => filter.setQuery(event.target.value)} />
                <label className="cms-only"><input type="checkbox" checked={filter.onlyPending} onChange={(event) => filter.setOnlyPending(event.target.checked)} /> {t('admin.texts.onlyPending', { count: total })}</label>
            </div>
        </div>
    )
}

/** Card 2, «Os textos»: the list of the screens beside the texts of the one on view, or what the search found across the screens. */
export function TextsBody({ texts }: { texts: TextsState }) {
    const { filter, of, listOf, list, pick, current, sheet, go } = texts
    return (
        <div data-block="texts-list">
            <div className="tx-split">
                <ScreenList {...listOf} listRef={list} />
                <div className="tx-body">
                    {filter.across
                        ? <Across groups={filter.groups} query={filter.query.trim()} of={of} onOpen={go} onClear={() => filter.setQuery('')} onShowAll={() => filter.setOnlyPending(false)} />
                        : current && <OnScreen screen={current} of={of} onPick={texts.openSheet} pickRef={pick} />}
                </div>
            </div>
            {sheet && <ScreenSheet list={listOf} onClose={texts.closeSheet} />}
        </div>
    )
}
