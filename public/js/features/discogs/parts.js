/**
 * What the feature «Discogs values» gives the inventory's controller (F93 TASK-02, NFR-03): the rules of a read value and of
 * a run of «Update values», and what the run says. The controller (controllers/InventoryValues.js) asks the module of the
 * feature for them (stores/featureModules.js); with the feature off there is no module, and the controller knows only the
 * value the person wrote.
 */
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
