/**
 * inventoryValue - what an album of the inventory is worth (F75, S-57), as pure rules.
 *
 * The value shown for an item is, in this order:
 *   1. what the person wrote (`item.value`, kept in the cloud, in USD): origin "yours". A reading
 *      never replaces it;
 *   2. the newest reading of Discogs, whatever its age: the one kept in the item (`discogsReading`,
 *      in the database, per person; decision of the MJRP of 2026-11-21, constitution VI.1) or the
 *      one the browser holds, whichever was read last. Origin "discogs"; it says when it was read;
 *   3. none, with the reason: never read, waiting, being read, no CD edition, no price suggested,
 *      the source is off, or the read failed (and why).
 *
 * Six hours is no longer the age a reading may be shown at. It is the guard of "Update values":
 * an album read less than six hours ago is not asked to Discogs again.
 *
 * Amounts are kept in USD. A reading comes in the currency of the Discogs account and is turned
 * into USD with the rates of the day; with no rate for it, it adds to no total. The screen shows
 * USD, EUR, GBP or BRL; with no rates it shows USD and says why.
 *
 * No network, no store, no screen here.
 */

import { InventoryStatus, statusOf } from './inventoryStatus.js'

export const SIX_HOURS_MS = 6 * 60 * 60 * 1000
export const BASE_CURRENCY = 'USD'
/** The currencies the person may see the values in, in the order of the screen. */
export const CURRENCIES = Object.freeze(['USD', 'EUR', 'GBP', 'BRL'])
const SYMBOLS = Object.freeze({ USD: '$', EUR: '€', GBP: '£', BRL: 'R$ ' })

/** Where a value comes from, as far as the inventory itself knows: the person wrote it. A feature that reads values adds its own origin. */
export const ValueOrigin = Object.freeze({ YOURS: 'yours' })

/** Why an item shows no value. */
export const NoValue = Object.freeze({
    NEVER_READ: 'never_read',
    WAITING: 'waiting',
    READING: 'reading',
    NO_CD_EDITION: 'no_cd_edition',
    NO_SUGGESTION: 'no_suggestion',
    NONE_FOR_SALE: 'none_for_sale',
    SOURCE_OFF: 'source_off',
    FAILED: 'failed'
})

/**
 * What a Discogs value is made of. Discogs gives the suggestion by condition only to an account
 * with seller settings filled in; to any other the app reads the lowest price the edition is for
 * sale at. It is a Discogs value all the same, and it is never called a suggestion or a mean.
 */
export const ValueBasis = Object.freeze({ SUGGESTION: 'suggestion', LOWEST_FOR_SALE: 'lowest_for_sale' })

/** What a reading kept in the browser says. */
export const ReadingKind = Object.freeze({ FOUND: 'found', NOT_FOUND: 'not_found', NO_VALUE: 'no_value' })

/** The switch of the Discogs values, as the server says it. */
export const SourceState = Object.freeze({ ON: 'on', OFF: 'off' })

/** Why a read failed, as the person is told (REQ-13). */
export const ReadFailure = Object.freeze({
    NO_ANSWER: 'no_answer',
    LIMIT: 'limit',
    TOKEN_REFUSED: 'token_refused',
    SIGN_IN: 'sign_in',
    OTHER: 'other'
})

const isNumber = (value) => typeof value === 'number' && Number.isFinite(value)
const isAmount = (value) => isNumber(value) && value > 0
const CONDITION_NAMES = Object.freeze(['mint', 'nearMint', 'veryGoodPlus'])

/** The mean of the three conditions, to the cent; null when one is missing. */
export function meanOfConditions(conditions) {
    const values = CONDITION_NAMES.map(name => conditions?.[name])
    if (!values.every(isAmount)) return null
    return Math.round((values.reduce((sum, value) => sum + value, 0) / values.length) * 100) / 100
}

