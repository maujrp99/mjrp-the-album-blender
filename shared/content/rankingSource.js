/**
 * rankingSource - a ranking source made by a person, as DATA in a closed language, and the one validator of it (F99, REQ-03).
 *
 * A source says in which order the tracks of ONE album come. It is never code: the site reads it with one interpreter
 * (public/js/ranking/DeclarativeRankingStrategy.js), and nothing of a definition is ever run. The language, `lang: 1`:
 *
 *   { lang: 1, kind: 'order', keys: [ { signals, direction, missing? } ] }        1 to 6 keys
 *       signals    1 to 3 names of RANKING_SIGNALS: the first the track has is the value (a chain of stand-ins)
 *       direction  'asc' (the least first) | 'desc' (the most first)
 *       missing    where a track with none of the signals goes: 'last' (default) | 'first' | a number it is worth
 *       Two tracks equal on a key are told apart by the next key.
 *
 * Fixed, not written: a tie that is left is broken by the order in which the tracks are handed to the interpreter (the base
 * list of the album), in either direction; and there is no randomness, no date and no text of an album anywhere in the
 * language - the same definition on the same tracks gives the same order, always. The size of a definition is measured by
 * its limits alone (RANKING_SOURCE_LIMITS): there is no other measure of complexity.
 *
 * The form that adds weighted signals (`kind: 'score'`, in the proposal) is NOT in slice 1: nothing uses it yet.
 *
 * What raises `lang`: EVERY change to what a definition may say or to the order it gives - a new signal, kind, field or
 * value, AND a change to what a signal MEANS (RANKING_SIGNALS: its unit, its sense, when a track has none, the order of the
 * base list the rows come in). The meaning is part of the language, not of the code that reads it: trackSignals.js is one
 * reader of it, held to it by a table written by hand (test/ranking/trackSignals.byHand.test.js), which no ranking class
 * feeds. Mending a ranking class in a way that changes a signal is a new `lang`, never a silent change of every saved source.
 * A reader reads its own `lang` and the ones before it; a definition of a later `lang` is refused whole with
 * REASON_UNKNOWN_VERSION (the site is older than the source: reload), never read in part. `lang: 1` IS FROZEN: the Painel
 * saves sources since slice 2 (F99), so from here every such change takes a new number.
 *
 * A definition out of the language or of the limits is refused WHOLE, with one message per fault: there is no other order
 * to fall back on. Pure: no Firebase, no network, no global.
 */

export const RANKING_SOURCE_LANG = 1
export const RANKING_SOURCE_KINDS = Object.freeze(['order'])
export const RANKING_DIRECTIONS = Object.freeze(['asc', 'desc'])

/**
 * The signals a source may read: what the app already knows of a track, each a number or null (the track has none; never 0
 * standing for none). `needs` is the enrichment the signal comes from (names of ENRICHMENT_SOURCES,
 * public/js/models/albumLoadState.js), or null when the album itself has it; `says` is what the number means and `none`
 * when the track has none: both are the MEANING `lang` freezes. A signal the app does not have is another feature, never
 * a new word typed here.
 */
export const RANKING_SIGNALS = Object.freeze({
    albumPosition: Object.freeze({ needs: null, says: 'the place of the track on the album (1 is the first track)', none: 'the album does not say the place of the track, or says 0 or less' }),
    duration: Object.freeze({ needs: null, says: 'the length of the track, in seconds', none: 'no length, or a length of 0' }),
    ownRank: Object.freeze({ needs: 'userRanking', says: 'the place of the track in the own ranking of WHO GENERATES the playlist (1 is the favourite)', none: 'who generates has not ranked the album, or not this track (a place of 999 or more is «not ranked»)' }),
    spotifyPopularity: Object.freeze({ needs: 'popularity', says: 'the popularity of the track on Spotify, 0 to 100', none: 'Spotify gave no popularity for the track (a popularity of 0 IS a value)' }),
    acclaimRank: Object.freeze({ needs: 'acclaim', says: 'the place of the track in the acclaim ranking (1 is the most acclaimed)', none: 'the acclaim ranking gives the track no place' }),
    acclaimRating: Object.freeze({ needs: 'acclaim', says: 'the rating of the track in the acclaim ranking', none: 'the acclaim ranking gives the track no rating (a Spotify popularity standing in for a rating is NOT a rating; a rating of 0 IS a value)' }),
    acclaimScore: Object.freeze({ needs: 'acclaim', says: 'the score of the track in the acclaim ranking, above 0 to 100', none: 'no score, or a score of 0 (what the enrichment writes where there is none)' })
})
/**
 * What every signal has in common, frozen with `lang` like the list above: a finite number, or null for «the track has
 * none» (never 0 standing for none; a number written as text counts as that number, any other text is none); and one row
 * per track, in the order of the BASE LIST of the album.
 */
