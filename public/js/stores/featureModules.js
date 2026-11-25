/**
 * FeatureModules - the modules of the features with a switch that are in hand now (F93, REQ-03, REQ-09; NFR-03). Pure state
 * (ADR-0017): the gate of the features puts a module here when its feature is on and it came down, and takes it away when
 * the feature is not on (services/features/featureWiring.js). A screen that has a place for a feature reads its pieces here:
 * with the feature off there is no module, so the place draws nothing, not even a box, and no code of the feature exists in
 * the page.
 */
export class FeatureModules {
    constructor() {
        this.modules = new Map()
        this.listeners = new Set()
    }

    /** @param {string} id - a feature @param {Object|null} module - its module, or null when the feature is not on */
    set(id, module) {
        if ((this.modules.get(id) ?? null) === (module ?? null)) return
        if (module) this.modules.set(id, module)
        else this.modules.delete(id)
        this.notify()
    }

    /** The module of a feature that is on, or null. */
    get(id) {
        return this.modules.get(id) ?? null
    }

    subscribe(listener) {
        this.listeners.add(listener)
        return () => this.listeners.delete(listener)
    }

    notify() {
        this.listeners.forEach(listener => listener())
    }
}

export const featureModules = new FeatureModules()

/** What a feature that is on gives the screens (`pieces` of its module), or null: the place of the feature draws nothing. */
export const featurePieces = (id) => featureModules.get(id)?.pieces ?? null

/** The stores the features that are on add to «Where to buy», first in the list. */
export const featureBuyStores = () => [...featureModules.modules.values()].map(module => module.pieces?.buyStore).filter(Boolean)
