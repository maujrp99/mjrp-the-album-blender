/**
 * InventoryGenres - the part of the inventory controller that reads and keeps the genres of the albums
 * (F111, S-85). The rules of a genre are the model's (models/inventoryGenre.js); the server answers the
 * genres of one album (POST /api/album-genres: Discogs first, Apple Music when Discogs has none).
 *
 * A run starts ONLY when the person asks («Read genres», «Read them now»): opening the screen reads nothing.
 * The run reads one album at a time (the server's queue to Discogs is one request a second), keeps each
 * answer in its item as it comes (a «Stop» keeps what was read) and never touches a genre the person wrote.
 * The host is the InventoryController. Nothing here touches the page.
 */

import { genreReadFromAnswer, genresFromText, hasGenresWritten, needsGenreRead } from '../models/inventoryGenre.js'
import { t } from '../i18n/t.js'
import { track } from '../services/usage/track.js'

export const GENRES_IDLE = Object.freeze({ busy: false, text: null, count: null })

/** How a run ended, in the words of the usage events. */
const runOutcome = ({ read, failed, stopped }) => (stopped ? 'stopped' : failed === 0 ? 'complete' : read > 0 ? 'partial' : 'failed')

/** Which count an album of a run goes to. */
const COUNTED = Object.freeze({ found: 'read', not_found: 'notFound', failed: 'failed' })

const isAppleId = (value) => /^\d{1,20}$/.test(String(value ?? ''))

const isYear = (value) => value !== null && value !== undefined && value !== ''

/** Where the device keeps when the sync of every album began (F126): a sync stopped halfway goes on from there, even after a reload. */
const SYNC_SINCE_KEY = 'inventoryGenreSyncSince'

/** The device's storage, or a stand-in that keeps nothing when there is none (tests, private windows that refuse it). */
function deviceMemory() {
    try {
        const store = globalThis.localStorage
        if (store) return { get: () => store.getItem(SYNC_SINCE_KEY), set: (value) => store.setItem(SYNC_SINCE_KEY, value) }
    } catch { /* no storage: nothing is kept */ }
    return { get: () => null, set: () => {} }
}

const readAtOf = (item) => Date.parse(item?.genreRead?.readAt ?? '') || 0

/** The Apple Music id an item knows: the one its album keeps, or the album's own id when it is one. */
function appleIdOfItem(album) {
    const id = album.appleMusicId ?? album.id
    return isAppleId(id) ? String(id) : null
}

/** What the server is asked of an item: its names, its year, and the Apple Music id when the item knows it. */
export function genreAskOf(item) {
    const album = item.albumData || {}
    const year = item.year ?? album.year
    const appleMusicId = appleIdOfItem(album)
    return {
        artist: item.artist || album.artist,
        title: item.title || album.title,
        ...(isYear(year) && { year }),
        ...(appleMusicId && { appleMusicId })
    }
}

export class InventoryGenres {
    /**
     * @param {Object} deps
     * @param {Object} deps.api - api/valueApi.js: { albumGenres(album, { signal }) }
     * @param {Object} deps.inventory - the InventoryService: { setItemFields, updateAlbum }
     * @param {Object} deps.toast - { success, error, info }
     * @param {Object} deps.host - { items(): Array, drawRun(), drawItem(id) }
     * @param {AbortSignal} deps.leaving - aborted when the screen is left
     * @param {Function} [deps.now] - () => ms
     * @param {{ get(): string|null, set(value: string): void }} [deps.memory] - where the start of a sync of every album is kept (F126)
     */
    constructor({ api, inventory, toast, host, leaving, now = () => Date.now(), memory = deviceMemory() }) {
        this.api = api
        this.inventory = inventory
        this.toast = toast
        this.host = host
        this.leaving = leaving
        this.now = now
        this.memory = memory
        this.run = GENRES_IDLE
        this.reading = new Set() // the ids of the items being read now
        this._stop = null
    }

    /** How many items «Read genres» would read now. */
    waiting(items = this.host.items()) {
        return items.filter(needsGenreRead).length
    }

    _show(run) {
        this.run = run
        this.host.drawRun()
    }

    /**
     * The albums a sync of every album still has to read (F126): those not written by the person and not read since the sync began; when
     * none is left, a new sync begins now with all of them. The oldest reading first.
     */
    _toSync(all) {
        const free = all.filter(item => !hasGenresWritten(item))
        const since = Date.parse(this.memory.get() ?? '') || 0
        let left = since ? free.filter(item => readAtOf(item) < since) : []
        if (left.length === 0) {
            this.memory.set(new Date(this.now()).toISOString())
            left = free
        }
        return [...left].sort((a, b) => readAtOf(a) - readAtOf(b))
    }

