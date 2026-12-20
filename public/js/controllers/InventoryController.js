/**
 * InventoryController.js
 * 
 * Manages the business logic and state for the Inventory View.
 * Follows V3 Architecture: Decoupled Logic (Controller) <-> UI (View/Renderer).
 * 
 * Responsibilities:
 * - Fetching data from InventoryStore / AlbumLoader
 * - Filtering and Sorting Logic
 * - Handling User Actions (Update Price, Status, Delete)
 * - Computing Stats
 * - What the albums are worth (F75): held by controllers/InventoryValues.js, which this file hosts
 * 
 * @module controllers/InventoryController
 */

import { t, tPlural } from '../i18n/t.js'
import { inventoryStore } from '../stores/inventory.js'
import { inventoryService, readSeriesOfThePerson } from '../services/inventory/inventoryWiring.js'
import { inventoryValues } from '../services/inventory/inventoryValueWiring.js'
import { InventoryValues } from './InventoryValues.js'
import { InventoryGenres } from './InventoryGenres.js'
import { publishedGenres } from '../services/content/publishedGenres.js'
import { ALL_GENRES, genreChoices, genresOfItem, subgenreChoices } from '../models/inventoryGenre.js'
import { optimizedAlbumLoader } from '../services/OptimizedAlbumLoader.js'
import toast from '../stores/toasts.js'
import { filterInventory, statusCountsFor } from '../models/inventoryFilter.js'
import { ALL_STATUSES, InventoryStatus, ownedValueOf, statusOf } from '../models/inventoryStatus.js'
import { filterUseOf } from '../models/filterUse.js'
import { track } from '../services/usage/track.js'
import { sortInventory, sortingFor } from '../models/inventorySort.js'
import { CONFIRM_FROM } from '../models/inventoryRatings.js'
import {
    confirmationText, nothingToAddText, outcomeText, progressText, ratingsOutcome, ratingsProgressText, ratingsQuestion, statusChangeMessage
} from '../i18n/inventoryTexts.js'
import { VIEW_STORAGE_KEY, isViewMode } from '../models/inventoryViewMode.js'
import '../i18n/genreTexts.js'

/** A status as the measurement of use writes it (F77): 'not-owned' -> 'not_owned'. */
const usageStatus = (status) => String(status).replace('-', '_')

/** F77: a filter, a search or an order chosen on this screen. */
function measureFilter(screen, type, value, before) {
    const use = filterUseOf(screen, type, value, before)
    if (use) track('filter_used', use)
}

/** The button "Add the albums of my series" at rest. */
const SERIES_ADD_IDLE = Object.freeze({ busy: false, text: null })

/** The button "Update ratings" at rest. */
const RATINGS_IDLE = Object.freeze({ busy: false, text: null })

/** What the person is asked before the albums of the series are written. */
const seriesAddQuestion = (plan) => ({
    title: t('inventory.dialog.add.title'),
    message: confirmationText(plan),
    confirmText: tPlural('inventory.dialog.add.confirm', plan.toAdd.length, { count: plan.toAdd.length })
})

export class InventoryController {
    constructor(view) {
        this.view = view

        // Internal State
        this.state = {
            albums: [],
            filteredAlbums: [],
            stats: {
                totalValue: 0,
                totalCount: 0,
                vinylCount: 0,
                cdCount: 0
            },
            filters: {
                search: '',
                format: 'all', // all, vinyl, cd
                ownership: 'all', // all, owned, not-owned, wishlist (models/inventoryStatus.js)
                genre: ALL_GENRES, // all, none, or a genre's name (models/inventoryGenre.js, F111)
                subgenre: ALL_GENRES // all, or the key of one subgenre (the phone's view «Subgenres», 2026-12-20)
            },
            // The genres (F111): the run of «Read genres», how many albums wait for one, the choices of the filter
            genres: { run: { busy: false, text: null, count: null }, waiting: 0, choices: [] },
            // "Add the albums of my series": busy while it reads and writes, with what it is doing
            seriesAdd: SERIES_ADD_IDLE,
            // "Update ratings": busy while it reads the albums and saves the averages
            ratings: RATINGS_IDLE,
            sorting: sortingFor('artist'),
            viewMode: 'grid', // grid, list
            // The person chose a view (kept in the browser): the phone draws the list until then (models/inventoryViewMode.js)
            viewChosen: false,
            // What the screen draws of the values (F75): the value of each item, the totals, the
            // currency, the switch, the run of "Update values". Made by `this.values.view(...)`.
            value: null,
            isLoading: false
        }

        // Aborted when the screen closes: the ask for the ratings and the run of the values are dropped
        this._leaving = new AbortController()

        // What the albums are worth (F75): this controller hosts it and draws what it says
        this.values = new InventoryValues({
            service: inventoryValues,
            inventory: inventoryService,
            toast,
            leaving: this._leaving.signal,
            host: {
                items: () => this.state.albums,
                changed: () => this._valuesChanged(),
                drawRun: () => this._drawValues(),
                drawItem: (id) => this._drawValues(id)
            }
        })
        this.valuesOpened = Promise.resolve()
        this.state.value = this.values.view([], [])

        // The genres of the albums (F111): read only when the person asks, one album at a time
        this.genres = new InventoryGenres({
            // the call to the server is loaded the first time the person reads genres, not with the screen
            api: { albumGenres: async (album, options) => (await import('../services/inventory/inventoryGenreWiring.js')).genreApi.albumGenres(album, options) },
            inventory: inventoryService,
            toast,
            leaving: this._leaving.signal,
            host: {
                items: () => this.state.albums,
                drawRun: () => this._drawGenres(),
                drawItem: (id) => this._drawGenres(id)
            }
        })
    }

