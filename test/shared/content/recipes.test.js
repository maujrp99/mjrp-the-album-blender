/**
 * F92 TASK-05, TASK-06, TASK-08 (REQ-01, REQ-02, REQ-03, REQ-06, REQ-07): the published document of the recipes of the blend
 * (`published/recipes`) and its one validator. The Painel checks it before saving and the site checks it again on reading: one
 * rule in the two places. A document whose FRAME is out of shape is refused WHOLE and the Blend screen keeps the recipes of the code;
 * a recipe out of shape is refused alone when the site reads (ADR-0025, F99) and refuses the whole document when the Painel saves.
 */
import { describe, it, expect } from 'vitest'
import {
    RECIPE_COLORS, RECIPE_ICONS, RECIPE_INGREDIENTS, RECIPES_LIMITS,
    readRecipesDocument, buildRecipesSave, sameRecipes, nextRecipeId, keepsEveryRecipe, LOCKED_INGREDIENTS, shownFits
} from '../../../shared/content/recipes.js'

const CODE = { 'mjrp-balanced-cascade': { blocks: false }, 'top-n-popular': { blocks: false }, 'deep-cuts': { blocks: true } }
const look = (color = 'amber', icon = 'sparkles') => ({ color, icon })
const entry = (over = {}) => ({ visible: true, look: look(), texts: {}, shown: ['duration'], start: {}, ...over })
const doc = (over = {}) => ({
    _schemaVersion: 1,
    rev: 3,
    order: ['mjrp-balanced-cascade', 'top-n-popular', 'deep-cuts'],
    recommended: 'mjrp-balanced-cascade',
    recipes: {
        'mjrp-balanced-cascade': entry(),
        'top-n-popular': entry({ look: look('green', 'trending-up'), shown: ['trackCount', 'groupingStrategy'], start: { trackCount: 5 } }),
        'deep-cuts': entry({ look: look('violet', 'compass'), shown: ['skip', 'groupingStrategy'], definition: { source: 'spotify', direction: 'top', skip: 3, take: 3, minSeconds: 0, grouping: 'by_album' } })
    },
    ...over
})
/** As the Painel's save checks: one refused recipe refuses the document. */
const read = (data) => readRecipesDocument(data, { code: CODE, whole: true })
/** As the site reads: each recipe by itself. */
const readEach = (data) => readRecipesDocument(data, { code: CODE })

describe('the closed lists of the look (REQ-02) and the ingredients', () => {
    it('8 colours and 10 icons, as the design system lists them', () => {
        expect(RECIPE_COLORS).toEqual(['amber', 'green', 'rose', 'sky', 'violet', 'teal', 'fire', 'gray', 'red', 'orange', 'yellow', 'lime', 'blue', 'purple'])
        expect(RECIPE_ICONS).toEqual(['sparkles', 'trending-up', 'award', 'user', 'compass', 'trending-down', 'disc', 'music', 'headphones', 'flame', 'scissors'])
    })
    it('the six ingredients of the Blend screen', () => {
        expect(RECIPE_INGREDIENTS).toEqual(['trackCount', 'skip', 'groupingStrategy', 'outputMode', 'duration', 'rankingType'])
    })
    it('at most 40 recipes and 64 KB', () => {
        expect(RECIPES_LIMITS.recipes).toBe(40)
        expect(RECIPES_LIMITS.bytes).toBe(64 * 1024)
    })
})

