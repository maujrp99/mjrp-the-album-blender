/**
 * The registry of the features that have a switch in the CMS (F93, REQ-09; NFR-03; ADR-0024). DATA ONLY: for each
 * feature, the switch that turns it on and off (a key of shared/content/switches.js, where its default and what it
 * does when unknown are declared) and the `import()` of its module. No logic, no import: who decides is
 * services/features/featureGate.js, the only caller of `load`, and it never calls it for a feature that is not on.
 *
 * A module named here is reached ONLY through this file (test/architecture/featuresBehindTheRegistry.test.js), so a
 * feature switched off costs the visitor no file. `load: null` is a switch with no module of its own. `lock` is the file
 * that asks the app's server about a feature the server holds a second lock of (its `ask`): the gate asks for it only when
 * the CMS did not turn the feature off.
 */
export const FEATURES = Object.freeze({
    /** The Discogs values of the inventory (F75): the reading of what an album is worth, and all it shows. */
    discogsValues: Object.freeze({ id: 'discogsValues', load: () => import('./discogs/index.js'), lock: () => import('./discogs/serverLock.js') }),
    /** The measurement of use (F77): the adapter of the measurement service and its library. */
    usageMeasurement: Object.freeze({ id: 'usageMeasurement', load: () => import('../services/usage/posthogAdapter.js'), lock: null }),
    /** Portuguese for everybody: no module of its own (the dictionary is loaded by i18n/t.js for who speaks it). */
    portugueseForAll: Object.freeze({ id: 'portugueseForAll', load: null, lock: null })
})
