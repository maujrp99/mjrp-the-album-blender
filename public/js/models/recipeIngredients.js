/**
 * recipeIngredients - what a recipe of the blend lets the person choose, and the configuration the generation takes (F83 wave 7a; the rules
 * the hand-made panel of ingredients, components/blend/BlendIngredientsPanel.js, had inside it). Pure: no text (the labels and descriptions are
 * the dictionary's, by the `value` of each option), no drawing.
 *
 * «Ingredients» are the choices of a blend besides the recipe: the Top #, how the tracks are grouped, how the playlists are structured, the
 * target duration and the ranking source. An option is shown only for a recipe it changes the result of (F62).
 *
 * F92: the recipes made of blocks («Deep cuts», «Least played») show no Top # and no source (their blocks decide) and are not offered the
 * shuffle (a recipe gives the same tracks every time); «Deep cuts» shows the slider of its skip (REQ-10).
 *
 * F102: that is how the recipes of the CODE are born (the table below). In the Painel the owner may show any ingredient of any recipe (but the
 * skip of the balanced playlists), and the engine obeys: the skip on a «Top N», the Top # and the source over the blocks of a recipe made of
 * blocks. What that takes is here: how far the skip goes (`skipRangeOf`, `skipRangeFor`), what is held to the limits (`takeFor`, `skipFor`)
 * and where each such ingredient starts (`startsOf`: at the recipe's own value, never at the choice made for another recipe).
 */
import { RECIPE_LIMITS, maxSkipFor } from '@shared/content/recipeDefinition.js'

/** What each recipe shows: `true` is shown, a missing key is not. A recipe the table does not know shows all but the Top #. */
const SHOWN = Object.freeze({
    'mjrp-balanced-cascade': { duration: true, outputMode: false, rankingType: true, groupingStrategy: false },
    'top-n-popular': { groupingStrategy: true, outputMode: true, duration: false, rankingType: false, trackCount: true },
    'top-n-acclaimed': { groupingStrategy: true, outputMode: true, duration: false, rankingType: false, trackCount: true },
    'top-n-user': { groupingStrategy: true, outputMode: true, duration: false, rankingType: false, trackCount: true },
    'deep-cuts': { groupingStrategy: true, outputMode: true, duration: false, rankingType: false, trackCount: false, noShuffle: true, skip: true },
    'least-played': { groupingStrategy: true, outputMode: true, duration: false, rankingType: false, trackCount: false, noShuffle: true }
})

const EVERYTHING_BUT_THE_TOP_NUMBER = Object.freeze({ groupingStrategy: true, outputMode: true, duration: true, rankingType: true, trackCount: false })

/**
 * What the person chose besides the recipe: the duration in minutes, the structure, the grouping, the ranking source and the Top #.
 * @typedef {{ duration: number, outputMode: string, groupingStrategy: string, rankingType: string, trackCount: number, skip: number }} Choices
 */

/**
 * The choices of a panel that nobody touched.
 * @type {Readonly<Choices>}
 */
export const DEFAULT_CHOICES = Object.freeze({ duration: 60, outputMode: 'auto', groupingStrategy: 'by_album', rankingType: 'combined', trackCount: 3, skip: 3 })

/** The take of «Deep cuts» and its skip to start (its definition: algorithms/DeepCutsAlgorithm.js; a test holds the two equal). */
const DEEP_CUTS_TAKE = 3
const DEEP_CUTS_SKIP = 3

/** How far the slider of «Deep cuts» goes: from its own 3 (X = 0) to the limit of REQ-06 for a take of 3. */
export const SKIP_RANGE = Object.freeze({ min: DEEP_CUTS_SKIP, max: maxSkipFor(DEEP_CUTS_TAKE) })

/** The Top # on offer: 1 to 10. */
/** @type {ReadonlyArray<number>} */
export const TRACK_COUNTS = Object.freeze(Array.from({ length: 10 }, (_, i) => i + 1))

/** @type {ReadonlyArray<{ value: string, icon: string }>} */
export const OUTPUT_MODES = Object.freeze([
    { value: 'single', icon: 'ListMusic' },
    { value: 'multiple', icon: 'LayoutGrid' },
    { value: 'auto', icon: 'Sparkles' }
])

/** @type {ReadonlyArray<{ value: string, icon: string }>} */
export const RANKING_TYPES = Object.freeze([
    { value: 'spotify', icon: 'TrendingUp' },
    { value: 'bea', icon: 'Award' },
    { value: 'combined', icon: 'Scale' }
])

