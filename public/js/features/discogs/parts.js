/**
 * What the feature «Discogs values» gives the inventory's controller (F93 TASK-02, NFR-03): the rules of a read value and of
 * a run of «Update values», and what the run says. The controller (controllers/InventoryValues.js) asks the module of the
 * feature for them (stores/featureModules.js); with the feature off there is no module, and the controller knows only the
 * value the person wrote.
 */
import { SourceState } from '../../models/inventoryValue.js'
import { t } from '../../i18n/t.js'
import { track } from '../../services/usage/track.js'
import { itemsWithDiscogsValue, lowestValuesShown, valueOfItem } from './readValue.js'
import { itemsNeverRead, itemsToRead, readingsToKeep, valuesRunOutcome } from './valueRun.js'
import { readFailedText, unkeptValueText, valuesOutcome, valuesProgressText } from './runTexts.js'

/** The value of an item with the readings counted, and what the screen says while read values are on it. */
export const value = Object.freeze({ valueOfItem, readValuesShown: itemsWithDiscogsValue, lowestValuesShown })

/** A run of «Update values»: which items it reads, what it keeps, how it ends and what it says. */
export const run = Object.freeze({
    itemsNeverRead, itemsToRead, readingsToKeep, valuesRunOutcome,
    texts: Object.freeze({ readFailedText, unkeptValueText, valuesOutcome, valuesProgressText })
})

/** F77: one album read from its window, as the measurement says it. */
const oneReadEvent = (outcome) => (outcome.reading
    ? { scope: 'one', count: 1, outcome: 'complete' }
    : { scope: 'one', count: 0, outcome: 'failed' })

const RUN_IDLE = Object.freeze({ busy: false, text: null, count: null })

/** How a run ended: the event, the switch seen off, and what the toast says. */
function endRun(values, count) {
    track('inventory_values_read', { scope: 'all', count: count.read, outcome: run.valuesRunOutcome(count) })
    if (values.leaving.aborted) return
    if (count.stopped === 'off') values.source = SourceState.OFF
    const outcome = run.texts.valuesOutcome(count)
    if (outcome.ok) values.toast.success(outcome.text)
    else values.toast.error(outcome.text)
    values.host.changed()
}

/**
 * The command of a round (UAT-344, NFR-03): what the buttons do. Each function takes the controller's `values`
 * (controllers/InventoryValues.js), which keeps the readings, the progress and what the screen shows of the run.
 */
export const command = Object.freeze({
    /**
     * "Update values" and "Read them now" (REQ-15): read AGAIN from Discogs, one album after the other, and replace the reading
     * kept in the item. "Update values" reads every item with no value written, except what was read less than six hours ago;
     * "Read them now" (`onlyNeverRead`) reads only the items that never had a reading. A reading only the browser holds is kept
     * in its item first. A second press while it runs does nothing.
     */
    async updateAll(values, { onlyNeverRead = false } = {}) {
        const rules = values._round()
        if (!rules) return
        const all = values.host.items()
        const toKeep = rules.readingsToKeep(all, values.readings)
        const items = onlyNeverRead ? rules.itemsNeverRead(all, values.readings) : rules.itemsToRead(all, values.readings, values.now())
        if (items.length === 0) {
            if (toKeep.length > 0) await values.service.keepReadings(toKeep)
            values.toast.info(t('inventory.toast.valuesFresh'))
            return
        }
        values._stop = new AbortController()
        const drop = () => values._stop?.abort()
        values.leaving.addEventListener('abort', drop, { once: true })
        values.progress.clear()
        values._showRun({ done: 0, total: items.length })
        let count
        try {
            if (toKeep.length > 0) await values.service.keepReadings(toKeep)
            count = await values.service.readMany(items, {
                signal: values._stop.signal,
                onProgress: (step) => values._showRun(step),
                onItem: (item, told) => values._showItem(item, told)
            })
        } finally {
            values.leaving.removeEventListener('abort', drop)
            values._stop = null
            values.run = RUN_IDLE
        }
        endRun(values, count)
    },

    /** "Stop": the run ends after the album it is reading. */
    stop(values) {
        values._stop?.abort()
    },

    /** "Read the value now", "Read again", "Look again": one album, asked for now, whatever the browser keeps. Says what failed. */
    async readOne(values, item) {
        const texts = values._round()?.texts
        if (!texts) return
        values._showItem(item, { state: 'reading' })
        const outcome = await values.service.readItem(item, { signal: values.leaving })
        track('inventory_values_read', oneReadEvent(outcome))
        const unkept = outcome.reading ? await values.service.keepReadings([{ item, reading: outcome.reading }]) : 0
        if (outcome.off) values.source = SourceState.OFF
        values._showItem(item, outcome.failure ? { state: 'failed', failure: outcome.failure } : { reading: outcome.reading })
        if (outcome.failure) values.toast.error(texts.readFailedText(outcome.failure))
        if (unkept > 0) values.toast.error(texts.unkeptValueText())
        if (outcome.off) values.toast.info(t('inventory.toast.valuesOff'))
        if (!values.leaving.aborted) values.host.changed()
    }
})
