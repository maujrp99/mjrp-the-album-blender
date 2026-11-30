/**
 * What the owner does to the recipes of the blend in the Painel, with no screen (F92, REQ-01, REQ-02, REQ-07): the list in the order of the
 * Blend screen, show and hide, ONE recommended - the recommended cannot be hidden and a hidden one cannot be recommended -, the look, the
 * ingredients and where each starts, the texts in the two languages, the blocks; a new recipe is born hidden at the end with an id never
 * used before; and what a save publishes (the document of shared/content/recipes.js). Pure.
 */
import { ingredientFits, nextRecipeId } from '@shared/content/recipes.js'
import { RECIPE_DEFAULTS, validateRecipeDefinition } from '@shared/content/recipeDefinition.js'

export type Locale = 'pt' | 'en'
export type TextField = 'name' | 'description' | 'badge'
export type RecipeTexts = Record<TextField, string>
export type StartValue = number | string
export const LOCALES: readonly Locale[] = ['pt', 'en']
export const TEXT_FIELDS: readonly TextField[] = ['name', 'description', 'badge']
export const INGREDIENTS = ['trackCount', 'skip', 'groupingStrategy', 'outputMode', 'duration', 'rankingType'] as const
export type Ingredient = (typeof INGREDIENTS)[number]

export interface Definition { source: string; direction: string; skip: number; take: number; minSeconds: number; maxSeconds: number; grouping: string }
export interface Look { color: string; icon: string }

export interface RecipeDraft {
    visible: boolean
    look: Look
    texts: Record<Locale, RecipeTexts>
    shown: Ingredient[]
    start: Partial<Record<Ingredient, StartValue>>
    /** The blocks, for a recipe made of blocks; null for a fixed recipe of the code. */
    definition: Definition | null
    origin: 'code' | 'blocks'
    fromCode: boolean
    /** Made in this visit of the Painel, not saved yet. */
    isNew?: boolean
}

export interface Draft {
    order: string[]
    recommended: string
    recipes: Record<string, RecipeDraft>
}

/** The words of a recipe of the code, as the site's dictionary of a language says them. */
export type Dictionary = (id: string, field: TextField, locale: Locale) => string

/** A recipe of the catalog (algorithms/recipeCatalog.js), as far as the Painel reads it. */
export interface CatalogRecipe {
    id: string
    fromCode: boolean
    origin: string
    visible: boolean
    look: Look
    texts: Partial<Record<string, Partial<Record<string, string>>>>
    shown: Partial<Record<string, boolean>>
    start: Partial<Record<string, StartValue>>
    definition: Definition | null
}
export interface Catalog { source?: string; reason?: string; rev?: number; recommended: string | null; recipes: CatalogRecipe[] }

const filled = (text: string | undefined): text is string => typeof text === 'string' && text.trim() !== ''
const EMPTY_TEXTS = (): Record<Locale, RecipeTexts> => ({ pt: { name: '', description: '', badge: '' }, en: { name: '', description: '', badge: '' } })

function textsOf(recipe: CatalogRecipe, dictionary: Dictionary): Record<Locale, RecipeTexts> {
    const texts = EMPTY_TEXTS()
    for (const locale of LOCALES) {
        for (const field of TEXT_FIELDS) {
            const own = recipe.texts?.[locale]?.[field]
            texts[locale][field] = filled(own) ? own : recipe.fromCode ? dictionary(recipe.id, field, locale) : ''
        }
    }
    return texts
}

/** The list as it was read: the catalog (published, or the code). */
export function draftOf(catalog: Catalog, dictionary: Dictionary): Draft {
    const recipes: Record<string, RecipeDraft> = {}
    for (const recipe of catalog.recipes) {
        recipes[recipe.id] = {
            visible: recipe.visible,
            look: { ...recipe.look },
            texts: textsOf(recipe, dictionary),
            shown: INGREDIENTS.filter((ingredient) => recipe.shown[ingredient]),
            start: { ...recipe.start },
            definition: recipe.origin === 'blocks' && recipe.definition ? { ...recipe.definition } : null,
            origin: recipe.origin === 'blocks' ? 'blocks' : 'code',
            fromCode: recipe.fromCode,
        }
    }
    return { order: catalog.recipes.map((recipe) => recipe.id), recommended: catalog.recommended ?? catalog.recipes[0]?.id ?? '', recipes }
}

/**
 * Why an ingredient cannot be shown for a recipe, or null when it can. F102 (REQ-01): to configure is to configure - every ingredient of
 * every recipe can, but the ones of the recipes that keep a lock (shared/content/recipes.js `LOCKED_INGREDIENTS`: the skip of the balanced playlists).
 */
export function ingredientBlocked(ingredient: Ingredient, id: string): 'locked' | null {
    return ingredientFits(ingredient, id) ? null : 'locked'
}

/** A recipe made of blocks that skips from the top: a new one is born with the slider of its skip shown (REQ-10 of F92). */
export const skipsFromTheTop = (recipe: RecipeDraft): boolean => Boolean(recipe.definition && recipe.definition.direction === 'top' && recipe.definition.skip > 0)

export function moveRecipe(draft: Draft, from: number, to: number): Draft {
    if (from === to || from < 0 || to < 0 || from >= draft.order.length || to >= draft.order.length) return draft
    const order = [...draft.order]
    const [id] = order.splice(from, 1)
    order.splice(to, 0, id)
    return { ...draft, order }
}

