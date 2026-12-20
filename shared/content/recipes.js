/**
 * recipes - the recipes of the blend as the CMS publishes them, and the one validator of that document (F92, REQ-01, REQ-02, REQ-03,
 * REQ-06, REQ-07; ADR-0024).
 *
 * The Painel checks the document with this module before saving and the site checks it again on reading: the same rule in the two
 * places. Pure: no Firebase, no `fetch`, no global (test/architecture/coreStaysPortable.test.js).
 *
 * The published document (`published/recipes`, at most 64 KB):
 *   { _schemaVersion, rev, order: [id], recommended: id, recipes: { id: recipe } }
 *   order        every recipe, hidden ones too, in the order of the Blend screen
 *   recommended  the ONE recipe the screen marks «★ RECOMENDADA»; it is always visible
 *   recipe       { visible, look: { color, icon }, texts: { pt?: { name?, description?, badge? }, en?: … }, shown: [ingredient],
 *                  start: { ingredient: value }, definition?: the blocks (shared/content/recipeDefinition.js) }
 * A text left out is the dictionary's (a recipe of the code); a recipe that is not in the code brings its blocks and a name in at
 * least one language. A recipe is never deleted, only hidden, and its id is never used again (REQ-07).
 * `shown` is any of the ingredients (F102: nothing is locked for the owner), but the ones of `LOCKED_INGREDIENTS`.
 * A problem of the FRAME (the fields of the document, the ids, the order, the size) refuses the document WHOLE: the site keeps the recipes
 * of the code (REQ-06). A problem of ONE RECIPE refuses that recipe ALONE, named in `rejected`, and the others go on (ADR-0025; F99): a
 * recipe written for a newer site (a block or a value this reader does not know, as a source it cannot name) never takes the owner's other
 * recipes down with it. When the recipe refused was the recommended one, the first shown recipe left takes the mark. Who SAVES asks for the
 * whole check (`{ whole: true }`): the Painel never writes a document with a recipe it refuses.
 * The earlier value of a save is NOT in the public document: the repository keeps it in the Painel's work area, which only the
 * administrator reads.
 */
import { LEGACY_GROUPINGS, RECIPE_GROUPINGS, validateRecipeDefinition } from './recipeDefinition.js'

export const RECIPES_SCHEMA_VERSION = 1

/** The closed lists of the look (docs/specs/design-system.md, «Receitas da mistura»). */
export const RECIPE_COLORS = Object.freeze(['red', 'rose', 'fire', 'orange', 'amber', 'yellow', 'lime', 'green', 'teal', 'sky', 'blue', 'violet', 'purple', 'gray']) // in the order of the hues, warm to cool, gray last (MJRP, 2026-11-30: «falta uma ordenação de tons»)
export const RECIPE_ICONS = Object.freeze(['sparkles', 'trending-up', 'award', 'user', 'compass', 'trending-down', 'disc', 'music', 'headphones', 'flame', 'scissors'])
/** The ingredients the Blend screen may show, and the language of the texts. */
export const RECIPE_INGREDIENTS = Object.freeze(['trackCount', 'skip', 'groupingStrategy', 'outputMode', 'duration', 'rankingType'])
export const RECIPE_LANGUAGES = Object.freeze(['pt', 'en'])
const TEXT_FIELDS = Object.freeze(['name', 'description', 'badge'])

export const RECIPES_LIMITS = Object.freeze({ recipes: 40, bytes: 64 * 1024, name: 80, description: 300, badge: 24 })

const isInt = (value, min, max) => Number.isInteger(value) && value >= min && value <= max
/** Where each ingredient may start: the options the Blend screen offers. */
export const STARTS = Object.freeze({
    trackCount: (value) => isInt(value, 1, 10),
    skip: (value) => isInt(value, 0, 10),
    groupingStrategy: (value) => [...RECIPE_GROUPINGS, ...Object.keys(LEGACY_GROUPINGS), 'shuffle'].includes(value),
    outputMode: (value) => ['single', 'multiple', 'auto'].includes(value),
    duration: (value) => isInt(value, 30, 180) && value % 5 === 0,
    rankingType: (value) => ['spotify', 'bea', 'combined'].includes(value)
})

const ID = /^[a-z][a-z0-9-]{1,39}$/
// control characters and the ones that turn the direction of a text
// eslint-disable-next-line no-control-regex -- matching control characters is the point of this rule
const BAD_CHARACTERS = /[\u0000-\u001F\u007F-\u009F\u200E\u200F\u202A-\u202E\u2066-\u2069]/

const isPlainMap = (value) => {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) return false
    const prototype = Object.getPrototypeOf(value)
    return prototype === Object.prototype || prototype === null
}
const refused = (reason, id) => ({ ok: false, reason, ...(id ? { id } : {}) })
const bytesOf = (value) => new TextEncoder().encode(JSON.stringify(value)).length
const filled = (text) => typeof text === 'string' && text.trim() !== ''