describe('reading the published document', () => {
    it('a document in shape is read: the order, the recommended, each recipe', () => {
        const result = read(doc())
        expect(result.ok).toBe(true)
        expect(result.rev).toBe(3)
        expect(result.order).toEqual(['mjrp-balanced-cascade', 'top-n-popular', 'deep-cuts'])
        expect(result.recommended).toBe('mjrp-balanced-cascade')
        expect(result.recipes['top-n-popular'].start).toEqual({ trackCount: 5 })
    })

    it('a document that is not a map, or misses a field, is refused', () => {
        expect(read(null).ok).toBe(false)
        expect(read([]).ok).toBe(false)
        const { order: _order, ...noOrder } = doc()
        expect(read(noOrder).ok).toBe(false)
    })

    it('the order must hold each recipe once, and no other', () => {
        expect(read(doc({ order: ['mjrp-balanced-cascade', 'top-n-popular'] }))).toMatchObject({ ok: false, reason: 'order' })
        expect(read(doc({ order: ['mjrp-balanced-cascade', 'top-n-popular', 'deep-cuts', 'deep-cuts'] }))).toMatchObject({ ok: false, reason: 'order' })
    })

    it('the recommended is one of the recipes, and it is visible (the recommended cannot be hidden)', () => {
        expect(read(doc({ recommended: 'nobody' }))).toMatchObject({ ok: false, reason: 'recommended' })
        const hidden = doc()
        hidden.recipes['mjrp-balanced-cascade'].visible = false
        expect(read(hidden)).toMatchObject({ ok: false, reason: 'recommended' })
    })

    it('a look out of the closed lists is refused', () => {
        const bad = doc()
        bad.recipes['top-n-popular'].look = look('chartreuse', 'trending-up')
        expect(read(bad)).toMatchObject({ ok: false, reason: 'look', id: 'top-n-popular' })
        const badIcon = doc()
        badIcon.recipes['top-n-popular'].look = look('green', 'skull')
        expect(read(badIcon)).toMatchObject({ ok: false, reason: 'look' })
    })

    it('a starting value out of its options is refused; an ingredient that is not on the list too', () => {
        const bad = doc()
        bad.recipes['top-n-popular'].start = { trackCount: 11 }
        expect(read(bad)).toMatchObject({ ok: false, reason: 'start' })
        const unknown = doc()
        unknown.recipes['top-n-popular'].shown = ['colour']
        expect(read(unknown)).toMatchObject({ ok: false, reason: 'shown' })
    })

    it('F102 REQ-01: any recipe may show any ingredient - a recipe made of blocks the Top #, the source and the skip, a «Top N» the skip', () => {
        const free = doc()
        free.recipes['deep-cuts'].shown = [...RECIPE_INGREDIENTS]
        free.recipes['top-n-popular'].shown = [...RECIPE_INGREDIENTS]
        const result = read(free)
        expect(result).toMatchObject({ ok: true, rejected: [] })
        expect(result.recipes['deep-cuts'].shown).toEqual(RECIPE_INGREDIENTS)
        // a recipe made of blocks that does not skip from the top may show the skip too
        const bottom = doc()
        bottom.recipes['deep-cuts'].definition = { source: 'bea', direction: 'bottom', skip: 0, take: 3 }
        expect(read(bottom)).toMatchObject({ ok: true, rejected: [] })
    })

    it('F102 REQ-01: the balanced playlists keep their lock - they never show the skip, on reading and on saving', () => {
        expect(LOCKED_INGREDIENTS).toEqual({ 'mjrp-balanced-cascade': ['skip'] })
        expect(shownFits(['duration', 'rankingType', 'trackCount'], 'mjrp-balanced-cascade')).toBe(true)
        expect(shownFits(['skip'], 'mjrp-balanced-cascade')).toBe(false)
        expect(shownFits(['skip'], 'top-n-user')).toBe(true)
        const bad = doc()
        bad.recipes['mjrp-balanced-cascade'].shown = ['duration', 'skip']
        expect(readRecipesDocument(bad, { code: CODE, whole: true })).toMatchObject({ ok: false, reason: 'shown', id: 'mjrp-balanced-cascade' })
    })

    it('a definition the validator refuses (the lengths crossed, a take of 0) refuses the WHOLE document (the code goes on)', () => {
        const bad = doc()
        bad.recipes['deep-cuts'].definition = { source: 'spotify', direction: 'top', skip: 3, take: 3, minSeconds: 200, maxSeconds: 100 }
        expect(read(bad)).toMatchObject({ ok: false, reason: 'definition', id: 'deep-cuts' })
        bad.recipes['deep-cuts'].definition = { source: 'spotify', direction: 'top', skip: 3, take: 0 }
        expect(read(bad)).toMatchObject({ ok: false, reason: 'definition', id: 'deep-cuts' })
    })

    it('F102 REQ-04: a definition past the old ceilings (skip 10 with take 6; skip 40, take 60, an hour and three) is read', () => {
        const far = doc()
        far.recipes['deep-cuts'].definition = { source: 'spotify', direction: 'top', skip: 10, take: 6 }
        expect(read(far).ok).toBe(true)
        far.recipes['deep-cuts'].definition = { source: 'spotify', direction: 'top', skip: 40, take: 60, minSeconds: 3600, maxSeconds: 10800 }
        expect(read(far).ok).toBe(true)
    })

    it('a recipe that is not in the code must bring its blocks; a fixed recipe of the code cannot be given blocks', () => {
        const fresh = doc({ order: [...doc().order, 'blocks-1'] })
        fresh.recipes['blocks-1'] = entry({ visible: false, texts: { pt: { name: 'Minha' } } })
        expect(read(fresh)).toMatchObject({ ok: false, reason: 'definition', id: 'blocks-1' })
        const fixed = doc()
        fixed.recipes['top-n-popular'].definition = { source: 'bea' }
        expect(read(fixed)).toMatchObject({ ok: false, reason: 'definition', id: 'top-n-popular' })
    })

    it('a new recipe has a name in at least one language', () => {
        const fresh = doc({ order: [...doc().order, 'blocks-1'] })
        fresh.recipes['blocks-1'] = entry({ visible: false, shown: ['groupingStrategy'], definition: { take: 4 }, texts: { pt: { name: '  ' } } })
        expect(read(fresh)).toMatchObject({ ok: false, reason: 'name', id: 'blocks-1' })
        fresh.recipes['blocks-1'].texts = { en: { name: 'Mine' } }
        expect(read(fresh).ok).toBe(true)
    })

    it('texts are plain and short: a name over 80, a control character, are refused', () => {
        const long = doc()
        long.recipes['top-n-popular'].texts = { pt: { name: 'x'.repeat(81) } }
        expect(read(long)).toMatchObject({ ok: false, reason: 'texts' })
        const control = doc()
        control.recipes['top-n-popular'].texts = { en: { badge: 'A\u0007' } }
        expect(read(control)).toMatchObject({ ok: false, reason: 'texts' })
    })

    it('an id that is not a short name is refused', () => {
        const bad = doc({ order: [...doc().order, 'Bad Id'] })
        bad.recipes['Bad Id'] = entry({ definition: {} })
        expect(read(bad)).toMatchObject({ ok: false, reason: 'id' })
    })

    it('a document over 64 KB is refused', () => {
        const big = doc()
        big.recipes['top-n-popular'].texts = { pt: { description: 'x'.repeat(300) } }
        const ids = Array.from({ length: 36 }, (_, i) => `blocks-${i + 1}`)
        ids.forEach(id => { big.recipes[id] = entry({ visible: false, definition: {}, texts: { pt: { name: 'n', description: '𝄞'.repeat(300) }, en: { name: 'n', description: '𝄞'.repeat(300) } } }) })
        big.order = [...big.order, ...ids]
        expect(read(big)).toMatchObject({ ok: false, reason: 'size' })
    })
})

