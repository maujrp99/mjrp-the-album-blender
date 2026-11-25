/**
 * ownSources - the ranking sources the owner made that this visit to the site has read (F99, REQ-04; ADR-0025): for each, its version,
 * its ranking strategy (made by the door of the strategies from the definition the one validator took) and the enrichments whoever
 * generates must wait for. The catalog of the recipes fills it when a recipe on the screen uses an own source
 * (services/content/recipeCatalog.js); the generation and the album load only ask. Nothing here reads the database or knows the language.
 *
 * A source that is not here is NOT AVAILABLE: who asks is told so, and never handed another ranking in its place.
 */
import { ownSourceIdOf } from '@shared/content/recipeDefinition.js'

/** @type {Map<string, { id: string, version: number, strategy: { rank: Function }, waitsFor: string[] }>} */
let known = new Map()

/** The sources read in this visit, replacing the ones known before. */
export function setOwnSources(sources) {
    known = new Map((sources || []).map(source => [source.id, source]))
}

/** The own source a recipe's `source` points to (`own:<id>`), or null: it is a fixed source, or the own source is not available. */
export function ownSourceOf(source) {
    const id = ownSourceIdOf(source)
    return id === null ? null : known.get(id) ?? null
}

/** Whether a recipe's `source` points to an own source, available or not. */
export const isOwnSource = (source) => ownSourceIdOf(source) !== null

/** Thrown when a recipe is generated with an own source that is not available: no other order takes its place. */
export class OwnSourceUnavailable extends Error {
    constructor(source) {
        super(`The ranking source of this recipe (${source}) is not available: it was not published, or this site cannot read it`)
        this.name = 'OwnSourceUnavailable'
        this.source = source
    }
}

/** The strategy of an own source, or the refusal: never the balanced ranking in silence. */
export function ownStrategyOf(source) {
    const own = ownSourceOf(source)
    if (!own) throw new OwnSourceUnavailable(source)
    return own.strategy
}