export const RANKING_SIGNAL_RULES = Object.freeze({
    value: 'a finite number, or null when the track has none; a number written as text is that number',
    rows: 'one row per track, in the order of the base list of the album: its list by acclaim, else its consolidated ranking by place, else its tracks'
})
export const RANKING_SIGNAL_NAMES = Object.freeze(Object.keys(RANKING_SIGNALS))

export const RANKING_SOURCE_LIMITS = Object.freeze({
    keys: 6,
    signalsPerKey: 3,
    missingWorth: 1000000
})

export const REASON_NOT_A_MAP = 'not_a_map'
export const REASON_UNKNOWN_VERSION = 'unknown_version'
export const REASON_UNKNOWN_FIELD = 'unknown_field'
export const REASON_NOT_IN_LANGUAGE = 'not_in_language'
export const REASON_NOT_A_LIST = 'not_a_list'
export const REASON_OUT_OF_LIMITS = 'out_of_limits'
export const REASON_REPEATED = 'repeated'

/**
 * The «equilibrada» of today written in the language, rule by rule from BalancedRankingStrategy.rank: the acclaim place
 * first (a track with none goes last), then the rating, the Spotify popularity standing in where there is no rating (a
 * track with neither is worth -1). Its third rule (`normalizedScore`) reads a field a transformed track never has, so it
 * never decides, and is not written. The tie that is left: the order of the base list.
 */
export const BALANCED_AS_SOURCE = Object.freeze({
    lang: 1,
    kind: 'order',
    keys: Object.freeze([
        Object.freeze({ signals: Object.freeze(['acclaimRank']), direction: 'asc', missing: 'last' }),
        Object.freeze({ signals: Object.freeze(['acclaimRating', 'spotifyPopularity']), direction: 'desc', missing: -1 })
    ])
})

const FIELDS_OF = Object.freeze({
    order: ['lang', 'kind', 'keys'],
    key: ['signals', 'direction', 'missing']
})

const isPlainMap = (value) => {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) return false
    const prototype = Object.getPrototypeOf(value)
    return prototype === Object.prototype || prototype === null
}
const isFiniteNumber = (value) => typeof value === 'number' && Number.isFinite(value)
const oneOf = (words) => words.map(word => `'${word}'`).join(', ')
const fault = (field, reason, message) => ({ field, reason, message })

/** One fault per field of `map` the language does not have at this place. */
const unknownFields = (map, allowed, at) => Object.keys(map)
    .filter(name => !allowed.includes(name))
    .map(name => fault(`${at}${name}`, REASON_UNKNOWN_FIELD, `"${at}${name}" is not a field of the language; the fields here are ${oneOf(allowed)}`))

const signalFault = (value, field) => RANKING_SIGNAL_NAMES.includes(value)
    ? []
    : [fault(field, REASON_NOT_IN_LANGUAGE, `"${field}" must be one of the signals the app has: ${oneOf(RANKING_SIGNAL_NAMES)}`)]

/** A list of 1 to `max` items, or the fault that says so. */
function listFault(value, field, max, what) {
    if (!Array.isArray(value)) return [fault(field, REASON_NOT_A_LIST, `"${field}" must be a list of 1 to ${max} ${what}`)]
    return value.length >= 1 && value.length <= max
        ? []
        : [fault(field, REASON_OUT_OF_LIMITS, `"${field}" has ${value.length} ${what}; it takes 1 to ${max}`)]
}

const repeatedFault = (names, field) => new Set(names).size === names.length
    ? []
    : [fault(field, REASON_REPEATED, `"${field}" names the same signal twice; each signal comes once`)]

function missingFault(value, field) {
    if (value === undefined || value === 'last' || value === 'first') return []
    if (isFiniteNumber(value) && Math.abs(value) <= RANKING_SOURCE_LIMITS.missingWorth) return []
    return [fault(field, REASON_NOT_IN_LANGUAGE, `"${field}" must be 'last', 'first' or a number between -${RANKING_SOURCE_LIMITS.missingWorth} and ${RANKING_SOURCE_LIMITS.missingWorth}`)]
}

