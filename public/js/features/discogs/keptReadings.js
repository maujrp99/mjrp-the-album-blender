/**
 * keptReadings - how a reading of Discogs is kept in an item of the inventory (F93 TASK-02, NFR-03; F75, REQ-14): the two
 * fields of the item the feature owns, `discogsReading` (what was read, and when) and `discogs` (which edition it was of:
 * catalogue data, no price), checked here before they are written. It was in the inventory's repository; the repository
 * keeps the generic write of several items in one go (`updateMany`) and this file says WHAT is written.
 *
 * The value the person wrote is never among these fields: a reading has its own door and is never mixed with it.
 */

/** Which Discogs edition the value of an album is read from: catalogue data, no price. */
function editionOf(edition) {
    if (!Number.isInteger(edition?.releaseId) || edition.releaseId <= 0) throw new Error('An edition needs the id of its Discogs release')
    return { releaseId: edition.releaseId, title: edition.title ?? null, url: edition.url ?? null }
}

const READING_KINDS = ['found', 'not_found', 'no_value']
const CONDITION_NAMES = ['mint', 'nearMint', 'veryGoodPlus']
const isAmountAbove0 = (value) => typeof value === 'number' && Number.isFinite(value) && value > 0
const orNull = (value) => value ?? null

function readingConditions(conditions) {
    if (!conditions) return null
    // a condition Discogs did not give stays null (the value rule then says "no price suggested")
    if (!CONDITION_NAMES.every(name => conditions[name] == null || isAmountAbove0(conditions[name]))) throw new Error('A reading keeps each condition as an amount above zero, or none')
    return Object.fromEntries(CONDITION_NAMES.map(name => [name, orNull(conditions[name])]))
}

function readingLowest(lowest) {
    if (!lowest) return null
    if (!isAmountAbove0(lowest.value)) throw new Error('The lowest price for sale is an amount above zero')
    return { value: lowest.value, currency: lowest.currency ?? 'USD' }
}

function readingRelease(release) {
    if (!release) return null
    if (!Number.isInteger(release.id) || release.id <= 0) throw new Error('The edition of a reading needs the id of its Discogs release')
    return { id: release.id, title: orNull(release.title), url: orNull(release.url) }
}

/** A reading as the item keeps it: only these fields, each checked. */
function keptReadingOf(reading) {
    if (!reading || !READING_KINDS.includes(reading.kind)) throw new Error('A reading is found, not_found or no_value')
    if (!Number.isFinite(Date.parse(reading.readAt))) throw new Error('A reading says when it was read')
    return {
        source: 'discogs',
        kind: reading.kind,
        basis: orNull(reading.basis),
        conditions: readingConditions(reading.conditions),
        lowest: readingLowest(reading.lowest),
        forSale: Number.isInteger(reading.forSale) ? reading.forSale : null,
        currency: orNull(reading.currency),
        release: readingRelease(reading.release),
        readAt: new Date(reading.readAt).toISOString()
    }
}

/**
 * What to write for these editions: only the `discogs` field of each item. No price goes with it.
 * @param {Array<{ id: string, discogs: { releaseId: number, title?: string, url?: string } }>} entries
 * @returns {Array<{ id: string, data: Object }>}
 * @throws when an entry lacks its id or its edition (nothing is written)
 */
export function editionWrites(entries) {
    return entries.map(({ id, discogs }) => {
        if (!id) throw new Error('Each edition needs the id of an item')
        return { id, data: { discogs: editionOf(discogs) } }
    })
}

/**
 * What to write for these readings: the `discogsReading` of each item is replaced by the new one (the newest reading wins),
 * and the `discogs` field too when the reading found an edition the item did not keep yet. A reading that does not pass the
 * check is left out, and said in the console: the others are still written.
 * @param {Array<{ id: string, reading: Object, discogs?: Object }>} entries
 * @returns {Array<{ id: string, data: Object, local: Object }>} `data` goes to the database, `local` is what the item in
 *   memory gets (the reading as it was read)
 */
export function readingWrites(entries) {
    return entries.flatMap(({ id, reading, discogs }) => {
        try {
            if (!id) throw new Error('Each reading needs the id of an item')
            const data = { discogsReading: keptReadingOf(reading), ...(discogs && { discogs: editionOf(discogs) }) }
            return [{ id, data, local: { discogsReading: reading, ...(discogs && { discogs }) } }]
        } catch (error) {
            console.warn(`[keptReadings] A reading of ${id ?? 'an item with no id'} was not kept: ${error.message}`)
            return []
        }
    })
}

const forTheDatabase = (writes) => writes.map(({ id, data }) => ({ id, data }))

/** Keeps editions through a repository of the inventory, in ONE write. @returns {(entries: Array) => Promise<string[]>} the ids written */
export const editionsKeptBy = (repository) => async (entries) => repository.updateMany(forTheDatabase(editionWrites(entries)))

/** Keeps readings through a repository of the inventory, in ONE write. @returns {(entries: Array) => Promise<string[]>} the ids written */
export const readingsKeptBy = (repository) => async (entries) => repository.updateMany(forTheDatabase(readingWrites(entries)))