/** @type {ReadonlyArray<{ value: string, icon: string }>} */
export const GROUPING_STRATEGIES = Object.freeze([
    { value: 'by_album', icon: 'Disc' },
    { value: 'flat_ranked', icon: 'TrendingUp' },
    { value: 'artist_rank', icon: 'Users' },
    { value: 'ranked_interleave', icon: 'GitMerge' },
    { value: 'shuffle', icon: 'Shuffle' }
])

/**
 * Which ingredients a recipe shows.
 * @param {string} [recipeId]
 * @returns {{ groupingStrategy?: boolean, outputMode?: boolean, duration?: boolean, rankingType?: boolean, trackCount?: boolean, noShuffle?: boolean, skip?: boolean }}
 */
export const ingredientsOf = (recipeId) => SHOWN[recipeId] || EVERYTHING_BUT_THE_TOP_NUMBER

/** What a recipe shows: given whole (a recipe of the catalog), or by the id of a recipe of the code. */
const shownFor = (recipe) => (recipe !== null && typeof recipe === 'object' ? recipe : ingredientsOf(recipe))

/**
 * F92 (REQ-02): what a recipe the owner configured in the Painel shows, from the list he chose; a recipe made of blocks is not offered the
 * shuffle (it gives the same tracks every time).
 * @param {string[]} list - the ingredients shown (shared/content/recipes.js RECIPE_INGREDIENTS)
 * @param {boolean} madeOfBlocks
 * @returns {ReturnType<typeof ingredientsOf>}
 */
export const shownOf = (list, madeOfBlocks) => ({
    ...Object.fromEntries(list.map(ingredient => [ingredient, true])),
    ...(madeOfBlocks ? { noShuffle: true } : {})
})

/** The Top # a «Top N» recipe of the code starts with (algorithms/TopNAlgorithm.js). */
const TOP_N_TAKE = 3

/**
 * How far the slider of the skip goes for a recipe that shows it (F92 REQ-10; F102 REQ-02, REQ-03): from the recipe's own skip (X = 0) to the
 * limit of REQ-06 for its take. A recipe of the code with no blocks (a «Top N») skips none of its own and takes the Top # chosen;
 * a recipe made of blocks takes its own take, or the Top # chosen when it shows it (`byTopNumber`).
 * @param {{ skip: number, take: number }|null} definition - the blocks; null for a recipe of the code with none
 * @param {{ trackCount?: boolean }} [shown] - what the recipe shows
 * @returns {{ min: number, max: number, take: number, byTopNumber: boolean }}
 */
export const skipRangeOf = (definition, shown = {}) => (definition
    ? { min: definition.skip, max: maxSkipFor(definition.take), take: definition.take, byTopNumber: Boolean(shown.trackCount) }
    : { min: 0, max: maxSkipFor(TOP_N_TAKE), take: TOP_N_TAKE, byTopNumber: true })

/**
 * How many tracks of each album a recipe takes when the Top # was chosen on the screen: what was asked, held so that the recipe's own
 * skip still fits the limit of REQ-06 (skip + take). The take of the recipe when nothing valid was asked.
 * @param {number} asked - the Top # chosen
 * @param {{ skip: number, take: number }} own - the recipe's own skip and take
 */
export const takeFor = (asked, own) => (Number.isInteger(asked) && asked >= RECIPE_LIMITS.take.min
    ? Math.min(asked, RECIPE_LIMITS.take.max, RECIPE_LIMITS.skipPlusTake - own.skip)
    : own.take)

/**
 * The skip a recipe uses: what was asked, held between the recipe's own skip and the limit for its take; its own when nothing valid was asked.
 * @param {number} asked
 * @param {{ skip: number }} own - the recipe's own skip
 * @param {number} take - how many it takes
 */
export const skipFor = (asked, own, take) => (Number.isInteger(asked) ? Math.max(own.skip, Math.min(asked, maxSkipFor(take))) : own.skip)

/**
 * The range of the slider for the choices of now: the same, or, for a recipe that takes the Top # chosen, the limit for that Top #.
 * @param {{ min: number, max: number, take: number, byTopNumber?: boolean }|null} range
 * @param {{ trackCount?: number }} choices
 */
export function skipRangeFor(range, choices) {
    if (!range || !range.byTopNumber) return range
    const take = takeFor(choices.trackCount, { skip: range.min, take: range.take })
    return { ...range, take, max: Math.max(range.min, maxSkipFor(take)) }
}

/** The source of a recipe made of blocks as the screen names it; undefined for a source the screen does not offer (the person's own ranking, a source the owner made). */
const RANKING_TYPE_OF_SOURCE = Object.freeze({ spotify: 'spotify', bea: 'bea', combined: 'combined' })

