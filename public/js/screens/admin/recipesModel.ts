/**
 * What the owner does to the recipes of the blend in the Painel, with no screen (F92, REQ-01, REQ-02, REQ-07): the list in the order of the
 * Blend screen, show and hide, ONE recommended - the recommended cannot be hidden and a hidden one cannot be recommended -, the look, the
 * ingredients and where each starts, the texts in the two languages, the blocks; a new recipe is born hidden at the end with an id never
 * used before; and what a save publishes (the document of shared/content/recipes.js). Pure.
 */
import { RECIPES_LIMITS, ingredientFits, nextRecipeId } from '@shared/content/recipes.js'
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
    /** F104: born of «Duplicar» in this visit; until it is saved it can be taken off the list by itself. */
    isCopy?: boolean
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

/** The blocks a recipe of the code is written in, or null when it does not fit in blocks (algorithms/recipeCatalog.js `codeBlocksOf`). */
export type CodeBlocks = (id: string) => Definition | null

/** The blocks a copy of a recipe starts from: its own, else the ones the code writes it in (a «Top N»); null: it cannot be duplicated. */
export const blocksToCopy = (draft: Draft, id: string, codeBlocks: CodeBlocks): Definition | null => draft.recipes[id]?.definition ?? codeBlocks(id)

/** A name cut so that it still fits the limit of the document with the mark of a copy after it. */
const roomFor = (name: string, mark: string): string => Array.from(name).slice(0, RECIPES_LIMITS.name - Array.from(mark).length).join('')

/** The mark of the n-th copy: « (cópia)», then « (cópia 2)», « (cópia 3)»… (the number goes inside the mark's parenthesis). */
const numbered = (mark: string, n: number): string => (n < 2 ? mark : mark.replace(/\)\s*$/, ` ${n})`))

/** Whether a recipe of the list already has this name in this language. */
const nameTaken = (draft: Draft, locale: Locale, name: string): boolean => name !== '' && draft.order.some((one) => draft.recipes[one].texts[locale].name.trim() === name.trim())

/** The names of a copy, cut to fit, with the first mark that leaves no two recipes of the list with the same name in either language. */
function copyNames(draft: Draft, recipe: RecipeDraft, mark: Record<Locale, string>): { names: Record<Locale, string>; marks: Record<Locale, string> } {
    for (let n = 1; ; n += 1) {
        const marks = { pt: numbered(mark.pt, n), en: numbered(mark.en, n) }
        const names = { pt: roomFor(recipe.texts.pt.name, marks.pt), en: roomFor(recipe.texts.en.name, marks.en) }
        if (!LOCALES.some((locale) => filled(names[locale]) && nameTaken(draft, locale, `${names[locale]}${marks[locale]}`))) return { names, marks }
    }
}

/**
 * F104 (REQ-01, REQ-02): a recipe of the list duplicated - the copy right below the original, hidden, new and not saved, with an id never
 * used, «(cópia)» in its names («(cópia 2)»… when that name is on the list already), the same look, shown ingredients and starts, and the
 * same blocks (a «Top N» of the code: the blocks the code writes it in). The shuffle is not a grouping of a recipe made of blocks: a start
 * on it is left out. null when there are no blocks to copy.
 */
export function duplicateRecipe(draft: Draft, id: string, mark: Record<Locale, string>, codeBlocks: CodeBlocks): { draft: Draft; id: string } | null {
    const definition = blocksToCopy(draft, id, codeBlocks)
    if (!definition) return null
    const recipe = draft.recipes[id]
    const { names, marks } = copyNames(draft, recipe, mark)
    const texts = { pt: { ...recipe.texts.pt, name: names.pt }, en: { ...recipe.texts.en, name: names.en } }
    const copy = copyOf({ ...recipe, texts, definition }, marks)
    if (copy.start.groupingStrategy === 'shuffle') delete copy.start.groupingStrategy
    const added = addRecipe(draft, { ...copy, isCopy: true })
    return { draft: { ...added.draft, order: draft.order.flatMap((one) => (one === id ? [one, added.id] : [one])) }, id: added.id }
}

