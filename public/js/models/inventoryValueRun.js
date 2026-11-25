/**
 * inventoryValueRun - "Update values" (F75, REQ-09), as pure rules: which items a run reads, what
 * an answer of the server is worth, and what the person is told while it runs and when it ends.
 *
 * A run asks the server for one album at a time (features/discogs/InventoryValueService.js).
 * A failure of one album does not stop it; a failure that every album would repeat does (the
 * token was refused, the person is not signed in, the source was turned off, the limit asks for a
 * long wait). The end says what happened, in numbers, and invents nothing.
 */

import { ReadFailure, ReadingKind, failureCodeOf, needsKeeping, needsReading, neverRead } from './inventoryValue.js'

/** About how long one album takes: up to three requests to Discogs, one a second, and their answers. */
const SECONDS_PER_ALBUM = 3.5
/** A wait the server asks for is kept only up to this; a longer one stops the run. */
export const LONGEST_WAIT_MS = 5 * 60 * 1000
/** How many times one album is asked again after "wait". */
export const WAITS_PER_ALBUM = 2
/** The wait when the server says "wait" and not for how long. */
export const DEFAULT_WAIT_MS = 60 * 1000

/**
 * The items "Update values" reads: no value written by the person, and no reading younger than six
 * hours (the guard against asking Discogs twice in a row). The reading kept in the item counts, as
 * does the one the browser holds.
 * @param {Array<Object>} items
 * @param {Map<string, Object>} readings - item id -> the reading the browser holds
 * @param {number} now - ms
 */
export const itemsToRead = (items, readings, now) => items.filter(item => needsReading(item, readings.get(item.id), now))

/** The items that never had a reading, kept or held: what the notice counts and "Read them now" reads. */
export const itemsNeverRead = (items, readings) => items.filter(item => neverRead(item, readings.get(item.id)))

/** The readings only the browser has (or has newer), which a run keeps in the items with no question to Discogs. */
export const readingsToKeep = (items, readings) => items
    .filter(item => needsKeeping(item, readings.get(item.id)))
    .map(item => ({ item, reading: readings.get(item.id) }))

const isGiven = (value) => value !== undefined && value !== null

/** What the server is asked for an item: a known edition skips the search. */
export function askOfItem(item, { lowestOnly = false } = {}) {
    const held = item.albumData || {}
    const year = [item.year, held.year].find(isGiven)
    const releaseId = item.discogs ? item.discogs.releaseId : null
    return {
        artist: [item.artist, held.artist].find(Boolean) || '',
        title: [item.title, held.title].find(Boolean) || '',
        ...(isGiven(year) && { year }),
        ...(Number.isInteger(releaseId) && { releaseId }),
        // the suggestions are known to be refused (no seller settings): only the lowest price is asked
        ...(lowestOnly && { prices: 'lowest' })
    }
}

const FAILURE_OF_CODE = Object.freeze({
    upstream_unauthorized: ReadFailure.TOKEN_REFUSED,
    upstream_busy: ReadFailure.LIMIT,
    rate_limited: ReadFailure.LIMIT,
    unauthorized: ReadFailure.SIGN_IN,
    upstream_timeout: ReadFailure.NO_ANSWER,
    upstream_failed: ReadFailure.NO_ANSWER,
    no_answer: ReadFailure.NO_ANSWER,
    deadline: ReadFailure.NO_ANSWER
})

/** The failures every other album would repeat: the run stops at the first one. */
const STOPS_THE_RUN = new Set([ReadFailure.TOKEN_REFUSED, ReadFailure.SIGN_IN])

/** The kinds of a typed result of the server (api/serverResult.js) that are a reading. */
const KIND_OF_RESULT = Object.freeze({
    found: ReadingKind.FOUND,
    not_found: ReadingKind.NOT_FOUND,
    no_value: ReadingKind.NO_VALUE
})
const NOT_CONFIGURED = 'not_configured'
const FAILED = 'failed'

