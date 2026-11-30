/**
 * F102 (REQ-02, REQ-03): what the owner turns on in «Configurar» the engine obeys.
 *   REQ-02  «Quantas pular» on the recipes of the code (Top Spotify, Top BestEverAlbums, Top by My Own Ranking): the N best placed of each album
 *           are skipped before taking, held to the limit for the Top # (skip + take at most 15).
 *   REQ-03  a recipe made of blocks that SHOWS the Top # or the ranking source takes what the person chose over its block; one that does not
 *           show them runs as its blocks say.
 * Through the service the Blend screen and «gerar de novo» use, and the catalog that hands the generation how a recipe runs.
 *
 * The sample: one album of eight tracks. Popularity [50, 90, 70, none, 90, 20, 60, 30] in album order: from the top t2, t5, t3, t7, t1, t8, t6
 * (t4 has none and never counts). Rating 9 down to 2 in album order: from the top t1 ... t8. The person ranked them backwards: t8 ... t1.
 */
import { describe, it, expect } from 'vitest'
import { playlistGenerationService } from '../../public/js/services/PlaylistGenerationService.js'
import { catalogOf, runOf } from '../../public/js/algorithms/recipeCatalog.js'
import { getAllAlgorithms, getAlgorithm } from '../../public/js/algorithms/index.js'
import { BlockRecipeAlgorithm } from '../../public/js/algorithms/BlockRecipeAlgorithm.js'
import { resolveRankingId, sourcesForRecipe } from '../../public/js/models/recipeSources.js'
import { DEFAULT_CHOICES, configOf, skipRangeFor, startsOf } from '../../public/js/models/recipeIngredients.js'

const POPULARITY = [50, 90, 70, null, 90, 20, 60, 30]

function album(id = 'A', popularity = POPULARITY) {
    return {
        id, title: `Album ${id}`, artist: `Artist ${id}`,
        tracks: popularity.map((value, index) => ({
            id: `${id}-t${index + 1}`, title: `${id}t${index + 1}`, duration: 200 + index, spotifyPopularity: value, rating: 9 - index,
            userRank: popularity.length - index, position: index + 1
        }))
    }
}
const long = (length = 16) => album('B', Array.from({ length }, (_, index) => 100 - index))

const generate = (albums, config) => playlistGenerationService.generate(albums, { outputMode: 'single', groupingStrategy: 'by_album', ...config })
const titlesOf = (albums, config) => generate(albums, config).playlists.flatMap(playlist => playlist.tracks.map(track => track.title))

const entryOf = (over = {}) => ({ visible: true, look: { color: 'gray', icon: 'music' }, texts: {}, shown: ['groupingStrategy', 'outputMode'], start: {}, ...over })
const DEEP = { source: 'spotify', direction: 'top', skip: 3, take: 3 }
const madeOfBlocks = (id) => getAlgorithm(id).prototype instanceof BlockRecipeAlgorithm
/** The document the owner publishes: every recipe of the code, with what he turned on in «Configurar». */
function published(over = {}) {
    const order = getAllAlgorithms().map(recipe => recipe.id)
    const recipes = Object.fromEntries(order.map(id => [id, entryOf(madeOfBlocks(id) ? { definition: { ...getAlgorithm(id).definition } } : {})]))
    return { _schemaVersion: 1, rev: 1, order, recommended: 'mjrp-balanced-cascade', recipes: { ...recipes, ...over } }
}
const recipeOf = (catalog, id) => catalog.recipes.find(recipe => recipe.id === id)
/** The configuration the Blend screen hands the generation for a recipe of the catalog (screens/blend/generate.ts). */
const configFor = (recipe, choices = {}) => ({ algorithmId: recipe.id, ...configOf({ ...DEFAULT_CHOICES, ...startsOf(recipe), ...choices }, recipe.shown), ...runOf(recipe, 'pt') })

