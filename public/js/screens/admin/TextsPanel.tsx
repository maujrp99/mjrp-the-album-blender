/**
 * The Texts section of the Painel (F82, REQ-01, REQ-09): the texts of the site by screen, English and Portuguese side by
 * side; the search by word; the Portuguese texts that wait for the owner, approved one by one, the selected ones or all of
 * a screen; the save bar. Since F100 it is a piece of the kit's shell (PanelShell.tsx), which holds the side menu, the
 * overview and the state of every section; this file keeps the section itself and what the Painel is given (`PanelProps`),
 * so a test hands it a storage of its own.
 */
import { useEffect, useMemo, useState } from 'react'
import type { KitLocation, KitPorts } from '../../ui/admin-kit/index'
import { t, tPlural } from '../../i18n/t.js'
import { SaveBar } from './SaveBar'
import { TextRow, type RowDeps } from './TextRow'
import { pendingOf, screensOf, visibleKeys, type Locale } from './model'
import type { CrateDeps } from './useCrate'
import type { IdentityDeps } from './useIdentity'
import type { SwitchesDeps } from './useSwitches'
import type { RecipesDeps } from './useRecipes'
import type { SourcesDeps } from './useSources'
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
const screenOf = (where: KitLocation): string => (where.path === TEXTS_PATH ? where.itemId ?? '' : '')

export function Texts({ props, panel }: { props: PanelProps; panel: Panel }) {
    const navigation = props.ports.navigation
    const screens = useMemo(() => screensOf(panel.values), [panel.values])
    const [screen, setScreen] = useState(() => screenOf(navigation.where()))
    const [query, setQuery] = useState('')
    const [onlyPending, setOnlyPending] = useState(false)
    const [open, setOpen] = useState<string | null>(null)
    const [picked, setPicked] = useState<readonly string[]>([])
    useEffect(() => navigation.listen(() => setScreen((now) => screenOf(navigation.where()) || now)), [navigation])
    const current = screens.some((entry) => entry.id === screen) ? screen : screens[0]?.id ?? ''
    const keys = useMemo(() => visibleKeys(panel.values, { screen: current, query, onlyPending }), [panel.values, current, query, onlyPending])
    const waiting = pendingOf(panel.values, current)
    const selected = picked.filter((key) => waiting.includes(key))
    const rejected = (key: string) => Object.fromEntries((['en', 'pt'] as const).map((locale) => [locale, props.siteState(locale).rejected.find((entry) => entry.key === key)?.reason]))
    // The Painel replaces its own address: «back» leaves the Painel (and asks first), it never redraws it over what was typed.
    const go = (id: string) => { setQuery(''); setScreen(id); navigation.go({ path: TEXTS_PATH, itemId: id }, { replace: true }) }
    return (
        <>
            <SaveBar panel={panel} />
            <div className="cms-screens" role="group" aria-label={t('admin.texts.screens')}>
                {screens.map((entry) => (
                    <button key={entry.id} type="button" className="cms-chip" data-screen={entry.id} aria-pressed={!query && entry.id === current} onClick={() => go(entry.id)}>
                        {t(`admin.screens.${entry.id}`)}{entry.waiting > 0 && <span className="cms-n" title={t('admin.tag.pending')}>{entry.waiting}</span>}
                    </button>
                ))}
            </div>
            <div className="cms-tools">
                <label className="ak-vh" htmlFor="cms-q">{t('admin.texts.search')}</label>
                <input id="cms-q" type="search" className="ak-input" placeholder={t('admin.texts.search')} value={query} autoComplete="off" onChange={(event) => setQuery(event.target.value)} />
                <label className="cms-only"><input type="checkbox" checked={onlyPending} onChange={(event) => setOnlyPending(event.target.checked)} /> {t('admin.texts.onlyPending', { count: waiting.length })}</label>
            </div>
            {!query && <Bulk panel={panel} waiting={waiting} selected={selected} />}
            <div className="cms-rows">
                {keys.map((key) => (
                    <TextRow key={key} id={key} panel={panel} deps={props} open={open === key} onOpen={setOpen} rejected={rejected(key)}
                        selected={picked.includes(key)} onSelect={(id, on) => setPicked((now) => (on ? [...now, id] : now.filter((other) => other !== id)))} />
                ))}
                {!keys.length && <Empty query={query.trim()} onClear={() => setQuery('')} onShowAll={() => setOnlyPending(false)} />}
            </div>
        </>
    )
}
