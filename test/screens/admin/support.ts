/**
 * The scaffold of the Painel's tests (F82): a storage in memory in place of the content repository, a check with the
 * rules the screen names (empty, the {placeholders} of the English, three times its size), and the kit's ports with a
 * navigation in memory. The real check is shared/content's and has its own tests.
 */
import { admin as adminEn } from '../../../public/js/i18n/en/admin.js'
import { admin as adminPt } from '../../../public/js/i18n/pt/admin.js'
import { registerTexts, t, tPlural } from '../../../public/js/i18n/t.js'
import { richTexts } from '../../../public/js/screens/admin/richTexts'
import type { PanelProps, SiteState } from '../../../public/js/screens/admin/TextsPanel'
import { TEXTS_PATH } from '../../../public/js/screens/admin/TextsPanel'
import type { SearchAnswer } from '../../../public/js/screens/admin/appleAlbums'
import type { Album, Sides } from '../../../public/js/screens/admin/crateModel'
import { fixedCrateOf } from '../../../public/js/screens/admin/fixedCrate'
import { fillEntryPage } from '../../../scripts/entryPage.mjs'
import { readFileSync } from 'node:fs'
import type { CrateRead, CrateSaveAnswer, CrateStore } from '../../../public/js/screens/admin/crateStore'
import type { RecipesRead, RecipesSaveAnswer, RecipesStore } from '../../../public/js/screens/admin/recipesStore'
import type { CodeBlocks, Dictionary } from '../../../public/js/screens/admin/recipesModel'
import type { DraftAnswer, DraftAsk } from '../../../public/js/screens/admin/sourceDraft'
import type { SourceDefinition, SourceStrategy } from '../../../public/js/screens/admin/sourceModel'
import type { OwnSource, SourcesRead, SourcesStore } from '../../../public/js/screens/admin/sourcesStore'
import type { SourcesDeps } from '../../../public/js/screens/admin/useSources'
import { createOwnRankingStrategy } from '../../../public/js/ranking/index.js'
import { catalogOf, codeBlocksOf, codeCatalog } from '../../../public/js/algorithms/recipeCatalog.js'
import { albumBlenderPorts, kitTexts, type ContentStore, type SaveAnswer, type Stored } from '../../../public/js/screens/admin/kitPorts'
import type { Dict, Locale } from '../../../public/js/screens/admin/model'
import type { IdentityRead, IdentitySaveAnswer, IdentityStore, IdentityValue } from '../../../public/js/screens/admin/identityStore'
import { codeIdentity } from '../../../shared/content/identity.js'
import { codeGenreMap, type GenresRead, type GenresSaveAnswer, type GenresStore } from '../../../public/js/screens/admin/genresStore'
import type { GenreMap } from '../../../public/js/screens/admin/genresModel'
import { statesOf, type ServerLock, type SwitchId, type SwitchesSaveAnswer, type SwitchesStore } from '../../../public/js/screens/admin/switchesStore'
import type { TranslateAsk, TranslateReason } from '../../../public/js/screens/admin/translate'
import type { Check } from '../../../public/js/screens/admin/usePanel'
import type { LastSave } from '../../../public/js/screens/admin/kitPorts'
import type { KitLocation, KitNavigation, KitResult } from '../../../public/js/ui/admin-kit/index'

registerTexts('en', adminEn)
registerTexts('pt', adminPt)

export const CODE: Record<Locale, Dict> = {
    en: { 'albums.title': 'Albums', 'albums.count': '{count} albums', 'blend.title': 'Blend', 'start.lead': '**Running** text' },
    pt: { 'albums.title': 'Álbuns', 'albums.count': '{count} álbuns', 'blend.title': 'Mistura', 'start.lead': '**Texto** corrido' },
}

export function stored(over: Partial<Stored> = {}): Stored {
    return { sources: { code: CODE, published: { en: {}, pt: {} }, approved: ['blend.title', 'start.lead'] }, revs: { en: 3, pt: 5 }, allowed: true, ...over }
}

