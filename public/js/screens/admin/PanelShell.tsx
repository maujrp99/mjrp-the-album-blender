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
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import type { KitLocation, KitPorts, KitSchema, KitSection } from '../../ui/admin-kit/index'
import { KitApp, type KitExtension } from '../../ui/admin-kit/react'
import { t, tPlural } from '../../i18n/t.js'
import { useLocale } from '../../react-bridge/useLocale'
import { downloadFile } from '../../utils/downloadFile.js'
import { CrateSection, CrateSource } from './CratePanel'
import { FileSection } from './FileSection'
import { IdentitySection } from './IdentitySection'
import { MenuSection } from './MenuSection'
import { RecipesSection, RecipesSource } from './RecipesPanel'
import { TabSection } from './TabSection'
import { Gate, SiteLine, TEXTS_PATH, Texts, type PanelProps } from './TextsPanel'
import { screensOf } from './model'
import { useCrate } from './useCrate'
import { usePanel } from './usePanel'
import { useRecipes } from './useRecipes'

export type { PanelProps } from './TextsPanel'

/** A section of the Painel that is built; `switches` is in the menu, still to come. */
export type Section = 'texts' | 'crate' | 'recipes'
/** The menu in the prototype's order: the switches, still to come, stand last and dimmed. */
const MENU = ['file', 'identity', 'tab', 'menu', 'texts', 'crate', 'recipes', 'switches'] as const
type Place = typeof MENU[number] | 'overview'

/** One piece of the project fills a whole section: a block with no title, the piece inside. */
const pieceOf = (id: string, title: string, menuTitle: string): KitSection => ({
    id, path: id, title, menuTitle, blocks: [{ id, title: '', elements: [{ kind: 'custom', id }] }],
})

