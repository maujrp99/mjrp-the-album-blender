/**
 * F83 wave 7a: the look of a recipe card (models/recipeLooks.js), the table the hand-made card (components/blend/BlendRecipeCard.js)
 * had inside it (deleted with the Blend screen in wave 7b). Wave 7a proved the table equal to the card's; since the card left, the first test holds the values it had.
 */
import { describe, it, expect } from 'vitest'
import { getAllAlgorithms } from '../../public/js/algorithms/index.js'
import { recipeLooksOf, badgeClassOf, cardClassOf, cardsOf, looksOf } from '../../public/js/models/recipeLooks.js'
import { codeCatalog, catalogOf } from '../../public/js/algorithms/recipeCatalog.js'

describe('recipeLooks: the icon and the colors of a recipe', () => {
    it('are the ones of the hand-made card, for every recipe of the menu and for one the card did not know', () => {
        const TABLE = {
            'mjrp-balanced-cascade': ['Sparkles', 'from-amber-400', 'to-orange-500'],
            'top-n-popular': ['TrendingUp', 'from-green-500', 'to-emerald-600'],
            'top-n-acclaimed': ['Award', 'from-rose-500', 'to-orange-500'],
            'top-n-user': ['User', 'from-sky-500', 'to-blue-600'],
            'deep-cuts': ['Compass', 'from-violet-500', 'to-fuchsia-600'], // F92: Violeta of the closed list
            'least-played': ['TrendingDown', 'from-teal-600', 'to-cyan-700'], // F92: Água and «desce», as the approved prototype
            'gone-recipe': ['Music', 'from-gray-500', 'to-gray-600']
        }
        expect(getAllAlgorithms().map(recipe => recipe.id)).toEqual(Object.keys(TABLE).slice(0, 6))
        for (const [id, [icon, from, to]] of Object.entries(TABLE)) {
            const looks = recipeLooksOf(id)
            expect([looks.icon, looks.from, looks.to], id).toEqual([icon, from, to])
        }
    })

    it('a recipe that is chosen has its colors at 10 % written whole (Tailwind reads them in the source, nothing is put together at run time)', () => {
        expect(recipeLooksOf('top-n-popular')).toMatchObject({ from: 'from-green-500', to: 'to-emerald-600', fromTint: 'from-green-500/10', toTint: 'to-emerald-600/10' })
        expect(recipeLooksOf('gone-recipe')).toMatchObject({ icon: 'Music', fromTint: 'from-gray-500/10', toTint: 'to-gray-600/10' })
    })
})

describe('recipeLooks: the class of the badge (F92: the colour of the source, else of the recipe; never «recommended»)', () => {
    it.each([
        [{ badgeKind: 'spotify', color: 'violet' }, 'bg-green-500/20 text-green-400 font-semibold'],
        [{ badgeKind: 'bea', color: 'amber' }, 'bg-rose-500/20 text-rose-400 font-semibold'],
        [{ badgeKind: null, color: 'amber' }, 'bg-amber-400/20 text-amber-400 font-bold'],
        [{ badgeKind: null, color: 'sky' }, 'bg-sky-500/20 text-sky-400'],
        [{ badgeKind: null, color: 'fire' }, 'bg-orange-500/20 text-orange-400'],
        [{ color: 'chartreuse' }, 'bg-gray-500/20 text-gray-400']
    ])('%j', (recipe, expected) => {
        expect(badgeClassOf(recipe)).toBe(expected)
    })
})

describe('recipeLooks: the closed lists', () => {
    it('every colour and icon of shared/content/recipes.js has its classes and its drawing; an unknown one is gray, the music note', () => {
        expect(looksOf({ color: 'teal', icon: 'flame' })).toMatchObject({ icon: 'Flame', from: 'from-teal-600', to: 'to-cyan-700', color: 'teal' })
        expect(looksOf({ color: 'x', icon: 'y' })).toMatchObject({ icon: 'Music', from: 'from-gray-500', color: 'gray' })
    })
})

describe('recipeLooks: the class of the card', () => {
    const looks = recipeLooksOf('top-n-user')

    it('the chosen one has the ring and its gradient; the recommended one that is not chosen is amber; the others are plain', () => {
        expect(cardClassOf({ isSelected: true, isRecommended: false }, looks)).toBe('border-amber-400 bg-gradient-to-br from-sky-500/10 to-blue-600/10 ring-2 ring-orange-400 shadow-lg shadow-orange-400/20')
        expect(cardClassOf({ isSelected: false, isRecommended: true }, looks)).toBe('border-amber-400/40 bg-gradient-to-br from-amber-900/10 to-orange-900/5 hover:border-amber-400/60')
        expect(cardClassOf({ isSelected: false, isRecommended: false }, looks)).toBe('border-white/10 bg-white/5 hover:border-white/20 hover:bg-white/10')
    })
})

describe('recipeLooks: the recipes of the catalog as the cards take them', () => {
    it('keep the order of the catalog and carry what the card needs; the balanced recipe\'s own badge is amber, not «recommended»', () => {
        const cards = cardsOf(codeCatalog().recipes)
        expect(cards.map(card => card.id)).toEqual(['mjrp-balanced-cascade', 'top-n-popular', 'top-n-acclaimed', 'top-n-user', 'deep-cuts', 'least-played'])
        expect(cards[0]).toMatchObject({ id: 'mjrp-balanced-cascade', isRecommended: true, looks: { icon: 'Sparkles' }, badgeClass: 'bg-amber-400/20 text-amber-400 font-bold', fromCode: true })
        expect(cards.find(card => card.id === 'deep-cuts').badgeClass).toBe('bg-green-500/20 text-green-400 font-semibold')
        expect(cards.find(card => card.id === 'top-n-user').badgeClass).toBe('bg-sky-500/20 text-sky-400')
    })

    it('a recipe the owner made carries its own texts and its look; the badge follows its source', () => {
        const order = [...codeCatalog().recipes.map(recipe => recipe.id), 'blocks-1']
        const recipes = Object.fromEntries(codeCatalog().recipes.map(recipe => [recipe.id, { visible: true, look: recipe.look, texts: {}, shown: [], start: {}, ...(recipe.origin === 'blocks' ? { definition: recipe.definition } : {}) }]))
        recipes['blocks-1'] = { visible: true, look: { color: 'fire', icon: 'flame' }, texts: { pt: { name: 'Raras' } }, shown: [], start: {}, definition: { source: 'bea' } }
        const card = cardsOf(catalogOf({ _schemaVersion: 1, rev: 1, order, recommended: 'blocks-1', recipes }).recipes).at(-1)
        expect(card).toMatchObject({ id: 'blocks-1', isRecommended: true, fromCode: false, texts: { pt: { name: 'Raras' } }, looks: { icon: 'Flame' }, badgeClass: 'bg-rose-500/20 text-rose-400 font-semibold' })
    })
})
