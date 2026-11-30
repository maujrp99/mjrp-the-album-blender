/**
 * F92 TASK-05 (REQ-02, REQ-03, REQ-07): the catalog of the recipes of the blend - the recipes of the code and the published document
 * (`published/recipes`) in ONE model, always run by the one engine. Without a document (or with one out of shape) the catalog is the code:
 * the Blend screen is today's. The «★ RECOMENDADA» belongs to the screen and goes on ONE card; the balanced recipe's own badge says «EQUILIBRADA».
 */
import { describe, it, expect } from 'vitest'
import { getAllAlgorithms } from '../../public/js/algorithms/index.js'
import { BlockRecipeAlgorithm } from '../../public/js/algorithms/BlockRecipeAlgorithm.js'
import { DeepCutsAlgorithm } from '../../public/js/algorithms/DeepCutsAlgorithm.js'
import { MJRPBalancedCascadeAlgorithm } from '../../public/js/algorithms/MJRPBalancedCascadeAlgorithm.js'
import { catalogOf, codeCatalog, codeRecipesShape, createRecipeAlgorithm, visibleRecipes, runOf, recipeTextOf } from '../../public/js/algorithms/recipeCatalog.js'
import { readRecipesDocument } from '../../shared/content/recipes.js'
import { resolveRankingId } from '../../public/js/models/recipeSources.js'

const CODE_IDS = getAllAlgorithms().map(recipe => recipe.id)
const entryOf = (over = {}) => ({ visible: true, look: { color: 'gray', icon: 'music' }, texts: {}, shown: ['groupingStrategy', 'outputMode'], start: {}, ...over })
/** A published document over the code: every recipe of the code, in another order, one hidden, Deep cuts recommended, and one new. */
function published() {
    const order = ['deep-cuts', 'mjrp-balanced-cascade', 'top-n-popular', 'top-n-acclaimed', 'top-n-user', 'least-played', 'blocks-1']
    const recipes = Object.fromEntries(order.map(id => [id, entryOf()]))
    recipes['deep-cuts'] = entryOf({ look: { color: 'violet', icon: 'compass' }, shown: ['skip', 'groupingStrategy'], start: { skip: 4 }, definition: { source: 'spotify', direction: 'top', skip: 3, take: 3 } })
    recipes['least-played'] = entryOf({ visible: false, definition: { source: 'spotify', direction: 'bottom', take: 3 } })
    recipes['blocks-1'] = entryOf({ visible: false, look: { color: 'fire', icon: 'flame' }, definition: { source: 'bea', direction: 'top', skip: 1, take: 2, minSeconds: 120, grouping: 'flat_ranked' }, texts: { pt: { name: 'Minhas raras', description: 'As raras.', badge: 'RARAS' }, en: { name: 'My rare ones' } } })
    recipes['mjrp-balanced-cascade'] = entryOf({ shown: ['duration', 'rankingType'] })
    return { _schemaVersion: 1, rev: 2, order, recommended: 'deep-cuts', recipes }
}

describe('without a published document the catalog is the code (today\'s Blend screen)', () => {
    it('every recipe of the registry, in its order, all visible, and the recommended is the balanced one', () => {
        const catalog = codeCatalog()
        expect(catalog.source).toBe('code')
        expect(catalog.recipes.map(recipe => recipe.id)).toEqual(CODE_IDS)
        expect(visibleRecipes(catalog).map(recipe => recipe.id)).toEqual(CODE_IDS)
        expect(catalog.recipes.filter(recipe => recipe.isRecommended).map(recipe => recipe.id)).toEqual(['mjrp-balanced-cascade'])
    })

    it('the code recipes keep their texts from the dictionary, their ingredients and no starting value of their own', () => {
        const popular = codeCatalog().recipes.find(recipe => recipe.id === 'top-n-popular')
        expect(popular.texts).toEqual({})
        expect(popular.start).toEqual({})
        expect(popular.shown.trackCount).toBe(true)
        expect(popular.origin).toBe('code')
    })

    it('the recipes made of blocks say so, and carry the blocks of the code', () => {
        const deep = codeCatalog().recipes.find(recipe => recipe.id === 'deep-cuts')
        expect(deep.origin).toBe('blocks')
        expect(deep.definition).toEqual(DeepCutsAlgorithm.definition)
        expect(deep.skipRange).toEqual({ min: 3, max: 10, take: 3, byTopNumber: false })
    })

    it('null, a document out of shape, or one that cannot be read, all give the code, and say why', () => {
        expect(catalogOf(null)).toMatchObject({ source: 'code', reason: 'not_found' })
        expect(catalogOf({ order: 'x' })).toMatchObject({ source: 'code', reason: 'bad_document' })
        expect(catalogOf(undefined, 'timeout')).toMatchObject({ source: 'code', reason: 'timeout' })
        expect(catalogOf({ order: 'x' }).recipes.map(recipe => recipe.id)).toEqual(CODE_IDS)
    })
})

