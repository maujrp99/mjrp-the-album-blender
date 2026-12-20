/**
 * The map of genres the owner publishes from the Painel (F120, S-93): `published/genres`, the map the inventory classifies every
 * album by (models/genreFamilies.js, `useGenreMap`). Its shape is the default's, shared/content/genreMap.js:
 *
 *   mapped   the genres split in families and subgenres: { id, name: { en, pt }, names, families: [{ id, name, names, subgenres }] },
 *            a subgenre { name, names, artists }
 *   brazil   { id: 'brasil', name, names, families }: a family of Brasil may carry artists of its own
 *   others   the other genres, one level: { id, name, names }
 *
 * `names` are the catalogues' names that mean the genre, family or subgenre: compared trimmed, in lower case and without accents,
 * so they are STORED that way (the check writes them so). An artist ending in « *» leads there only when no place without it exists.
 *
 * One validator for everybody: the Painel before saving, the repository before writing, the site again on reading (the Firestore
 * rule, `validGenres`, says what a rule can: the three keys and their kinds). Pure: no browser, no storage.
 */
import { normalizeText } from '../platform/text.js'

export const GENRES_SCHEMA_VERSION = 1
export const GENRES_ID = 'genres'
/** The id of the genre of Brasil, which the classifier names (models/genreFamilies.js, BRAZIL). */
export const BRAZIL_ID = 'brasil'
/** The families of Brasil the classifier names by their id (the family by the kind of the other names): never removed. */
export const FIXED_BRAZIL_FAMILIES = Object.freeze(['br-mpb', 'br-rock', 'br-soul', 'br-pop'])

export const LIMITS = Object.freeze({
    genres: 20, others: 40, families: 20, subgenres: 50, names: 80, artists: 80,
    label: 100, name: 80, artist: 120, source: 300, total: 400000
})

const ID = /^[a-z0-9][a-z0-9-]{0,47}$/
// eslint-disable-next-line no-control-regex -- a name is one line of text: no control character
const CONTROL = /[\u0000-\u001f\u007f]/

/** A catalogue name as the classifier compares it: trimmed, lower case, without accents. */
export const nameKey = (name) => normalizeText(String(name ?? '').trim().toLowerCase(), 'NFD').replace(/[\u0300-\u036f]/g, '')

class Refused extends Error {
    constructor(reason, where) { super(`${reason} at ${where}`); this.reason = reason; this.where = where }
}
const refuse = (reason, where) => { throw new Refused(reason, where) }

const isObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value)
const listOf = (value, max, where) => {
    if (!Array.isArray(value)) refuse('not_a_list', where)
    if (value.length > max) refuse('too_many', where)
    return value
}
const textOf = (value, max, where) => {
    if (typeof value !== 'string') refuse('not_a_text', where)
    const text = value.trim()
    if (text === '' || text.length > max || CONTROL.test(text)) refuse('bad_text', where)
    return text
}
const idOf = (value, where) => (typeof value === 'string' && ID.test(value) ? value : refuse('bad_id', where))
const labelOf = (value, where) => {
    if (!isObject(value)) refuse('bad_label', where)
    return { en: textOf(value.en, LIMITS.label, `${where}.en`), pt: textOf(value.pt, LIMITS.label, `${where}.pt`) }
}
/** The catalogue names, stored as they are compared; a name twice is kept once. */
const namesOf = (value, where) => {
    const names = listOf(value ?? [], LIMITS.names, where).map((name, at) => nameKey(textOf(name, LIMITS.name, `${where}[${at}]`)))
    return [...new Set(names)]
}
const artistsOf = (value, where) => {
    const artists = listOf(value ?? [], LIMITS.artists, where).map((artist, at) => textOf(artist, LIMITS.artist, `${where}[${at}]`).replace(/\s+\*$/, ' *'))
    return [...new Set(artists)]
}

function subgenreOf(value, where) {
    if (!isObject(value)) refuse('not_a_subgenre', where)
    return { name: textOf(value.name, LIMITS.label, `${where}.name`), names: namesOf(value.names, `${where}.names`), artists: artistsOf(value.artists, `${where}.artists`) }
}

