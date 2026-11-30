/**
 * recipeLooks - how a recipe card of the blend looks (F83 wave 7a; F92): the closed lists of colours and icons a recipe takes its look from
 * (shared/content/recipes.js, docs/specs/design-system.md «Receitas da mistura»), the look of each recipe of the code, the class of its badge
 * and of the card, and the recipes of the catalog as the cards take them. Pure: no drawing.
 *
 * Every class is written whole, here, so that Tailwind finds it in the source (the hand-made card put the two colors together with a «/10» at run time
 * and needed a safelist for it). A recipe the table does not know gets the music note and gray.
 */

/** colour of the closed list -> its gradient (`from`, `to`), the same two at 10 % (`fromTint`, `toTint`), and its badge at 20 %. */
const COLORS = Object.freeze({
    amber: { from: 'from-amber-400', to: 'to-orange-500', fromTint: 'from-amber-400/10', toTint: 'to-orange-500/10', badge: 'bg-amber-400/20 text-amber-400 font-bold' },
    green: { from: 'from-green-500', to: 'to-emerald-600', fromTint: 'from-green-500/10', toTint: 'to-emerald-600/10', badge: 'bg-green-500/20 text-green-400' },
    rose: { from: 'from-rose-500', to: 'to-orange-500', fromTint: 'from-rose-500/10', toTint: 'to-orange-500/10', badge: 'bg-rose-500/20 text-rose-400' },
    sky: { from: 'from-sky-500', to: 'to-blue-600', fromTint: 'from-sky-500/10', toTint: 'to-blue-600/10', badge: 'bg-sky-500/20 text-sky-400' },
    // F92: three new colours (Violeta #8b5cf6 → #c026d3, Água #0d9488 → #0e7490, Fogo #f97316 → #dc2626)
    violet: { from: 'from-violet-500', to: 'to-fuchsia-600', fromTint: 'from-violet-500/10', toTint: 'to-fuchsia-600/10', badge: 'bg-violet-500/20 text-violet-300' },
    teal: { from: 'from-teal-600', to: 'to-cyan-700', fromTint: 'from-teal-600/10', toTint: 'to-cyan-700/10', badge: 'bg-teal-600/20 text-teal-300' },
    fire: { from: 'from-orange-500', to: 'to-red-600', fromTint: 'from-orange-500/10', toTint: 'to-red-600/10', badge: 'bg-orange-500/20 text-orange-400' },
    gray: { from: 'from-gray-500', to: 'to-gray-600', fromTint: 'from-gray-500/10', toTint: 'to-gray-600/10', badge: 'bg-gray-500/20 text-gray-400' },
    // the second row of tones (MJRP, 2026-11-30: «vermelho, laranja, amarelo, verde, azul e roxo»): one hue each, darker at the end
    red: { from: 'from-red-500', to: 'to-red-700', fromTint: 'from-red-500/10', toTint: 'to-red-700/10', badge: 'bg-red-500/20 text-red-400' },
    orange: { from: 'from-orange-400', to: 'to-orange-600', fromTint: 'from-orange-400/10', toTint: 'to-orange-600/10', badge: 'bg-orange-400/20 text-orange-300' },
    yellow: { from: 'from-yellow-300', to: 'to-yellow-500', fromTint: 'from-yellow-300/10', toTint: 'to-yellow-500/10', badge: 'bg-yellow-400/20 text-yellow-300' },
    lime: { from: 'from-lime-400', to: 'to-green-600', fromTint: 'from-lime-400/10', toTint: 'to-green-600/10', badge: 'bg-lime-400/20 text-lime-300' },
    blue: { from: 'from-blue-500', to: 'to-indigo-700', fromTint: 'from-blue-500/10', toTint: 'to-indigo-700/10', badge: 'bg-blue-500/20 text-blue-300' },
    purple: { from: 'from-purple-500', to: 'to-purple-800', fromTint: 'from-purple-500/10', toTint: 'to-purple-800/10', badge: 'bg-purple-500/20 text-purple-300' }
})

/** icon of the closed list -> the name the Icon of the site draws it by. */
export const ICON_NAMES = Object.freeze({
    sparkles: 'Sparkles', 'trending-up': 'TrendingUp', award: 'Award', user: 'User', compass: 'Compass',
    'trending-down': 'TrendingDown', disc: 'Disc', music: 'Music', headphones: 'Headphones', flame: 'Flame', scissors: 'Scissors'
})