/** The recipe's own value of each ingredient that stands over its blocks; undefined when it has none to give. */
const OWN_START = Object.freeze({
    skip: (recipe) => recipe.skipRange?.min,
    trackCount: (recipe) => recipe.definition?.take,
    rankingType: (recipe) => RANKING_TYPE_OF_SOURCE[recipe.definition?.source]
})

/**
 * Where the ingredients of a recipe start on the screen when the person chooses it (F102): the owner's start, else - for an ingredient the
 * recipe shows and that stands over its blocks - the value of the recipe itself (its skip, its take, its source), so that a recipe nobody
 * adjusted runs as its blocks say.
 * @param {{ shown: Object, start?: Object, definition?: { take: number, source: string }|null, skipRange?: { min: number }|null }} recipe - of the catalog
 * @returns {Partial<Choices>}
 */
export function startsOf(recipe) {
    const shown = recipe.shown ?? {}
    const own = Object.entries(OWN_START)
        .filter(([ingredient]) => shown[ingredient])
        .map(([ingredient, valueOf]) => [ingredient, valueOf(recipe)])
        .filter(([, value]) => value !== undefined)
    return { ...Object.fromEntries(own), ...(recipe.start ?? {}) }
}

/**
 * The groupings a recipe is offered: all of them, but the shuffle for a recipe made of blocks.
 * @param {string|ReturnType<typeof ingredientsOf>} [recipe] - the id of a recipe of the code, or what a recipe of the catalog shows
 * @returns {typeof GROUPING_STRATEGIES}
 */
export const groupingsOf = (recipe) => (shownFor(recipe).noShuffle ? GROUPING_STRATEGIES.filter(({ value }) => value !== 'shuffle') : GROUPING_STRATEGIES)

/**
 * Is the target duration shown? When the recipe is built on it (the balanced playlists), or when a recipe with a structure may split by it:
 * «Multiple» always does and «Auto» does once the tracks pass the target. For «Single» it changes nothing, so it is not shown.
 * @param {ReturnType<typeof ingredientsOf>} ingredients
 * @param {string} outputMode - the structure chosen
 * @returns {boolean}
 */
export const showsDuration = (ingredients, outputMode) => Boolean(ingredients.duration) || (Boolean(ingredients.outputMode) && outputMode !== 'single')

/** The ranking source as the generation names it. */
const RANKING_ID_OF = Object.freeze({ combined: 'balanced', spotify: 'spotify', bea: 'bea' })

/**
 * The configuration the generation takes, in its form: the duration in SECONDS, `rankingId` instead of `rankingType`. All five keys,
 * always, the ones the recipe does not show included: the generation reads what it needs. The skip of «Deep cuts» (F92) goes only with
 * the recipe that shows it, so no other playlist remembers it.
 * @param {Choices} choices
 * @param {string|ReturnType<typeof ingredientsOf>} [recipe] - the id of a recipe of the code, or what a recipe of the catalog shows
 * @returns {{ targetDuration: number, rankingId: string, outputMode: string, groupingStrategy: string, trackCount: number }}
 */
export const configOf = (choices, recipe) => ({
    targetDuration: choices.duration * 60,
    rankingId: RANKING_ID_OF[choices.rankingType] || 'balanced',
    outputMode: choices.outputMode,
    groupingStrategy: choices.groupingStrategy,
    trackCount: choices.trackCount,
    ...(shownFor(recipe).skip ? { skip: choices.skip } : {})
})

/** The ranking source a recipe was generated with, as the panel names it; any other ranking (the user's own) is shown as «combined». */
const RANKING_TYPE_OF = Object.freeze({ spotify: 'spotify', bea: 'bea' })

/**
 * The choices a generated recipe stands for (the reverse of `configOf`, with the defaults for what the recipe does not carry).
 * @param {{ rankingId?: string, targetDuration?: number, outputMode?: string, groupingStrategy?: string, trackCount?: number, skip?: number }} config
 * @returns {Choices}
 */
export function choicesOf(config) {
    const chosen = {
        duration: config.targetDuration ? config.targetDuration / 60 : undefined, // seconds → minutes
        outputMode: config.outputMode,
        groupingStrategy: config.groupingStrategy,
        rankingType: RANKING_TYPE_OF[config.rankingId] || 'combined',
        trackCount: config.trackCount,
        skip: config.skip
    }
    // an option the recipe does not carry keeps the default
    return { ...DEFAULT_CHOICES, ...Object.fromEntries(Object.entries(chosen).filter(([, value]) => value !== undefined && value !== null)) }
}
