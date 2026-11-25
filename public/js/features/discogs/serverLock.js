/**
 * serverLock - the question to the app's own server about the Discogs values (F93, REQ-08): the server holds the
 * two locks (the variable of the service and its own read of the switch of the CMS) and answers, for who is on the app,
 * on, off or unknown (GET /api/value-sources). A visitor with the guest login is never asked for: the route refuses guests.
 *
 * A file of its own, named in the registry of the features as the lock of this feature: the gate asks for it only when the
 * CMS did not turn the feature off, so with the switch off it is never downloaded. The Painel asks for it too, through the
 * gate, for the second lock of its card.
 */
import { serverFetch } from '../../api/serverFetch.js'
import { mayUsePaidRoutes } from '../../api/paidRoutes.js'
import { createValueApi } from '../../api/valueApi.js'
import { FeatureState } from '../../services/features/featureGate.js'

const FOUND = 'found'
const STATES = Object.values(FeatureState)

/**
 * The Discogs switch as the server says it for who is on the app. A call with no answer is unknown, never off.
 * @param {{ valueSources: Function }} api - api/valueApi.js
 * @param {() => boolean} mayAsk
 */
export const discogsOnTheServer = (api, mayAsk) => async ({ signal = null } = {}) => {
    if (!mayAsk()) return FeatureState.OFF
    const result = await api.valueSources({ signal })
    const said = result.kind === FOUND ? result.data?.discogs : null
    if (result.kind !== FOUND) console.warn('[serverLock] the switch of the values could not be read:', result.code || result.kind)
    return STATES.includes(said) ? said : FeatureState.UNKNOWN
}

const api = createValueApi({ fetchServer: serverFetch, base: (typeof window !== 'undefined' && window.__api_base) || '/api' })

/** What the gate of the features asks (features/registry.js names this file as the lock of the feature). */
export const ask = discogsOnTheServer(api, mayUsePaidRoutes)

/**
 * The second lock for the Painel: what the server answers now to who is on it, asked apart from the gate (the Painel shows
 * the lock even with the switch off). `no_answer` when it did not answer.
 * @returns {Promise<'on'|'off'|'unknown'|'no_answer'>}
 */
export async function askForThePanel() {
    const result = await api.valueSources()
    const said = result.kind === FOUND ? result.data?.discogs : null
    return STATES.includes(said) ? said : 'no_answer'
}
