/**
 * The Painel (/admin) on the admin kit's shell (F100, REQ-01; the approved prototype design/proposals/f100-admin/): the side
 * menu, the top bar with the title of the screen and the overview are the kit's (`KitApp`, a stamped copy never edited here);
 * the sections of the Painel enter as the project's own pieces (`kind: 'custom'`), so they keep what the kit lacks: English
 * and Portuguese side by side, «Descartar», the conflict of three versions and the approval in a batch.
 *
 * The state of every section (the texts, the crate, the recipes) lives here, above the shell: moving between the sections
 * loses nothing that was not saved. The kit's own content is empty (the Painel saves through its own stores), which is why
 * the skin hides the kit's «Tudo salvo · Salvar» of the top bar: each section says its own.
 */
import { useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from 'react'
import { textOf, type KitLocation, type KitPorts, type KitSchema, type KitSection } from '../../ui/admin-kit/index'
import { KitApp, type KitExtension } from '../../ui/admin-kit/react'
import { t, tPlural } from '../../i18n/t.js'
import { useLocale } from '../../react-bridge/useLocale'
import { downloadFile } from '../../utils/downloadFile.js'
import { Add, CrateBar, CrateSource, SideList } from './CratePanel'
import { FileDownload, FileUpload } from './FileSection'
import { IdentityMark, IdentityName, IdentityPlaces } from './IdentitySection'
import { MenuNames, MenuOrder, MenuPreview } from './MenuSection'
import { RecipesBuilding, RecipesListCard, RecipesNewCard, useRecipesView } from './RecipesPanel'
import { SwitchesSection, switchesOn } from './SwitchesSection'
import { TabCard, TabIcon, TabWhen } from './TabSection'
import { SaveBar } from './SaveBar'
import { Gate, TEXTS_PATH, TextsBody, TextsFind, useTexts, type PanelProps } from './TextsPanel'
import { screenName } from './TextsNav'
import { TopBarContext } from './TopKeys'
import type { LastSave } from './kitPorts'
import { STOP_KEY } from './MenuSection'
import { TAB_TITLE } from './TabSection'
import { createPortal } from 'react-dom'
import { screensOf, type Locale } from './model'
import { useCrate, type Crate } from './useCrate'
import { useIdentity, type Identity } from './useIdentity'
import { usePanel, type Panel } from './usePanel'
import { nameOf, useRecipes, type Recipes } from './useRecipes'
import { ownSourceRef } from '@shared/content/recipeDefinition.js'
import { SourceScreen } from './SourceScreen'
import { useSources } from './useSources'
import { useSwitches, type Switches } from './useSwitches'
import { useGenres, type Genres, type GenresDeps } from './useGenres'
import { GenresSection } from './GenresSection'

export type { PanelProps } from './TextsPanel'

/** A section of the Painel that keeps a state of its own. */
export type Section = 'texts' | 'crate' | 'recipes' | 'genres' | 'switches'
/** The menu in the prototype's order: the switches of the features stand last (F93). */
const MENU = ['file', 'identity', 'tab', 'menu', 'texts', 'crate', 'recipes', 'genres', 'switches'] as const
type Place = typeof MENU[number] | 'overview'

/** One piece of the project fills a whole section: a block with no title, the piece inside; the line under the title is the kit's. */
const pieceOf = (id: string, title: string, menuTitle: string, subtitle?: string): KitSection => ({
    id, path: id, title, menuTitle, ...(subtitle ? { subtitle } : {}), blocks: [{ id, title: '', elements: [{ kind: 'custom', id }] }],
})

/**
 * The numbered cards of a new screen, in order: each is a block the KIT draws (the number, the title, the line under it, its
 * own padding) with one piece of the Painel inside, so the kit's own index, «Nesta tela», lists them (ADM-05).
 * The card's id, the word of its title and, when it has one, of the line under it.
 */
const CARDS: Partial<Record<typeof MENU[number], ReadonlyArray<readonly [string, string, string?]>>> = {
    file: [['file-download', 'admin.file.download.title'], ['file-upload', 'admin.file.upload.title', 'admin.file.upload.hint']],
    identity: [['app-name', 'admin.identity.name.title', 'admin.identity.name.hint'], ['name-places', 'admin.identity.places.title'], ['mark', 'admin.identity.mark.title', 'admin.identity.mark.hint']],
    tab: [['tab-app', 'admin.tab.band.app'], ['tab-entry', 'admin.tab.band.entry'], ['tab-panel', 'admin.tab.band.panel'], ['tab-icon', 'admin.tab.icon.title', 'admin.tab.icon.hint'], ['tab-when', 'admin.tab.when.title']],
    texts: [['texts-find', 'admin.texts.card.find', 'admin.texts.card.findHint'], ['texts-list', 'admin.texts.card.list', 'admin.texts.card.listHint']],
    crate: [['crate-a', 'admin.crate.side.a', 'admin.crate.side.hint.a'], ['crate-b', 'admin.crate.side.b', 'admin.crate.side.hint.b'], ['crate-add', 'admin.crate.add.title']],
    recipes: [['recipes-list', 'admin.recipes.card.list', 'admin.recipes.card.listHint'], ['recipes-new', 'admin.recipes.card.new']],
    menu: [['menu-order', 'admin.menu.order.title', 'admin.menu.order.hint'], ['menu-names', 'admin.menu.names.title', 'admin.menu.names.hint'], ['menu-preview', 'admin.menu.preview.title', 'admin.menu.preview.hint']],
}

const cardsOf = (section: KitSection, cards: ReadonlyArray<readonly [string, string, string?]>): KitSection => ({
    ...section,
    blocks: cards.map(([id, title, hint], index) => ({ id, number: String(index + 1), title: t(title), ...(hint ? { subtitle: t(hint) } : {}), elements: [{ kind: 'custom' as const, id }] })),
})

/**
 * The schema the shell is built from: one entry per section, in the order of the menu. A section in `plain` is ONE piece with no cards:
 * the one that has nothing to show yet (reading, could not read) and the recipes while the builder of a recipe is on screen.
 */
export function panelSchema(plain: readonly string[] = []): KitSchema {
    const sections = MENU.map((id) => {
        const name = t(`admin.nav.${id}`)
        const section = pieceOf(id, t(`admin.${id}.title`), name, t(`admin.${id}.lead`))
        const cards = CARDS[id]
        return cards && !plain.includes(id) ? cardsOf(section, cards) : section
    })
    // The menu follows what the Painel read, not the kit's own content (empty here): the count is the Painel's.
    return { name: t('admin.nav.label'), languages: ['en'], states: {}, sections, arrange: () => sections }
}

/** The shell's own content is empty: it is read at once and never saved (each section saves through its own store). */
const NOTHING = { load: async () => ({ ok: true as const, value: { values: {}, version: '' } }), save: async () => ({ ok: true as const, value: { version: '' } }) }

/** The kit's ports as the shell uses them, and the place the Painel is at, kept here so the sections outside the kit follow it. */
function useShellPorts(ports: KitPorts): { ports: KitPorts; where: KitLocation } {
    const navigation = ports.navigation
    const [where, setWhere] = useState<KitLocation>(() => navigation.where())
    useEffect(() => navigation.listen(() => setWhere(navigation.where())), [navigation])
    const shell = useMemo<KitPorts>(() => {
        // A move asked from outside the kit (the overview's «Aprovar em Textos») is heard by the kit as the back button is.
        const heard = new Set<() => void>()
        return {
            ...ports, ...NOTHING,
            // the overview's rows say the name and «Abrir»: a section of the Painel has no count of fields
            texts: { ...ports.texts, sectionCount: '' },
            navigation: {
                where: () => navigation.where(),
                go: (target, options) => { navigation.go(target, options); setWhere(target); heard.forEach((changed) => changed()) },
                listen: (changed) => { heard.add(changed); const stop = navigation.listen(changed); return () => { heard.delete(changed); stop() } },
            },
        }
    }, [ports, navigation])
    return { ports: shell, where }
}

const sectionOf = (where: KitLocation): Place => ((MENU as readonly string[]).includes(where.path) ? where.path as Place : 'overview')

/** «Espera você»: the Portuguese texts that wait for the owner, by screen, and the way to approve them. */
function Waiting({ screens, onOpen }: { screens: Array<{ id: string; waiting: number }>; onOpen: (screen: string) => void }) {
    const waiting = screens.filter((entry) => entry.waiting > 0)
    const count = waiting.reduce((sum, entry) => sum + entry.waiting, 0)
    if (!count) return <div className="cms-wait" data-waiting="0"><b>{t('admin.overview.waiting.title')}</b><p className="cms-wait-big">{t('admin.overview.waiting.none')}</p></div>
    return (
        <div className="cms-wait has" data-waiting={count}>
            <b>{t('admin.overview.waiting.title')}</b>
            <p className="cms-wait-big">{tPlural('admin.overview.waiting.texts', count, { count })}</p>
            <div className="cms-screens">
                {waiting.map((entry) => (
                    <button key={entry.id} type="button" className="cms-chip" data-waiting-screen={entry.id} onClick={() => onOpen(entry.id)}>
                        {screenName(entry.id)}<span className="cms-n">{entry.waiting}</span>
                    </button>
                ))}
            </div>
            <button type="button" className="ak-btn pri" data-act="approve-in-texts" onClick={() => onOpen(waiting[0].id)}>{t('admin.overview.waiting.open')}</button>
        </div>
    )
}

interface AreaState { state: string; badge?: string }

interface AreaAt { panel: Panel; crate: Crate; recipes: Recipes; identity: Identity; switches: Switches; genres: Genres; waiting: number; locale: Locale }
const savedOr = (changed: boolean): AreaState => (changed ? { state: '', badge: t('admin.overview.area.unsaved') } : { state: t('admin.bar.saved') })
/** The texts as an area: what waits for the owner is the badge; what is not saved, or «all approved», the state. */
function textsArea({ panel, waiting }: AreaAt): AreaState {
    const count = panel.unsaved.length
    const state = count ? tPlural('admin.bar.unsaved', count, { count }) : ''
    // the state is always said, and the badge for what waits sits next to it (UAT-338)
    if (waiting) return { state: state || t('admin.overview.area.texts', { count: Object.keys(panel.values).length }), badge: tPlural('admin.overview.area.waiting', waiting, { count: waiting }) }
    return { state: state || t('admin.overview.area.allApproved') }
}
/** What an area of the Painel is at, in a few words, and what asks for attention in it (the overview's OVW-03). */
const AREAS: Record<typeof MENU[number], (at: AreaAt) => AreaState> = {
    file: ({ panel }) => ({ state: t('admin.overview.area.file', { count: Object.keys(panel.values).length }) }),
    identity: ({ panel, identity, locale }) => ({ state: textOf(panel.values, 'shell.logo.title', locale), ...(identity.changed.includes('mark') ? { badge: t('admin.overview.area.unsaved') } : {}) }),
    tab: ({ panel, identity, locale }) => ({ state: textOf(panel.values, TAB_TITLE, locale), ...(['entryTitle', 'panelTitle', 'icon'].some((field) => identity.changed.includes(field)) ? { badge: t('admin.overview.area.unsaved') } : {}) }),
    menu: ({ panel, identity, locale }) => ({ state: identity.value.order.map((stop) => textOf(panel.values, STOP_KEY[stop], locale)).filter(Boolean).join(' · '), ...(identity.changed.includes('order') ? { badge: t('admin.overview.area.unsaved') } : {}) }),
    texts: textsArea,
    crate: ({ crate }) => savedOr(crate.unsaved),
    recipes: ({ recipes }) => savedOr(recipes.unsaved > 0),
    genres: ({ genres }) => (genres.phase === 'ready' ? savedOr(genres.changed.length > 0) : { state: '', ...(genres.phase === 'failed' ? { badge: t('admin.genres.unread') } : {}) }),
    switches: ({ switches }) => (switches.phase === 'ready' ? { state: tPlural('admin.overview.area.switchesOn', switchesOn(switches), { count: switchesOn(switches) }) } : { state: '', ...(switches.phase === 'failed' ? { badge: t('admin.switches.tag.unknown') } : {}) }),
}

/** One line per area, in the order of the menu: the name, its state, what asks for attention and «Abrir →». */
function Areas({ at, onOpen }: { at: AreaAt; onOpen: (id: string) => void }) {
    return (
        <ul className="cms-areas" aria-label={t('admin.overview.areas')}>
            {MENU.map((id) => {
                const area = AREAS[id](at)
                return (
                    <li key={id} className="cms-area" data-area={id}>
                        <b>{t(`admin.nav.${id}`)}</b>
                        <span className="cms-area-what">
                            <span className="cms-area-state">{area.state}</span>
                            {area.badge && <em className="ak-badge warn" data-area-badge="">{area.badge}</em>}
                        </span>
                        <button type="button" className="cms-lnk" data-act="open-area" onClick={() => onOpen(id)}>{t('admin.overview.area.open')}</button>
                    </li>
                )
            })}
        </ul>
    )
}

/** The newest of the saves the Painel made, or null: a save the server has not dated yet is the newest. */
export const newestOf = (saves: readonly LastSave[]): LastSave | null => saves.reduce<LastSave | null>((best, save) => (!best || (save.at ?? Infinity) > (best.at ?? Infinity) ? save : best), null)

/** The moment in the owner's words: «today, 14:32», or the date and the time. */
export function momentOf(at: number | null, locale: Locale, now = Date.now()): string {
    if (at === null) return t('admin.overview.last.now')
    const tag = locale === 'pt' ? 'pt-BR' : 'en-US'
    const time = new Intl.DateTimeFormat(tag, { hour: '2-digit', minute: '2-digit' }).format(at)
    if (new Date(at).toDateString() === new Date(now).toDateString()) return t('admin.overview.last.today', { time })
    return `${new Intl.DateTimeFormat(tag, { dateStyle: 'short' }).format(at)}, ${time}`
}

/** «Última publicação» (OVW-02): when, what and who, from the Painel's own record of its saves; read again after each save. */
function useLastSave(store: PanelProps['store'], saves: number): LastSave | null | undefined {
    const [last, setLast] = useState<LastSave | null | undefined>(undefined)
    useEffect(() => {
        let alive = true
        const read = store.lastSaves
        if (!read) { setLast(null); return undefined }
        read().then((all) => { if (alive) setLast(newestOf(all)) }, () => { if (alive) setLast(null) })
        return () => { alive = false }
    }, [store, saves])
    return last
}

function LastPublication({ last, locale }: { last: LastSave | null | undefined; locale: Locale }) {
    if (last === undefined) return null
    if (!last) return <p className="cms-last" data-last-publication="none"><b>{t('admin.overview.last.title')}</b> {t('admin.overview.last.none')}</p>
    const what = last.doc.startsWith('texts_') ? tPlural('admin.overview.last.texts', last.keys, { count: last.keys, language: t(`admin.lang.${last.doc.slice(6)}`) }) : t(`admin.overview.last.doc.${last.doc}`)
    return (
        <p className="cms-last" data-last-publication={last.doc}>
            <b>{t('admin.overview.last.title')}</b> {momentOf(last.at, locale)} · {what}, {t(last.mine ? 'admin.overview.last.you' : 'admin.overview.last.other')}
        </p>
    )
}

/** The foot of the side menu: who is in, the way to the site and the way out. */
function Foot({ signOut }: { signOut?: () => void }) {
    return (
        <>
            <div className="cms-who"><span className="cms-avatar" aria-hidden="true">M</span><div><b>{t('admin.who.you')}</b><small>{t('admin.who.role')}</small></div></div>
            <a className="cms-foot-lnk" href="/" target="_blank" rel="noopener">{t('admin.foot.site')}</a>
            {signOut && <button type="button" className="cms-foot-lnk" data-act="sign-out" onClick={signOut}>{t('admin.foot.signOut')}</button>}
        </>
    )
}

/** The sections that are ONE piece with no cards now: the ones still reading, and the recipes while a recipe is built. */
const plainSections = (texts: string, crate: string, recipes: string, building: boolean): string[] => [
    ...(texts === 'ready' ? [] : ['texts']), ...(crate === 'ready' ? [] : ['crate']), ...(recipes === 'ready' && !building ? [] : ['recipes']),
]

/** Whether the «own source» screen is on, in place of the builder (the phone draws no section header over it, UAT-340). */
const ownScreenOpen = (section: Place, recipes: Recipes, own: { open: boolean }): boolean => section === 'recipes' && recipes.phase === 'ready' && Boolean(recipes.builder) && own.open

/** No storage of the genres given (a Painel drawn without it): the section says it could not read. */
const NO_GENRES: GenresDeps = { store: { read: () => Promise.reject(new Error('no storage of the genres')), save: () => Promise.reject(new Error('no storage of the genres')) } }

const genresDepsOf = (props: PanelProps): GenresDeps => props.genres ?? NO_GENRES

/** The phase of the section on screen: the sections that read on their own say theirs; every other works on the texts that were read. */
function phaseOf(section: Place, own: Record<'crate' | 'recipes' | 'switches' | 'genres', { phase: string }>, texts: string): string {
    return section in own ? own[section as keyof typeof own].phase : texts
}

export function PanelShell(props: PanelProps) {
    const locale = useLocale() // draws again when the language or the published texts change
    const panel = usePanel(props)
    // The crate and the recipes are read with the Painel and kept while the owner moves between the sections: a change not saved is not lost.
    const crate = useCrate(props.crate)
    const recipes = useRecipes(props.recipes)
    const identity = useIdentity(props.identity)
    const switches = useSwitches(props.switches)
    // the map of genres of the inventory (F120): kept here too, so leaving the section loses nothing
    const genres = useGenres(genresDepsOf(props))
    // the owner's ranking sources and the chat that makes one (F99): kept here, so the builder and that screen lose nothing of each other
    const own = useSources(props.sources)
    /** Back from the «own source» screen to the builder: a source saved in the chat comes back chosen in block 1. */
    const leaveSource = () => {
        const saved = own.chat.saved?.source
        const builder = recipes.builder
        if (saved && builder?.recipe.definition) recipes.shape({ recipe: { ...builder.recipe, definition: { ...builder.recipe.definition, source: ownSourceRef(saved.id) } } })
        own.hide()
    }
    const sourceCrumbs = () => {
        const editing = recipes.builder?.editing ? recipes.draft.recipes[recipes.builder.editing] : undefined
        return { list: t('admin.recipes.builder.crumb'), builder: editing ? t('admin.recipes.builder.editCrumb', { name: nameOf(editing) }) : t('admin.recipes.builder.newTitle') }
    }
    const { ports, where } = useShellPorts(props.ports)
    const section = sectionOf(where)
    // What is not saved now, in any section, for the question at the moment of leaving.
    const [draft] = useState(() => ({ unsaved: 0 }))
    const unsaved = panel.unsaved.length + (crate.unsaved ? 1 : 0) + recipes.unsaved + identity.changed.length + genres.changed.length
    useEffect(() => { draft.unsaved = unsaved }, [draft, unsaved])
    // The site's reader ends its read, or refuses a text, while the Painel is open: the line about the site follows it.
    const [, setSiteTurn] = useState(0)
    const onSiteState = props.onSiteState
    useEffect(() => onSiteState?.(() => setSiteTurn((turn) => turn + 1)), [onSiteState])
    const guardLeave = props.guardLeave
    useEffect(() => guardLeave?.(() => draft.unsaved > 0), [guardLeave, draft])
    const screens = useMemo(() => (panel.phase === 'ready' ? screensOf(panel.values) : []), [panel.phase, panel.values])
    const waiting = screens.reduce((sum, entry) => sum + entry.waiting, 0)
    const texts = useTexts({ ...props, ports }, panel, section === 'texts')
    const recipesView = useRecipesView()
    const schema = panelSchema(plainSections(panel.phase, crate.phase, recipes.phase, Boolean(recipes.builder)))
    const language: Locale = locale === 'pt' ? 'pt' : 'en'
    const phase = phaseOf(section, { crate, recipes, switches, genres }, panel.phase)
    const openTexts = (screen: string) => ports.navigation.go({ path: TEXTS_PATH, itemId: screen }, { replace: true })
    const rows = { ...props, ports }
    const fileDeps = { ...rows, saveFile: props.saveFile ?? ((name: string, content: string) => downloadFile(name, content, 'text/markdown;charset=utf-8')) }
    const first = (piece: ReactNode) => () => (panel.phase === 'ready' ? piece : <Gate panel={panel} />)
    const rest = (piece: ReactNode) => () => (panel.phase === 'ready' ? piece : null)
    const extensions: Record<string, KitExtension> = {
        // the pieces of the new screens, one per card (CARDS); only the first of a screen says the read is going or failed
        'file-download': first(<FileDownload panel={panel} deps={fileDeps} />),
        'file-upload': rest(<FileUpload panel={panel} deps={fileDeps} />),
        'app-name': first(<IdentityName panel={panel} identity={identity} deps={rows} />),
        'name-places': rest(<IdentityPlaces panel={panel} locale={language} onOpen={openTexts} />),
        mark: rest(<IdentityMark identity={identity} />),
        'tab-app': first(<TabCard which="app" panel={panel} identity={identity} deps={rows} />),
        'tab-entry': rest(<TabCard which="entry" panel={panel} identity={identity} deps={rows} />),
        'tab-panel': rest(<TabCard which="panel" panel={panel} identity={identity} deps={rows} />),
        'tab-icon': rest(<TabIcon identity={identity} />),
        'tab-when': rest(<TabWhen />),
        'menu-order': first(<MenuOrder panel={panel} identity={identity} />),
        'menu-names': rest(<MenuNames panel={panel} identity={identity} deps={rows} />),
        'menu-preview': rest(<MenuPreview panel={panel} identity={identity} />),
        // the three sections that were one piece have their cards too (UAT-339; the prototype's CRT-01, RCP-01); a section with nothing to show yet, or
        // the builder of a recipe, is one piece with no cards (panelSchema)
        'texts-find': () => <TextsFind texts={texts} site={props.siteState(language)} />,
        'texts-list': () => <TextsBody texts={texts} />,
        texts: () => <Gate panel={panel} />,
        'crate-a': () => <><CrateBar crate={crate} /><CrateSource crate={crate} /><SideList crate={crate} side="a" /></>,
        'crate-b': () => <SideList crate={crate} side="b" />,
        'crate-add': () => <Add crate={crate} />,
        crate: () => <Gate panel={{ phase: crate.phase, read: crate.reread }} />,
        'recipes-list': () => <RecipesListCard recipes={recipes} view={recipesView} />,
        'recipes-new': () => <RecipesNewCard recipes={recipes} own={own} />,
        recipes: () => (
            // the builder has its own way back and its own title (RecipeBuilder.tsx), as the prototype draws it; the «own source» screen is reached from the builder
            // and takes its place while it is open (F99)
            recipes.phase !== 'ready' ? <Gate panel={{ phase: recipes.phase, read: recipes.reread }} />
                : recipes.builder && own.open ? <SourceScreen own={own} crumbs={sourceCrumbs()} onBack={leaveSource} />
                    : <RecipesBuilding recipes={recipes} own={own} view={recipesView} />
        ),
        genres: () => (genres.phase === 'ready' ? <GenresSection genres={genres} locale={language} /> : <Gate panel={{ phase: genres.phase, read: genres.reread }} />),
        switches: () => (switches.phase === 'ready' ? <SwitchesSection switches={switches} /> : <Gate panel={{ phase: switches.phase, read: switches.reread }} />),
    }
    // every save that ends, in any section, asks again which was the last publication
    const [saves, setSaves] = useState(0)
    const ended = [panel.save.step, crate.save.step, recipes.save.step, identity.save.step, switches.save.step, genres.save.step].filter((step) => step === 'saved').length
    useEffect(() => { if (ended) setSaves((count) => count + 1) }, [ended, panel.stored, identity.saved])
    const last = useLastSave(props.store, saves)
    const lead = () => (panel.phase === 'ready'
        ? (
            <>
                <SaveBar panel={panel} />
                <Waiting screens={screens} onOpen={openTexts} />
                <LastPublication last={last} locale={language} />
                <Areas at={{ panel, crate, recipes, identity, switches, genres, waiting, locale: language }} onOpen={(id) => ports.navigation.go({ path: id }, { replace: true })} />
            </>
        )
        : <Gate panel={panel} />)
    // The kit's top bar, once drawn: the section on screen puts its «Descartar · Salvar» there (TopKeys.tsx).
    const [root, setRoot] = useState<HTMLDivElement | null>(null)
    const [bar, setBar] = useState<Element | null>(null)
    useLayoutEffect(() => setBar(root?.querySelector('.ak-top') ?? null), [root])
    // «Textos» in the menu carries how many Portuguese texts wait for the owner, as a badge beside the name (ADM-08): the same portal as the keys
    const [textsLink, setTextsLink] = useState<Element | null>(null)
    useLayoutEffect(() => setTextsLink(root?.querySelector('.ak-nav a[href$="/texts"]') ?? null), [root])
    return (
        <div ref={setRoot} className="cms" data-admin-skin="albumblender" data-phase={phase} data-section={section}
            data-own-source={ownScreenOpen(section, recipes, own) ? '' : undefined}>
            <TopBarContext.Provider value={bar}>
                <KitApp schema={schema} ports={ports} brand={{ name: t('admin.shell.brand'), small: `${t('admin.shell.small')} · ${window.location.host}` }} group={t('admin.shell.group')}
                    foot={<Foot signOut={props.signOut} />} overview={{ title: t('admin.overview.title'), subtitle: t('admin.overview.subtitle'), lead }}
                    extensions={extensions} tone="night" onTone={() => {}} />
                {textsLink && waiting > 0 && createPortal(<span className="cms-n" data-menu-count={waiting} title={t('admin.tag.pending')}>{waiting}</span>, textsLink)}
            </TopBarContext.Provider>
        </div>
    )
}
