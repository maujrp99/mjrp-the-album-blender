/**
 * readValue - the value of an inventory item when the feature «Discogs values» is on (F93 TASK-02, NFR-03; F75, S-57). The
 * value the person WROTE is the inventory's (models/inventoryValue.js, `storedValueOf`); what is READ from Discogs is this
 * file: the reading kept in the item or in the browser, what it says of the item, and what a read under way says.
 *
 *   1. what the person wrote, whenever there is one (never replaced by a reading);
 *   2. the newest reading of Discogs, whatever its age: the one kept in the item (`discogsReading`, in the database, so it
 *      shows on any device) or the one the browser holds, whichever was read last. It says when it was read;
 *   3. nothing, with the reason.
 * The reading the browser holds is a GUARD of six hours, not a deadline: «Update values» does not ask Discogs again for an
 * album read less than six hours ago.
 *
 * Everything the inventory's own model exports is exported here too, so who works with a read value has one place to ask.
 * Pure rules: no network, no cache, no screen.
 */
import {
    BASE_CURRENCY, NoValue, ReadFailure, ReadingKind, SIX_HOURS_MS, SourceState, ValueBasis, ValueOrigin as StoredOrigin,
    meanOfConditions, momentText, noValue, shortDayText, writtenValueOf
} from '../../models/inventoryValue.js'

export * from '../../models/inventoryValue.js'

/** Where a value comes from: the person, or a reading of Discogs. */
export const ValueOrigin = Object.freeze({ ...StoredOrigin, DISCOGS: 'discogs' })

const isNumber = (value) => typeof value === 'number' && Number.isFinite(value)
const isAmount = (value) => isNumber(value) && value > 0

/**
 * Is the reading young enough to be shown? Less than six hours old, and not from the future (a
 * clock that went back says nothing about its age).
 * @param {{ readAt?: string }|null} reading
 * @param {number} now - ms
 */
export function isFresh(reading, now) {
    const at = Date.parse(reading?.readAt ?? '')
    if (!Number.isFinite(at)) return false
    const age = now - at
    return age >= 0 && age < SIX_HOURS_MS
}

const readTime = (reading) => Date.parse(reading?.readAt ?? '')

/** Of two readings, the one read last (the first when they are equal); the one with a date when only one has; else null. */
export function newestReading(first, second) {
    const [a, b] = [readTime(first), readTime(second)]
    if (!Number.isFinite(a)) return Number.isFinite(b) ? second : null
    return Number.isFinite(b) && b > a ? second : first
}

/** What a reading says of the item. */
function fromReading(reading) {
    if (reading.kind === ReadingKind.NOT_FOUND) return noValue(NoValue.NO_CD_EDITION, { readAt: reading.readAt })
    if (reading.basis === ValueBasis.LOWEST_FOR_SALE) return fromLowestForSale(reading)
    const amount = reading.kind === ReadingKind.FOUND ? meanOfConditions(reading.conditions) : null
    if (amount === null) return noValue(NoValue.NO_SUGGESTION, { release: reading.release ?? null, readAt: reading.readAt })
    return {
        origin: ValueOrigin.DISCOGS,
        amount,
        currency: reading.currency || BASE_CURRENCY,
        conditions: reading.conditions,
        release: reading.release ?? null,
        readAt: reading.readAt
    }
}

/** A reading of the lowest price for sale: that price, or "none for sale" when nobody sells the edition. */
function fromLowestForSale(reading) {
    const lowest = reading.kind === ReadingKind.FOUND ? reading.lowest : null
    if (!lowest || !isAmount(lowest.value)) return noValue(NoValue.NONE_FOR_SALE, { release: reading.release ?? null, readAt: reading.readAt })
    return {
        origin: ValueOrigin.DISCOGS,
        basis: ValueBasis.LOWEST_FOR_SALE,
        amount: lowest.value,
        currency: lowest.currency || BASE_CURRENCY,
        forSale: reading.forSale ?? null,
        release: reading.release ?? null,
        readAt: reading.readAt
    }
}