    /** The album of an item as the album load has it now, for the window of the item. */
    albumOfItem(item, signal) {
        return inventoryService.albumOfItem(item, { signal })
    }

    /** The screen closes: what the ask for the ratings still waits for is dropped. */
    dispose() {
        this._leaving.abort()
    }

    /**
     * Initialize controller: load data and listeners
     */
    async initialize() {
        this.loadSettings()
        // Fire and forget loader (covers will appear via hydration or re-render if we triggered correctly)
        // Ideally we should re-render when covers load. 
        optimizedAlbumLoader.load().catch(console.warn)
        await this.loadData()
        // The switch of the Discogs values and the rates of the day are asked once, here; the screen
        // is already drawn and is drawn again when they come. Nothing is read from Discogs at open.
        this.valuesOpened = this.values.open().catch(error => console.warn('[InventoryController] The values could not be opened:', error))
        // The map of genres the owner published in the Painel (F120): read once a visit; when it is taken, the albums are grouped again
        this.genreMapOpened = publishedGenres.open().then((taken) => { if (taken) this._valuesChanged() }, () => {})
    }

    /**
     * Load persistent view settings from localStorage
     */
    loadSettings() {
        const savedView = localStorage.getItem(VIEW_STORAGE_KEY)
        if (isViewMode(savedView)) {
            this.state.viewMode = savedView
            this.state.viewChosen = true
        }

        // The currency of the values is kept where the inventory always kept it ('inventoryCurrency')
        this.values.loadSettings(localStorage)
    }

    /**
     * Fetch fresh data from store/loader
     */
    async loadData() {
        this.state.isLoading = true
        this.view.render(this.state) // Optimistic load state

        try {
            // Ensure store is populated
            if (inventoryStore.getAlbums().length === 0) {
                // Trigger a sync if needed, though usually App initializes it.
                // For now, assume store has data or we wait for subscription.
            }

            this.updateStateFromStore()
        } catch (error) {
            console.error('[InventoryController] Load error:', error)
            toast.error(t('inventory.toast.loadFailed'))
        } finally {
            this.state.isLoading = false
            this.refresh()
        }
    }

    /**
     * Update internal state from Store and re-calculate
     */
    updateStateFromStore() {
        const allAlbums = inventoryStore.getAlbums()
        this.state.albums = allAlbums
        this.applyFiltersAndSort()
        this.calculateStats()
        // items that arrived after the screen opened, or the inventory of another person: what the
        // browser keeps of their values, and the switch again when the person is another one
        this.values.inventoryChanged().catch(error => console.warn('[InventoryController] The values could not follow the inventory:', error))
    }

    /**
     * Apply current filters and sorting to generate filteredAlbums
     */
    applyFiltersAndSort() {
        // 0. The values (F75): of every item, and the totals of what the search, the format and the
        // genre let through (like the three counts: choosing a status does not empty the other total)
        this.state.value = this.values.view(this.state.albums, filterInventory(this.state.albums, this._countedFilters()))
        this.state.genres = this._genresView()

        // 1-3. Search, format and status (models/inventoryFilter.js)
        const result = filterInventory(this.state.albums, this.state.filters)

        // 4. Sorting (models/inventorySort.js); the order by value reads the value in USD
        sortInventory(result, this.state.sorting, { valueOf: this.state.value.usdOf })

        this.state.filteredAlbums = result
    }