/** The reading the browser keeps for an answer of the source. `at`: when it was read, for an answer that carries no time. */
function readingOf(result, at) {
    const data = result.data || {}
    const reading = { kind: KIND_OF_RESULT[result.kind], release: data.release ?? null, conditions: data.conditions ?? null, currency: data.currency ?? null, readAt: data.readAt || at }
    return isOfLowestForSale(data) ? { ...reading, ...lowestForSaleOf(data) } : reading
}

const LOWEST_FOR_SALE = 'lowest_for_sale'
const NONE_FOR_SALE = 'none_for_sale'
const SELLER_SETTINGS_MISSING = 'seller_settings_missing'

/** The answer is of the weaker reading: the lowest price for sale, or "none for sale". */
const isOfLowestForSale = (data) => data.kind === LOWEST_FOR_SALE || data.reason === NONE_FOR_SALE

/** What a reading of the lowest price for sale keeps beside the rest. */
function lowestForSaleOf(data) {
    const lowest = data.lowest || null
    return { basis: LOWEST_FOR_SALE, lowest, forSale: data.forSale ?? 0, currency: lowest ? lowest.currency : null }
}

const waitOf = (result) => result.hold?.retryAfterMs ?? (result.code === 'upstream_busy' || result.code === 'rate_limited' ? DEFAULT_WAIT_MS : null)

/**
 * What one answer of POST /api/album-value is worth.
 * @param {Object} result - a typed result of api/serverResult.js
 * @param {string} at - ISO time of the answer
 * @returns {Object} { reading } | { off: true } | { failure, waitMs, stops }
 */
export function readOutcomeOf(result, at) {
    if (KIND_OF_RESULT[result.kind]) {
        // Discogs refused the suggestions for the seller settings: said beside the reading, so the run stops asking for them
        const refused = result.data && result.data.suggestions === SELLER_SETTINGS_MISSING
        return { reading: readingOf(result, at), ...(refused && { sellerSettingsMissing: true }) }
    }
    if (result.kind === NOT_CONFIGURED) return { off: true }
    const failure = (result.kind === FAILED && FAILURE_OF_CODE[result.code]) || ReadFailure.OTHER
    const waitMs = failure === ReadFailure.LIMIT ? waitOf(result) : null
    return { failure, waitMs, stops: STOPS_THE_RUN.has(failure) || (waitMs !== null && waitMs > LONGEST_WAIT_MS) }
}

/** The edition to keep in the item (catalogue data), when the answer names one the item does not have yet. */
export function editionToKeep(item, reading) {
    const release = reading?.release
    if (!release || !Number.isInteger(release.id)) return null
    const kept = item?.discogs
    if (kept?.releaseId === release.id) return null
    return { releaseId: release.id, title: release.title ?? null, url: release.url ?? null }
}

/** What the item keeps of the edition with this id; nothing when it keeps another one, or none. */
const keptEditionOf = (item, id) => (item.discogs && item.discogs.releaseId === id ? item.discogs : {})

/** The edition a reading is of: what the answer says, completed by what the item already keeps (a re-read has no title). */
export function editionOf(item, release) {
    if (!release) return null
    const kept = keptEditionOf(item, release.id)
    return { id: release.id, title: release.title || kept.title || null, url: release.url || kept.url || null }
}

// ---- The count of a run ----------------------------------------------------------------------------

export const emptyCount = (total) => ({ total, done: 0, read: 0, noEdition: 0, noSuggestion: 0, failed: {}, stopped: null, aborted: false })

/** The count after one more album. */
export function countAfter(count, outcome) {
    const next = { ...count, done: count.done + 1, failed: { ...count.failed } }
    if (outcome.failure) next.failed[outcome.failure] = (next.failed[outcome.failure] || 0) + 1
    else if (outcome.reading?.kind === ReadingKind.FOUND) next.read += 1
    else if (outcome.reading?.kind === ReadingKind.NOT_FOUND) next.noEdition += 1
    else next.noSuggestion += 1
    return next
}