describe('REQ-02: «Quantas pular» on the recipes of the code', () => {
    it('Top Spotify: skips the N most popular of each album, then takes the Top #', () => {
        expect(titlesOf([album()], { algorithmId: 'top-n-popular', trackCount: 3 })).toEqual(['At2', 'At5', 'At3'])
        expect(titlesOf([album()], { algorithmId: 'top-n-popular', trackCount: 3, skip: 2 })).toEqual(['At3', 'At7', 'At1'])
        expect(titlesOf([album()], { algorithmId: 'top-n-popular', trackCount: 2, skip: 5 })).toEqual(['At8', 'At6'])
    })

    it('Top BestEverAlbums: skips the N best rated', () => {
        expect(titlesOf([album()], { algorithmId: 'top-n-acclaimed', trackCount: 2 })).toEqual(['At1', 'At2'])
        expect(titlesOf([album()], { algorithmId: 'top-n-acclaimed', trackCount: 2, skip: 3 })).toEqual(['At4', 'At5'])
    })

    it('Top by My Own Ranking: skips the N the person ranked first', () => {
        expect(titlesOf([album()], { algorithmId: 'top-n-user', trackCount: 2 })).toEqual(['At8', 'At7'])
        expect(titlesOf([album()], { algorithmId: 'top-n-user', trackCount: 2, skip: 2 })).toEqual(['At6', 'At5'])
    })

    it('in every album of the series, each one by itself', () => {
        expect(titlesOf([album('A'), album('C')], { algorithmId: 'top-n-popular', trackCount: 1, skip: 1 })).toEqual(['At5', 'Ct5'])
    })

    it('a skip of 0, none, or one that is not a whole number skips nothing; one past the top of the slider (10) is held to it', () => {
        const top = ['At2', 'At5', 'At3']
        for (const skip of [0, undefined, null, -2, 1.5, '2']) expect(titlesOf([album()], { algorithmId: 'top-n-popular', trackCount: 3, skip }), String(skip)).toEqual(top)
        // F102 REQ-04: the Top # no longer shortens the skip (the old skip + take of 15): Top 10 after skipping 9 is the 10th on
        expect(titlesOf([long(30)], { algorithmId: 'top-n-popular', trackCount: 10, skip: 9 })).toEqual(Array.from({ length: 10 }, (_, index) => `Bt${index + 10}`))
        expect(titlesOf([long()], { algorithmId: 'top-n-popular', trackCount: 2, skip: 14 })).toEqual(['Bt11', 'Bt12'])
    })

    it('the playlists remember the skip for «gerar de novo»', () => {
        const result = generate([album()], { algorithmId: 'top-n-popular', trackCount: 3, skip: 2 })
        expect(result.playlists[0]._meta).toMatchObject({ algorithmId: 'top-n-popular', trackCount: 3, skip: 2 })
    })

    it('the catalog: a «Top N» the owner turned the skip on for shows the slider from 0 to 10 whatever the Top # chosen, in plain words but for Spotify', () => {
        const catalog = catalogOf(published({
            'top-n-popular': entryOf({ shown: ['trackCount', 'skip'] }),
            'top-n-acclaimed': entryOf({ shown: ['trackCount', 'skip'], start: { skip: 2 } })
        }))
        const popular = recipeOf(catalog, 'top-n-popular')
        expect(popular.skipRange).toEqual({ min: 0, max: 10, take: 3, byTopNumber: true })
        expect(recipeOf(catalog, 'top-n-acclaimed').skipRange).toMatchObject({ min: 0, plain: true })
        expect(recipeOf(catalog, 'top-n-user').skipRange).toBeNull()
        expect(skipRangeFor(popular.skipRange, { trackCount: 10 })).toMatchObject({ min: 0, max: 10, take: 10 })
        expect(skipRangeFor(popular.skipRange, { trackCount: 5 })).toMatchObject({ min: 0, max: 10, take: 5 })
        // nobody touched the slider: it starts at 0 (never at the 3 of «Deep cuts»), or where the owner said; F106 (REQ-03): the Top # starts at the recipe's own 3, never at what was chosen for another recipe
        expect(startsOf(popular)).toEqual({ skip: 0, trackCount: 3 })
        expect(startsOf(recipeOf(catalog, 'top-n-acclaimed'))).toEqual({ skip: 2, trackCount: 3 })
        expect(titlesOf([album()], configFor(popular))).toEqual(['At2', 'At5', 'At3'])
        expect(titlesOf([album()], configFor(popular, { skip: 2 }))).toEqual(['At3', 'At7', 'At1'])
        expect(titlesOf([album()], configFor(recipeOf(catalog, 'top-n-acclaimed'), { trackCount: 2 }))).toEqual(['At3', 'At4'])
    })

    it('a «Top N» that does not show the skip is handed none, whatever the screen holds', () => {
        const user = recipeOf(catalogOf(published()), 'top-n-user')
        expect(configFor(user, { skip: 7 })).not.toHaveProperty('skip')
    })
})

