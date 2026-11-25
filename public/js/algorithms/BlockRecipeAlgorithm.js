/**
 * BlockRecipeAlgorithm - a recipe of the blend made of blocks (F92, REQ-04, REQ-06): the definition (shared/content/recipeDefinition.js)
 * says the source, the direction, how many tracks of each album to skip and to take, the exclusion and the grouping. It runs through the one
 * engine (TopNAlgorithm.generate, selectByBlocks.js) with the fixed rules of the blocks: a track with no data never counts, a tie goes by the
 * order on the album. A definition out of the limits is refused whole: the recipe is not made.
 *
 * `adjustableSkip`: the person may move the skip on the Blend screen (REQ-10, «Deep cuts»), from the definition's skip up to the limit.
 * A recipe the owner made in the Painel (F92 TASK-08) is this class itself, given its blocks, whether its skip may move and its name
 * (algorithms/recipeCatalog.js `createRecipeAlgorithm`): the same engine, never a second one.
 *
 * @module algorithms/BlockRecipeAlgorithm
 */
import { TopNAlgorithm } from './TopNAlgorithm.js'
import { createRankingStrategy } from '../ranking/index.js'
import { isOwnSource, ownStrategyOf } from '../models/ownSources.js'
import { RECIPE_GROUPINGS, maxSkipFor, validateRecipeDefinition } from '@shared/content/recipeDefinition.js'

/** The definition, checked; a refused one stops here (nothing of it is used). */
function checked(definition) {
    const result = validateRecipeDefinition(definition)
    if (!result.ok) throw new Error(`Recipe definition refused: ${result.errors.map(error => `${error.field} ${error.reason}`).join(', ')}`)
    return result.definition
}

/**
 * The ranking of the recipe's source. A source the owner made (F99, `own:<id>`) has its strategy among the sources read in this visit;
 * when it is not there the recipe is NOT made (OwnSourceUnavailable): the door by name would hand the balanced ranking in silence.
 */
const strategyOfSource = (source) => (isOwnSource(source) ? ownStrategyOf(source) : createRankingStrategy(source))

export class BlockRecipeAlgorithm extends TopNAlgorithm {
    static metadata = {
        id: 'block-recipe',
        name: 'Recipe made of blocks',
        badge: 'BLOCKS',
        description: 'Base class of the recipes made of blocks - do not register directly',
        isRecommended: false
    }

    /** The blocks of the recipe (a subclass writes its own). */
    static definition = null

    /** Whether the person may move the skip on the Blend screen. */
    static adjustableSkip = false

    /**
     * @param {Object} opts
     * @param {Object} [opts.definition] - the blocks; the class's own when left out
     * @param {boolean} [opts.adjustableSkip] - whether the skip may move; the class's own when left out
     * @param {string} [opts.title] - the name of a recipe the owner made (the title of its playlists)
     */
    constructor(opts = {}) {
        const definition = checked(opts.definition ?? new.target.definition ?? {})
        super({ ...opts, trackCount: definition.take, rankingStrategy: opts.rankingStrategy || strategyOfSource(definition.source) })
        this.definition = definition
        this.adjustableSkip = typeof opts.adjustableSkip === 'boolean' ? opts.adjustableSkip : new.target.adjustableSkip
        this.title = typeof opts.title === 'string' && opts.title.trim() ? opts.title.trim() : null
    }

    /** The skip asked on the screen, held between the definition's skip and the limit; the definition's when it is not adjustable. */
    skipOf(asked) {
        const { skip, take } = this.definition
        if (!this.adjustableSkip || !Number.isInteger(asked)) return skip
        return Math.min(Math.max(asked, skip), maxSkipFor(take))
    }

    blocksFor({ skip }) {
        const { source, direction, take, minSeconds, maxSeconds } = this.definition
        return { source, direction, skip: this.skipOf(skip), take, minSeconds, maxSeconds, countsTracksWithoutData: false }
    }

    /** The Top # of the menu is not read (the take is the definition's); the shuffle is not a grouping of a recipe made of blocks. */
    generate(albums, opts = {}) {
        const groupingStrategy = RECIPE_GROUPINGS.includes(opts.groupingStrategy) ? opts.groupingStrategy : this.definition.grouping
        return super.generate(albums, { ...opts, trackCount: this.definition.take, groupingStrategy })
    }

    rankLabel(i, blocks) {
        return `${blocks.direction === 'bottom' ? 'Bottom' : 'Top'} ${blocks.skip + i + 1}`
    }

    /** A recipe the owner made is titled by its name; the others keep their own title. */
    getPlaylistTitle() {
        if (!this.title) return super.getPlaylistTitle()
        const grouping = this.getGroupingSuffix()
        return `${this.title}${grouping ? ' ' + grouping : ''}`
    }

    getPlaylistSubtitle() {
        const { skip, take } = this._currentBlocks || this.blocksFor({})
        return `Tracks ${skip + 1} to ${skip + take} of each album`
    }
}

export default BlockRecipeAlgorithm