describe('the site reads each recipe by itself (ADR-0025; F99): one it refuses never takes the others down', () => {
    const blocks = { source: 'spotify', direction: 'top', skip: 0, take: 3, minSeconds: 0, grouping: 'by_album' }
    const made = (over = {}) => entry({ texts: { pt: { name: 'Minha' } }, shown: ['groupingStrategy'], definition: { ...blocks }, ...over })
    const withRecipe = (id, recipe, over = {}) => {
        const base = doc()
        return { ...base, order: [...base.order, id], recipes: { ...base.recipes, [id]: recipe }, ...over }
    }

    it('a recipe «of the future» (a source this reader cannot name) is refused ALONE, named, and the others are read', () => {
        const result = readEach(withRecipe('blocks-1', made({ definition: { ...blocks, source: 'future:thing' } })))
        expect(result.ok).toBe(true)
        expect(result.order).toEqual(['mjrp-balanced-cascade', 'top-n-popular', 'deep-cuts'])
        expect(Object.keys(result.recipes)).toEqual(['mjrp-balanced-cascade', 'top-n-popular', 'deep-cuts'])
        expect(result.rejected).toEqual([{ id: 'blocks-1', reason: 'definition' }])
        expect(result.recommended).toBe('mjrp-balanced-cascade')
    })

    it('a recipe with a field or a block of a newer site is refused alone too', () => {
        expect(readEach(withRecipe('blocks-1', made({ sinceVersion: 2 }))).rejected).toEqual([{ id: 'blocks-1', reason: 'recipe' }])
        expect(readEach(withRecipe('blocks-1', made({ definition: { ...blocks, mood: 'calm' } }))).rejected).toEqual([{ id: 'blocks-1', reason: 'definition' }])
    })

    it('a document with no refused recipe says so: `rejected` is empty', () => {
        expect(readEach(doc()).rejected).toEqual([])
    })

    it('the recommended one refused alone: the first shown recipe left takes the mark', () => {
        const result = readEach(withRecipe('blocks-1', made({ definition: { ...blocks, source: 'future:thing' } }), { recommended: 'blocks-1' }))
        expect(result.ok).toBe(true)
        expect(result.recommended).toBe('mjrp-balanced-cascade')
    })

    it('every recipe refused, or no shown recipe left: the document is refused, and the code goes on', () => {
        const bad = entry({ look: look('pink') })
        expect(readEach({ ...doc(), order: ['top-n-popular'], recommended: 'top-n-popular', recipes: { 'top-n-popular': bad } })).toEqual({ ok: false, reason: 'look', id: 'top-n-popular' })
        const hidden = withRecipe('blocks-1', made({ definition: { ...blocks, take: 0 } }), { recommended: 'blocks-1' })
        Object.keys(hidden.recipes).forEach(id => { if (id !== 'blocks-1') hidden.recipes[id] = { ...hidden.recipes[id], visible: false } })
        expect(readEach(hidden)).toEqual({ ok: false, reason: 'recommended' })
    })

    it('the frame is still checked whole: the order, the ids, a recommended that is hidden', () => {
        expect(readEach({ ...doc(), order: ['top-n-popular'] }).ok).toBe(false)
        expect(readEach({ ...doc(), recommended: 'nobody' }).ok).toBe(false)
    })

    it('who saves checks whole: the same document is refused, with the recipe and why', () => {
        expect(read(withRecipe('blocks-1', made({ definition: { ...blocks, source: 'future:thing' } })))).toEqual({ ok: false, reason: 'definition', id: 'blocks-1' })
    })
})