/** The schema the shell is built from: one entry per section; «Textos» carries how many Portuguese texts wait for the owner. */
export function panelSchema(waiting: number): KitSchema {
    const sections = MENU.map((id) => {
        const name = t(`admin.nav.${id}`)
        if (id === 'switches') return pieceOf(id, name, name)
        return pieceOf(id, t(`admin.${id}.title`), id === 'texts' && waiting > 0 ? `${name} · ${waiting}` : name)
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

/** The line under the title and what the site shows now, at the top of a section. */
function Lead({ text, children }: { text: string; children?: ReactNode }) {
    return <header className="cms-head"><p>{text}</p>{children}</header>
}

/** «Espera você»: the Portuguese texts that wait for the owner, by screen, and the way to approve them. */
function Waiting({ screens, onOpen }: { screens: Array<{ id: string; waiting: number }>; onOpen: (screen: string) => void }) {
    const waiting = screens.filter((entry) => entry.waiting > 0)
    const count = waiting.reduce((sum, entry) => sum + entry.waiting, 0)
    if (!count) return <div className="cms-wait" data-waiting="0"><b>{t('admin.overview.waiting.title')}</b><p>{t('admin.overview.waiting.none')}</p></div>
    return (
        <div className="cms-wait" data-waiting={count}>
            <b>{t('admin.overview.waiting.title')}</b>
            <p>{tPlural('admin.overview.waiting.texts', count, { count })}</p>
            <div className="cms-screens">
                {waiting.map((entry) => (
                    <button key={entry.id} type="button" className="cms-chip" data-waiting-screen={entry.id} onClick={() => onOpen(entry.id)}>
                        {t(`admin.screens.${entry.id}`)}<span className="cms-n">{entry.waiting}</span>
                    </button>
                ))}
            </div>
            <button type="button" className="cms-lnk" data-act="approve-in-texts" onClick={() => onOpen(waiting[0].id)}>{t('admin.overview.waiting.open')}</button>
        </div>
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

export function PanelShell(props: PanelProps) {
    const locale = useLocale() // draws again when the language or the published texts change
    const panel = usePanel(props)
    // The crate and the recipes are read with the Painel and kept while the owner moves between the sections: a change not saved is not lost.
    const crate = useCrate(props.crate)
    const recipes = useRecipes(props.recipes)
    const { ports, where } = useShellPorts(props.ports)
    const section = sectionOf(where)
    // What is not saved now, in any section, for the question at the moment of leaving.
    const [draft] = useState(() => ({ unsaved: 0 }))
    const unsaved = panel.unsaved.length + (crate.unsaved ? 1 : 0) + recipes.unsaved
    useEffect(() => { draft.unsaved = unsaved }, [draft, unsaved])
    // The site's reader ends its read, or refuses a text, while the Painel is open: the line about the site follows it.
    const [, setSiteTurn] = useState(0)
    const onSiteState = props.onSiteState
    useEffect(() => onSiteState?.(() => setSiteTurn((turn) => turn + 1)), [onSiteState])
    const guardLeave = props.guardLeave
    useEffect(() => guardLeave?.(() => draft.unsaved > 0), [guardLeave, draft])
    const screens = useMemo(() => (panel.phase === 'ready' ? screensOf(panel.values) : []), [panel.phase, panel.values])
    const waiting = screens.reduce((sum, entry) => sum + entry.waiting, 0)
    const schema = panelSchema(waiting)
    // every section but the crate and the recipes works on the texts that were read
    const phase = section === 'crate' ? crate.phase : section === 'recipes' ? recipes.phase : section === 'switches' ? 'ready' : panel.phase
    const openTexts = (screen: string) => ports.navigation.go({ path: TEXTS_PATH, itemId: screen }, { replace: true })
    const rows = { ...props, ports }
    const extensions: Record<string, KitExtension> = {
        file: () => (panel.phase === 'ready' ? <FileSection panel={panel} deps={{ ...rows, saveFile: props.saveFile ?? ((name, content) => downloadFile(name, content, 'text/markdown;charset=utf-8')) }} /> : <Gate panel={panel} />),
        menu: () => (panel.phase === 'ready' ? <MenuSection panel={panel} deps={rows} /> : <Gate panel={panel} />),
        tab: () => (panel.phase === 'ready' ? <TabSection panel={panel} deps={rows} /> : <Gate panel={panel} />),
        identity: () => (panel.phase === 'ready' ? <IdentitySection panel={panel} deps={rows} onOpenTexts={openTexts} /> : <Gate panel={panel} />),
        texts: () => (
            <>
                <Lead text={t('admin.texts.lead')}>{panel.phase === 'ready' && <SiteLine state={props.siteState(locale === 'pt' ? 'pt' : 'en')} />}</Lead>
                {panel.phase === 'ready' ? <Texts props={{ ...props, ports }} panel={panel} /> : <Gate panel={panel} />}
            </>
        ),
        crate: () => (
            <>
                <Lead text={t('admin.crate.lead')}>{crate.phase === 'ready' && <CrateSource crate={crate} />}</Lead>
                {crate.phase === 'ready' ? <CrateSection crate={crate} /> : <Gate panel={{ phase: crate.phase, read: crate.reread }} />}
            </>
        ),
        recipes: () => (
            <>
                {/* the builder has its own way back and its own title (RecipeBuilder.tsx), as the prototype draws it */}
                {!recipes.builder && <Lead text={t('admin.recipes.lead')}>{recipes.phase === 'ready' && <RecipesSource recipes={recipes} />}</Lead>}
                {recipes.phase === 'ready' ? <RecipesSection recipes={recipes} /> : <Gate panel={{ phase: recipes.phase, read: recipes.reread }} />}
            </>
        ),
        switches: () => <div className="ak-notice" data-later="switches">{t('admin.switches.later')}</div>,
    }
    const lead = () => (panel.phase === 'ready'
        ? <Waiting screens={screens} onOpen={openTexts} />
        : <Gate panel={panel} />)
    return (
        <div className="cms" data-admin-skin="albumblender" data-phase={phase} data-section={section}>
            <KitApp schema={schema} ports={ports} brand={{ name: t('admin.shell.brand'), small: t('admin.shell.small') }} group={t('admin.shell.group')}
                foot={<Foot signOut={props.signOut} />} overview={{ title: t('admin.overview.title'), subtitle: t('admin.overview.subtitle'), lead }}
                extensions={extensions} tone="night" onTone={() => {}} />
        </div>
    )
}
