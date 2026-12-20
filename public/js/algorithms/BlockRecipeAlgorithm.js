/**
 * BlockRecipeAlgorithm - a recipe of the blend made of blocks (F92, REQ-04, REQ-06): the definition (shared/content/recipeDefinition.js)
 * says the source, the direction, how many tracks of each album to skip and to take, the exclusion and the grouping. It runs through the one
 * engine (TopNAlgorithm.generate, selectByBlocks.js) with the fixed rules of the blocks: a track with no data never counts, a tie goes by the
 * order on the album. A definition the validator refuses is refused whole: the recipe is not made.
 *
 * `adjustableSkip`: the person may move the skip on the Blend screen (REQ-10, «Deep cuts»), from the definition's skip up to the top of its slider.
 * A recipe the owner made in the Painel (F92 TASK-08) is this class itself, given its blocks, whether its skip may move and its name
 * (algorithms/recipeCatalog.js `createRecipeAlgorithm`): the same engine, never a second one.
 *
 * F102 (REQ-03): a recipe that shows the Top # or the ranking source on the Blend screen (`adjustableTake`, `adjustableSource`) takes what
 * the person chose there over the block (the take, the source); one that does not show them runs as its blocks say.
 *
 * @module algorithms/BlockRecipeAlgorithm
 */
import { TopNAlgorithm } from './TopNAlgorithm.js'
import { createRankingStrategy } from '../ranking/index.js'
import { isOwnSource, ownStrategyOf } from '../models/ownSources.js'
import { skipFor, takeFor } from '../models/recipeIngredients.js'
import { RECIPE_GROUPINGS, groupingOfNow, validateRecipeDefinition } from '@shared/content/recipeDefinition.js'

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

/** The source of the blocks for each ranking the Blend screen offers (the generation's names: models/recipeIngredients.js `configOf`). */
const SOURCE_OF_RANKING = Object.freeze({ spotify: 'spotify', bea: 'bea', balanced: 'combined' })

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
     * @param {boolean} [opts.adjustableTake] - whether the Top # chosen on the screen stands over the take of the blocks
     * @param {boolean} [opts.adjustableSource] - whether the ranking source chosen on the screen stands over the source of the blocks
     * @param {string} [opts.title] - the name of a recipe the owner made (the title of its playlists)
     */
    constructor(opts = {}) {
        const definition = checked(opts.definition ?? new.target.definition ?? {})
        super({ ...opts, trackCount: definition.take, rankingStrategy: opts.rankingStrategy || strategyOfSource(definition.source) })
        this.definition = definition
        this.adjustableSkip = typeof opts.adjustableSkip === 'boolean' ? opts.adjustableSkip : new.target.adjustableSkip
        this.adjustableTake = opts.adjustableTake === true
        this.adjustableSource = opts.adjustableSource === true
        this.title = typeof opts.title === 'string' && opts.title.trim() ? opts.title.trim() : null
    }

    /** The skip asked on the screen, held between the definition's skip and the top of its slider; the definition's when it is not adjustable. */
    skipOf(asked) {
        return this.adjustableSkip ? skipFor(asked, this.definition) : this.definition.skip
    }

    /** The Top # asked on the screen; the definition's take when it is not adjustable. */
    takeOf(asked) {
        return this.adjustableTake ? takeFor(asked, this.definition) : this.definition.take
    }

    /** The source: the one of the ranking chosen on the screen when the recipe shows it; else the definition's. */
    sourceOf(rankingId) {
        return (this.adjustableSource && SOURCE_OF_RANKING[rankingId]) || this.definition.source
    }

    /** `trackCount` comes already held (`generate`); left out, it is the definition's take. */
    blocksFor({ skip, trackCount, rankingId }) {
        const { direction, minSeconds, maxSeconds } = this.definition
        const take = Number.isInteger(trackCount) ? trackCount : this.definition.take
        return { source: this.sourceOf(rankingId), direction, skip: this.skipOf(skip), take, minSeconds, maxSeconds, countsTracksWithoutData: false }
    }

    /**
     * The Top # of the menu is read only by a recipe that shows it (else the take is the definition's), and so is the source; the shuffle
     * is not a grouping of a recipe made of blocks.
     */
    generate(albums, opts = {}) {
        // F115: a grouping that left the menu (asked, or saved in the definition) runs as it is now
        const asked = groupingOfNow(opts.groupingStrategy)
        const now = RECIPE_GROUPINGS.includes(asked.groupingStrategy) ? asked : groupingOfNow(this.definition.grouping)
        const groupingStrategy = now.groupingStrategy
        const spreadArtists = opts.spreadArtists ?? now.spreadArtists
        // a source chosen on the screen is ranked by its own strategy (the generation hands it; a direct call may not)
        const chosen = this.sourceOf(opts.rankingId) !== this.definition.source
        const rankingStrategy = opts.rankingStrategy || (chosen ? createRankingStrategy(opts.rankingId) : undefined)
        return super.generate(albums, { ...opts, rankingStrategy, trackCount: this.takeOf(opts.trackCount), groupingStrategy, spreadArtists })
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
