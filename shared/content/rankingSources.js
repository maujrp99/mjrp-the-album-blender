/**
 * rankingSources - the ranking sources the owner made, as the CMS publishes them, and the one reader of that document
 * (F99, REQ-03, REQ-04; ADR-0025).
 *
 * The published document (`published/sources`, at most 20 sources):
 *   { _schemaVersion, rev, sources: { id: { name: { pt, en }, version, definition } } }
 *   id          `source-<n>`, never used again; a recipe points to it by `source: 'own:<id>'` (recipeDefinition.js)
 *   name        how the Painel calls the source, in each language (at least one filled)
 *   version     1 at the first save, plus one each time the source is saved again
 *   definition  the source itself, in the closed language (rankingSource.js, `lang`): data, never code
 *
 * The FRAME (the fields, the ids, how many) is checked whole. Each SOURCE is read by itself: one this reader refuses - a
 * later `lang`, a definition out of the language, a name out of shape - is left out ALONE and named in `rejected`, with
 * why; the others go on. A recipe that points to a source left out is unavailable, with a notice: it never takes another
 * order. A source is never deleted (a recipe, or a playlist's record, may point to it).
 *
 * The Painel checks with this module before saving and the site again on reading. Pure: no Firebase, no `fetch`, no global.
 */
import { validateRankingSource, REASON_UNKNOWN_VERSION } from './rankingSource.js'
import { OWN_SOURCE_ID } from './recipeDefinition.js'

export const SOURCES_SCHEMA_VERSION = 1
export const SOURCES_LANGUAGES = Object.freeze(['pt', 'en'])
export const SOURCES_LIMITS = Object.freeze({ sources: 20, name: 80 })

export const SOURCE_REFUSED_SHAPE = 'source'
export const SOURCE_REFUSED_NAME = 'name'
export const SOURCE_REFUSED_VERSION = 'unknown_version'
export const SOURCE_REFUSED_DEFINITION = 'definition'

// control characters and the ones that turn the direction of a text
// eslint-disable-next-line no-control-regex -- matching control characters is the point of this rule
const BAD_CHARACTERS = /[\u0000-\u001F\u007F-\u009F‎‏‪-‮⁦-⁩]/
const SOURCE_FIELDS = Object.freeze(['name', 'version', 'definition'])

const isPlainMap = (value) => {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) return false
    const prototype = Object.getPrototypeOf(value)
    return prototype === Object.prototype || prototype === null
}
const filled = (text) => typeof text === 'string' && text.trim() !== ''

/** A name: a short plain text in each language it has, and filled in at least one. */
function nameProblem(name) {
    if (!isPlainMap(name) || !Object.keys(name).every(language => SOURCES_LANGUAGES.includes(language))) return true
    const bad = Object.values(name).some(text => typeof text !== 'string' || Array.from(text).length > SOURCES_LIMITS.name || BAD_CHARACTERS.test(text))
    return bad || !SOURCES_LANGUAGES.some(language => filled(name[language]))
}

/** One source of the document, read; or why it is refused. */
function readSource(id, source) {
    if (!isPlainMap(source) || !Object.keys(source).every(field => SOURCE_FIELDS.includes(field))) return { reason: SOURCE_REFUSED_SHAPE }
    if (!Number.isInteger(source.version) || source.version < 1) return { reason: SOURCE_REFUSED_SHAPE }
    if (nameProblem(source.name)) return { reason: SOURCE_REFUSED_NAME }
    const checked = validateRankingSource(source.definition)
    if (!checked.ok) {
        const later = checked.errors.some(error => error.reason === REASON_UNKNOWN_VERSION)
        return { reason: later ? SOURCE_REFUSED_VERSION : SOURCE_REFUSED_DEFINITION, errors: checked.errors }
    }
    return { source: Object.freeze({ id, name: Object.freeze({ pt: source.name.pt ?? '', en: source.name.en ?? '' }), version: source.version, definition: checked.definition }) }
}