    /** The values changed (the switch, the rates, a reading, the currency): compute and draw again. */
    _valuesChanged() {
        this.applyFiltersAndSort()
        this.calculateStats()
        this.refresh()
    }

    /**
     * A run of "Update values" moved: the button, the notice, the totals and, when one album
     * changed, its card are drawn in place. The screen is not drawn whole for each album.
     * @param {string} [itemId]
     */
    _drawValues(itemId = null) {
        this.state.value = this.values.view(this.state.albums, filterInventory(this.state.albums, this._countedFilters()))
        this.view.showValues?.(this.state, itemId)
    }

    /** The filters the totals and the counts are made of: every one but the status. */
    _countedFilters() {
        const { search, format, genre, subgenre } = this.state.filters
        return { search, format, genre, subgenre }
    }

    /** What the screen draws of the genres (F111). */
    _genresView() {
        return { run: this.genres.run, waiting: this.genres.waiting(this.state.albums), choices: genreChoices(this.state.albums), subgenres: subgenreChoices(this.state.albums) }
    }

    /**
     * A run of «Read genres» moved, or one album got its genres: the store already has them; the list,
     * the filter and the sections follow. Drawn as the values are (the item in place when the view can).
     * @param {string} [itemId]
     */
    _drawGenres(itemId = null) {
        this.state.albums = inventoryStore.getAlbums()
        this.applyFiltersAndSort()
        this.calculateStats()
        if (this.view.showGenres) this.view.showGenres(this.state, itemId)
        else this.refresh()
    }

    /**
     * Calculate aggregate stats from FILTERED result
     */
    calculateStats() {
        const albums = this.state.filteredAlbums

        // The three counts are of the items that pass the search and the format: choosing a
        // status does not turn the other two into zero (models/inventoryFilter.js)
        const counts = statusCountsFor(this.state.albums, this.state.filters)

        this.state.stats.totalCount = albums.length
        this.state.stats.ownedCount = counts[InventoryStatus.OWNED]
        this.state.stats.notOwnedCount = counts[InventoryStatus.NOT_OWNED]
        this.state.stats.wishlistCount = counts[InventoryStatus.WISHLIST]

        // Counts by Format
        this.state.stats.vinylCount = albums.filter(a => (a.format?.toLowerCase() || '').includes('vinyl')).length
        this.state.stats.cdCount = albums.filter(a => (a.format?.toLowerCase() || '').includes('cd')).length
    }

    /**
     * Trigger view update
     */
    refresh() {
        this.view.render(this.state)
    }

    // =========================================
    // User Action Handlers
    // =========================================

    handleFilterChange(type, value) {
        if (type in this.state.filters) {
            measureFilter('inventory', type, value, this.state.filters[type])
            this.state.filters[type] = value
            this.applyFiltersAndSort()
            this.calculateStats()
            this.refresh()
        }
    }

    handleSortChange(field) {
        if (this.state.sorting.field === field) {
            // Toggle direction
            this.state.sorting.direction = this.state.sorting.direction === 'asc' ? 'desc' : 'asc'
        } else {
            this.state.sorting.field = field
            this.state.sorting.direction = 'asc' // Default for new field
        }
        this.applyFiltersAndSort()
        this.refresh()
    }

    /**
     * The order the person chose (models/inventorySort.js SORT_OPTIONS): the controller only passes
     * the choice, the model says how items compare.
     * @param {string} value - the field of one of the choices
     */
    handleSortChoice(value) {
        measureFilter('inventory', 'sort', value, this.state.sorting?.field)
        this.state.sorting = sortingFor(value)
        this.applyFiltersAndSort()
        this.refresh()
    }

    handleViewModeChange(mode) {
        this.state.viewMode = mode
        this.state.viewChosen = true
        localStorage.setItem(VIEW_STORAGE_KEY, mode)
        this.refresh()
    }

    /** The currency the values are shown in: USD, EUR, GBP or BRL (F75, REQ-08). */
    handleCurrencyChoice(code) {
        this.values.chooseCurrency(code, localStorage)
    }

    /**
     * A count of the header was pressed (F75, REQ-02): show only the items of that status; pressed
     * again, show all.
     * @param {string} status - one of InventoryStatus
     */
    handleStatusCount(status) {
        const chosen = this.state.filters.ownership === status ? ALL_STATUSES : status
        this.handleFilterChange('ownership', chosen)
    }

