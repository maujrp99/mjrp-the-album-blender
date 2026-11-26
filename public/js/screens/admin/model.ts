/**
 * The Painel's texts, as plain data (F82, REQ-01, REQ-06, REQ-09; TASK-01): the adapter between the site's dictionaries
 * (one file per language, `key -> text`) and the pairs the admin kit edits (`key -> { en, pt, state }`), and the questions
 * the screen asks of them: which screen a key belongs to, what waits for the owner, what changed, what a search finds.
 *
 * Pure: no React, no Firebase, no `t()`. The published layer wins over the code's, as on the site.
 */
import { changedKeys, stateOf, textOf, withText, type KitText, type KitValues } from '../../ui/admin-kit/index'
import { AREAS, OWN_PREFIX, REST_AREA, screenOf } from './textsMap'

export { screenOf } from './textsMap'

export type Locale = 'en' | 'pt'
export type Dict = Record<string, string>
export type TextKind = 'plain' | 'short' | 'rich'

export const LOCALES: readonly Locale[] = ['en', 'pt']
/** The state of a Portuguese text an agent proposed and the owner has not approved yet. */
export const PENDING = 'pending'

export interface Sources {
    /** The dictionaries of the code, by language. */
    code: Record<Locale, Dict>
    /** What is published (only the keys that differ from the code), by language. */
    published: Record<Locale, Dict>
    /** The keys whose Portuguese the owner approved. */
    approved: readonly string[]
}

const layered = (sources: Sources, locale: Locale, key: string): string => sources.published[locale][key] ?? sources.code[locale][key] ?? ''

/** Every key the Painel shows, in the dictionary's order: the code's, then the published ones the code lost (the orphans). */
export function allKeys(sources: Sources): string[] {
    const orphans = [...Object.keys(sources.published.en), ...Object.keys(sources.published.pt)].filter((key) => !(key in sources.code.en)).sort()
    return [...new Set([...Object.keys(sources.code.en), ...orphans])]
}

/**
 * A text that is born approved (F101, REQ-02): the Painel's own words. «Aguardando você» is for the Portuguese of the SITE an
 * agent proposed and the owner has not approved; the Painel is the owner's own tool, read by him alone, and its texts would
 * otherwise all enter the queue at once and bury the two or three that do wait. He changes any of them in «Textos» like the
 * others; none asks for an approval. Nothing is written to the database for it (the decision and its cost: the plan of F101).
 */
export const bornApproved = (key: string): boolean => key.startsWith(OWN_PREFIX)

/** The dictionaries as the kit's pairs: `{ key: { en, pt, state? } }`. */
export function toKitValues(sources: Sources): KitValues {
    const approved = new Set(sources.approved)
    const values: KitValues = {}
    for (const key of allKeys(sources)) {
        const pair: KitText = { en: layered(sources, 'en', key), pt: layered(sources, 'pt', key) }
        if (pair.pt && !approved.has(key) && !bornApproved(key)) pair.state = PENDING
        values[key] = pair
    }
    return values
}

/** What the owner changed in one language since the read: `key -> new text` (the `edits` of the save). */
export function editsOf(saved: KitValues, values: KitValues, locale: Locale): Dict {
    const edits: Dict = {}
    for (const key of changedKeys(saved, values)) {
        const now = textOf(values, key, locale)
        if (now !== textOf(saved, key, locale)) edits[key] = now
    }
    return edits
}

/** The keys with a change not saved, in any language. */
export function unsavedKeys(saved: KitValues, values: KitValues): string[] {
    return LOCALES.flatMap((locale) => Object.keys(editsOf(saved, values, locale))).filter((key, index, all) => all.indexOf(key) === index)
}

export const isPending = (values: KitValues, key: string): boolean => stateOf(values, key) === PENDING

/** A text typed by the owner; the review state of the pair is kept as it is (approving is its own act). */
export function withEdit(values: KitValues, key: string, locale: Locale, text: string): KitValues {
    return withText(values, key, locale, text)
}

/** The area of the dictionary a key is written in (its first part): the sections of the file of texts follow it. */
export const dictionaryAreaOf = (key: string): string => key.split('.')[0] ?? ''

/** A screen of «Textos» with what it holds: its keys in the dictionary's order and how many Portuguese texts wait. */
export interface ScreenEntry { id: string; area: string; keys: string[]; waiting: number }
/** An area with its screens (only the ones that hold a text), and the sums of the area. */
export interface AreaEntry { id: string; screens: ScreenEntry[]; count: number; waiting: number }

/**
 * The texts by area and screen, in the order the owner reads them (textsMap.ts). A screen the map does not place (a new
 * area of the dictionary, the area of an orphan) goes to the end of «Em todas as telas»: no text is ever left out.
 */
export function arrange(values: KitValues): AreaEntry[] {
    const byScreen = new Map<string, string[]>()
    for (const key of Object.keys(values)) {
        const id = screenOf(key)
        const keys = byScreen.get(id)
        if (keys) keys.push(key)
        else byScreen.set(id, [key])
    }
    const placed = new Set(AREAS.flatMap((area) => area.screens))
    const rest = [...byScreen.keys()].filter((id) => !placed.has(id))
    return AREAS.map((area) => {
        const ids = area.id === REST_AREA ? [...area.screens, ...rest] : area.screens
        const screens = ids.flatMap((id): ScreenEntry[] => {
            const keys = byScreen.get(id)
            return keys ? [{ id, area: area.id, keys, waiting: keys.filter((key) => isPending(values, key)).length }] : []
        })
        return { id: area.id, screens, count: screens.reduce((sum, screen) => sum + screen.keys.length, 0), waiting: screens.reduce((sum, screen) => sum + screen.waiting, 0) }
    })
}

/** The screens, in the order of the areas, with how many Portuguese texts of each wait for the owner. */
export function screensOf(values: KitValues): Array<{ id: string; waiting: number }> {
    return arrange(values).flatMap((area) => area.screens).map(({ id, waiting }) => ({ id, waiting }))
}

const has = (text: string, query: string): boolean => text.toLowerCase().includes(query)

export interface Filter {
    query: string
    onlyPending: boolean
}

/** What a list across the screens shows of one screen: the keys the search found, or the ones that wait. */
export interface Found { screen: ScreenEntry; keys: string[] }

/**
 * The search, or «só os que aguardam você», across every screen (F101, REQ-01): one group per screen that has something,
 * in the order of the areas. The search wins over the filter, as it always did.
 */
export function foundIn(areas: readonly AreaEntry[], values: KitValues, filter: Filter): Found[] {
    const query = filter.query.trim().toLowerCase()
    const hit = (key: string): boolean => (query
        ? has(key, query) || has(textOf(values, key, 'en'), query) || has(textOf(values, key, 'pt'), query)
        : filter.onlyPending && isPending(values, key))
    return areas.flatMap((area) => area.screens).flatMap((screen): Found[] => {
        const keys = screen.keys.filter(hit)
        return keys.length ? [{ screen, keys }] : []
    })
}