const refused = (reason, id) => ({ ok: false, reason, ...(id ? { id } : {}) })

/** The frame of the document: a map of sources, each under an id of the right form, at most 20. */
function frameProblem(data) {
    if (!isPlainMap(data) || !isPlainMap(data.sources)) return refused('not_sources')
    const ids = Object.keys(data.sources)
    if (ids.length > SOURCES_LIMITS.sources) return refused('count')
    const badId = ids.find(id => !OWN_SOURCE_ID.test(id))
    return badId === undefined ? null : refused('id', badId)
}

/**
 * The published document: its frame checked whole, each source by itself.
 * @param {unknown} data
 * @returns {{ ok: true, rev: number, sources: Record<string, { id: string, name: { pt: string, en: string }, version: number, definition: object }>, rejected: Array<{ id: string, reason: string, errors?: Array }> } | { ok: false, reason: string, id?: string }}
 */
export function readSourcesDocument(data) {
    const problem = frameProblem(data)
    if (problem) return problem
    const sources = {}
    const rejected = []
    for (const id of Object.keys(data.sources)) {
        const read = readSource(id, data.sources[id])
        if (read.source) sources[id] = read.source
        else rejected.push({ id, reason: read.reason, ...(read.errors ? { errors: read.errors } : {}) })
    }
    return { ok: true, rev: Number.isInteger(data.rev) ? data.rev : 0, sources, rejected }
}

/** The id of a new source: `source-<n>`, one past the highest ever taken (a source is never deleted, so none comes back). */
export function nextSourceId(taken) {
    const highest = Math.max(0, ...[...taken].map(id => /^source-(\d+)$/.exec(id)).filter(Boolean).map(match => Number(match[1])))
    return `source-${highest + 1}`
}

const intOr = (value, fallback) => (Number.isInteger(value) ? value : fallback)

/** The id a save writes under: the one asked (it must be stored), or a new one (while there is room). */
function idToSave(stored, asked) {
    if (!asked) {
        if (Object.keys(stored).length >= SOURCES_LIMITS.sources) throw new Error('rankingSources: there are already 20 sources')
        return nextSourceId(Object.keys(stored))
    }
    if (!OWN_SOURCE_ID.test(asked)) throw new Error('rankingSources: the id of a source is not of the right form')
    if (!Object.hasOwn(stored, asked)) throw new Error('rankingSources: there is no stored source of this id to save again')
    return asked
}

const storedSources = (live) => (isPlainMap(live) && isPlainMap(live.sources) ? live.sources : {})

/**
 * What a save of ONE source writes: the whole document with that source added, or written again with its version plus
 * one; `rev` is the stored one plus one (the rules refuse anything else). Every stored source stays as it is stored, the
 * ones this reader refuses too (a newer site may have written them). The source is checked first: a refused one throws.
 * @param {Object|null} live - the stored document, or null
 * @param {{ id?: string|null, name: { pt?: string, en?: string }, definition: unknown }} ask - no id: a new source
 * @returns {{ data: Object, id: string, version: number }}
 */
export function buildSourceSave(live, ask) {
    const stored = storedSources(live)
    const id = idToSave(stored, ask.id)
    const version = intOr(stored[id]?.version, 0) + 1
    const read = readSource(id, { name: ask.name, version, definition: ask.definition })
    if (!read.source) throw new Error(`rankingSources: the source does not pass the check (${read.reason})`)
    const { name, definition } = read.source
    const written = { name: { pt: name.pt, en: name.en }, version, definition: JSON.parse(JSON.stringify(definition)) }
    return {
        data: {
            _schemaVersion: Math.max(SOURCES_SCHEMA_VERSION, intOr(live?._schemaVersion, 0)),
            rev: intOr(live?.rev, 0) + 1,
            sources: { ...stored, [id]: written }
        },
        id,
        version
    }
}
