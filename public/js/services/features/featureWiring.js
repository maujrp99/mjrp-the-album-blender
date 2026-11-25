/**
 * featureWiring - where the gate of the features with a switch is put together with its real pieces (F93; like the other
 * *Wiring.js files, the one place that knows which ones they are): the registry and the switches the site read from the CMS
 * (services/content/contentWiring.js). The question a feature asks the server (the Discogs values: discogsServerLock.js)
 * is plugged in by its own file when that file comes down, so the first screen carries the gate and nothing of a feature.
 */
import { FEATURES } from '../../features/registry.js'
import { publishedSwitches, startPublishedContent } from '../content/contentWiring.js'
import { featureModules } from '../../stores/featureModules.js'
import { createFeatureGate } from './featureGate.js'

/** The question each feature asks the server, by feature; filled by `plugServerLock`. */
const askServer = {}
/** @param {string} id - a feature @param {(options: { signal?: AbortSignal }) => Promise<'on'|'off'|'unknown'>} ask */
export const plugServerLock = (id, ask) => { askServer[id] = ask }

/** What the build of the site says of the measurement of use: known when its wiring asks for the adapter (usageWiring.js). */
let usageInTheBuild = false

export const featureGate = createFeatureGate({
    registry: FEATURES,
    switches: publishedSwitches,
    settled: () => startPublishedContent().done,
    askServer,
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