    /** «Read genres» and «Read them now» (F111, REQ-03). */
    handleReadGenres() {
        return this.genres.readAll()
    }

    /** «Stop» of a run of «Read genres»: what was read is kept. */
    handleStopGenres() {
        this.genres.stop()
    }

    /** What the window of an item shows of its genres. */
    genresViewOf(itemId) {
        const item = this.state.albums.find(album => album.id === itemId)
        return { ...genresOfItem(item), written: item?.genresWritten ?? null, reading: this.genres.reading.has(itemId), busy: this.genres.run.busy }
    }

    /** «Read again» in the window of one item. */
    async handleReadGenresOne(itemId) {
        const item = this.state.albums.find(album => album.id === itemId)
        if (item) await this.genres.readOne(item)
    }

    /** The person wrote the genres of an item, separated by commas. */
    async handleWriteGenres(itemId, text) {
        const item = this.state.albums.find(album => album.id === itemId)
        return item ? this.genres.write(item, text) : false
    }

    /** «Use the genres read instead». */
    async handleForgetGenres(itemId) {
        const item = this.state.albums.find(album => album.id === itemId)
        return item ? this.genres.forget(item) : false
    }

    /** "Update values" and "Read them now" (F75, REQ-09). */
    handleUpdateValues(options) {
        return this.values.command()?.updateAll(this.values, options)
    }

    /** "Stop". */
    handleStopValues() {
        this.values.command()?.stop(this.values)
    }

    _item(itemId) {
        return this.state.albums.find(item => item.id === itemId) || null
    }

    /** What the album window shows of the value of an item, as of now. */
    valueViewOf(itemId) {
        const item = this._item(itemId)
        const known = this.state.value
        return { value: item ? this.values.valueOf(item) : known.values.get(itemId), money: known.money, source: known.source, busy: known.run.busy }
    }

    /** The person wrote the value of an album in its window (F75, REQ-03). */
    async handleWriteValue(itemId, text) {
        const item = this._item(itemId)
        return item ? this.values.write(item, text) : false
    }

    /** "Use the Discogs value instead": what the person wrote is taken away. */
    async handleForgetValue(itemId) {
        const item = this._item(itemId)
        return item ? this.values.forget(item) : false
    }

    /** "Read the value now", "Read again", "Look again". */
    async handleReadValue(itemId) {
        const item = this._item(itemId)
        if (item) await this.values.command()?.readOne(this.values, item)
    }

    /**
     * Change the status of an item (Owned, Not Owned, Wishlist). The service throws when the
     * write fails; the screen then goes back to what the store holds.
     * @param {string} albumId - the inventory item
     * @param {string} status - one of InventoryStatus
     */
    async handleStatusChange(albumId, status) {
        const from = statusOf(this._item(albumId))
        try {
            await inventoryService.updateAlbum(albumId, { owned: ownedValueOf(status) })
            toast.success(statusChangeMessage(status))
            track('inventory_status_changed', { from: usageStatus(from), to: usageStatus(status) })
        } catch (error) {
            console.error('[InventoryController] Failed to update status:', error)
            toast.error(t('inventory.toast.statusFailed'))
        }
        this.updateStateFromStore()
        this.refresh()
    }

    /**
     * "Add the albums of my series" (F71): every album of the person's series that is not in the
     * inventory goes in as Not Owned. The person sees what will happen and confirms before
     * anything is written; with nothing to add, a notice says so and nothing is written.
     * @param {Object} options
     * @param {Function} options.confirm - (dialog options) => Promise<boolean>, the app's confirmation
     */
    async handleAddSeriesAlbums({ confirm }) {
        if (this._isBusy()) return
        try {
            const plan = await this._planSeriesAlbums()
            if (!plan) return
            if (!await confirm(seriesAddQuestion(plan))) return
            await this._writeSeriesAlbums(plan.toAdd)
        } finally {
            this._showSeriesAdd(SERIES_ADD_IDLE)
        }
    }

    /** @returns {Promise<Object|null>} the plan when there is something to add; null when not (the person was told why) */
    async _planSeriesAlbums() {
        this._showSeriesAdd({ busy: true, text: t('inventory.progress.series') })
        let plan
        try {
            plan = await inventoryService.planSeriesAlbums(await readSeriesOfThePerson())
        } catch (error) {
            console.error('[InventoryController] Could not read the series or the inventory:', error)
            toast.error(t('inventory.toast.seriesReadFailed'))
            return null
        }
        if (plan.skipped.length > 0) console.info('[InventoryController] Entries of the series that are not added:', plan.skipped)
        if (plan.toAdd.length > 0) return plan
        toast.info(nothingToAddText(plan))
        return null
    }