/** The value the person wrote, when there is one. */
export function writtenValueOf(item) {
    const written = item?.value
    return written && isAmount(written.amount) ? { amount: written.amount, currency: written.currency || BASE_CURRENCY, at: written.at ?? null } : null
}

/** A value that is none, with the reason. */
export const noValue = (reason, extra = {}) => ({ origin: null, reason, ...extra })

/**
 * The value of one item as the inventory itself knows it: what the person wrote, or none. A value READ from a source is
 * the business of the feature that reads it (F93: features/discogs/readValue.js); with that feature off this is all there is.
 * @param {Object} item - an inventory item
 * @param {'on'|'off'|null} [source] - the switch of the reading feature; null while it is not known
 * @returns {Object} { origin: 'yours', amount, currency, at } | { origin: null, reason }
 */
export function storedValueOf(item, source = null) {
    const written = writtenValueOf(item)
    if (written) return { origin: ValueOrigin.YOURS, ...written }
    return noValue(source === SourceState.OFF ? NoValue.SOURCE_OFF : NoValue.NEVER_READ)
}

/** Is this a value a feature read (not written by the person, and not none)? */
export const isReadValue = (value) => Boolean(value?.origin) && value.origin !== ValueOrigin.YOURS

// ---- Currencies ------------------------------------------------------------------------------------

const rateOf = (rates, code) => (code === BASE_CURRENCY ? 1 : rates?.[code])

/**
 * An amount in another currency, through USD.
 * @param {number} amount
 * @param {string} from
 * @param {string} to
 * @param {Object|null} rates - { EUR, GBP, BRL }: how much of each one USD buys
 * @returns {number|null} null when a rate that is needed is not known
 */
export function convert(amount, from, to, rates) {
    if (!isNumber(amount)) return null
    if (from === to) return amount
    const [fromRate, toRate] = [rateOf(rates, from), rateOf(rates, to)]
    return isAmount(fromRate) && isAmount(toRate) ? (amount / fromRate) * toRate : null
}

export const toUsd = (amount, currency, rates) => convert(amount, currency || BASE_CURRENCY, BASE_CURRENCY, rates)

/** The currency the screen shows: the chosen one, or USD when it was not chosen or has no rate. */
export function shownCurrency(chosen, rates) {
    if (!CURRENCIES.includes(chosen) || chosen === BASE_CURRENCY) return BASE_CURRENCY
    return isAmount(rates?.[chosen]) ? chosen : BASE_CURRENCY
}

/**
 * An amount rounded to cents, half away from zero, on the amount as its shortest decimal text (the
 * text JavaScript gives a number is fixed by the language, the same on every engine): 1166.505 is
 * 1166.51, 1.005 is 1.01. It is what the site's browsers already show (the default rounding of
 * `toLocaleString`). Money is rounded here, BEFORE it is formatted, because engines round the half
 * differently when they format: the phone's engine wrote 1166.505 as .50, Node as .51 (F78, S1).
 */
export function roundToCents(amount) {
    const [digits, exponent = '0'] = String(Math.abs(amount)).split('e')
    const cents = Math.round(Number(`${digits}e${Number(exponent) + 2}`))
    return Math.sign(amount) * Number(`${cents}e-2`)
}