function textsProblem(texts) {
    if (!isPlainMap(texts) || !Object.keys(texts).every(language => RECIPE_LANGUAGES.includes(language))) return true
    return Object.values(texts).some(fields => !isPlainMap(fields) || Object.entries(fields).some(([field, text]) =>
        !TEXT_FIELDS.includes(field) || typeof text !== 'string' || Array.from(text).length > RECIPES_LIMITS[field] || BAD_CHARACTERS.test(text)))
}

const lookProblem = (look) => !isPlainMap(look) || !RECIPE_COLORS.includes(look.color) || !RECIPE_ICONS.includes(look.icon) || Object.keys(look).length !== 2

/** A recipe of the code that is fixed carries no blocks; any other (of blocks, or one the owner made) carries valid ones. */
function definitionProblem(recipe, blocks) {
    const hasBlocks = 'definition' in recipe
    if (hasBlocks !== (blocks !== false)) return 'definition'
    return hasBlocks && !validateRecipeDefinition(recipe.definition).ok ? 'definition' : null
}

/** A recipe the code does not know has a name in at least one language. */
const nameProblem = (recipe, blocks) => (blocks === null && !RECIPE_LANGUAGES.some(language => filled(recipe.texts[language]?.name)) ? 'name' : null)

function shownProblem(recipe, blocks, id) {
    const shown = recipe.shown
    if (!Array.isArray(shown) || new Set(shown).size !== shown.length || !shown.every(ingredient => RECIPE_INGREDIENTS.includes(ingredient))) return 'shown'
    return shownFits(shown, id) ? null : 'shown'
}

const startProblem = (start) => (!isPlainMap(start) || !Object.entries(start).every(([ingredient, value]) => STARTS[ingredient]?.(value)) ? 'start' : null)

const KNOWN_FIELDS = Object.freeze(['visible', 'look', 'texts', 'shown', 'start', 'definition'])

/** The checks of a recipe, in order: the first problem found is the reason. */
const RECIPE_CHECKS = Object.freeze([
    (recipe) => (typeof recipe.visible === 'boolean' ? null : 'recipe'),
    (recipe) => (lookProblem(recipe.look) ? 'look' : null),
    (recipe) => (textsProblem(recipe.texts) ? 'texts' : null),
    definitionProblem,
    nameProblem,
    shownProblem,
    (recipe) => startProblem(recipe.start),
    (recipe) => (Object.keys(recipe).every(key => KNOWN_FIELDS.includes(key)) ? null : 'recipe')
])

/** Why a recipe of the document is refused, or null. `blocks`: true for a recipe made of blocks, false for a fixed one of the code, null when the code does not know it. */
function recipeProblem(recipe, blocks, id) {
    if (!isPlainMap(recipe)) return 'recipe'
    for (const check of RECIPE_CHECKS) {
        const problem = check(recipe, blocks, id)
        if (problem) return problem
    }
    return null
}

/**
 * F102 (REQ-01): to configure is to configure - the owner may show any ingredient of any recipe, and the engine obeys it. The recipes
 * named here are the exception and keep their lock: the balanced playlists have no skip (their engine is not the one of the rankings).
 */
export const LOCKED_INGREDIENTS = Object.freeze({ 'mjrp-balanced-cascade': Object.freeze(['skip']) })

/** Whether a recipe may show an ingredient. */
export const ingredientFits = (ingredient, id) => !(LOCKED_INGREDIENTS[id] ?? []).includes(ingredient)

/** Whether a recipe may show this list of ingredients: every one of them, but the locked ones of the recipes that keep a lock. */
export const shownFits = (shown, id) => shown.every(ingredient => ingredientFits(ingredient, id))

const orderProblem = (data, ids) => (data.order.length !== ids.length || new Set(data.order).size !== ids.length || !data.order.every(id => Object.hasOwn(data.recipes, id))
    ? refused('order') : null)

/** The frame of the document: its fields, how many recipes, their ids and the order. */
function frameProblem(data) {
    if (!isPlainMap(data) || !Array.isArray(data.order) || !isPlainMap(data.recipes) || typeof data.recommended !== 'string') return refused('not_recipes')
    const ids = Object.keys(data.recipes)
    if (ids.length < 1 || ids.length > RECIPES_LIMITS.recipes) return refused('count')
    const badId = ids.find(id => !ID.test(id))
    return badId === undefined ? orderProblem(data, ids) : refused('id', badId)
}

const blocksOf = (code, id) => (Object.hasOwn(code, id) ? code[id].blocks : null)

/** Every recipe of the document that is refused, in the order of the document, each with why. */
function refusedRecipes(data, code) {
    return data.order
        .map(id => ({ id, reason: recipeProblem(data.recipes[id], blocksOf(code, id), id) }))
        .filter(entry => entry.reason !== null)
}

const shownRecipe = (recipes, id) => Object.hasOwn(recipes, id) && recipes[id].visible === true

