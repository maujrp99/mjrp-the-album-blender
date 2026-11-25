/**
 * GatedInventoryValues - what the inventory asks about the values, with the Discogs part behind the gate of the features
 * (F93 TASK-02, REQ-03, REQ-09; NFR-03). The screen's controller (controllers/InventoryValues.js) talks to this object as it
 * always did; what changed is where the Discogs reader comes from:
 *
 *   sourceState()   asks the gate for the module of the feature (`loadReader`). On: the reader is kept and the answer is
 *                   'on'. Anything else (off in the CMS, off or unknown at the server, a visitor): 'off', and the file of
 *                   the reader was never asked for.
 *   the readings    go to the reader when there is one; with none, they answer what «off» means (nothing kept, nothing read)
 *   rates()         the rates of the day are not of Discogs (a value the person wrote is shown in the chosen currency too):
 *                   asked here, kept in the browser for the day
 *
 * Pure: every piece is given (services/inventory/inventoryValueWiring.js puts the real ones together).
 */
import { SourceState } from '../../models/inventoryValue.js'

export const RATES_KEY = 'exchangerates:v1'
const DAY_MS = 24 * 60 * 60 * 1000
const FOUND = 'found'
const dayOf = (ms) => new Date(ms).toISOString().slice(0, 10)

/** The rates of an answer of the server, or null (and a line in the console) when they did not come. */
function ratesOf(result) {
    const given = result.kind === FOUND && result.data ? result.data.rates : null
    if (given) return { rates: given, date: result.data.date || null }
    console.warn('[GatedInventoryValues] the exchange rates did not come:', result.code || result.kind)
    return null
}

export class GatedInventoryValues {
    /**
     * @param {Object} deps
     * @param {(options: { signal?: AbortSignal }) => Promise<{ reader: Object }|null>} deps.loadReader - the module of the feature, or null
     * @param {{ exchangeRates: Function }} deps.api - api/valueApi.js
     * @param {Object} deps.cache - the browser cache: { get, set }
     * @param {{ userId: string }} deps.inventory - the InventoryService
     * @param {Function} [deps.now] - () => ms
     */
    constructor({ loadReader, api, cache, inventory, now = () => Date.now() }) {
        this.loadReader = loadReader
        this.api = api
        this.cache = cache
        this.inventory = inventory
        this.now = now
        this.reader = null
    }

    /** The person whose inventory this is, as the InventoryService knows it now. */
    get userId() {
        return this.inventory.userId
    }

    /**
     * The switch of the Discogs values for who is on the app, asked now. On only with the module of the feature in hand.
     * @returns {Promise<'on'|'off'>}
     */
    async sourceState({ signal = null } = {}) {
        const module = await this.loadReader({ signal })
        this.reader = module?.reader ?? null
        return this.reader ? SourceState.ON : SourceState.OFF
    }

    /**
     * The rates of the day from USD, kept in the browser for the day.
     * @returns {Promise<{ rates: Object, date: string|null }|null>} null when they did not come
     */
    async rates({ signal = null } = {}) {
        const today = dayOf(this.now())
        const kept = await this.cache.get(RATES_KEY)
        if (kept && kept.day === today) return kept.data

        const data = ratesOf(await this.api.exchangeRates({ signal }))
        if (data) await this.cache.set(RATES_KEY, { day: today, data }, DAY_MS)
        return data
    }

    sellerSettingsMissing() {
        return Boolean(this.reader?.sellerSettingsMissing())
    }

    /** @returns {Promise<Map<string, Object>>} item id -> reading; empty with the feature off */
    async readingsOf(items) {
        return this.reader ? this.reader.readingsOf(items) : new Map()
    }

    /** @returns {Promise<Object>} the outcome of the reader, or `{ off: true }` with the feature off */
    async readItem(item, options) {
        return this.reader ? this.reader.readItem(item, options) : { off: true }
    }

    /** @returns {Promise<Object>} the count of the run; with the feature off, a run that stopped because it is off */
    async readMany(items, options) {
        return this.reader ? this.reader.readMany(items, options) : { total: items.length, done: 0, read: 0, noEdition: 0, noSuggestion: 0, failed: {}, stopped: 'off', aborted: false }
    }

    /** @returns {Promise<number>} how many readings were NOT kept: all of them with the feature off */
    async keepReadings(read) {
        return this.reader ? this.reader.keepReadings(read) : read.length
    }
}
