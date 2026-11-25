/**
 * featureWiring - where the gate of the features with a switch is put together with its real pieces (F93; like the other
 * *Wiring.js files, the one place that knows which ones they are): the registry, the switches the site read from the CMS
 * (services/content/contentWiring.js) and, for the Discogs values, the question to the app's own server, which holds the
 * two locks (GET /api/value-sources; a visitor with the guest login is never asked for, the route refuses guests).
 */
import { FEATURES } from '../../features/registry.js'
import { serverFetch } from '../../api/serverFetch.js'
import { mayUsePaidRoutes } from '../../api/paidRoutes.js'
import { createValueApi } from '../../api/valueApi.js'
import { publishedSwitches, startPublishedContent } from '../content/contentWiring.js'
import { FeatureState, createFeatureGate } from './featureGate.js'

const FOUND = 'found'
const STATES = Object.values(FeatureState)

/**
 * The Discogs switch as the server says it for who is on the app: on, off or unknown (it could not read the key of the
 * CMS). A call with no answer is unknown too, never off.
 * @param {{ valueSources: Function }} api - api/valueApi.js
 * @param {() => boolean} mayAsk
 */
export const discogsOnTheServer = (api, mayAsk) => async ({ signal = null } = {}) => {
    if (!mayAsk()) return FeatureState.OFF
    const result = await api.valueSources({ signal })
    const said = result.kind === FOUND ? result.data?.discogs : null
    if (result.kind !== FOUND) console.warn('[featureWiring] the switch of the values could not be read:', result.code || result.kind)
    return STATES.includes(said) ? said : FeatureState.UNKNOWN
}

const api = createValueApi({ fetchServer: serverFetch, base: (typeof window !== 'undefined' && window.__api_base) || '/api' })

/**
 * The second lock of the Discogs values for the Painel (F93, REQ-08): what the server answers now to who is on it, asked
 * apart from the gate (the Painel shows the lock even with the switch off). `no_answer` when it did not answer.
 * @returns {Promise<'on'|'off'|'unknown'|'no_answer'>}
 */
export async function discogsLock() {
    const result = await api.valueSources()
    const said = result.kind === FOUND ? result.data?.discogs : null
    return STATES.includes(said) ? said : 'no_answer'
}

/** What the build of the site says of the measurement of use: known when its wiring asks for the adapter (usageWiring.js). */
let usageInTheBuild = false

export const featureGate = createFeatureGate({
    registry: FEATURES,
    switches: publishedSwitches,
    settled: () => startPublishedContent().done,
    askServer: { discogsValues: discogsOnTheServer(api, mayUsePaidRoutes) },
    buildSays: { usageMeasurement: () => usageInTheBuild }
})

/** The module of a feature when it is on, else null: its file is never asked for. */
export const loadFeature = (id, options) => featureGate.load(id, options)
/** What is known of a feature now: { state: 'on'|'off'|'unknown', reason }. Never waits. */
export const featureState = (id) => featureGate.state(id)
/** Is the feature on, as far as this page knows now? What a piece of a screen asks before it draws anything of it. */
export const isFeatureOn = (id) => featureGate.state(id).state === FeatureState.ON
/** Did the CMS turn it off (the copy kept in the browser counts)? Never waits. */
export const featureTurnedOff = (id) => featureGate.turnedOff(id)
export const onFeatureChange = (listener) => featureGate.onChange(listener)

/**
 * The measurement of use as its wiring is given it (services/usage/usageWiring.js; F93, REQ-07): whether the CMS turned
 * it off, and the adapter's module, which the wiring asks for only when the build has the measurement on.
 */
export const usageFeature = Object.freeze({
    turnedOff: () => featureGate.turnedOff('usageMeasurement'),
    load: () => { usageInTheBuild = true; return featureGate.load('usageMeasurement') }
})
