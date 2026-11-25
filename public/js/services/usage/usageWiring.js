/**
 * usageWiring - where the measurement of use is put together when the app starts (F77; like the
 * other *Wiring.js files, the one place that knows the real pieces). app.js calls
 * `startUsageMeasurement()` once, before the first screen.
 *
 * It decides the switch (usageSwitch.js), picks the adapter and hands it to the port (track.js):
 *   off    nothing: no adapter, no hook, the measurement library is never downloaded
 *   debug  the events go to window.__usageEvents (memoryAdapter.js) and nowhere else
 *   on     the PostHog adapter, loaded lazily: its file and the library are a chunk of their own,
 *          asked for only through the registry of the features (features/registry.js), only now
 * Since F93 (REQ-07) the owner can turn the measurement OFF in the CMS, and only off: a key that is false, read now or in
 * the copy kept in the browser, is `off` here, at once; with no reading the build decides, as before, so the first screen
 * of a new visitor is still measured.
 *
 * Two things are measured here because they have one place each in the whole app:
 *   - the screen: after the router shows a route, `screen_viewed` with the NAME of the screen
 *     (SCREEN_OF_ROUTE), never the address, which holds the ids of a series;
 *   - the buy links: one listener on the page for the links marked by models/buyLinks.js
 *     (`data-buy-store`, `data-buy-place`). It only reads: the navigation is never held.
 */
import { screen, startUsage, track, usageState } from './track.js'
import { UsageMode, readUsageFlag, usageMode } from './usageSwitch.js'
import { createMemoryAdapter } from './memoryAdapter.js'

/** The routes of app.js and the screen each one is. A route not here (a redirect) is no screen. */
const SCREEN_OF_ROUTE = Object.freeze({
    '/start': 'home',
    '/albums': 'albums',
    '/albums/:seriesId': 'series',
    '/playlists': 'playlists',
    '/playlists/edit': 'playlists_edit',
    '/saved-playlists': 'saved_playlists',
    '/playlist-series': 'saved_playlists',
    '/inventory': 'inventory',
    '/blend': 'blend',
    '/artists': 'coming_soon',
    '/genres': 'coming_soon',
    '/tracks': 'coming_soon'
})

/**
 * @param {string} route - the pattern the router matched ('/albums/:seriesId'), not the address
 * @returns {string|null}
 */
export const screenOfRoute = (route) => (Object.hasOwn(SCREEN_OF_ROUTE, route ?? '') ? SCREEN_OF_ROUTE[route] : null)

/**
 * The store and the place of a buy link that was clicked, or null when the click was elsewhere.
 * @param {EventTarget|null} target
 * @returns {{ store: string, place: string }|null}
 */
export function buyLinkClickOf(target) {
    const link = typeof target?.closest === 'function' ? target.closest('a[data-buy-store]') : null
    return link ? { store: link.dataset.buyStore, place: link.dataset.buyPlace } : null
}

let stopWatchingLinks = () => { }

function watchBuyLinks(doc) {
    stopWatchingLinks()
    const measure = (event) => {
        const click = buyLinkClickOf(event.target)
        if (click) track('buy_link_opened', click)
    }
    // Capture: measured before any handler of the page runs. Nothing is prevented or awaited.
    doc.addEventListener('click', measure, true)
    doc.addEventListener('auxclick', measure, true)
    stopWatchingLinks = () => {
        doc.removeEventListener('click', measure, true)
        doc.removeEventListener('auxclick', measure, true)
    }
}

function watchScreens(router) {
    router.afterNavigate((path, params, route) => {
        const name = screenOfRoute(route)
        if (name) screen(name)
    })
}

/** With no way to the adapter given, there is none: its module is reached only through the gate of the features. */
const noAdapter = async () => null

function adapterLoaderFor(mode, { env, win, loadPosthog }) {
    if (mode === UsageMode.DEBUG) return async () => createMemoryAdapter(win)
    return async () => {
        const module = await loadPosthog()
        if (!module) throw new Error('the measurement is turned off in the CMS')
        const { createPosthogAdapter } = module
        return createPosthogAdapter({ key: env.VITE_POSTHOG_KEY, host: env.VITE_POSTHOG_HOST })
    }
}

/** The mode the build and this browser ask for; the CMS can only turn the measurement off (debug sends nothing anywhere, and stays the developer's). */
function modeNow(env, storage, turnedOffInTheCms) {
    const mode = usageMode({ key: env.VITE_POSTHOG_KEY, buildSwitch: env.VITE_USAGE_MEASUREMENT, flag: readUsageFlag(storage) })
    return mode === UsageMode.ON && turnedOffInTheCms() ? UsageMode.OFF : mode
}

/**
 * Turn the measurement on or leave it off, as the build and this browser say.
 * @param {Object} [given] - what the app has; tests give their own
 * @param {() => Promise<Object|null>} [given.loadPosthog] - the adapter's module through the gate of the features
 *   (services/features/featureWiring.js, `usageFeature.load`): null when the measurement is not on
 * @param {() => boolean} [given.turnedOffInTheCms] - `usageFeature.turnedOff`
 * @returns {Promise<'off'|'on'|'debug'>} the mode, once the adapter is in use (or failed: then off)
 */
export async function startUsageMeasurement({
    env = import.meta.env, storage = globalThis.localStorage, win = globalThis.window, doc = globalThis.document,
    router, loadPosthog = noAdapter, turnedOffInTheCms = () => false
} = {}) {
    const mode = modeNow(env, storage, turnedOffInTheCms)
    if (mode === UsageMode.OFF) return mode

    watchScreens(router)
    watchBuyLinks(doc)
    await startUsage({ loadAdapter: adapterLoaderFor(mode, { env, win, loadPosthog }) })
    return usageState() === UsageMode.OFF ? UsageMode.OFF : mode
}
