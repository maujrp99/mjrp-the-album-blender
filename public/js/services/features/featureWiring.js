/**
 * featureWiring - where the gate of the features with a switch is put together with its real pieces (F93; like the other
 * *Wiring.js files, the one place that knows which ones they are): the registry and the switches the site read from the CMS
 * (services/content/contentWiring.js). The question a feature asks the server is a file the registry names (`lock`), which
 * the gate asks for only when the CMS did not turn the feature off: the first screen carries the gate and nothing of a feature.
 */
import { FEATURES } from '../../features/registry.js'
import { publishedSwitches, startPublishedContent } from '../content/contentWiring.js'
import { featureModules } from '../../stores/featureModules.js'
import { createFeatureGate } from './featureGate.js'

/** What the build of the site says of the measurement of use: known when its wiring asks for the adapter (usageWiring.js). */
let usageInTheBuild = false

export const featureGate = createFeatureGate({
    registry: FEATURES,
    switches: publishedSwitches,
    settled: () => startPublishedContent().done,
    buildSays: { usageMeasurement: () => usageInTheBuild }
})

/**
 * The module of a feature when it is on, else null: its file is never asked for. The screens are told either way
 * (stores/featureModules.js): on, they get the pieces of the feature; not on, its places draw nothing.
 */
export async function loadFeature(id, options) {
    const module = await featureGate.load(id, options)
    featureModules.set(id, module)
    return module
}

/**
 * The measurement of use as its wiring is given it (services/usage/usageWiring.js; F93, REQ-07): whether the CMS turned
 * it off, and the adapter's module, which the wiring asks for only when the build has the measurement on.
 */
export const usageFeature = Object.freeze({
    turnedOff: () => featureGate.turnedOff('usageMeasurement'),
    load: () => { usageInTheBuild = true; return featureGate.load('usageMeasurement') }
})

/**
 * The second lock of a feature for the Painel: what the server answers now to who is on it, asked apart from the gate (the
 * Painel shows the lock even with the switch off). `no_answer` when it did not answer, or when the file that asks did not come.
 * @returns {Promise<'on'|'off'|'unknown'|'no_answer'>}
 */
export async function serverLockOf(id) {
    const lock = await featureGate.lock(id)
    return lock ? lock.askForThePanel() : 'no_answer'
}