/** The look of each recipe of the code (the owner may change it in the Painel). */
export const CODE_LOOKS = Object.freeze({
    'mjrp-balanced-cascade': { color: 'amber', icon: 'sparkles' },
    'top-n-popular': { color: 'green', icon: 'trending-up' }, // Spotify green
    'top-n-acclaimed': { color: 'rose', icon: 'award' }, // BestEverAlbums red and orange
    'top-n-user': { color: 'sky', icon: 'user' }, // the person's blue
    'deep-cuts': { color: 'violet', icon: 'compass' }, // F92: digging past the hits
    'least-played': { color: 'teal', icon: 'trending-down' } // F92: the opposite of the top
})

const UNKNOWN = Object.freeze({ color: 'gray', icon: 'music' })

/**
 * The classes and the icon of a look of the closed lists (an unknown colour or icon is gray, the music note).
 * @param {{ color: string, icon: string }} look
 * @returns {{ icon: string, from: string, to: string, fromTint: string, toTint: string, color: string }}
 */
export function looksOf(look) {
    const color = COLORS[look?.color] ? look.color : 'gray'
    const { from, to, fromTint, toTint } = COLORS[color]
    return { icon: ICON_NAMES[look?.icon] || 'Music', from, to, fromTint, toTint, color }
}

/** The look of a recipe of the code by its id. */
export const recipeLooksOf = (id) => looksOf(CODE_LOOKS[id] || UNKNOWN)

/**
 * The class of the little label on a card: the colour of the source (SPOTIFY green, BEA rose), else the colour of the recipe at 20 %.
 * It never says «recommended»: that is the one badge of the screen (F92, REQ-03).
 * @param {{ badgeKind?: string|null, color?: string }} recipe
 * @returns {string}
 */
export function badgeClassOf({ badgeKind, color }) {
    if (badgeKind === 'spotify') return 'bg-green-500/20 text-green-400 font-semibold'
    if (badgeKind === 'bea') return 'bg-rose-500/20 text-rose-400 font-semibold'
    return (COLORS[color] || COLORS.gray).badge
}

/**
 * The class of a card by its state: the chosen one has the ring and the gradient of its recipe, the recommended one that is not chosen is amber.
 * @param {{ isSelected: boolean, isRecommended: boolean }} state
 * @param {ReturnType<typeof looksOf>} looks
 * @returns {string}
 */
export function cardClassOf({ isSelected, isRecommended }, looks) {
    if (isSelected) return `border-amber-400 bg-gradient-to-br ${looks.fromTint} ${looks.toTint} ring-2 ring-orange-400 shadow-lg shadow-orange-400/20`
    if (isRecommended) return 'border-amber-400/40 bg-gradient-to-br from-amber-900/10 to-orange-900/5 hover:border-amber-400/60'
    return 'border-white/10 bg-white/5 hover:border-white/20 hover:bg-white/10'
}

/** Which source colours the badge: a recipe of blocks by its own source, a recipe of the code by the code it carries. */
const KIND_OF_BADGE = Object.freeze({ SPOTIFY: 'spotify', BEA: 'bea' })
const badgeKindOf = (recipe) => (recipe.definition ? recipe.definition.source : KIND_OF_BADGE[recipe.badge] ?? null)

/**
 * The recipes of the catalog (algorithms/recipeCatalog.js) as the cards take them: what a card needs, the texts the owner published
 * (the screen says the others by the dictionary).
 * @param {Array<{ id: string, isRecommended?: boolean, look?: { color: string, icon: string }, badge?: string, definition?: { source: string }|null, texts?: Record<string, Record<string, string>>, fromCode?: boolean }>} recipes
 */
export const cardsOf = (recipes) => recipes.map((recipe) => {
    const looks = looksOf(recipe.look)
    return {
        id: recipe.id,
        isRecommended: Boolean(recipe.isRecommended),
        looks,
        badgeClass: badgeClassOf({ badgeKind: badgeKindOf(recipe), color: looks.color }),
        hasBadge: Boolean(recipe.badge) || !recipe.fromCode,
        texts: recipe.texts || {},
        fromCode: recipe.fromCode !== false
    }
})