/** The recommended of what is left: the document's when it stands and is shown; the first shown one when the document's was refused alone. */
function recommendedOf(data, order, recipes, rejected) {
    if (shownRecipe(recipes, data.recommended)) return data.recommended
    if (!rejected.some(entry => entry.id === data.recommended)) return null
    return order.find(id => shownRecipe(recipes, id)) ?? null
}

const revOf = (data) => (Number.isInteger(data?.rev) ? data.rev : 0)

/** The recipes that pass, with the ones refused alone named. */
function readRecipes(data, code, whole) {
    const rejected = refusedRecipes(data, code)
    if (whole && rejected.length) return refused(rejected[0].reason, rejected[0].id)
    const order = data.order.filter(id => !rejected.some(entry => entry.id === id))
    if (order.length < 1) return refused(rejected[0].reason, rejected[0].id)
    const recipes = Object.fromEntries(order.map(id => [id, data.recipes[id]]))
    const recommended = recommendedOf(data, order, recipes, rejected)
    if (recommended === null) return refused('recommended')
    if (bytesOf(data) > RECIPES_LIMITS.bytes) return refused('size')
    return { ok: true, rev: revOf(data), order, recommended, recipes, rejected }
}

/**
 * The published document: its frame checked whole, each recipe by itself.
 * @param {unknown} data
 * @param {{ code?: Record<string, { blocks: boolean }>, whole?: boolean }} [options] - the recipes of the code, and which are made of
 *   blocks; `whole`: one refused recipe refuses the document (what a save asks)
 * @returns {{ ok: true, rev: number, order: string[], recommended: string, recipes: Record<string, Object>, rejected: Array<{ id: string, reason: string }> } | { ok: false, reason: string, id?: string }}
 */
export function readRecipesDocument(data, options) {
    return frameProblem(data) || readRecipes(data, options?.code ?? {}, options?.whole === true)
}

/** The same JSON whatever the order of the keys of a map. */
const stable = (value) => {
    if (Array.isArray(value)) return `[${value.map(stable).join(',')}]`
    if (isPlainMap(value)) return `{${Object.keys(value).sort().map(key => `${JSON.stringify(key)}:${stable(value[key])}`).join(',')}}`
    return JSON.stringify(value)
}

/** Whether two documents (or what `readRecipesDocument` gave) hold the same recipes, order and recommended. */
export const sameRecipes = (one, other) => stable({ order: one?.order, recommended: one?.recommended, recipes: one?.recipes })
    === stable({ order: other?.order, recommended: other?.recommended, recipes: other?.recipes })

/** Whether a new document keeps every recipe of the stored one (a recipe is never deleted). */
export const keepsEveryRecipe = (live, next) => !isPlainMap(live?.recipes) || Object.keys(live.recipes).every(id => Object.hasOwn(next?.recipes ?? {}, id))

/** The earlier value of what a save changes (the order, the recommended, each stored recipe it changes), and the names of what changed. */
function previousOf(stored, next) {
    const before = isPlainMap(stored.recipes) ? stored.recipes : {}
    const previous = { order: Array.isArray(stored.order) ? stored.order : null, recommended: typeof stored.recommended === 'string' ? stored.recommended : null, recipes: {} }
    const changed = []
    if (stable(previous.order) !== stable(next.order)) changed.push('order')
    if (previous.recommended !== next.recommended) changed.push('recommended')
    for (const id of next.order.filter(id => stable(before[id]) !== stable(next.recipes[id]))) {
        if (Object.hasOwn(before, id)) previous.recipes[id] = before[id]
        changed.push(id)
    }
    return { previous, changed }
}

const intOr = (value, fallback) => (Number.isInteger(value) ? value : fallback)

/**
 * What a save writes: the whole document - `rev` the stored one plus one (the rules refuse anything else) - and, apart, the earlier
 * value of what this save changed (the order, the recommended, each recipe changed that was stored; null where there was none), for the Painel's
 * work area only. A save that drops a stored recipe is refused (REQ-07).
 * @param {Object|null} live - the stored document, or null
 * @param {{ order: string[], recommended: string, recipes: Object }} next - already checked
 */
export function buildRecipesSave(live, next) {
    const stored = isPlainMap(live) ? live : {}
    if (!keepsEveryRecipe(stored, next)) throw new Error('recipes: a published recipe is never deleted, only hidden')
    const { previous, changed } = previousOf(stored, next)
    return {
        data: {
            _schemaVersion: Math.max(RECIPES_SCHEMA_VERSION, intOr(stored._schemaVersion, 0)),
            rev: intOr(stored.rev, 0) + 1,
            order: [...next.order],
            recommended: next.recommended,
            recipes: Object.fromEntries(next.order.map(id => [id, next.recipes[id]]))
        },
        previous,
        changed
    }
}

/** The id of a new recipe: `blocks-<n>`, one past the highest ever taken (a recipe is never deleted, so none comes back). */
export function nextRecipeId(taken) {
    const highest = Math.max(0, ...[...taken].map(id => /^blocks-(\d+)$/.exec(id)).filter(Boolean).map(match => Number(match[1])))
    return `blocks-${highest + 1}`
}