export function withRecipe(draft: Draft, id: string, change: Partial<RecipeDraft>): Draft {
    return { ...draft, recipes: { ...draft.recipes, [id]: { ...draft.recipes[id], ...change } } }
}

/** Show or hide; the recommended cannot be hidden (the screen would lose its badge). */
export function setVisible(draft: Draft, id: string, visible: boolean): { draft: Draft; refused?: 'recommended' } {
    if (!visible && draft.recommended === id) return { draft, refused: 'recommended' }
    return { draft: withRecipe(draft, id, { visible }) }
}

/** Recommend; a hidden recipe cannot be (the badge would be on a card nobody sees). */
export function recommend(draft: Draft, id: string): { draft: Draft; refused?: 'hidden' } {
    if (!draft.recipes[id]?.visible) return { draft, refused: 'hidden' }
    return { draft: { ...draft, recommended: id } }
}

/** A new recipe made of blocks, in blank: Spotify, from the top, skip 0, take 3; gray, the music note; no name yet. */
export function blankRecipe(): RecipeDraft {
    return {
        visible: false, look: { color: 'gray', icon: 'music' }, texts: EMPTY_TEXTS(), shown: ['groupingStrategy', 'outputMode'], start: {},
        definition: { ...RECIPE_DEFAULTS }, origin: 'blocks', fromCode: false,
    }
}

/** A new recipe that starts as a copy of one made of blocks: its blocks, look and ingredients, the names marked as a copy (`mark`, the dictionary's word in each language). */
export function copyOf(recipe: RecipeDraft, mark: Record<Locale, string>): RecipeDraft {
    const texts = EMPTY_TEXTS()
    for (const locale of LOCALES) {
        texts[locale] = { ...recipe.texts[locale], name: filled(recipe.texts[locale].name) ? `${recipe.texts[locale].name}${mark[locale]}` : '' }
    }
    return { ...blankRecipe(), look: { ...recipe.look }, texts, shown: [...recipe.shown], start: { ...recipe.start }, definition: { ...(recipe.definition ?? RECIPE_DEFAULTS) } }
}

/** A recipe joins the list: at the end, hidden, with an id never used (a recipe is never deleted, so the list holds every id ever taken). */
export function addRecipe(draft: Draft, recipe: RecipeDraft): { draft: Draft; id: string } {
    const id = nextRecipeId(draft.order)
    return { draft: { ...draft, order: [...draft.order, id], recipes: { ...draft.recipes, [id]: { ...recipe, visible: false, origin: 'blocks', fromCode: false, isNew: true } } }, id }
}

/** What the builder refuses: blocks the validator refuses (F102 REQ-04: only the lengths crossed, from this builder), or a recipe with no name in either language. */
export function builderProblem(recipe: RecipeDraft): 'bounds' | 'name' | null {
    if (!recipe.definition || !validateRecipeDefinition(recipe.definition).ok) return 'bounds'
    return LOCALES.some((locale) => filled(recipe.texts[locale].name)) ? null : 'name'
}

const same = (one: unknown, other: unknown) => JSON.stringify(one) === JSON.stringify(other)

/** How many things differ from what was read: the order, the recommended, each recipe. */
export function changesOf(saved: Draft, draft: Draft): number {
    let count = same(saved.order, draft.order) ? 0 : 1
    if (saved.recommended !== draft.recommended) count += 1
    for (const id of draft.order) if (!same(saved.recipes[id], draft.recipes[id])) count += 1
    return count
}

type PublishedTexts = Partial<Record<Locale, Partial<RecipeTexts>>>

/** The texts a save writes: the ones the owner wrote; for a recipe of the code, not the ones the dictionary already says. */
function textsToSave(id: string, recipe: RecipeDraft, dictionary: Dictionary): PublishedTexts {
    const texts: PublishedTexts = {}
    for (const locale of LOCALES) {
        const fields = Object.fromEntries(TEXT_FIELDS
            .map((field) => [field, recipe.texts[locale][field].trim()] as const)
            .filter(([field, text]) => text !== '' && !(recipe.fromCode && text === dictionary(id, field, locale))))
        if (Object.keys(fields).length) texts[locale] = fields
    }
    return texts
}

/** What a save publishes: the document of shared/content/recipes.js, without `_schemaVersion` and `rev` (the repository writes them). */
export function documentOf(draft: Draft, dictionary: Dictionary) {
    const recipes = Object.fromEntries(draft.order.map((id) => {
        const recipe = draft.recipes[id]
        const shown = recipe.shown.filter((ingredient) => !ingredientBlocked(ingredient, id))
        const start = Object.fromEntries(shown.filter((ingredient) => recipe.start[ingredient] !== undefined).map((ingredient) => [ingredient, recipe.start[ingredient]]))
        return [id, {
            visible: recipe.visible, look: { color: recipe.look.color, icon: recipe.look.icon }, texts: textsToSave(id, recipe, dictionary), shown, start,
            ...(recipe.origin === 'blocks' && recipe.definition ? { definition: { ...recipe.definition } } : {}),
        }]
    }))
    return { order: [...draft.order], recommended: draft.recommended, recipes }
}