function familyOf(value, where, { artists, ids }) {
    if (!isObject(value)) refuse('not_a_family', where)
    const id = idOf(value.id, `${where}.id`)
    if (ids.has(id)) refuse('same_id', `${where}.id`)
    ids.add(id)
    const subgenres = listOf(value.subgenres ?? [], LIMITS.subgenres, `${where}.subgenres`).map((sub, at) => subgenreOf(sub, `${where}.subgenres[${at}]`))
    const seen = new Set()
    subgenres.forEach((sub, at) => { if (seen.has(nameKey(sub.name))) refuse('same_subgenre', `${where}.subgenres[${at}]`); seen.add(nameKey(sub.name)) })
    const family = { id, name: labelOf(value.name, `${where}.name`), names: namesOf(value.names, `${where}.names`) }
    if (artists) family.artists = artistsOf(value.artists, `${where}.artists`)
    family.subgenres = subgenres
    return family
}

function genreOf(value, where, ids, families) {
    if (!isObject(value)) refuse('not_a_genre', where)
    const id = idOf(value.id, `${where}.id`)
    if (ids.has(id)) refuse('same_id', `${where}.id`)
    ids.add(id)
    const genre = { id, name: labelOf(value.name, `${where}.name`), names: namesOf(value.names, `${where}.names`) }
    if (families) {
        const list = listOf(value.families, LIMITS.families, `${where}.families`)
        if (list.length === 0) refuse('no_family', `${where}.families`)
        genre.families = list.map((family, at) => familyOf(family, `${where}.families[${at}]`, families))
    }
    return genre
}

/** Brasil: the id the classifier names, the four families it names, and the note of the default map on who wrote its artists. */
function brazilOf(value, ids, familyIds) {
    if (!isObject(value)) refuse('not_a_genre', 'brazil')
    if (value.id !== BRAZIL_ID) refuse('bad_id', 'brazil.id')
    const { families, ...head } = genreOf(value, 'brazil', ids, { artists: true, ids: familyIds })
    const missing = FIXED_BRAZIL_FAMILIES.find(id => !families.some(family => family.id === id))
    if (missing) refuse('fixed_family', `brazil.families.${missing}`)
    const note = typeof value.agentDefaults === 'string' && value.agentDefaults.trim()
    // kept before the families, as the default map has it
    return { ...head, ...(note ? { agentDefaults: textOf(value.agentDefaults, LIMITS.source, 'brazil.agentDefaults') } : {}), families }
}
const versionOf = (version) => (Number.isInteger(version) && version >= 1 ? version : 1)
const sourceOf = (source) => (typeof source === 'string' ? source.trim().slice(0, LIMITS.source) : '')

/**
 * Checks a map of genres, whole: one part that does not pass refuses it all (the site then keeps the map it has).
 * @param {unknown} value
 * @returns {{ ok: true, value: Object } | { ok: false, reason: string, where: string }} `value` is the map as stored: names in the
 *   classifier's form, texts trimmed, keys in a fixed order
 */
export function validateGenreMap(value) {
    try {
        if (!isObject(value)) refuse('not_a_map', 'map')
        const ids = new Set()
        const familyIds = new Set()
        const mapped = listOf(value.mapped, LIMITS.genres, 'mapped').map((genre, at) => genreOf(genre, `mapped[${at}]`, ids, { artists: false, ids: familyIds }))
        const brazil = brazilOf(value.brazil, ids, familyIds)
        const others = listOf(value.others, LIMITS.others, 'others').map((genre, at) => genreOf(genre, `others[${at}]`, ids, null))
        const map = { version: versionOf(value.version), source: sourceOf(value.source), mapped, brazil, others }
        if (JSON.stringify(map).length > LIMITS.total) refuse('too_large', 'map')
        return { ok: true, value: map }
    } catch (error) {
        if (error instanceof Refused) return { ok: false, reason: error.reason, where: error.where }
        throw error
    }
}

/**
 * Reads the stored document.
 * @param {unknown} data
 * @returns {{ ok: true, rev: number, value: Object } | { ok: false, reason: string }}
 */
