/**
 * recipeCatalog - the catalog of the recipes of the blend (F92, REQ-02, REQ-03, REQ-07; the plan's `recipeCatalog`): the recipes of the
 * code (the registry, algorithms/index.js) and the document the owner publishes in the Painel (`published/recipes`,
 * shared/content/recipes.js) in ONE model. The Blend screen and the panel to generate again draw it and never import the registry
 * (test/architecture/screensDrawTheRecipeCatalog.test.js); the generation makes every recipe through it, by the one engine.
 *
 * Without a document, or with one the validator refuses, the catalog is the code: the Blend screen is today's. With one, its order, which
 * are shown, the ONE recommended, the look, the ingredients and where they start, the texts, and the blocks of a recipe made of blocks.
 * A recipe of the code the document does not know (added to the code after the save) comes at the end, hidden: a new recipe is born hidden.
 *
 * An entry:
 *   { id, fromCode, origin: 'code'|'blocks', visible, isRecommended, badge?, look: { color, icon }, texts, shown, start, definition, skipRange,
 *     unavailable? }
 * `unavailable` (F99): the recipe uses a ranking source the owner made (`own:<id>`) that this visit could not use, and why - `source_missing`
 * (not published, or the sources were not read), `source_refused` (this site does not read it: a later version of the language, or out of
 * it), `sources_unread` (the read failed or was late). Such a recipe is shown and says so; it is never generated with another order.
 */
import { getAllAlgorithms, getAlgorithm, createAlgorithm } from './index.js'
import { BlockRecipeAlgorithm } from './BlockRecipeAlgorithm.js'
import { readRecipesDocument } from '@shared/content/recipes.js'
import { validateRecipeDefinition, ownSourceIdOf } from '@shared/content/recipeDefinition.js'
import { CODE_LOOKS } from '../models/recipeLooks.js'
import { ingredientsOf, shownOf, skipRangeOf } from '../models/recipeIngredients.js'
import { recipeTextOf } from '../models/recipeTexts.js'

export { recipeTextOf }

const GRAY = Object.freeze({ color: 'gray', icon: 'music' })
const checkedDefinition = (definition) => {
    const result = definition ? validateRecipeDefinition(definition) : null
    return result?.ok ? result.definition : null
}

/** A recipe of the code made of blocks (its blocks may change in the Painel); the «Top N» have a fixed definition, not blocks to change. */
const madeOfBlocks = (id) => getAlgorithm(id)?.prototype instanceof BlockRecipeAlgorithm

/** The recipes of the code, as the validator of the document takes them: which are made of blocks. */
export const codeRecipesShape = () => Object.fromEntries(getAllAlgorithms().map(({ id }) => [id, { blocks: madeOfBlocks(id) }]))

/**
 * F104 (REQ-02): the blocks a recipe of the code is written in - a recipe made of blocks, or a «Top N» by its fixed definition (F92 REQ-05:
 * its source, from the top, skip 0, take N) -, or null for one that does not fit in blocks (the balanced playlists). What a copy starts from.
 */
export const codeBlocksOf = (id) => checkedDefinition(getAlgorithm(id)?.definition)

/**
 * F106 (REQ-03): the base of a recipe - the ranking source it reads and its priority, the top or the bottom of it - by its blocks, or by
 * the fixed definition of a «Top N» of the code. `byDuration`: the recipe does not fit in blocks (the balanced playlists): it reads the
 * combined ranking from the top and takes what fits in the duration of each playlist.
 * @param {{ id: string, definition?: { source: string, direction: string }|null }} recipe
 * @returns {{ source: string, direction: string, byDuration: boolean }}
 */
export function baseOf(recipe) {
    const blocks = recipe?.definition ?? codeBlocksOf(recipe?.id)
    return { source: blocks?.source ?? 'combined', direction: blocks?.direction ?? 'top', byDuration: !blocks }
}

/** The most played on Spotify, from the top: what the words of the slider of «Deep cuts» say. Any other order is said in plain words. */
const skipsTheMostPlayed = (blocks) => blocks?.source === 'spotify' && blocks?.direction === 'top'

/** The range of the skip of a recipe (models/recipeIngredients.js), and whether its words are the plain ones (F102). A «Top N» has no blocks to change, but its fixed definition says its source. */
function skipRangeOfRecipe(id, definition, shown) {
    const range = skipRangeOf(definition, shown)
    return skipsTheMostPlayed(definition ?? getAlgorithm(id)?.definition) ? range : { ...range, plain: true }
}

function codeEntry({ id, badge, isRecommended }) {
    const definition = madeOfBlocks(id) ? { ...getAlgorithm(id).definition } : null
    const shown = ingredientsOf(id)
    return {
        id, badge, fromCode: true, origin: definition ? 'blocks' : 'code', visible: true, isRecommended: Boolean(isRecommended),
        look: { ...(CODE_LOOKS[id] || GRAY) }, texts: {}, shown, start: {}, definition,
        skipRange: shown.skip ? skipRangeOfRecipe(id, definition, shown) : null
    }
}

/** The catalog of the code: today's Blend screen. `reason` says why the document was not used. */
export function codeCatalog(reason = 'not_found') {
    const recipes = getAllAlgorithms().map(codeEntry)
    const recommended = recipes.find(recipe => recipe.isRecommended)?.id ?? recipes[0]?.id ?? null
    return { source: 'code', reason, recommended, recipes: recipes.map(recipe => ({ ...recipe, isRecommended: recipe.id === recommended })) }
}

