/**
 * The map of genres as the Painel edits it (F120, S-93): pure steps over the map, each returning a new one. The shape is the
 * code's map (shared/content/genreMap.js); the check before saving is shared/content/genres.js.
 *
 * A place in the map is said by its PART (a genre split in families, Brasil, or the other genres) and its indexes. The ids are
 * the Painel's, never typed: a new genre or family gets one from its part and a number no other id has.
 */
import { BRAZIL_ID, FIXED_BRAZIL_FAMILIES } from '@shared/content/genres.js'

export interface Label { en: string; pt: string }
export interface Subgenre { name: string; names: string[]; artists: string[] }
export interface Family { id: string; name: Label; names: string[]; artists?: string[]; subgenres: Subgenre[] }
export interface SplitGenre { id: string; name: Label; names: string[]; families: Family[]; agentDefaults?: string }
export interface OtherGenre { id: string; name: Label; names: string[] }
export interface GenreMap { version: number; source: string; mapped: SplitGenre[]; brazil: SplitGenre; others: OtherGenre[] }

/** Where the owner is: one split genre (by its id; Brasil is `brasil`) or the list of the other genres. */
export type GenrePlace = { kind: 'split'; id: string } | { kind: 'others' }

const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T

/** Every id of the map, genres and families. */
function idsOf(map: GenreMap): Set<string> {
    const ids = new Set<string>()
    for (const genre of [...map.mapped, map.brazil]) { ids.add(genre.id); genre.families.forEach((family) => ids.add(family.id)) }
    map.others.forEach((genre) => ids.add(genre.id))
    return ids
}
export function freshId(map: GenreMap, prefix: string): string {
    const ids = idsOf(map)
    for (let n = 1; ; n++) { const id = [prefix, n].join('-'); if (!ids.has(id)) return id }
}

/** One per line, trimmed, the empty lines left out: how a list of names or artists is typed. */
export const linesOf = (text: string): string[] => text.split('\n').map((line) => line.trim()).filter(Boolean)
export const textOfLines = (lines: readonly string[] | undefined): string => (lines ?? []).join('\n')

/** The split genre at a place: one of `mapped`, or Brasil. */
export const splitOf = (map: GenreMap, id: string): SplitGenre | undefined => (id === BRAZIL_ID ? map.brazil : map.mapped.find((genre) => genre.id === id))

/** Changes one split genre (by id) with a step over a copy of it. */
export function withSplit(map: GenreMap, id: string, change: (genre: SplitGenre) => void): GenreMap {
    const next = copy(map)
    const genre = splitOf(next, id)
    if (genre) change(genre)
    return next
}

export function withOthers(map: GenreMap, change: (others: OtherGenre[]) => void): GenreMap {
    const next = copy(map)
    change(next.others)
    return next
}

/** Moves the item at `from` one place up (-1) or down (+1); out of the list, nothing moves. */
export function move<T>(list: T[], from: number, by: -1 | 1): void {
    const to = from + by
    if (to < 0 || to >= list.length) return
    const [item] = list.splice(from, 1)
    list.splice(to, 0, item)
}

/** Whether a family can be removed: the four families of Brasil the classifier names by id stay. */
export const fixedFamily = (genreId: string, familyId: string): boolean => genreId === BRAZIL_ID && (FIXED_BRAZIL_FAMILIES as readonly string[]).includes(familyId)

const blank = (): Label => ({ en: '', pt: '' })

export function addGenre(map: GenreMap): { map: GenreMap; id: string } {
    const next = copy(map)
    const id = freshId(next, 'genre')
    next.mapped.push({ id, name: blank(), names: [], families: [{ id: [id, 'family', '1'].join('-'), name: blank(), names: [], subgenres: [] }] })
    return { map: next, id }
}

export function addFamily(map: GenreMap, genreId: string): GenreMap {
    const prefix = [genreId, 'family'].join('-')
    const id = freshId(map, prefix)
    return withSplit(map, genreId, (genre) => {
        genre.families.push({ id, name: blank(), names: [], ...(genreId === BRAZIL_ID ? { artists: [] } : {}), subgenres: [] })
    })
}

export const addSubgenre = (map: GenreMap, genreId: string, family: number): GenreMap =>
    withSplit(map, genreId, (genre) => { genre.families[family]?.subgenres.push({ name: '', names: [], artists: [] }) })

export const addOther = (map: GenreMap): GenreMap => {
    const id = freshId(map, 'other')
    return withOthers(map, (others) => { others.push({ id, name: blank(), names: [] }) })
}

/** The genres the owner can go to, in the order of the map: the split ones, Brasil, then the other genres. */
export function placesOf(map: GenreMap): GenrePlace[] {
    return [...map.mapped.map((genre) => ({ kind: 'split' as const, id: genre.id })), { kind: 'split' as const, id: BRAZIL_ID }, { kind: 'others' as const }]
}

/** How many families and subgenres a split genre has, for the chips. */
export const countOf = (genre: SplitGenre): { families: number; subgenres: number } =>
    ({ families: genre.families.length, subgenres: genre.families.reduce((sum, family) => sum + family.subgenres.length, 0) })