describe('REQ-03: on a recipe made of blocks, the Top # and the source chosen stand over the block - only when the recipe shows them', () => {
    const shows = (shown, over = {}) => recipeOf(catalogOf(published({ 'deep-cuts': entryOf({ shown, definition: { ...DEEP }, ...over }) })), 'deep-cuts')

    it('not shown: the blocks rule, whatever the screen holds (the Top # and the source of another recipe)', () => {
        const recipe = shows(['skip', 'groupingStrategy'])
        expect(runOf(recipe, 'pt')).toEqual({ definition: { ...DEEP, minSeconds: 0, maxSeconds: 0, grouping: 'by_album' }, adjustableSkip: true })
        const config = configFor(recipe, { trackCount: 9, rankingType: 'bea' })
        expect(resolveRankingId(config)).toBe('spotify')
        expect(titlesOf([album()], config)).toEqual(['At7', 'At1', 'At8'])
    })

    it('the Top # shown: it is the take; nobody touched it, the take of the block', () => {
        const recipe = shows(['skip', 'trackCount'])
        expect(runOf(recipe, 'pt')).toMatchObject({ adjustableSkip: true, adjustableTake: true })
        expect(startsOf(recipe)).toEqual({ skip: 3, trackCount: 3 })
        expect(titlesOf([album()], configFor(recipe))).toEqual(['At7', 'At1', 'At8'])
        expect(titlesOf([album()], configFor(recipe, { trackCount: 2 }))).toEqual(['At7', 'At1'])
        expect(titlesOf([album()], configFor(recipe, { trackCount: 1, skip: 5 }))).toEqual(['At8'])
        expect(generate([album()], configFor(recipe, { trackCount: 2 })).playlists[0]._meta).toMatchObject({ trackCount: 2, skip: 3 })
    })

    it('F102 REQ-04: the Top # is not held by the skip of the block any more, and the slider always has room past the recipe\'s own skip', () => {
        const recipe = recipeOf(catalogOf(published({ 'deep-cuts': entryOf({ shown: ['skip', 'trackCount'], definition: { ...DEEP, skip: 8 } }) })), 'deep-cuts')
        // skip 8 and Top 10: the 9th to the 18th (the old limit took 7)
        expect(titlesOf([long(30)], configFor(recipe, { trackCount: 10 }))).toEqual(Array.from({ length: 10 }, (_, index) => `Bt${index + 9}`))
        expect(skipRangeFor(recipe.skipRange, { trackCount: 10 })).toMatchObject({ min: 8, max: 13, take: 10 })
        expect(skipRangeFor(recipe.skipRange, { trackCount: 2 })).toMatchObject({ min: 8, max: 13, take: 2 })
    })

    it('F102 REQ-04: a recipe the owner built past the old ceilings runs as its blocks say, and its slider starts at its own skip', () => {
        const recipe = recipeOf(catalogOf(published({ 'deep-cuts': entryOf({ shown: ['skip'], definition: { ...DEEP, skip: 12, take: 11 } }) })), 'deep-cuts')
        expect(recipe.skipRange).toMatchObject({ min: 12, max: 17, take: 11 })
        expect(startsOf(recipe)).toEqual({ skip: 12 })
        expect(titlesOf([long(30)], configFor(recipe))).toEqual(Array.from({ length: 11 }, (_, index) => `Bt${index + 13}`))
        expect(titlesOf([long(30)], configFor(recipe, { skip: 15 }))).toEqual(Array.from({ length: 11 }, (_, index) => `Bt${index + 16}`))
        // past the top of the slider it is held to it (17), never refused
        expect(titlesOf([long(30)], configFor(recipe, { skip: 99 }))).toEqual(Array.from({ length: 11 }, (_, index) => `Bt${index + 18}`))
    })

    it('the source shown: the one chosen ranks the tracks and is the ranking of the generation; nobody touched it, the source of the block', () => {
        const recipe = shows(['rankingType'])
        expect(runOf(recipe, 'pt')).toMatchObject({ adjustableSkip: false, adjustableSource: true })
        expect(startsOf(recipe)).toEqual({ rankingType: 'spotify' })
        expect(resolveRankingId(configFor(recipe))).toBe('spotify')
        expect(titlesOf([album()], configFor(recipe))).toEqual(['At7', 'At1', 'At8'])
        const acclaim = configFor(recipe, { rankingType: 'bea' })
        expect(resolveRankingId(acclaim)).toBe('bea')
        expect(sourcesForRecipe(acclaim)).toEqual(['acclaim'])
        // by rating, skip 3, take 3
        expect(titlesOf([album()], acclaim)).toEqual(['At4', 'At5', 'At6'])
        expect(generate([album()], acclaim).rankingId).toBe('bea')
        const both = configFor(recipe, { rankingType: 'combined' })
        expect(resolveRankingId(both)).toBe('balanced')
        expect(sourcesForRecipe(both)).toEqual(['acclaim', 'popularity'])
        expect(generate([album()], both).playlists[0].tracks).toHaveLength(3)
    })

    it('where the owner said an ingredient starts wins over the value of the block', () => {
        const recipe = shows(['skip', 'trackCount', 'rankingType'], { start: { trackCount: 5, rankingType: 'bea', skip: 4 } })
        expect(startsOf(recipe)).toEqual({ skip: 4, trackCount: 5, rankingType: 'bea' })
        expect(titlesOf([album()], configFor(recipe))).toEqual(['At5', 'At6', 'At7', 'At8'])
    })

    it('a recipe the owner made (not of the code) obeys the same way', () => {
        const mine = entryOf({ shown: ['trackCount', 'rankingType', 'skip'], texts: { pt: { name: 'Minha' } }, definition: { source: 'bea', direction: 'bottom', skip: 0, take: 2 } })
        const document = published({ 'blocks-1': mine })
        document.order.push('blocks-1')
        const recipe = recipeOf(catalogOf(document), 'blocks-1')
        expect(recipe.skipRange).toEqual({ min: 0, max: 10, take: 2, byTopNumber: true, plain: true })
        expect(startsOf(recipe)).toEqual({ skip: 0, trackCount: 2, rankingType: 'bea' })
        // by rating from the bottom: t8, t7, t6 ...
        expect(titlesOf([album()], configFor(recipe))).toEqual(['At8', 'At7'])
        expect(titlesOf([album()], configFor(recipe, { trackCount: 3, skip: 1 }))).toEqual(['At7', 'At6', 'At5'])
        // by popularity from the bottom: t6 (20), t8 (30), t1 (50)
        expect(titlesOf([album()], configFor(recipe, { rankingType: 'spotify', trackCount: 3 }))).toEqual(['At6', 'At8', 'At1'])
    })

    it('the balanced playlists are untouched: they never show the skip, and a document that says so is not read for them', () => {
        const catalog = catalogOf(published({ 'mjrp-balanced-cascade': entryOf({ shown: ['duration', 'skip'] }), 'deep-cuts': entryOf({ visible: true, definition: { ...DEEP } }) }))
        expect(catalog.rejected).toEqual([{ id: 'mjrp-balanced-cascade', reason: 'shown' }])
        const kept = recipeOf(catalogOf(published({ 'mjrp-balanced-cascade': entryOf({ shown: ['duration', 'rankingType'] }) })), 'mjrp-balanced-cascade')
        expect(kept.skipRange).toBeNull()
        expect(runOf(kept, 'pt')).toEqual({})
    })
})