// ---- What the person is told -----------------------------------------------------------------------
// A rule gives a code and the numbers; the words are in the dictionary of the screen (i18n/inventoryTexts.js).

/** How many minutes a run over this many albums takes, at least one ("about a minute" is the screen's word for 1). */
export const minutesFor = (count) => Math.max(1, Math.ceil((count * SECONDS_PER_ALBUM) / 60))

/** The notice of a run under way: the numbers it says. */
export const readingNoticeOf = ({ done, total }) => ({ done, total, minutes: minutesFor(total) })

/** The notice of an inventory with albums that have no value and no fresh reading. Nothing is read until the person asks. */
export const waitingNoticeOf = (count) => ({ count, minutes: minutesFor(count) })

/** The reasons a run ends before the end, as the sentence of each is chosen: a failure that stops it, or the source turned off. */
export const StopReason = Object.freeze({ TOKEN_REFUSED: ReadFailure.TOKEN_REFUSED, SIGN_IN: ReadFailure.SIGN_IN, LIMIT: ReadFailure.LIMIT, OFF: 'off' })

/** The reason a run stopped: the one given when it is known, "limit" for one that is not. */
const stopReasonOf = (stopped) => (Object.values(StopReason).includes(stopped) ? stopped : StopReason.LIMIT)

/**
 * The honest end of a run, as the parts the screen says one after the other (each is `{ code, ...numbers }`; the order is the order of the sentences).
 * @param {Object} count - of emptyCount / countAfter, with `stopped` and `aborted`
 * @returns {{ ok: boolean, parts: Array<Object> }}
 */
export function valuesOutcome(count) {
    const { total, read, failed, stopped, unkept = 0 } = count
    const parts = [{ code: 'read', read, total }, ...answerParts(count), ...failedParts(failed), ...unkeptParts(unkept), ...endParts(count)]
    const clean = !stopped && unkept === 0 && Object.keys(failed).length === 0
    return { ok: clean, parts }
}

/** The albums Discogs answered with no value: no CD edition, no suggested price. */
function answerParts({ noEdition, noSuggestion }) {
    const parts = []
    if (noEdition > 0) parts.push({ code: 'noEdition', count: noEdition })
    if (noSuggestion > 0) parts.push({ code: 'noSuggestion', count: noSuggestion })
    return parts
}

/** The albums that could not be read, and each failure with its number. */
function failedParts(failed) {
    const failures = Object.entries(failed).map(([failure, count]) => ({ failure: failureCodeOf(failure), count }))
    const count = failures.reduce((sum, one) => sum + one.count, 0)
    return count > 0 ? [{ code: 'failed', count, failures }] : []
}

/** Values read but not saved to the inventory: said, and they still show in this browser (REQ-14). */
const unkeptParts = (unkept) => (unkept > 0 ? [{ code: 'unkept', count: unkept }] : [])

/** Why the run ended before the end, when it did. */
function endParts({ total, done, stopped, aborted }) {
    if (stopped) return [{ code: 'stopped', reason: stopReasonOf(stopped) }]
    return aborted && done < total ? [{ code: 'aborted', done, total }] : []
}

/**
 * How a run ended, in one word, for the measurement of use (F77, `inventory_values_read`). An
 * album with no CD edition or no suggestion is an answer, not a failure.
 * @param {{ read: number, failed: Object, stopped: string|null, aborted: boolean }} count
 * @returns {'complete'|'partial'|'stopped'|'failed'}
 */
export function valuesRunOutcome({ read, failed, stopped, aborted }) {
    if (stopped || Object.keys(failed || {}).length > 0) return read > 0 ? 'partial' : 'failed'
    return aborted ? 'stopped' : 'complete'
}
