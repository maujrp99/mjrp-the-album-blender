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
 * blocks. What that takes is here: how far the skip goes (`skipRangeOf`, `skipRangeFor`), what is held (`takeFor`, `skipFor`)
 * and where each such ingredient starts (`startsOf`: at the recipe's own value, never at the choice made for another recipe).
 *
 * F102 (REQ-04): the blocks of a recipe have no ceiling any more (the owner builds what he wants), so nothing here comes from one. The
 * controls of the PERSON keep their own range: the Top # is 1 to 10 (`TRACK_COUNTS`) and the slider of the skip goes up to 10, whatever
 * the Top # (`skipTopOf`); a recipe whose own skip is near or past 10 gets 5 more than its skip, so its slider always moves.
 */
import { RECIPE_MINIMUMS, groupingOfNow } from '@shared/content/recipeDefinition.js'
import { MOST_PER_BLOCK } from './rankRounds.js'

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
 * F115: «By Ranking» takes two seasonings, `spreadArtists` (espalhar artistas) and `blockSize` (faixas por bloco; 1 is every #1, then every #2).
 * @typedef {{ duration: number, outputMode: string, groupingStrategy: string, rankingType: string, trackCount: number, skip: number, spreadArtists: boolean, blockSize: number }} Choices
 */

/**
 * The choices of a panel that nobody touched.
 * @type {Readonly<Choices>}
 */
export const DEFAULT_CHOICES = Object.freeze({ duration: 60, outputMode: 'auto', groupingStrategy: 'by_album', rankingType: 'combined', trackCount: 3, skip: 3, spreadArtists: false, blockSize: 1 })

/** The take of «Deep cuts» and its skip to start (its definition: algorithms/DeepCutsAlgorithm.js; a test holds the two equal). */
const DEEP_CUTS_TAKE = 3
const DEEP_CUTS_SKIP = 3

/** The slider of the skip, for the person: up to 10, and at least 5 past the recipe's own skip. */
const SKIP_TOP = 10
const SKIP_ROOM = 5

/**
 * How far the slider of the skip goes for a recipe that skips `own` by itself (F102 REQ-04): to 10, as it always did; a recipe that already
 * skips more than 5 goes 5 past its own skip (the builder has no ceiling, so a recipe may skip 12: its slider goes from 12 to 17).
 * @param {number} own - the recipe's own skip
 */
export const skipTopOf = (own) => Math.max(SKIP_TOP, own + SKIP_ROOM)

/** How far the slider of «Deep cuts» goes: from its own 3 (X = 0) to 10. */
export const SKIP_RANGE = Object.freeze({ min: DEEP_CUTS_SKIP, max: skipTopOf(DEEP_CUTS_SKIP) })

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
 * How far the slider of the skip goes for a recipe that shows it (F92 REQ-10; F102 REQ-02, REQ-03, REQ-04): from the recipe's own skip (X = 0)
 * to `skipTopOf` it. A recipe of the code with no blocks (a «Top N») skips none of its own and takes the Top # chosen;
 * a recipe made of blocks takes its own take, or the Top # chosen when it shows it (`byTopNumber`).
 * @param {{ skip: number, take: number }|null} definition - the blocks; null for a recipe of the code with none
 * @param {{ trackCount?: boolean }} [shown] - what the recipe shows
 * @returns {{ min: number, max: number, take: number, byTopNumber: boolean }}
 */
export const skipRangeOf = (definition, shown = {}) => (definition
    ? { min: definition.skip, max: skipTopOf(definition.skip), take: definition.take, byTopNumber: Boolean(shown.trackCount) }
    : { min: 0, max: skipTopOf(0), take: TOP_N_TAKE, byTopNumber: true })

/**
 * How many tracks of each album a recipe takes when the Top # was chosen on the screen: what was asked (F102 REQ-04: nothing holds it
 * but being a whole number of 1 or more). The take of the recipe when nothing valid was asked.
 * @param {number} asked - the Top # chosen
 * @param {{ take: number }} own - the recipe's own take
 */
export const takeFor = (asked, own) => (Number.isSafeInteger(asked) && asked >= RECIPE_MINIMUMS.take ? asked : own.take)

/**
 * The skip a recipe uses: what was asked, held between the recipe's own skip and the top of its slider (`skipTopOf`); its own when nothing
 * valid was asked.
 * @param {number} asked
 * @param {{ skip: number }} own - the recipe's own skip
 */
export const skipFor = (asked, own) => (Number.isSafeInteger(asked) ? Math.max(own.skip, Math.min(asked, skipTopOf(own.skip))) : own.skip)

/**
 * The range of the slider for the choices of now: the same, with the take of a recipe that takes the Top # chosen (the range itself does
 * not move with the Top #: F102 REQ-04).
 * @param {{ min: number, max: number, take: number, byTopNumber?: boolean }|null} range
 * @param {{ trackCount?: number }} choices
 */
export function skipRangeFor(range, choices) {
    if (!range || !range.byTopNumber) return range
    return { ...range, take: takeFor(choices.trackCount, { take: range.take }) }
}

/** The source of a recipe made of blocks as the screen names it; undefined for a source the screen does not offer (the person's own ranking, a source the owner made). */
const RANKING_TYPE_OF_SOURCE = Object.freeze({ spotify: 'spotify', bea: 'bea', combined: 'combined' })

/** The recipe's own value of each ingredient that stands over its blocks; undefined when it has none to give. */
const OWN_START = Object.freeze({
    skip: (recipe) => recipe.skipRange?.min,
    // F106 (REQ-03): a «Top N» of the code has no blocks to change and starts at its own take too, never at what was chosen for another recipe
    trackCount: (recipe) => recipe.definition?.take ?? (recipe.fromCode ? TOP_N_TAKE : undefined),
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
    const start = recipe.start ?? {}
    // F115: a start saved with a grouping that left the menu starts as it is now
    const grouping = start.groupingStrategy ? groupingOfNow(start.groupingStrategy) : {}
    return { ...Object.fromEntries(own), ...start, ...grouping }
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

/**
 * F115: the «faixas por bloco» on offer for a top of `take` tracks of each album: 1 to the top, never past 10 (F118; 1 is every #1, then
 * every #2; the top is «By Album»). None for a top of 1 (nothing to choose).
 * @param {number} take
 * @returns {number[]}
 */
export const blockSizesOf = (take) =>
    Number.isSafeInteger(take) && take > 1 ? Array.from({ length: Math.min(take, MOST_PER_BLOCK) }, (_, i) => i + 1) : []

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
    ...(shownFor(recipe).skip ? { skip: choices.skip } : {}),
    // F115: the seasonings of «By Ranking» go only with «By Ranking», and only when they change something
    ...(choices.groupingStrategy === 'flat_ranked' && choices.spreadArtists ? { spreadArtists: true } : {}),
    ...(choices.groupingStrategy === 'flat_ranked' && choices.blockSize > 1 ? { blockSize: choices.blockSize } : {})
})

/** The ranking source a recipe was generated with, as the panel names it; any other ranking (the user's own) is shown as «combined». */
const RANKING_TYPE_OF = Object.freeze({ spotify: 'spotify', bea: 'bea' })

/**
 * The choices a generated recipe stands for (the reverse of `configOf`, with the defaults for what the recipe does not carry).
 * F115: a grouping that left the menu comes back as it is now («Balanced Interleave» is «By Ranking» spreading the artists).
 * @param {{ rankingId?: string, targetDuration?: number, outputMode?: string, groupingStrategy?: string, trackCount?: number, skip?: number, spreadArtists?: boolean, blockSize?: number }} config
 * @returns {Choices}
 */
export function choicesOf(config) {
    const now = groupingOfNow(config.groupingStrategy)
    const chosen = {
        duration: config.targetDuration ? config.targetDuration / 60 : undefined, // seconds → minutes
        outputMode: config.outputMode,
        groupingStrategy: now.groupingStrategy,
        rankingType: RANKING_TYPE_OF[config.rankingId] || 'combined',
        trackCount: config.trackCount,
        skip: config.skip,
        spreadArtists: config.spreadArtists ?? now.spreadArtists,
        blockSize: config.blockSize
    }
    // an option the recipe does not carry keeps the default
    return { ...DEFAULT_CHOICES, ...Object.fromEntries(Object.entries(chosen).filter(([, value]) => value !== undefined && value !== null)) }
}