    /**
     * «Sync genres» (F125; «Read genres» before it): every item that needs a reading, one at a time; when none needs one, every item whose
     * genres the person did not write, so the genres come again from the sources (an update), going on from where a stopped sync was
     * (F126). The answer of each is kept in it as it comes.
     * @returns {Promise<{ read: number, notFound: number, failed: number, total: number, stopped: boolean }|null>} null when a run is under way
     */
    async readAll() {
        if (this.run.busy) return null
        const all = this.host.items()
        const waiting = all.filter(needsGenreRead)
        const items = waiting.length > 0 ? waiting : this._toSync(all)
        const total = items.length
        if (total === 0) {
            this.toast.info(t('inventory.genres.toast.nothing'))
            return { read: 0, notFound: 0, failed: 0, total: 0, stopped: false }
        }
        const stop = new AbortController()
        this._stop = stop
        const leave = () => stop.abort()
        this.leaving.addEventListener?.('abort', leave, { once: true })
        let counts
        try {
            counts = await this._readEach(items, stop.signal)
        } finally {
            this.leaving.removeEventListener?.('abort', leave)
            this._stop = null
            this._show(GENRES_IDLE)
        }
        if (!this.leaving.aborted) this._tell(counts)
        track('inventory_genres_read', { scope: 'all', count: counts.read, outcome: runOutcome(counts) })
        return counts
    }

    /** The albums of a run, one at a time, until the end or a «Stop». */
    async _readEach(items, signal) {
        const total = items.length
        const counts = { read: 0, notFound: 0, failed: 0, total, stopped: false }
        for (const [index, item] of items.entries()) {
            this._show({ busy: true, text: t('inventory.genres.progress', { done: index, total }), count: { done: index, total } })
            const kept = signal.aborted ? 'dropped' : await this._readOne(item, signal)
            if (kept === 'dropped') { counts.stopped = true; break }
            counts[COUNTED[kept]] += 1
        }
        return counts
    }

    /** «Stop»: the album being read is let go; what was read is kept. */
    stop() {
        this._stop?.abort()
    }

    /** «Read again» in the window of one item. */
    async readOne(item) {
        if (this.run.busy) return null
        const kept = await this._readOne(item, this.leaving)
        if (kept !== 'dropped') track('inventory_genres_read', { scope: 'one', count: kept === 'found' ? 1 : 0, outcome: kept === 'failed' ? 'failed' : 'complete' })
        if (kept === 'found') this.toast.success(t('inventory.genres.toast.readOne'))
        else if (kept === 'not_found') this.toast.info(t('inventory.genres.toast.notFoundOne'))
        else if (kept !== 'dropped') this.toast.error(t('inventory.genres.toast.failedOne'))
        return kept
    }

    /** One item: asked, kept. 'found' | 'not_found' | 'failed' | 'dropped' */
    async _readOne(item, signal) {
        this.reading.add(item.id)
        this.host.drawItem(item.id)
        try {
            const result = await this.api.albumGenres(genreAskOf(item), { signal })
            if (result.kind === 'failed' && result.code === 'dropped') return 'dropped'
            const read = genreReadFromAnswer(result, new Date(this.now()).toISOString())
            if (!read) return 'failed'
            await this.inventory.setItemFields([{ id: item.id, data: { genreRead: read } }])
            return read.genres.length > 0 ? 'found' : 'not_found'
        } catch (error) {
            console.error('[InventoryGenres] The genres could not be kept:', error)
            return 'failed'
        } finally {
            this.reading.delete(item.id)
            this.host.drawItem(item.id)
        }
    }

    _tell({ read, notFound, failed, total, stopped }) {
        const text = t(stopped ? 'inventory.genres.toast.stopped' : 'inventory.genres.toast.done', { read, total, notFound, failed })
        if (failed > 0 && read === 0) this.toast.error(text)
        else this.toast.success(text)
    }

    /**
     * The person wrote the genres of an album, separated by commas: kept apart from the read ones,
     * which a reading may change and these never. Nothing written goes back to the read genres.
     * @returns {Promise<boolean>} whether it was saved
     */
    async write(item, text) {
        const genres = genresFromText(text)
        return this._save(item, genres.length > 0 ? genres : null, t('inventory.genres.toast.saved'))
    }

    /** «Use the genres read instead»: what the person wrote is taken away. */
    async forget(item) {
        return this._save(item, null, t('inventory.genres.toast.removed'))
    }

    async _save(item, genresWritten, done) {
        try {
            await this.inventory.updateAlbum(item.id, { genresWritten })
        } catch (error) {
            console.error('[InventoryGenres] The genres could not be saved:', error)
            this.toast.error(t('inventory.genres.toast.notSaved'))
            return false
        }
        this.toast.success(done)
        track('inventory_genres_written')
        return true
    }
}
