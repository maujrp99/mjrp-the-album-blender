/**
 * F92 TASK-06, TASK-08 (REQ-01, REQ-02, REQ-07): what the owner does to the list of recipes in the Painel, without a screen. The order (up,
 * down, a drag), show and hide, ONE recommended - the recommended cannot be hidden and a hidden one cannot be recommended -, the look, the
 * ingredients and their starting values, the texts in the two languages; a new recipe is born hidden at the end, with an id never used before;
 * what is saved is the published document, the texts the dictionary already says left out.
 */
import { describe, it, expect } from 'vitest'
import { catalogOf, codeCatalog, codeRecipesShape } from '../../../public/js/algorithms/recipeCatalog.js'
import { readRecipesDocument } from '../../../shared/content/recipes.js'
import {
    addRecipe, changesOf, documentOf, draftOf, moveRecipe, recommend, setVisible, withRecipe, blankRecipe, copyOf, builderProblem, ingredientBlocked, INGREDIENTS, type Dictionary,
} from '../../../public/js/screens/admin/recipesModel'

const dictionary: Dictionary = (id, field, locale) => `${id}.${field}.${locale}`
const fromCode = () => draftOf(codeCatalog(), dictionary)

describe('the list as it was read', () => {
    it('with nothing published: the recipes of the code, in their order, all visible, the balanced one recommended', () => {
        const draft = fromCode()
        expect(draft.order).toEqual(['mjrp-balanced-cascade', 'top-n-popular', 'top-n-acclaimed', 'top-n-user', 'deep-cuts', 'least-played'])
        expect(draft.recommended).toBe('mjrp-balanced-cascade')
        expect(draft.recipes['top-n-popular'].texts.pt.name).toBe('top-n-popular.name.pt')
        expect(draft.recipes['deep-cuts'].origin).toBe('blocks')
        expect(draft.recipes['top-n-popular'].origin).toBe('code')
    })
})

describe('the order (REQ-02)', () => {
    it('a recipe moves up and down, and nothing else changes', () => {
        const moved = moveRecipe(fromCode(), 4, 1)
        expect(moved.order).toEqual(['mjrp-balanced-cascade', 'deep-cuts', 'top-n-popular', 'top-n-acclaimed', 'top-n-user', 'least-played'])
        expect(changesOf(fromCode(), moved)).toBe(1)
        expect(moveRecipe(fromCode(), 0, -1)).toEqual(fromCode())
    })
})

describe('show, hide and the one recommended (REQ-01, REQ-02, REQ-03)', () => {
    it('a recipe that is not the recommended hides and shows again', () => {
        const hidden = setVisible(fromCode(), 'least-played', false)
        expect(hidden.refused).toBeUndefined()
        expect(hidden.draft.recipes['least-played'].visible).toBe(false)
        expect(setVisible(hidden.draft, 'least-played', true).draft.recipes['least-played'].visible).toBe(true)
    })

    it('the recommended cannot be hidden: refused, nothing changes', () => {
        const tried = setVisible(fromCode(), 'mjrp-balanced-cascade', false)
        expect(tried.refused).toBe('recommended')
        expect(tried.draft).toEqual(fromCode())
    })

    it('a hidden recipe cannot be recommended: refused, nothing changes', () => {
        const hidden = setVisible(fromCode(), 'least-played', false).draft
        const tried = recommend(hidden, 'least-played')
        expect(tried.refused).toBe('hidden')
        expect(tried.draft.recommended).toBe('mjrp-balanced-cascade')
    })

    it('recommending another moves the one recommended: then the old one may hide', () => {
        const other = recommend(fromCode(), 'deep-cuts').draft
        expect(other.recommended).toBe('deep-cuts')
        expect(setVisible(other, 'mjrp-balanced-cascade', false).refused).toBeUndefined()
    })
})

describe('a new recipe (REQ-01, REQ-07)', () => {
    it('is born hidden, at the end of the list, with an id never used before', () => {
        const { draft, id } = addRecipe(fromCode(), blankRecipe())
        expect(id).toBe('blocks-1')
        expect(draft.order.at(-1)).toBe('blocks-1')
        expect(draft.recipes['blocks-1']).toMatchObject({ visible: false, origin: 'blocks', isNew: true })
    })

    it('never takes the id of a published recipe, even one that the code no longer has', () => {
        const published = {
            _schemaVersion: 1, rev: 1, order: [...fromCode().order, 'blocks-4'], recommended: 'mjrp-balanced-cascade',
            recipes: Object.fromEntries([...fromCode().order, 'blocks-4'].map(id => [id, { visible: id !== 'blocks-4', look: { color: 'gray', icon: 'music' }, texts: id === 'blocks-4' ? { pt: { name: 'Velha' } } : {}, shown: [], start: {}, ...(id === 'blocks-4' || id === 'deep-cuts' || id === 'least-played' ? { definition: {} } : {}) }])),
        }
        expect(readRecipesDocument(published, { code: codeRecipesShape() }).ok).toBe(true)
        const { id } = addRecipe(draftOf(catalogOf(published), dictionary), blankRecipe())
        expect(id).toBe('blocks-5')
    })

    it('a copy of a recipe made of blocks keeps its blocks and look, and says «(cópia)»', () => {
        const copy = copyOf(fromCode().recipes['deep-cuts'], { pt: ' (cópia)', en: ' (copy)' })
        expect(copy.definition).toMatchObject({ skip: 3, take: 3, direction: 'top' })
        expect(copy.texts.pt.name).toBe('deep-cuts.name.pt (cópia)')
        expect(copy.texts.en.name).toBe('deep-cuts.name.en (copy)')
    })

    it('the builder refuses a recipe with no name, and one with the lengths crossed; no number is too large (F102 REQ-04)', () => {
        expect(builderProblem(blankRecipe())).toBe('name')
        const named = withRecipeTexts(blankRecipe(), 'Minha')
        expect(builderProblem(named)).toBeNull()
        expect(builderProblem({ ...named, definition: { ...named.definition!, skip: 10, take: 6 } })).toBeNull()
        expect(builderProblem({ ...named, definition: { ...named.definition!, skip: 40, take: 60, minSeconds: 3600, maxSeconds: 7200 } })).toBeNull()
        expect(builderProblem({ ...named, definition: { ...named.definition!, minSeconds: 120, maxSeconds: 120 } })).toBe('bounds')
    })
})

