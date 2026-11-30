/**
 * recipeSources
 *
 * Which ranking a blend recipe uses and which enrichment sources that ranking reads (F56), so
 * whoever generates playlists waits for those sources and for no other. Pure.
 */

import { isOwnSource, ownSourceOf } from './ownSources.js'

const BALANCED = 'balanced'

/** The sources each ranking reads (names of ENRICHMENT_SOURCES, models/albumLoadState.js). */
const SOURCES_BY_RANKING = Object.freeze({
    spotify: ['popularity'],
    bea: ['acclaim'],
    user: ['userRanking'],
    [BALANCED]: ['acclaim', 'popularity']
})

/** A Top N recipe has its ranking in its name, whatever was chosen on screen. */
const LOCKED_BY_NAME = Object.freeze([['popular', 'spotify'], ['acclaimed', 'bea'], ['user', 'user']])

/** F92: a recipe made of blocks has its source locked by its definition (Spotify for both). */
const LOCKED_BY_ID = Object.freeze({ 'deep-cuts': 'spotify', 'least-played': 'spotify' })

/** F92: the ranking of each source of a recipe made of blocks (shared/content/recipeDefinition.js RECIPE_SOURCES). */
const RANKING_OF_SOURCE = Object.freeze({ spotify: 'spotify', bea: 'bea', combined: BALANCED, user: 'user' })

/** The rankings the Blend screen offers (models/recipeIngredients.js `configOf`). */
const CHOSEN_ON_SCREEN = Object.freeze(['spotify', 'bea', BALANCED])

/**
 * The ranking a recipe is generated with.
 * @param {{ algorithmId: string, rankingId?: string, definition?: { source?: string } }} config
 * @returns {string} 'spotify' | 'bea' | 'user' | 'balanced' | whatever was chosen
 */
export function resolveRankingId(config) {
    return chosenOnScreen(config) ?? rankingOfRecipe(config)
}

/** F102 (REQ-03): a recipe made of blocks that shows the source on the Blend screen is generated with the one chosen there; null for any other. */
const chosenOnScreen = (config) => (config.definition && config.adjustableSource === true && CHOSEN_ON_SCREEN.includes(config.rankingId) ? config.rankingId : null)

/** The ranking a recipe has of its own: its source, or the one its name locks, or - a recipe with neither - the one chosen. */
function rankingOfRecipe(config) {
    // F99: a source the owner made is its own ranking, named as the recipe names it (`own:<id>`); never one of the fixed ones
    if (isOwnSource(config.definition?.source)) return config.definition.source
    // a recipe made of blocks, of the code or the owner's, is generated with the ranking of its own source
    if (config.definition && RANKING_OF_SOURCE[config.definition.source ?? 'spotify']) return RANKING_OF_SOURCE[config.definition.source ?? 'spotify']
    if (LOCKED_BY_ID[config.algorithmId]) return LOCKED_BY_ID[config.algorithmId]
    const locked = LOCKED_BY_NAME.find(([word]) => String(config.algorithmId || '').includes(word))
    return locked ? locked[1] : (config.rankingId || BALANCED)
}

/**
 * The enrichment sources a recipe needs. A ranking that is not known is read as balanced, as the
 * generation does (ranking/index.js).
 * @param {{ algorithmId: string, rankingId?: string }} config
 * @returns {string[]}
 */
export function sourcesForRecipe(config) {
    // F99: an own source says itself which enrichments it reads; one that is not available waits for none (the generation refuses it)
    const ranking = resolveRankingId(config)
    if (isOwnSource(ranking)) return [...(ownSourceOf(ranking)?.waitsFor ?? [])]
    return [...(SOURCES_BY_RANKING[ranking] || SOURCES_BY_RANKING[BALANCED])]
}

/**
 * What each ranking does with an album for which a source it reads has nothing (F62): the order
 * the tracks of that album are taken in instead. The blend says it in the notice of the missing
 * source, so no recipe changes its ordering in silence. Each line is what the ranking strategy
 * does (ranking/*.js; test/algorithms/recipes.promise.test.js holds them together).
 */
const BY_POPULARITY = 'by Spotify popularity where there is one, otherwise in album order'
const FALLBACK_BY_RANKING = Object.freeze({
    spotify: { popularity: 'by acclaim where there is one, otherwise in album order' },
    bea: { acclaim: BY_POPULARITY },
    user: { userRanking: 'in album order' },
    [BALANCED]: { acclaim: BY_POPULARITY, popularity: 'by acclaim alone' }
})

/** The recipes under the one rule of REQ-12 (selectByBlocks.js): the «Top N» by popularity and by acclaim, and the recipes made of blocks. */
const UNDER_THE_ONE_RULE = Object.freeze(['top-n-popular', 'top-n-acclaimed', 'deep-cuts', 'least-played'])

/**
 * The fallback of a recipe for each source it reads.
 * @param {{ algorithmId: string, rankingId?: string }} config
 * @returns {Object<string, string>} source -> how the tracks are ordered without it
 */
export function fallbacksForRecipe(config) {
    // REQ-12 (F92): a ranking recipe under the one rule never puts a track with no data in its place: there is no other order to tell
    if (UNDER_THE_ONE_RULE.includes(config.algorithmId) || config.definition) return {}
    return { ...(FALLBACK_BY_RANKING[resolveRankingId(config)] || FALLBACK_BY_RANKING[BALANCED]) }
}