/** Why a recipe that points to an own source cannot be used in this visit, or null (it can, or it uses a fixed source). */
export function unavailableOf(definition, sources) {
    const id = ownSourceIdOf(definition?.source)
    if (id === null || sources === false) return null
    if (!sources || sources.state === 'failed') return 'sources_unread'
    if (sources.sources.some(source => source.id === id)) return null
    return sources.rejected.some(entry => entry.id === id) ? 'source_refused' : 'source_missing'
}

/** Whether a published document (as stored, not yet checked) has a recipe that points to an own source. */
export const usesOwnSource = (data) => Object.values(data?.recipes ?? {}).some(recipe => ownSourceIdOf(recipe?.definition?.source) !== null)

/** A recipe of the document over what the code says of it (or over nothing, a recipe the owner made). */
function publishedEntry(id, published, code, sources) {
    const definition = checkedDefinition(published.definition) ?? code?.definition ?? null
    const shown = shownOf(published.shown, Boolean(definition))
    return {
        id, badge: code?.badge, fromCode: Boolean(code), origin: definition ? 'blocks' : 'code', visible: published.visible, isRecommended: false,
        look: { ...published.look }, texts: published.texts, shown, start: { ...published.start }, definition,
        skipRange: shown.skip ? skipRangeOfRecipe(id, definition, shown) : null,
        ...(unavailableOf(definition, sources) ? { unavailable: unavailableOf(definition, sources) } : {})
    }
}

/**
 * The catalog from what was read of `published/recipes`.
 * @param {Object|null|undefined} data - the document, null when there is none, undefined when the read did not end
 * @param {string} [why] - why there is no document to read: `not_found` (default), `timeout`, `failed`
 * @param {{ whole?: boolean, sources?: Object }} [options] - `whole`: one refused recipe refuses the document (the Painel, which saves what
 *   it reads). The site reads each recipe by itself: one it refuses is left out alone and named in `rejected` (ADR-0025). `sources`: the
 *   owner's ranking sources as this visit read them (services/content/ownSources.js); a recipe that points to one that is not there is
 *   `unavailable`. The Painel passes none and marks none: there a recipe is edited, not generated
 */
export function catalogOf(data, why = 'not_found', options = {}) {
    if (data === null || data === undefined) return codeCatalog(why)
    const document = readRecipesDocument(data, { code: codeRecipesShape(), whole: options.whole === true })
    if (!document.ok) return codeCatalog('bad_document')
    const code = new Map(codeCatalog().recipes.map(recipe => [recipe.id, recipe]))
    // the Painel (`whole`) edits a recipe and generates none: it marks none unavailable
    const sources = options.whole === true ? false : (options.sources ?? null)
    const recipes = document.order.map(id => publishedEntry(id, document.recipes[id], code.get(id), sources))
    // a recipe of the code the document does not know is born hidden, at the end
    for (const [id, entry] of code) if (!document.recipes[id]) recipes.push({ ...entry, visible: false, isRecommended: false })
    return {
        source: 'published', reason: 'read', rev: document.rev, recommended: document.recommended, rejected: document.rejected,
        recipes: recipes.map(recipe => ({ ...recipe, isRecommended: recipe.id === document.recommended }))
    }
}

/** The recipes the Blend screen offers: the visible ones, in the owner's order. */
export const visibleRecipes = (catalog) => catalog.recipes.filter(recipe => recipe.visible)

/** F102 (REQ-03): what of the screen stands over the blocks of a recipe, by what it shows. */
const standsOverTheBlocks = (shown) => ({ ...(shown.trackCount ? { adjustableTake: true } : {}), ...(shown.rankingType ? { adjustableSource: true } : {}) })

/**
 * What a generation is handed besides the ingredients, so that it runs TODAY's definition of the recipe (REQ-07): its blocks, whether its
 * skip may move and, for a recipe the owner made, its name. Nothing for a fixed recipe of the code.
 * F102 (REQ-03): a recipe made of blocks that shows the Top # or the source says so (`adjustableTake`, `adjustableSource`): only then does
 * what the person chose on the screen stand over the block; a recipe that does not show them runs as its blocks say.
 */
export function runOf(recipe, locale) {
    if (!recipe?.definition) return {}
    const run = { definition: checkedDefinition(recipe.definition), adjustableSkip: Boolean(recipe.shown?.skip && recipe.skipRange), ...standsOverTheBlocks(recipe.shown ?? {}) }
    if (!recipe.fromCode) run.recipeName = recipeTextOf(recipe, 'name', locale) || recipe.id
    return run
}

/** F102: whether the Top # and the source chosen on the screen stand over the blocks (a recipe that shows them). */
const adjustableOf = (config) => ({ adjustableTake: config.adjustableTake === true, adjustableSource: config.adjustableSource === true })

/**
 * The algorithm of a generation, always by the one engine: a recipe of the code is its class (a recipe made of blocks with today's
 * blocks); a recipe the owner made is the recipe made of blocks itself. null for a recipe nobody knows.
 * @param {{ algorithmId: string, definition?: Object, adjustableSkip?: boolean, recipeName?: string }} config
 */
export function createRecipeAlgorithm(config) {
    const definition = checkedDefinition(config.definition)
    if (getAlgorithm(config.algorithmId)) {
        const blocks = madeOfBlocks(config.algorithmId) && definition ? { definition, ...(typeof config.adjustableSkip === 'boolean' ? { adjustableSkip: config.adjustableSkip } : {}), ...adjustableOf(config) } : {}
        return createAlgorithm(config.algorithmId, blocks)
    }
    if (!definition) return null
    return new BlockRecipeAlgorithm({ definition, adjustableSkip: Boolean(config.adjustableSkip), ...adjustableOf(config), title: config.recipeName })
}