/** "$12.30", "R$ 1,234.50": rounded to cents first (`roundToCents`), then formatted. */
export function formatMoney(amount, currency = BASE_CURRENCY) {
    const digits = roundToCents(amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    return `${SYMBOLS[currency] ?? `${currency} `}${digits}`
}

/**
 * A value as the screen writes it, in the shown currency; in its own currency when it cannot be
 * converted (a reading in a currency with no rate today).
 * @param {{ amount: number, currency: string }} value
 * @param {{ currency: string, rates: Object|null }} view
 */
export function moneyOf(value, { currency, rates }) {
    const converted = convert(value.amount, value.currency, currency, rates)
    return converted === null ? formatMoney(value.amount, value.currency) : formatMoney(converted, currency)
}

/**
 * What the person typed as a value: a number above zero, with a dot or a comma for the cents.
 * @returns {number|null}
 */
export function parseAmount(text) {
    const cleaned = String(text ?? '').replace(/[^\d.,]/g, '').replace(/,(\d{1,2})$/, '.$1').replace(/,/g, '')
    const amount = Number.parseFloat(cleaned)
    return isAmount(amount) ? Math.round(amount * 100) / 100 : null
}

/**
 * The `value` an item is written with: what the person typed in the shown currency, kept in USD.
 * @returns {{ amount: number, currency: 'USD', at: string }|null} null when the text is no amount or cannot be converted
 */
export function writtenValueFrom(text, { currency, rates }, at) {
    const typed = parseAmount(text)
    const amount = typed === null ? null : toUsd(typed, currency, rates)
    return amount === null ? null : { amount: Math.round(amount * 100) / 100, currency: BASE_CURRENCY, at }
}

// ---- Totals ----------------------------------------------------------------------------------------

const emptyTotal = () => ({ sum: 0, valued: 0, total: 0 })

/**
 * The two totals of the header, in USD: what is Owned, and what is Not Owned or on the Wishlist.
 * An item counts as "has a value" only when its value adds to the sum.
 * @param {Array<Object>} items
 * @param {Function} valueFor - (item) => a value of valueOfItem
 * @param {Object|null} rates
 * @returns {{ owned: { sum, valued, total }, toBuy: { sum, valued, total } }}
 */
export function totalsOf(items, valueFor, rates) {
    const totals = { owned: emptyTotal(), toBuy: emptyTotal() }
    items.forEach(item => {
        const total = statusOf(item) === InventoryStatus.OWNED ? totals.owned : totals.toBuy
        total.total += 1
        const value = valueFor(item)
        const usd = value?.origin ? toUsd(value.amount, value.currency, rates) : null
        if (usd === null) return
        total.sum += usd
        total.valued += 1
    })
    return totals
}

/** The amount of a value in USD, for the order of the inventory; null when it has none. */
export const usdOf = (value, rates) => (value?.origin ? toUsd(value.amount, value.currency, rates) : null)

// ---- What is said ----------------------------------------------------------------------------------
// A rule gives a code and the numbers; the words are in the dictionary of the screen (i18n/inventoryTexts.js).

/** The failure a text is about: the one given, or "other" for one this module does not know. */
export const failureCodeOf = (failure) => (Object.values(ReadFailure).includes(failure) ? failure : ReadFailure.OTHER)

/** Why an item shows no value, for the short line of a card: a NoValue (FAILED says its failure beside, `failureCodeOf`). "Source off" and a reason not known read as "never read". */
export function noValueCodeOf(value) {
    const reason = value?.reason
    if (reason === NoValue.SOURCE_OFF || !Object.values(NoValue).includes(reason)) return NoValue.NEVER_READ
    return reason
}

/** What the label of the value of a card is about: the item is owned, or it is still to buy. */
export const ValueLabel = Object.freeze({ OWNED: 'owned', TO_BUY: 'to_buy' })
export const valueLabelCodeOf = (item) => (statusOf(item) === InventoryStatus.OWNED ? ValueLabel.OWNED : ValueLabel.TO_BUY)

/** "20 Nov 2026". */
export function dayText(iso) {
    const date = new Date(iso)
    return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

/** "20 Nov": the short date of a card, where there is no room for the year (the whole moment is in its `title`). */
export function shortDayText(iso) {
    const date = new Date(iso)
    // a no-break space between the day and the month: the date never splits over two lines
    return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }).replace(' ', '\u00a0')
}

/** "20 Nov 2026, 14:05": a reading says the hour too, so the person can tell a reading of today from an old one. */
export function momentText(iso) {
    const date = new Date(iso)
    if (Number.isNaN(date.getTime())) return ''
    return `${dayText(iso)}, ${date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`
}