export function readGenresDocument(data) {
    if (!isObject(data)) return { ok: false, reason: 'not_a_document' }
    if (data._schemaVersion !== GENRES_SCHEMA_VERSION) return { ok: false, reason: 'schema_version' }
    const checked = validateGenreMap(data.map)
    if (!checked.ok) return checked
    return { ok: true, rev: Number.isInteger(data.rev) ? data.rev : 0, value: checked.value }
}

const PARTS = Object.freeze(['mapped', 'brazil', 'others'])
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)

/** The parts of the map (mapped, brazil, others) in which two maps differ. */
export const changedParts = (before, after) => PARTS.filter(part => !same(before?.[part], after?.[part]))
export const sameGenreMap = (a, b) => changedParts(a, b).length === 0

/**
 * The document of a save over the live one: the next rev, and which parts changed (kept in cmsWork with who saved).
 * @param {Object|null} live the stored document, or null
 * @param {Object} map a checked map
 * @param {Object} fallback the map the site used before (the code's), when nothing valid is stored
 */
export function buildGenresSave(live, map, fallback) {
    const read = readGenresDocument(live)
    const before = read.ok ? read.value : fallback
    const rev = (Number.isInteger(live?.rev) ? live.rev : 0) + 1
    return { data: { _schemaVersion: GENRES_SCHEMA_VERSION, rev, map }, changed: changedParts(before, map) }
}

const artistKey = (artist) => nameKey(String(artist).replace(/\s*\*$/, ''))
/** Appends to `into` the items of `from` it does not have (compared by `keyOf`); returns how many. */
function addMissing(into, from, keyOf) {
    const have = new Set(into.map(keyOf))
    const missing = (from ?? []).filter(item => !have.has(keyOf(item)))
    into.push(...missing)
    return missing.length
}
/** Counts of what a merge brought, by kind. */
const NOTHING_ADDED = () => ({ genres: 0, families: 0, subgenres: 0, names: 0, artists: 0 })

function mergeSubgenre(into, from, added) {
    added.names += addMissing(into.names, from.names, nameKey)
    // an artist already there, with or without « *», is the same artist in that subgenre
    added.artists += addMissing(into.artists, from.artists, artistKey)
}

function mergeFamily(into, from, added) {
    added.names += addMissing(into.names, from.names, nameKey)
    if (Array.isArray(from.artists)) {
        into.artists = into.artists ?? []
        added.artists += addMissing(into.artists, from.artists, artistKey)
    }
    for (const sub of from.subgenres) {
        const there = into.subgenres.find(one => nameKey(one.name) === nameKey(sub.name))
        if (there) mergeSubgenre(there, sub, added)
        else { into.subgenres.push(JSON.parse(JSON.stringify(sub))); added.subgenres += 1 }
    }
}

function mergeSplit(into, from, added) {
    added.names += addMissing(into.names, from.names, nameKey)
    for (const family of from.families) {
        const there = into.families.find(one => one.id === family.id)
        if (there) mergeFamily(there, family, added)
        else { into.families.push(JSON.parse(JSON.stringify(family))); added.families += 1 }
    }
}

/**
 * What the map of the code has and a published map does not (F120, after F130: artists the code got after the owner published): the
 * published map with those things ADDED — never removed nor changed. Genres and families are matched by id, subgenres by name,
 * names and artists as the classifier compares them.
 * @param {Object} published a checked map
 * @param {Object} code the map of the code
 * @returns {{ map: Object, added: { genres: number, families: number, subgenres: number, names: number, artists: number }, count: number }}
 */
export function withCodeAdditions(published, code) {
    const map = JSON.parse(JSON.stringify(published))
    const added = NOTHING_ADDED()
    for (const genre of code.mapped) {
        const there = map.mapped.find(one => one.id === genre.id)
        if (there) mergeSplit(there, genre, added)
        else { map.mapped.push(JSON.parse(JSON.stringify(genre))); added.genres += 1 }
    }
    mergeSplit(map.brazil, code.brazil, added)
    for (const other of code.others) {
        const there = map.others.find(one => one.id === other.id)
        if (there) added.names += addMissing(there.names, other.names, nameKey)
        else { map.others.push(JSON.parse(JSON.stringify(other))); added.genres += 1 }
    }
    const count = Object.values(added).reduce((sum, n) => sum + n, 0)
    return { map, added, count }
}