function withRecipeTexts(recipe: ReturnType<typeof blankRecipe>, name: string) {
    return { ...recipe, texts: { ...recipe.texts, pt: { ...recipe.texts.pt, name } } }
}

describe('what is saved: the published document (F82: saving publishes)', () => {
    it('passes the one validator, and leaves out the texts the dictionary already says', () => {
        const draft = withRecipe(fromCode(), 'top-n-popular', { texts: { pt: { name: 'Outro nome', description: 'top-n-popular.description.pt', badge: 'top-n-popular.badge.pt' }, en: { name: 'top-n-popular.name.en', description: 'top-n-popular.description.en', badge: 'top-n-popular.badge.en' } } })
        const document = documentOf(draft, dictionary)
        expect(document.recipes['top-n-popular'].texts).toEqual({ pt: { name: 'Outro nome' } })
        expect(document.recipes['mjrp-balanced-cascade'].texts).toEqual({})
        expect(readRecipesDocument({ _schemaVersion: 1, rev: 1, ...document }, { code: codeRecipesShape() }).ok).toBe(true)
    })

    it('a code recipe that is not made of blocks never carries blocks; a new one keeps all its texts', () => {
        const { draft } = addRecipe(fromCode(), withRecipeTexts(blankRecipe(), 'Minha'))
        const document = documentOf(draft, dictionary)
        expect(document.recipes['top-n-popular'].definition).toBeUndefined()
        expect(document.recipes['blocks-1'].definition).toBeDefined()
        expect(document.recipes['blocks-1'].texts.pt).toEqual({ name: 'Minha' })
    })
})

describe('F102 REQ-01: to configure is to configure - no ingredient is locked, but the skip of the balanced playlists', () => {
    it('every ingredient of every recipe of the code can be shown; only the skip of «mjrp-balanced-cascade» cannot', () => {
        const locked = fromCode().order.flatMap((id) => INGREDIENTS.filter((ingredient) => ingredientBlocked(ingredient, id)).map((ingredient) => `${id}:${ingredient}`))
        expect(locked).toEqual(['mjrp-balanced-cascade:skip'])
        expect(ingredientBlocked('skip', 'blocks-1')).toBeNull()
    })

    it('what the owner turned on is saved as it is, and the document passes the validator of the save', () => {
        let draft = fromCode()
        draft = withRecipe(draft, 'deep-cuts', { shown: [...INGREDIENTS], start: { trackCount: 5, rankingType: 'bea', skip: 4 } })
        draft = withRecipe(draft, 'least-played', { shown: ['skip', 'trackCount', 'rankingType'] })
        draft = withRecipe(draft, 'top-n-user', { shown: ['trackCount', 'skip'], start: { skip: 2 } })
        const document = documentOf(draft, dictionary)
        expect(document.recipes['deep-cuts'].shown).toEqual([...INGREDIENTS])
        expect(document.recipes['deep-cuts'].start).toEqual({ trackCount: 5, skip: 4, rankingType: 'bea' })
        expect(document.recipes['least-played'].shown).toEqual(['skip', 'trackCount', 'rankingType'])
        expect(document.recipes['top-n-user']).toMatchObject({ shown: ['trackCount', 'skip'], start: { skip: 2 } })
        expect(readRecipesDocument({ _schemaVersion: 1, rev: 1, ...document }, { code: codeRecipesShape(), whole: true })).toMatchObject({ ok: true, rejected: [] })
    })

    it('the balanced playlists: a skip put in the draft is never saved (its lock stays as it was)', () => {
        const draft = withRecipe(fromCode(), 'mjrp-balanced-cascade', { shown: ['duration', 'rankingType', 'skip'], start: { skip: 2 } })
        const document = documentOf(draft, dictionary)
        expect(document.recipes['mjrp-balanced-cascade'].shown).toEqual(['duration', 'rankingType'])
        expect(document.recipes['mjrp-balanced-cascade'].start).toEqual({})
    })
})
