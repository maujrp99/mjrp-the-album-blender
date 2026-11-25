/**
 * InventoryValueService - reads what the albums of the inventory are worth (F75, S-57). Since F93 it is part of the module
 * of the feature «Discogs values» (features/discogs/index.js puts it together): reached only through the registry of the
 * features, and only when the feature is on. Whether it is on is the gate's business (services/features/featureGate.js);
 * the rates of the day are not of Discogs and live with the inventory (services/inventory/GatedInventoryValues.js).
 *
 * It asks the app's own server (api/valueApi.js), never Discogs: the token of the account lives
 * on the server. What it is given (`api`, `cache`, `inventory`) is a port; this file imports no
 * Firestore, no cache and no screen.
 *
 * Where a Discogs reading lives (decision of the MJRP, 2026-11-21; constitution VI.1; REQ-14): in
 * the item of the person, in the database (`discogsReading`, with the moment it was read), so it
 * shows at once on any device of the person. The browser cache keeps it six hours too
 * (READING_TTL_MS), and only as a guard: "Update values" does not ask Discogs a second time for an
 * album read less than six hours ago. The server keeps nothing.
 *
 * "Update values" (`readMany`) asks one album after the other. A failure of one album does not
 * stop the run; "wait" is waited (a few times, a few minutes at most); a failure every album
 * would repeat stops it. The caller's signal drops the run where it is.
 */

import { SIX_HOURS_MS, isFresh } from '../../models/inventoryValue.js'
import {
    WAITS_PER_ALBUM, askOfItem, countAfter, editionOf, editionToKeep, emptyCount, readOutcomeOf
} from '../../models/inventoryValueRun.js'

/**
 * v2 (2026-11-20): the readings of the first run in production were wrong («No CD edition found»
 * for editions whose price page Discogs refused); under a new key they are never read back.
 */
export const READING_PREFIX = 'inventoryvalue:v2:'
export const READING_TTL_MS = SIX_HOURS_MS
/** The readings found during a run are written to the items in parts of this size. */
export const READING_WRITE_SIZE = 25

const DROPPED = 'dropped'
const isAborted = (signal) => Boolean(signal && signal.aborted)

/** Wait `ms`, or less when the signal is aborted. @returns {Promise<boolean>} false when it was dropped */
const realSleep = (ms, signal) => new Promise(resolve => {
    if (signal?.aborted) return resolve(false)
    const done = () => { clearTimeout(timer); resolve(false) }
    const timer = setTimeout(() => { signal?.removeEventListener('abort', done); resolve(true) }, ms)
    signal?.addEventListener('abort', done, { once: true })
})

const nothing = () => { }

/** The count of a run, with the readings that could not be kept added (only when there are some). */
const withUnkept = (count, unkept) => (unkept > 0 ? { ...count, unkept: (count.unkept || 0) + unkept } : count)

export class InventoryValueService {
    /**
     * @param {Object} deps
     * @param {Object} deps.api - api/valueApi.js: { albumValue }
     * @param {Object} deps.cache - the browser cache: { get, set, invalidate }
     * @param {{ userId: string, setReadings: Function }} deps.inventory - the InventoryService
     * @param {Function} [deps.now] - () => ms
     * @param {Function} [deps.sleep] - (ms, signal) => Promise<boolean>
     */
    constructor({ api, cache, inventory, now = () => Date.now(), sleep = realSleep }) {
        this.api = api
        this.cache = cache
        this.inventory = inventory
        this.now = now
        this.sleep = sleep
        // Until when the suggestions are known to be refused for the seller settings (ms). In the
        // memory of this page only: a reload, a new run or six hours make them be tried again.
        this._lowestOnlyUntil = 0
    }

    /** Discogs refused the price suggestions to the account (no seller settings), as far as this page knows. */
    sellerSettingsMissing() {
        return this.now() < this._lowestOnlyUntil
    }

    /** The person whose inventory this is, as the InventoryService knows it now. */
    get userId() {
        return this.inventory.userId
    }

    _key(item) {
        return `${READING_PREFIX}${this.userId}:${item.id}`
    }

    /**
     * The readings the browser still keeps for these items, the fresh ones only.
     * @param {Array<Object>} items
     * @returns {Promise<Map<string, Object>>} item id -> reading
     */
    async readingsOf(items) {
        const now = this.now()
        const kept = await Promise.all(items.map(async item => [item.id, await this.cache.get(this._key(item))]))
        return new Map(kept.filter(([, reading]) => reading && isFresh(reading, now)))
    }