describe('the save: rev, previous, and ids never deleted (REQ-07)', () => {
    it('the first save is rev 1 and has nothing earlier', () => {
        const { data, previous, changed } = buildRecipesSave(null, read(doc()))
        expect(data.rev).toBe(1)
        expect(data._schemaVersion).toBe(1)
        expect(Object.keys(data).sort()).toEqual(['_schemaVersion', 'order', 'recipes', 'recommended', 'rev'])
        expect(previous).toEqual({ order: null, recommended: null, recipes: {} })
        expect(changed).toContain('order')
    })

    it('a later save keeps the earlier value of what it changed, and only that', () => {
        const live = doc()
        const next = read(doc({ order: ['top-n-popular', 'mjrp-balanced-cascade', 'deep-cuts'] }))
        const { data, previous, changed } = buildRecipesSave(live, next)
        expect(data.rev).toBe(4)
        expect(changed).toEqual(['order'])
        expect(previous.order).toEqual(live.order)
        expect(previous.recipes).toEqual({})
    })

    it('a save that would drop a published recipe is refused: a recipe is never deleted, only hidden', () => {
        const live = doc()
        const dropped = { ...read(doc()), order: ['mjrp-balanced-cascade', 'top-n-popular'] }
        delete dropped.recipes['deep-cuts']
        expect(keepsEveryRecipe(live, dropped)).toBe(false)
        expect(() => buildRecipesSave(live, dropped)).toThrow(/never deleted/)
    })

    it('the same recipes are the same, whatever the order of the keys', () => {
        const one = read(doc())
        const other = read(JSON.parse(JSON.stringify(doc())))
        expect(sameRecipes(one, other)).toBe(true)
        other.recipes['deep-cuts'].visible = false
        expect(sameRecipes(one, other)).toBe(false)
    })
})

describe('the id of a new recipe is never one used before (REQ-07)', () => {
    it('is blocks-<n>, one past the highest ever taken', () => {
        expect(nextRecipeId(['mjrp-balanced-cascade', 'deep-cuts'])).toBe('blocks-1')
        expect(nextRecipeId(['blocks-1', 'blocks-7', 'blocks-3'])).toBe('blocks-8')
    })
})