/** With no value written and no reading: what the run, or the switch, says of the item. */
function fromProgress(progress, source) {
    if (progress?.state === 'reading') return noValue(NoValue.READING)
    if (progress?.state === 'failed') return noValue(NoValue.FAILED, { failure: progress.failure || ReadFailure.OTHER })
    if (source === SourceState.ON) return noValue(NoValue.WAITING)
    return noValue(source === SourceState.OFF ? NoValue.SOURCE_OFF : NoValue.NEVER_READ)
}

/**
 * The value of one item.
 * @param {Object} item - an inventory item
 * @param {Object} [known]
 * @param {Object|null} [known.reading] - what the browser keeps of the last read of this item
 * @param {number} [known.now] - ms
 * @param {'on'|'off'|null} [known.source] - the switch; null while it is not known
 * @param {{ state: 'reading'|'failed', failure?: string }|null} [known.progress] - what a read under way says
 * @returns {Object} { origin: 'yours', amount, currency, at } | { origin: 'discogs', amount, currency,
 *   conditions, release, readAt } | { origin: null, reason, failure?, release?, readAt? }
 */
export function valueOfItem(item, known = {}) {
    const written = writtenValueOf(item)
    if (written) return { origin: ValueOrigin.YOURS, ...written }
    // With the source off nothing of Discogs is shown, a kept reading included
    return known.source === SourceState.OFF ? fromProgress(null, known.source) : fromDiscogs(item, known)
}

/** The source is on, or not known yet: what is being read now, else the newest reading, else what the run says. */
function fromDiscogs(item, { reading, progress, source }) {
    if (progress && progress.state === 'reading') return noValue(NoValue.READING)
    const newest = newestReading(item?.discogsReading, reading)
    return newest ? fromReading(newest) : fromProgress(progress, source)
}

/** The newest reading of an item, kept in the item or in the browser. */
const readingOfItem = (item, browserReading) => newestReading(item?.discogsReading, browserReading)

/** Does a run have something to read for this item? No value written, and no reading younger than six hours (the guard). */
export function needsReading(item, reading, now) {
    return !writtenValueOf(item) && !isFresh(readingOfItem(item, reading), now)
}

/** Is the item waiting for a value? No value written, and never a reading: in the item or in the browser. */
export function neverRead(item, reading) {
    return !writtenValueOf(item) && !readingOfItem(item, reading)
}

/** Does the browser hold a reading the item does not keep yet, or a newer one? The next run saves it, with no new question to Discogs. */
export function needsKeeping(item, reading) {
    const newest = readingOfItem(item, reading)
    return Boolean(newest) && newest === reading && newest !== item?.discogsReading
}

/** How many of these values came from Discogs: while there is one on the screen, the screen says where the data comes from. */
export const itemsWithDiscogsValue = (values) => [...values.values()].filter(value => value.origin === ValueOrigin.DISCOGS).length

/** How many of these values are the lowest price for sale: while there is one, the screen says what they are. */
export const lowestValuesShown = (values) => [...values.values()].filter(value => value.basis === ValueBasis.LOWEST_FOR_SALE).length

/** The text the terms of Discogs ask for beside every Discogs value: the same in every language, so it is the one text a model keeps. */
export const DISCOGS_CREDIT = 'Data provided by Discogs.'

/** What kind of Discogs value this is: a lowest asking price is never called a mean (and the other way round). A ValueBasis. */
export const discogsKindOf = (value) => (value?.basis === ValueBasis.LOWEST_FOR_SALE ? ValueBasis.LOWEST_FOR_SALE : ValueBasis.SUGGESTION)

/** What the `title` of an origin line is made of: the kind of the value, and when it was read ("20 Nov 2026, 14:05", or '' with no valid date). */
export const discogsHintOf = (value) => ({ kind: discogsKindOf(value), moment: momentText(value?.readAt) })

/** "20 Nov": what the origin line of a card or of a phone row adds to a Discogs value (REQ-16), the same form in both; nothing when the reading has no valid date. */
export const readOnText = (value) => shortDayText(value?.readAt)
