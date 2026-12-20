/**
 * The route of the Painel (/admin): what app.js asks for AFTER the administrator's record was read (F82, REQ-01). This file,
 * the kit, the skin and the Painel's own texts come down only then: nobody else ever asks for them.
 *
 * It hands the Painel everything it uses: the storage on the content repository, the site's check of a text, the kit's
 * ports (the router, the translation by the server's route, the kit's words from the dictionary) and what the site reads;
 * and, for the «Caixa» section, the storage of the entry page's crate and the search of Apple Music's catalogue by the server.
 */
import '../../ui/admin-kit/kit.css'
import '../../ui/admin-kit/required.css'
import '../../../css/admin-skin.css'
import { parseRich } from '@mjrp/admin-kit-core'
import { basicParseRich, readTextsDocument, validateText } from '@shared/content/texts.js'
import { serverFetch } from '../../api/serverFetch.js'
import { en } from '../../i18n/en/index.js'
import { admin as adminEn } from '../../i18n/en/admin.js'
import { pt } from '../../i18n/pt/index.js'
import { admin as adminPt } from '../../i18n/pt/admin.js'
import { registerPublishedTexts, registerTexts, t, tPlural } from '../../i18n/t.js'
import { kindOf } from '../../i18n/textKinds.js'
import { ReactView } from '../../react-bridge/ReactView'
import { router } from '../../router.js'
import { AuthService } from '../../services/AuthService.js'
import { authService } from '../../services/auth/signIn.js'
import { SpotifyAuthService } from '../../services/SpotifyAuthService.js'
import { reloadApp } from '../../utils/reloadApp.js'
import { contentWriter } from '../../services/content/adminContent.js'
import { crateWriter, entryPageHtml } from '../../services/content/adminCrate.js'
import { recipesWriter } from '../../services/content/adminRecipes.js'
import { sourcesWriter, strategyOfSource } from '../../services/content/adminSources.js'
import { extendPublishedReserve, getContentState, onContentState } from '../../services/content/contentWiring.js'
import { PanelShell, type PanelProps } from './PanelShell'
import { searchAlbums } from './appleAlbums'
import { contentStore, type ContentRepository } from './contentStore'
import { panelEnglish, panelPortuguese } from './panelCode'
import { crateStore, type CrateRepository } from './crateStore'
import { recipesStore, type RecipesRepository } from './recipesStore'
import { draftSource, type DraftAsk } from './sourceDraft'
import type { SourceDefinition, SourceStrategy } from './sourceModel'
import { sourcesStore, type SourcesRepository } from './sourcesStore'
import { identityStore, type IdentityRepository } from './identityStore'
import { publishedIdentity } from '../../services/content/publishedIdentity.js'
import { identityWriter } from '../../services/content/adminIdentity.js'
import { switchesWriter } from '../../services/content/adminSwitches.js'
import { genresWriter } from '../../services/content/adminGenres.js'
import { publishedGenres } from '../../services/content/publishedGenres.js'
import { genresStore, type GenresRepository } from './genresStore'
import { serverLockOf } from '../../services/features/featureWiring.js'
import { switchesStore, type ServerLock, type SwitchesRepository } from './switchesStore'
import { codeBlocksOf } from '../../algorithms/recipeCatalog.js'
import type { CodeBlocks, Dictionary } from './recipesModel'
import { recipeKeyOf } from '../../ui/recipe/RecipeCards'
import { fixedCrateOf } from './fixedCrate'
import { albumBlenderPorts, kitTexts, routerNavigation } from './kitPorts'
import { installLeaveGuard } from './leaveGuard'
import { richTexts } from './richTexts'
import type { TextKind } from './model'
import { translateText, type TranslateAsk, type TranslateBody, type TranslateReason } from './translate'

const MEDIA = new Set(['image', 'video', 'book'])
/** The pages of the site a running text may link to, as the link box of the rich editor offers them. */
const PAGES = [
    { label: 'Create', href: '/start' }, { label: 'Albums', href: '/albums' }, { label: 'Blend', href: '/blend' },
    { label: 'Inventory', href: '/inventory' }, { label: 'Playlists', href: '/saved-playlists' },
]

registerTexts('en', adminEn)
registerTexts('pt', adminPt)
// The Painel's own words are edited in «Textos» (F101, REQ-02): their English joins the reserve the site's reader checks the
// published texts against, and what was read is checked again, so the Painel speaks what the owner published for them.
// For a visitor (who never downloads this file) they stay unknown keys and are left out, as they always were.
extendPublishedReserve(adminEn)

/** A running text is read by the site's parser, and carries no image, video or book (the owner hid them here: D-06). */
function readRich(text: string): { ok: boolean; links: string[] } {
    if (parseRich(text).some((block) => MEDIA.has(block.t))) return { ok: false, links: [] }
    return basicParseRich(text)
}