    async _writeSeriesAlbums(albums) {
        const total = albums.length
        this._showSeriesAdd({ busy: true, text: progressText({ added: 0, total }) })
        const result = await inventoryService.addAlbumsAsNotOwned(albums, {
            onProgress: (step) => this._showSeriesAdd({ busy: true, text: progressText(step) })
        })
        const outcome = outcomeText(result)
        if (outcome.ok) toast.success(outcome.text)
        else toast.error(outcome.text)
    }

    /** The state of the button, kept for the next full draw and shown at once without one. */
    _showSeriesAdd(seriesAdd) {
        this.state.seriesAdd = seriesAdd
        this.view.showSeriesAdd?.(seriesAdd)
    }

    /** One of the two actions of the toolbar is running: the other waits. */
    _isBusy() {
        return this.state.seriesAdd.busy || this.state.ratings.busy
    }

    /**
     * "Update ratings" (F71, S-56): read the Avg Rating and the Avg Pop of every album of the
     * inventory and keep them in the items. With more than CONFIRM_FROM albums the person is
     * asked first (it takes minutes). Leaving the screen drops the ask (`dispose`).
     * @param {Object} options
     * @param {Function} options.confirm - (dialog options) => Promise<boolean>, the app's confirmation
     */
    async handleUpdateRatings({ confirm }) {
        if (this._isBusy()) return
        const total = this.state.albums.length
        if (total === 0) {
            toast.info(t('inventory.toast.noRatings'))
            return
        }
        // The button is busy from the question on: a second press while it is open does nothing
        this._showRatings({ busy: true, text: t('inventory.progress.ratings') })
        try {
            if (total > CONFIRM_FROM && !await confirm(ratingsQuestion(total))) return
            if (this._leaving.signal.aborted) return
            await this._updateRatings()
        } finally {
            this._showRatings(RATINGS_IDLE)
        }
    }

    async _updateRatings() {
        let result
        try {
            result = await inventoryService.updateAverages({
                signal: this._leaving.signal,
                onProgress: (step) => this._showRatings({ busy: true, text: ratingsProgressText(step) })
            })
        } catch (error) {
            console.error('[InventoryController] Could not update the ratings:', error)
            toast.error(t('inventory.toast.ratingsFailed'))
            return
        }
        if (result.aborted) return
        const outcome = ratingsOutcome(result)
        if (outcome.ok) toast.success(outcome.text)
        else toast.error(outcome.text)
    }

    _showRatings(ratings) {
        this.state.ratings = ratings
        this.view.showRatings?.(ratings)
    }

    /**
     * Change the price of an item. The service keeps the item's currency when none is given, shows
     * the new price at once and puts the old one back when the write fails (it throws then).
     * @param {string} albumId - the inventory item
     * @param {number} newPrice
     * @param {string} [currency] - only when the person chose another one
     */
    async handleUpdatePrice(albumId, newPrice, currency) {
        try {
            await inventoryService.updatePrice(albumId, newPrice, currency)
            toast.success(t('inventory.toast.priceUpdated'))
        } catch (error) {
            console.error('[InventoryController] Failed to update price:', error)
            toast.error(t('inventory.toast.priceFailed'))
        }
        // Either way the store says what is true now: the new price, or the old one put back
        this.updateStateFromStore()
        this.refresh()
    }

    async handleUpdateAlbum(albumId, updates) {
        const success = await inventoryService.updateAlbum(albumId, updates)
        if (success) {
            toast.success(t('inventory.toast.albumUpdated'))
            this.updateStateFromStore()
            this.refresh()
        } else {
            toast.error(t('inventory.toast.albumFailed'))
        }
    }

    async handleDelete(albumId) {
        // The service removes from the cloud and from the store's list; it throws when the cloud refuses (UAT-01)
        try {
            await inventoryService.removeAlbum(albumId)
        } catch (error) {
            console.error('[InventoryController] Failed to remove album:', error)
            toast.error(t('inventory.toast.deleteFailed'))
            return
        }
        toast.success(t('inventory.toast.removed'))
        this.updateStateFromStore()
        this.refresh()
    }
}