describe('with a published document (REQ-02, REQ-03)', () => {
    it('the order of the owner; only the visible ones on the Blend screen', () => {
        const catalog = catalogOf(published())
        expect(catalog.source).toBe('published')
        expect(catalog.recipes.map(recipe => recipe.id)).toEqual(published().order)
        expect(visibleRecipes(catalog).map(recipe => recipe.id)).toEqual(['deep-cuts', 'mjrp-balanced-cascade', 'top-n-popular', 'top-n-acclaimed', 'top-n-user'])
    })

    it('ONE recommended: the owner\'s, and the balanced recipe is not recommended any more', () => {
        const catalog = catalogOf(published())
        expect(catalog.recipes.filter(recipe => recipe.isRecommended).map(recipe => recipe.id)).toEqual(['deep-cuts'])
        expect(catalog.recommended).toBe('deep-cuts')
    })

    it('the look, the ingredients shown and their starting values come from the document', () => {
        const deep = catalogOf(published()).recipes.find(recipe => recipe.id === 'deep-cuts')
        expect(deep.look).toEqual({ color: 'violet', icon: 'compass' })
        expect(deep.shown).toMatchObject({ skip: true, groupingStrategy: true, noShuffle: true })
        expect(deep.shown.outputMode).toBeFalsy()
        expect(deep.start).toEqual({ skip: 4 })
        const balanced = catalogOf(published()).recipes.find(recipe => recipe.id === 'mjrp-balanced-cascade')
        expect(balanced.shown).toMatchObject({ duration: true, rankingType: true })
    })

    it('a recipe of the code missing from the document comes at the end, hidden (a new recipe is born hidden)', () => {
        const document = published()
        document.order = document.order.filter(id => id !== 'top-n-user')
        delete document.recipes['top-n-user']
        const catalog = catalogOf(document)
        expect(catalog.recipes.at(-1)).toMatchObject({ id: 'top-n-user', visible: false })
    })

    it('a new recipe made of blocks: its own texts in the two languages, a fallback to the other language', () => {
        const fresh = catalogOf(published()).recipes.find(recipe => recipe.id === 'blocks-1')
        expect(fresh.origin).toBe('blocks')
        expect(recipeTextOf(fresh, 'name', 'pt')).toBe('Minhas raras')
        expect(recipeTextOf(fresh, 'name', 'en')).toBe('My rare ones')
        expect(recipeTextOf(fresh, 'description', 'en')).toBe('As raras.')
    })

    it('the shape of the code handed to the validator says which recipes are made of blocks', () => {
        expect(codeRecipesShape()['deep-cuts']).toEqual({ blocks: true })
        expect(codeRecipesShape()['top-n-popular']).toEqual({ blocks: false })
        expect(readRecipesDocument(published(), { code: codeRecipesShape() }).ok).toBe(true)
    })
})

describe('every recipe runs by the one engine (REQ-03, REQ-07: «gerar de novo» uses today\'s definition)', () => {
    it('what a generation is handed: the blocks of today, the skip that may move, and the name of a new recipe', () => {
        const catalog = catalogOf(published())
        expect(runOf(catalog.recipes.find(recipe => recipe.id === 'deep-cuts'), 'pt')).toEqual({ definition: { source: 'spotify', direction: 'top', skip: 3, take: 3, minSeconds: 0, maxSeconds: 0, grouping: 'by_album' }, adjustableSkip: true })
        expect(runOf(catalog.recipes.find(recipe => recipe.id === 'blocks-1'), 'pt')).toMatchObject({ adjustableSkip: false, recipeName: 'Minhas raras' })
        expect(runOf(catalog.recipes.find(recipe => recipe.id === 'top-n-popular'), 'pt')).toEqual({})
    })

    it('a code recipe is its class; a redefined one is its class with today\'s blocks; a new one is the block recipe', () => {
        expect(createRecipeAlgorithm({ algorithmId: 'mjrp-balanced-cascade' })).toBeInstanceOf(MJRPBalancedCascadeAlgorithm)
        const redefined = createRecipeAlgorithm({ algorithmId: 'deep-cuts', definition: { source: 'spotify', direction: 'top', skip: 5, take: 2 } })
        expect(redefined).toBeInstanceOf(DeepCutsAlgorithm)
        expect(redefined.definition).toMatchObject({ skip: 5, take: 2 })
        const fresh = createRecipeAlgorithm({ algorithmId: 'blocks-1', definition: { source: 'bea', take: 2 }, recipeName: 'Minhas raras' })
        expect(fresh).toBeInstanceOf(BlockRecipeAlgorithm)
        expect(fresh.getPlaylistTitle()).toBe('Minhas raras')
        expect(createRecipeAlgorithm({ algorithmId: 'blocks-9' })).toBeNull()
    })

    it('a recipe made of blocks is generated with the ranking of its own source', () => {
        expect(resolveRankingId({ algorithmId: 'blocks-1', definition: { source: 'bea' } })).toBe('bea')
        expect(resolveRankingId({ algorithmId: 'blocks-1', definition: { source: 'combined' } })).toBe('balanced')
        expect(resolveRankingId({ algorithmId: 'blocks-1', definition: { source: 'user' } })).toBe('user')
    })
})