const holes = (text: string): string => [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort().join(',')

export function check(text: string, english: string): Check {
    if (!text.trim()) return { ok: false, reason: 'empty' }
    if (holes(text) !== holes(english)) return { ok: false, reason: 'placeholders' }
    if (text.length > english.length * 3) return { ok: false, reason: 'too_long' }
    return { ok: true, warning: text.length > english.length * 1.5 ? 'long' : null }
}

export interface FakeStore extends ContentStore {
    saves: Array<{ locale: Locale; loadedRev: number; edits: Dict }>
    approved: string[][]
}

export interface FakeOptions {
    start?: Stored
    /** The last saves the Painel's work area keeps («Última publicação»). */
    lastSaves?: () => Promise<LastSave[]>
    /** What the read does instead of answering. */
    read?: () => Promise<Stored>
    /** What a save answers instead of «saved» (once; the next save goes through). */
    answer?: (locale: Locale, ask: { loadedRev: number; loadedTexts: Dict; edits: Dict }) => Promise<SaveAnswer>
}

export function fakeStore(options: FakeOptions = {}): FakeStore {
    let now = options.start ?? stored()
    let answer = options.answer
    const store: FakeStore = {
        saves: [],
        approved: [],
        read: options.read ?? (async () => now),
        lastSaves: options.lastSaves ?? (async () => []),
        async saveTexts(locale, ask) {
            store.saves.push({ locale, loadedRev: ask.loadedRev, edits: ask.edits })
            if (answer) {
                const once = answer
                answer = undefined
                return once(locale, ask)
            }
            const texts = { ...ask.loadedTexts }
            for (const [key, text] of Object.entries(ask.edits)) {
                if (text === null) delete texts[key]
                else texts[key] = text
            }
            now = { ...now, sources: { ...now.sources, published: { ...now.sources.published, [locale]: texts } }, revs: { ...now.revs, [locale]: ask.loadedRev + 1 } }
            return { status: 'saved', rev: ask.loadedRev + 1, texts, changed: Object.keys(ask.edits) }
        },
        async saveApproved(keys) { store.approved.push(keys) },
    }
    return store
}

export function memoryNavigation(start: KitLocation = { path: '' }): KitNavigation & { went: Array<KitLocation & { replace?: boolean }> } {
    let where: KitLocation = start
    const listeners = new Set<() => void>()
    const went: Array<KitLocation & { replace?: boolean }> = []
    return {
        went,
        where: () => where,
        go: (target, options) => { where = target; went.push({ ...target, ...options }) },
        listen: (changed) => { listeners.add(changed); return () => { listeners.delete(changed) } },
    }
}

export const album = (id: number | string, over: Partial<Album> = {}): Album => ({
    id: String(id), title: `Album ${id}`, artist: `Artist ${id}`, year: 1990, art: `Music1/v4/${id}/cover.jpg`, href: `https://music.apple.com/us/album/a/${id}`, ...over,
})
export const side = (from: number, count: number): Album[] => Array.from({ length: count }, (_, i) => album(from + i))

/** The entry page as the build writes it, with the real covers or the fictional ones. */
export const entryPage = (set: 'real' | 'fictional' = 'real'): string => fillEntryPage(readFileSync('public/splash.html', 'utf8'), { set })
/** The fixed set, as the Painel reads it from the entry page. */
export const fixedCrate = (): Sides => fixedCrateOf(entryPage())

export function crateRead(over: Partial<CrateRead> = {}): CrateRead {
    return { sides: { a: side(1, 6), b: side(20, 4) }, rev: 2, source: 'published', rejected: 0, allowed: true, ...over }
}

export interface FakeCrate extends CrateStore {
    saves: Array<{ loadedRev: number; sides: Sides }>
    searches: string[]
}

export interface CrateOptions {
    start?: CrateRead
    read?: () => Promise<CrateRead>
    /** What a save answers instead of «saved» (once; the next save goes through). */
    answer?: (ask: { loadedRev: number; sides: Sides }) => Promise<CrateSaveAnswer>
    search?: (query: string) => Promise<SearchAnswer>
}

export function fakeCrate(options: CrateOptions = {}): { store: FakeCrate; search: (query: string) => Promise<SearchAnswer> } {
    let now = options.start ?? crateRead()
    let answer = options.answer
    const store: FakeCrate = {
        saves: [],
        searches: [],
        read: options.read ?? (async () => now),
        async save(ask) {
            store.saves.push(ask)
            if (answer) {
                const once = answer
                answer = undefined
                return once(ask)
            }
            now = { ...now, sides: ask.sides, rev: ask.loadedRev + 1, source: 'published' }
            return { status: 'saved', rev: now.rev, sides: ask.sides }
        },
    }
    const search = async (query: string): Promise<SearchAnswer> => {
        store.searches.push(query)
        return options.search ? options.search(query) : { ok: true, albums: [album(900), album(901), album(21)] }
    }
    return { store, search }
}

/** The recipes as nothing published: the code's (F92). */
export function recipesRead(over: Partial<RecipesRead> = {}): RecipesRead {
    return { catalog: codeCatalog('not_found') as RecipesRead['catalog'], rev: 0, source: 'code', allowed: true, ...over }
}

export interface FakeRecipes extends RecipesStore {
    saves: Array<{ loadedRev: number; recipes: object }>
}

export interface RecipesOptions {
    start?: RecipesRead
    read?: () => Promise<RecipesRead>
    /** What a save answers instead of «saved» (once; the next save goes through). */
    answer?: (ask: { loadedRev: number; recipes: object }) => Promise<RecipesSaveAnswer>
}

/** The site's words of a recipe of the code, as the Painel starts from them: «<id> · <field> · <language>». */
/** The words of a recipe of the code, for a test: they say what they are. The badge is short, inside its limit of 24 characters (F103: a text past its limit holds the save). */
export const recipeWords: Dictionary = (id, field, locale) => (field === 'badge' ? `${field} ${locale}` : `${id} · ${field} · ${locale}`)

export function fakeRecipes(options: RecipesOptions = {}): { store: FakeRecipes; dictionary: Dictionary; copyMark: { pt: string; en: string }; codeBlocks: CodeBlocks } {
    let now = options.start ?? recipesRead()
    let answer = options.answer
    const store: FakeRecipes = {
        saves: [],
        read: options.read ?? (async () => now),
        async save(ask) {
            store.saves.push(ask)
            if (answer) {
                const once = answer
                answer = undefined
                return once(ask)
            }
            const stored = { _schemaVersion: 1, rev: ask.loadedRev + 1, ...ask.recipes }
            now = { ...now, catalog: catalogOf(stored) as RecipesRead['catalog'], rev: stored.rev, source: 'published' }
            return { status: 'saved', rev: now.rev, catalog: now.catalog }
        },
    }
    return { store, dictionary: recipeWords, copyMark: { pt: ' (cópia)', en: ' (copy)' }, codeBlocks: codeBlocksOf as CodeBlocks }
}

export interface FakeIdentity extends IdentityStore { saves: Array<{ loadedRev: number; value: IdentityValue }> }
export interface IdentityOptions {
    start?: IdentityRead
    /** What a save answers instead of «saved» (once). */
    answer?: (ask: { loadedRev: number; value: IdentityValue }) => Promise<IdentitySaveAnswer>
}
export const identityRead = (over: Partial<IdentityValue> = {}, rev = 0): IdentityRead => ({ value: { ...(codeIdentity() as IdentityValue), ...over }, rev, source: rev ? 'published' : 'code' })

/** The storage of the identity, in memory: it keeps what was saved and counts the revs. */
export function fakeIdentity(options: IdentityOptions = {}): { store: FakeIdentity } {
    let now = options.start ?? identityRead()
    let answer = options.answer
    const store: FakeIdentity = {
        saves: [],
        read: async () => now,
        async save(ask) {
            store.saves.push(ask)
            if (answer) { const once = answer; answer = undefined; return once(ask) }
            now = { value: ask.value, rev: ask.loadedRev + 1, source: 'published' }
            return { status: 'saved', rev: now.rev, value: now.value }
        },
    }
    return { store }
}

export interface FakeGenres extends GenresStore { saves: Array<{ loadedRev: number; map: GenreMap }> }
export interface GenresOptions {
    start?: GenresRead
    /** The read fails. */
    unread?: boolean
    /** What a save answers instead of «saved» (once); it may throw. */
    answer?: (ask: { loadedRev: number; map: GenreMap }) => Promise<GenresSaveAnswer>
}

/** The storage of the map of genres, in memory: it keeps what was saved and counts the revs (F120). */
export function fakeGenres(options: GenresOptions = {}): { store: FakeGenres } {
    let now = options.start ?? { map: codeGenreMap(), rev: 0, source: 'code' as const }
    let answer = options.answer
    const store: FakeGenres = {
        saves: [],
        read: async () => { if (options.unread) throw new Error('offline'); return now },
        async save(ask) {
            store.saves.push(ask)
            if (answer) { const once = answer; answer = undefined; return once(ask) }
            now = { map: ask.map, rev: ask.loadedRev + 1, source: 'published' }
            return { status: 'saved', rev: now.rev, map: now.map }
        },
    }
    return { store }
}

export interface SwitchesOptions {
    /** The `switches` map of the stored document (nothing: no document). */
    start?: Record<string, unknown>
    rev?: number
    lock?: ServerLock
    /** The read fails. */
    unread?: boolean
    /** What a save answers instead of «saved» (once); it may throw. */
    answer?: (ask: { loadedRev: number; id: SwitchId; on: boolean }) => Promise<SwitchesSaveAnswer>
}
export type FakeSwitches = SwitchesStore & { saves: Array<{ loadedRev: number; id: SwitchId; on: boolean }>; asked: number }

/** The storage of the switches, in memory: it keeps what was saved, counts the revs and the questions to the server. */
export function fakeSwitches(options: SwitchesOptions = {}): { store: FakeSwitches } {
    let now: Record<string, unknown> = { ...(options.start ?? {}) }
    let rev = options.rev ?? 0
    let answer = options.answer
    const store: FakeSwitches = {
        saves: [], asked: 0,
        async read() {
            if (options.unread) throw new Error('unavailable')
            return { states: statesOf(now), rev }
        },
        async save(ask) {
            store.saves.push(ask)
            if (answer) { const once = answer; answer = undefined; return once(ask) }
            now = { ...now, [ask.id]: ask.on }
            rev = ask.loadedRev + 1
            return { status: 'saved', rev, switches: now as Record<string, boolean> }
        },
        async serverLock() { store.asked++; return options.lock ?? 'off' },
    }
    return { store }
}

export interface FakeSources extends SourcesStore { saves: Array<{ id?: string | null; name: { pt: string; en: string }; definition: SourceDefinition }> }
export interface SourcesOptions {
    start?: OwnSource[]
    /** What the AI answers to each message, in order (the route is never called in a test); the last one repeats. */
    answers?: Array<DraftAnswer | ((ask: DraftAsk) => DraftAnswer | Promise<DraftAnswer>)>
    /** What a save does instead of saving (once): it throws what the database would. */
    saveFails?: () => never
    /** The strategy of a definition; without it, the real one, by the door of the ranking strategies. */
    strategy?: SourcesDeps['strategy']
}

/** The storage of the own sources, in memory, and the AI as a list of answers: it keeps what was asked and what was saved. */
export function fakeSources(options: SourcesOptions = {}): SourcesDeps & { store: FakeSources; asked: DraftAsk[] } {
    let sources = [...(options.start ?? [])]
    let fails = options.saveFails
    const all = (): SourcesRead => ({ state: sources.length ? 'read' : 'none', sources: [...sources], rejected: [] })
    const store: FakeSources = {
        saves: [],
        read: async () => all(),
        async save(ask) {
            store.saves.push(ask)
            if (fails) { const once = fails; fails = undefined; once() }
            const earlier = sources.find((source) => source.id === ask.id)
            const saved: OwnSource = { id: earlier?.id ?? `source-${sources.length + 1}`, name: ask.name, version: (earlier?.version ?? 0) + 1, definition: ask.definition }
            sources = earlier ? sources.map((source) => (source.id === saved.id ? saved : source)) : [...sources, saved]
            return { saved, all: all() }
        },
    }
    const asked: DraftAsk[] = []
    const answers = options.answers ?? []
    return {
        store, asked, now: () => Date.UTC(2026, 10, 25, 18, 40),
        draft: async (ask) => {
            asked.push(ask)
            const answer = answers[Math.min(asked.length, answers.length) - 1] ?? { kind: 'failed', reason: 'service' }
            return typeof answer === 'function' ? answer(ask) : answer
        },
        strategy: options.strategy ?? ((definition) => createOwnRankingStrategy(definition) as Promise<SourceStrategy>),
    }
}

export interface PropsOptions extends FakeOptions {
    switches?: SwitchesOptions
    sources?: SourcesOptions
    identity?: IdentityOptions
    genres?: GenresOptions
    crate?: CrateOptions
    recipes?: RecipesOptions
    /** The section the Painel opens on (the address's); without it, the texts of `screen`. */
    section?: 'crate' | 'recipes' | 'switches' | 'genres' | 'identity' | 'tab' | 'menu' | 'file' | ''
    site?: SiteState
    translate?: (ask: TranslateAsk) => Promise<KitResult<string>>
    reason?: () => TranslateReason
    screen?: string
    guardLeave?: PanelProps['guardLeave']
    siteState?: PanelProps['siteState']
    onSiteState?: PanelProps['onSiteState']
}

export function panelProps(options: PropsOptions = {}): PanelProps & { store: FakeStore; went: Array<KitLocation & { replace?: boolean }>; crate: { store: FakeCrate }; recipes: { store: FakeRecipes }; identity: { store: FakeIdentity }; genres: { store: FakeGenres }; switches: { store: FakeSwitches }; sources: ReturnType<typeof fakeSources> } {
    const store = fakeStore(options)
    const translate = options.translate ?? (async (ask) => ({ ok: true as const, value: `[${ask.target}] ${ask.text}` }))
    const navigation = memoryNavigation(options.section === undefined ? { path: TEXTS_PATH, itemId: options.screen ?? 'albums' } : { path: options.section })
    const ports = albumBlenderPorts({
        store, navigation, pages: [{ label: '/start', href: '/start' }],
        translate: (text, target) => translate({ text, target, kind: 'plain' }),
        texts: { ...kitTexts(t, options.reason), rich: richTexts(t, tPlural) },
    })
    return {
        store, ports, translate, check, went: navigation.went, guardLeave: options.guardLeave,
        crate: fakeCrate(options.crate), recipes: fakeRecipes(options.recipes), identity: fakeIdentity(options.identity), genres: fakeGenres(options.genres), switches: fakeSwitches(options.switches), sources: fakeSources(options.sources),
        kindOf: (key) => (key === 'start.lead' ? 'rich' : 'plain'),
        siteState: options.siteState ?? (() => options.site ?? { source: 'published', reason: 'read', rejected: [] }),
        onSiteState: options.onSiteState,
    }
}

/** Types in a field the way a person does: React hears the `input` event of the browser's own setter. */
export function type(field: HTMLInputElement | HTMLTextAreaElement, text: string): void {
    const proto = field instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
    Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(field, text)
    field.dispatchEvent(new Event('input', { bubbles: true }))
}