function signalsOfKeyFaults(signals, field) {
    const faults = listFault(signals, field, RANKING_SOURCE_LIMITS.signalsPerKey, 'signals')
    if (faults.length) return faults
    return [...signals.flatMap((name, at) => signalFault(name, `${field}[${at}]`)), ...repeatedFault(signals, field)]
}

function keyFaults(key, index) {
    const at = `keys[${index}].`
    if (!isPlainMap(key)) return [fault(`keys[${index}]`, REASON_NOT_A_MAP, `"keys[${index}]" must be a map with ${oneOf(FIELDS_OF.key)}`)]
    const direction = RANKING_DIRECTIONS.includes(key.direction)
        ? []
        : [fault(`${at}direction`, REASON_NOT_IN_LANGUAGE, `"${at}direction" must be ${oneOf(RANKING_DIRECTIONS)}`)]
    return [
        ...unknownFields(key, FIELDS_OF.key, at),
        ...signalsOfKeyFaults(key.signals, `${at}signals`),
        ...direction,
        ...missingFault(key.missing, `${at}missing`)
    ]
}

function orderFaults(input) {
    const list = listFault(input.keys, 'keys', RANKING_SOURCE_LIMITS.keys, 'keys')
    return [...unknownFields(input, FIELDS_OF.order, ''), ...(list.length ? list : input.keys.flatMap(keyFaults))]
}

/** A `lang` after this reader's is a source newer than the site: said apart, so the screen can ask for a reload. */
function langFault(lang) {
    if (lang === RANKING_SOURCE_LANG) return []
    if (Number.isInteger(lang) && lang > RANKING_SOURCE_LANG) {
        return [fault('lang', REASON_UNKNOWN_VERSION, `this source is written in version ${lang} of the language and this site reads up to version ${RANKING_SOURCE_LANG}: reload the site to use it`)]
    }
    return [fault('lang', REASON_NOT_IN_LANGUAGE, `"lang" must be ${RANKING_SOURCE_LANG}`)]
}

function headFaults(input) {
    const lang = langFault(input.lang)
    if (lang.length) return lang
    return RANKING_SOURCE_KINDS.includes(input.kind)
        ? []
        : [fault('kind', REASON_NOT_IN_LANGUAGE, `"kind" must be ${oneOf(RANKING_SOURCE_KINDS)}`)]
}

/** The definition as the interpreter reads it: every default written, nothing shared with what came in, frozen. */
function written(input) {
    const keys = input.keys.map(key => Object.freeze({ signals: Object.freeze([...key.signals]), direction: key.direction, missing: key.missing ?? 'last' }))
    return Object.freeze({ lang: RANKING_SOURCE_LANG, kind: 'order', keys: Object.freeze(keys) })
}

/**
 * @param {unknown} input - the definition, as a person, the AI or the CMS wrote it
 * @returns {{ ok: true, definition: object } | { ok: false, errors: Array<{ field: string, reason: string, message: string }> }}
 */
export function validateRankingSource(input) {
    if (!isPlainMap(input)) {
        return { ok: false, errors: [fault('definition', REASON_NOT_A_MAP, 'a ranking source must be a map with "lang", "kind" and "keys"')] }
    }
    const head = headFaults(input)
    const errors = head.length ? head : orderFaults(input)
    return errors.length ? { ok: false, errors } : { ok: true, definition: written(input) }
}

/**
 * The signals a VALID definition reads, each once, in the order it names them.
 * @param {{ keys: Array<{ signals: string[] }> }} definition - as validateRankingSource returned it
 * @returns {string[]}
 */
export function signalsReadBy(definition) {
    return [...new Set(definition.keys.flatMap(key => key.signals))]
}

/**
 * The enrichment sources whoever generates must wait for before ordering with this definition.
 * @returns {string[]} names of ENRICHMENT_SOURCES, each once
 */
export function enrichmentSourcesOf(definition) {
    return [...new Set(signalsReadBy(definition).map(name => RANKING_SIGNALS[name].needs).filter(Boolean))]
}

/**
 * The rule «this track has data of the source»: it has at least one of the signals the definition reads.
 * @param {object} definition - as validateRankingSource returned it
 * @param {Record<string, number|null>} signals - the signals of one track (null: it has none)
 */
export function trackHasData(definition, signals) {
    return signalsReadBy(definition).some(name => isFiniteNumber(signals?.[name]))
}