    /**
     * Read the value of one album now, and hold the reading in the browser for six hours (the
     * guard). Keeping it in the item is `keepReadings`, a step after.
     * @param {Object} item - an inventory item
     * @param {{ signal?: AbortSignal }} [options]
     * @returns {Promise<Object>} { reading } | { off: true } | { dropped: true } | { failure, waitMs, stops }
     */
    async readItem(item, { signal = null } = {}) {
        const result = await this.api.albumValue(askOfItem(item, { lowestOnly: this.sellerSettingsMissing() }), { signal })
        if (result.code === DROPPED) return { dropped: true }
        const outcome = readOutcomeOf(result, new Date(this.now()).toISOString())
        if (outcome.sellerSettingsMissing) this._lowestOnlyUntil = this.now() + READING_TTL_MS
        if (!outcome.reading) return outcome
        const reading = { ...outcome.reading, release: editionOf(item, outcome.reading.release) }
        await this.cache.set(this._key(item), reading, READING_TTL_MS)
        return { reading }
    }

    /**
     * Keep these readings in the items of the person, in the database, each with the edition it was
     * of (REQ-14). A write that fails loses nothing the person sees: the reading is still in the
     * browser, and the next read keeps it. It is never silent: it says how many were not kept.
     * @param {Array<{ item: Object, reading: Object }>} read
     * @returns {Promise<number>} how many readings were NOT kept (refused as invalid, or the write failed)
     */
    async keepReadings(read) {
        const entries = read.map(({ item, reading }) => {
            const discogs = editionToKeep(item, reading)
            return { id: item.id, reading, ...(discogs && { discogs }) }
        })
        if (entries.length === 0) return 0
        try {
            const kept = await this.inventory.setReadings(entries)
            return entries.length - (Array.isArray(kept) ? kept.length : entries.length)
        } catch (error) {
            console.error('[InventoryValueService] The readings could not be kept in the items; they are held in the browser for now:', error)
            return entries.length
        }
    }

    /** One album, asked again after each "wait" the server allows. */
    async _readWithWaits(item, signal) {
        for (let waits = 0; ; waits++) {
            const outcome = await this.readItem(item, { signal })
            const mayWait = typeof outcome.waitMs === 'number' && !outcome.stops && waits < WAITS_PER_ALBUM
            if (!mayWait) return outcome
            if (!await this.sleep(outcome.waitMs, signal)) return { dropped: true }
        }
    }

    /**
     * "Update values": read these items, one after the other.
     * @param {Array<Object>} items - the items to read, in order
     * @param {Object} [options]
     * @param {AbortSignal} [options.signal] - aborted when the person stops the run or leaves the screen
     * @param {Function} [options.onProgress] - (count) after each album
     * @param {Function} [options.onItem] - (item, { state: 'reading' } | { reading } | { state: 'failed', failure } | null)
     * @returns {Promise<Object>} the count of models/inventoryValueRun.js, with `stopped` and `aborted`
     */
    async readMany(items, options = {}) {
        const told = { signal: null, onProgress: nothing, onItem: nothing, ...options }
        const run = { count: emptyCount(items.length), read: [], halted: false }
        // each run tries the suggestion once, on its first album: when the seller settings get
        // filled in, the three conditions come back; when they are still refused, the rest of the
        // run asks for the lowest price only
        this._lowestOnlyUntil = 0
        told.onProgress(run.count)

        for (const item of items) {
            if (run.halted || isAborted(told.signal)) break
            await this._readNext(item, run, told)
        }

        run.count = withUnkept(run.count, await this.keepReadings(run.read))
        return { ...run.count, aborted: run.count.aborted || isAborted(told.signal) }
    }

    /** One album of a run: read it, count it, tell the caller; `run.halted` when the run ends here. */
    async _readNext(item, run, { signal, onProgress, onItem }) {
        onItem(item, { state: 'reading' })
        const outcome = await this._readWithWaits(item, signal)
        const halt = this._haltOf(outcome)
        if (halt) {
            onItem(item, null)
            run.count = { ...run.count, ...halt }
            run.halted = true
            return
        }
        run.count = countAfter(run.count, outcome)
        if (outcome.reading) run.read.push({ item, reading: outcome.reading })
        onItem(item, outcome.reading ? { reading: outcome.reading } : { state: 'failed', failure: outcome.failure })
        onProgress(run.count)
        if (outcome.stops) {
            run.count = { ...run.count, stopped: outcome.failure }
            run.halted = true
        }
        if (run.read.length >= READING_WRITE_SIZE) run.count = withUnkept(run.count, await this.keepReadings(run.read.splice(0)))
    }

    /** An answer that ends the run without counting the album: the run was dropped, or the source was turned off. */
    _haltOf(outcome) {
        if (outcome.dropped) return { aborted: true }
        return outcome.off ? { stopped: 'off' } : null
    }
}