/** F104: whether a recipe is a copy made in this visit and not saved yet - the only kind that leaves the list (a saved recipe is never deleted, REQ-07 of F92). */
export const isUnsavedCopy = (recipe: RecipeDraft | undefined): boolean => Boolean(recipe?.isNew && recipe.isCopy)

/** F104: an unsaved copy taken off the list by itself, the other changes kept. null: not an unsaved copy, or it is the recommended (recommend another first). */
export function removeCopy(draft: Draft, id: string): Draft | null {
    if (!isUnsavedCopy(draft.recipes[id]) || draft.recommended === id) return null
    return { ...draft, order: draft.order.filter((one) => one !== id), recipes: Object.fromEntries(Object.entries(draft.recipes).filter(([one]) => one !== id)) }
}

/** What the builder refuses: blocks the validator refuses (F102 REQ-04: only the lengths crossed, from this builder), or a recipe with no name in either language. */
export function builderProblem(recipe: RecipeDraft): 'bounds' | 'name' | null {
    if (!recipe.definition || !validateRecipeDefinition(recipe.definition).ok) return 'bounds'
    return LOCALES.some((locale) => filled(recipe.texts[locale].name)) ? null : 'name'
}

const same = (one: unknown, other: unknown) => JSON.stringify(one) === JSON.stringify(other)

/* ---------- the two groups of a recipe on its screen (F103, REQ-01) ---------- */

/** «Ingredientes» (what the person sees, where each starts, the blocks) and «Texto e aparência» (the texts and the look). */
export type Group = 'ing' | 'txt'
export const GROUPS: readonly Group[] = ['ing', 'txt']

/** A text of a recipe past its limit (shared/content/recipes.js `RECIPES_LIMITS`: a save would be refused). */
export interface TextError { locale: Locale; field: TextField; length: number; limit: number }

const lengthOfText = (text: string): number => Array.from(text).length

/** The limit of a text of a recipe, in characters. */
export const textLimit = (field: TextField): number => (RECIPES_LIMITS as Record<TextField, number>)[field]

/** Every text of a recipe past its limit, Portuguese first. */
export function textErrors(recipe: RecipeDraft): TextError[] {
    const out: TextError[] = []
    for (const locale of LOCALES) {
        for (const field of TEXT_FIELDS) {
            const length = lengthOfText(recipe.texts[locale][field])
            if (length > textLimit(field)) out.push({ locale, field, length, limit: textLimit(field) })
        }
    }
    return out
}

/** The recipes of the list with a text past its limit: what holds «Salvar». */
export const invalidRecipes = (draft: Draft): string[] => draft.order.filter((id) => textErrors(draft.recipes[id]).length > 0)

/** Whether a group of a recipe differs from what was read; a recipe never read (a new one) has nothing to differ from. */
export function groupChanged(now: RecipeDraft, was: RecipeDraft | undefined, group: Group): boolean {
    if (!was) return false
    return group === 'txt' ? !same([now.texts, now.look], [was.texts, was.look]) : !same([now.shown, now.start, now.definition], [was.shown, was.start, was.definition])
}

/** How many errors a group holds: the texts past their limit (and, in the builder once it was tried, the missing name); the blocks the validator refuses. */
export function groupErrors(recipe: RecipeDraft, group: Group, missingName = false): number {
    if (group === 'txt') return textErrors(recipe).length + (missingName ? 1 : 0)
    return recipe.definition && !validateRecipeDefinition(recipe.definition).ok ? 1 : 0
}

/** Whether the recipe has no name in either language. */
export const hasNoName = (recipe: RecipeDraft): boolean => !LOCALES.some((locale) => filled(recipe.texts[locale].name))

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