/** The site's own words of a recipe of the code (blend.recipes.<id>.<field>), in each language, as the Painel starts its texts from them. */
const DICTIONARIES = { en: en as Record<string, string>, pt: pt as Record<string, string> }
const recipeDictionary: Dictionary = (id, field, locale) => DICTIONARIES[locale][`blend.recipes.${recipeKeyOf(id)}.${field}`] ?? ''

async function post(path: string, body: TranslateBody | { query: string } | { message: string; draft?: SourceDefinition }): Promise<{ status: number; body: unknown }> {
    const response = await serverFetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    return { status: response.status, body: await response.json().catch(() => null) }
}

/**
 * «Sair», at the foot of the side menu (the bars of the app are not on the Painel): out of the app and of Spotify, then a
 * fresh page, as the account menu does. The shell's own helper is app.js's alone (test/architecture/reactStaysAtTheEdge).
 */
export async function leavePanel(): Promise<void> {
    await authService.logout()
    SpotifyAuthService.logout()
    reloadApp()
}

function panelProps(): PanelProps {
    let reason: TranslateReason = 'service'
    const translate = (ask: TranslateAsk) => translateText({ post, onFailure: (why) => { reason = why } }, ask)
    const store = contentStore({
        repository: (): Promise<ContentRepository> => contentWriter(),
        uid: () => AuthService.getCurrentUser()?.uid ?? '',
        // The site's dictionaries, the dictionary of each feature with a switch and the Painel's own words (panelCode.ts; F101)
        code: { en: panelEnglish, pt: panelPortuguese },
        readDocument: readTextsDocument,
    })
    const ports = albumBlenderPorts({
        store,
        navigation: routerNavigation({
            pathname: () => window.location.pathname,
            setAddress: (path, options) => router.setAddress(path, options),
            afterNavigate: (hook) => router.afterNavigate(hook) as () => void,
        }),
        translate: (text, target) => translate({ text, target, kind: 'plain' }),
        texts: { ...kitTexts(t, () => reason), rich: richTexts(t, tPlural) },
        pages: PAGES,
    })
    const uid = () => AuthService.getCurrentUser()?.uid ?? ''
    return {
        store, ports, translate,
        crate: {
            store: crateStore({ repository: (): Promise<CrateRepository> => crateWriter(), uid, fixed: async () => fixedCrateOf(await entryPageHtml()) }),
            search: (query) => searchAlbums({ post }, query),
        },
        recipes: {
            store: recipesStore({ repository: (): Promise<RecipesRepository> => recipesWriter() as Promise<RecipesRepository>, uid }),
            dictionary: recipeDictionary,
            copyMark: { pt: adminPt['admin.recipes.copyMark'], en: adminEn['admin.recipes.copyMark'] },
            codeBlocks: codeBlocksOf as CodeBlocks,
        },
        // the «own source» screen (F99): the published sources, the draft by the server's route, the strategy by the door of the rankings
        sources: {
            store: sourcesStore({ repository: (): Promise<SourcesRepository> => sourcesWriter() as Promise<SourcesRepository>, uid }),
            draft: (ask: DraftAsk) => draftSource({ post }, ask),
            strategy: (definition: SourceDefinition) => strategyOfSource(definition) as Promise<SourceStrategy>,
        },
        identity: { store: identityStore({ repository: (): Promise<IdentityRepository> => identityWriter() as Promise<IdentityRepository>, uid, published: (value) => publishedIdentity.set(value) }) },
        // the map of genres of the inventory (F120): what is saved is what the inventory behind the Painel classifies by at once
        genres: { store: genresStore({ repository: (): Promise<GenresRepository> => genresWriter() as Promise<GenresRepository>, uid, published: (map) => { publishedGenres.set(map) } }) },
        switches: { store: switchesStore({ repository: (): Promise<SwitchesRepository> => switchesWriter() as Promise<SwitchesRepository>, uid, serverLock: () => serverLockOf('discogsValues') as Promise<ServerLock> }) },
        signOut: () => { void leavePanel() },
        kindOf: (key): TextKind => kindOf(key),
        check: (text, english, of) => {
            const verdict = validateText(text, english, { kind: of, parseRich: readRich })
            return verdict.ok ? { ok: true, warning: verdict.warning } : { ok: false, reason: verdict.reason }
        },
        published: (locale, texts) => registerPublishedTexts(locale, texts),
        siteState: (locale) => getContentState(locale),
        onSiteState: (listener) => onContentState(listener) as () => void,
        guardLeave: (unsaved) => installLeaveGuard({ beforeNavigate: (hook) => router.beforeNavigate(hook) as () => void, question: () => t('admin.leave') }, unsaved),
    }
}

export function adminView() {
    return new ReactView(PanelShell, panelProps(), { screen: 'admin' })
}
