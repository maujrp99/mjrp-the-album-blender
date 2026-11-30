/**
 * The questions of a recipe in the Painel, by the rule «base e ajuste» (F106, REQ-02, REQ-03; the approved prototype,
 * design/proposals/f106-ingredients-and-seasonings/panel-ingredients-and-seasonings-v2-his-questions.html): inside the tab «Ingredientes»
 * of «Configurar», two groups of four questions each, always in the order of the rule.
 *
 *   Ingredientes  the base: the ranking source, the priority, how many tracks to skip, how many to select.
 *   Temperos      the optional adjustments: the length of the tracks, the grouping, the playlist setup, the total duration.
 *
 * Six of the eight are ingredients the owner shows or hides and gives a start to. Two are not adjusted by the person, the priority and the
 * length of the tracks: the recipe decides them, and the row says so and where they change. Every label is one of the owner's questions,
 * as he wrote them (MJRP, 2026-11-30: «vi que os labels dos blocos não estão seguindo minha nomenclatura definida»): no label of before is
 * left beside them, the options of the skip and the summary of the blocks included. Under a question, the words of THIS recipe: they
 * follow its source and its priority (models/recipeWords.js), so a recipe that reads from the bottom never says «Top».
 *
 * The builder (RecipeBuilder.tsx) takes from here the heads of the two groups and the words of the priority and of the length.
 */
import type { ReactNode } from 'react'
import { ownSourceIdOf } from '@shared/content/recipeDefinition.js'
import { baseOf } from '../../algorithms/recipeCatalog.js'
import { t } from '../../i18n/t.js'
import { DEFAULT_CHOICES, GROUPING_STRATEGIES, OUTPUT_MODES, RANKING_TYPES, skipTopOf, startsOf } from '../../models/recipeIngredients.js'
import { clockOfSeconds, lengthKindOf, priorityOf, wordsKeyOf } from '../../models/recipeWords.js'
import { INGREDIENTS, ingredientBlocked, type Definition, type Ingredient, type RecipeDraft, type StartValue } from './recipesModel'
import type { Recipes } from './useRecipes'

/** The base of a recipe: the source it reads and the end it starts from. */
export interface Base { source: string; direction: string }

/** The base of a recipe of the Painel: its blocks', or what the code of a recipe of the code does. */
export const baseOfDraft = (id: string, recipe: RecipeDraft): Base => baseOf({ id, definition: recipe.definition })

/** The name of each ingredient: the owner's question. The total duration is not one of his six; its name says it is of each playlist. */
const ASK: Record<Ingredient, string> = {
    rankingType: 'ui.recipe.ask.source', skip: 'ui.recipe.ask.skip', trackCount: 'ui.recipe.ask.take',
    groupingStrategy: 'ui.recipe.ask.grouping', outputMode: 'ui.recipe.ask.structure', duration: 'admin.recipes.ingredient.duration',
}

/** The words of a base as the recipe's own lines say them: «menos ouvidas», «mais bem avaliadas». */
export const wordsOf = (base: Base): string => t(wordsKeyOf(base))

/**
 * «Top (mais populares)», «Bottom (menos populares)»: the owner's word for the end and his pair for the source («melhores ou piores, mais
 * populares ou menos populares, mais bem avaliadas ou pior avaliadas»). A source he did not name is said in the words of the recipe.
 */
export function priorityWords(base: Base): string {
    const bottom = priorityOf(base.direction) === 'bottom'
    const words = bottom && base.source === 'spotify' ? t('admin.recipes.pair.spotifyBottom') : wordsOf(base)
    return t(`admin.recipes.priority.${bottom ? 'bottom' : 'top'}`, { words })
}

/** The length of the tracks a recipe keeps, in his three words: «Qualquer», «Curtas (até 4:00)», «Longas (a partir de 6:00)»; both: «De 1:30 a 8:00». */
export const lengthWords = (definition: Definition | null): string =>
    t(`admin.recipes.length.${lengthKindOf(definition)}`, { min: clockOfSeconds(definition?.minSeconds ?? 0), max: clockOfSeconds(definition?.maxSeconds ?? 0) })

/** The padlock of a locked ingredient (the site's icon set has none; this one is drawn here, in the Painel's own code). */
const Padlock = () => (
    <svg className="rcp-lock-i" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
)

const camel = (value: string): string => value.replace(/_(\w)/g, (_, letter: string) => letter.toUpperCase())
const range = (from: number, to: number): number[] => Array.from({ length: Math.max(0, to - from + 1) }, (_, index) => from + index)
const DURATIONS = [30, 45, 60, 75, 90, 120, 150, 180]

/** The options of an ingredient where it may start, as the Blend screen offers them: numbers on a recipe that reads from the bottom, never «Top». */
function optionsOf(ingredient: Ingredient, recipe: RecipeDraft, base: Base): Array<[StartValue, string]> {
    switch (ingredient) {
        case 'trackCount': return range(1, 10).map((n) => [n, priorityOf(base.direction) === 'bottom' ? String(n) : t('admin.recipes.option.top', { n })])
        case 'skip': { const from = recipe.definition?.skip ?? 0; return range(from, skipTopOf(from)).map((n) => [n, String(n)]) }
        case 'groupingStrategy': return GROUPING_STRATEGIES.filter(({ value }) => !(recipe.definition && value === 'shuffle')).map(({ value }) => [value, t(`ui.recipe.grouping.${camel(value)}.label`)])
        case 'outputMode': return OUTPUT_MODES.map(({ value }) => [value, t(`ui.recipe.structure.${value}.label`)])
        case 'duration': return DURATIONS.map((n) => [n, t('admin.recipes.option.minutes', { n })])
        default: return RANKING_TYPES.map(({ value }) => [value, t(`ui.recipe.source.${value}.label`)])
    }
}

/**
 * Where an ingredient starts on the Blend screen, by the rule the screen itself uses (models/recipeIngredients.js `startsOf`): the owner's
 * start, else the recipe's own value of what stands over its blocks (REQ-03: the take of the block, its skip, its source), else the screen's.
 */
function startOf(ingredient: Ingredient, recipe: RecipeDraft, base: Base): StartValue {
    const starts = startsOf({ shown: { [ingredient]: true }, start: recipe.start, definition: recipe.definition, skipRange: { min: recipe.definition?.skip ?? 0 }, fromCode: recipe.fromCode } as Parameters<typeof startsOf>[0]) as Record<string, StartValue | undefined>
    // the source of a recipe of the code with no blocks is its own too, when the screen offers it (as the Blend screen starts it)
    const ownSource = ingredient === 'rankingType' && RANKING_TYPES.some(({ value }) => value === base.source) ? base.source : undefined
    return starts[ingredient] ?? ownSource ?? (DEFAULT_CHOICES as Record<string, StartValue>)[ingredient]
}

/** F102 REQ-03: the two ingredients that, turned on in a recipe made of blocks, count over a block of it. */
const OVER_BLOCK: readonly Ingredient[] = ['trackCount', 'rankingType']
/** The two questions that take the words of this recipe under them. */
const MINE: readonly Ingredient[] = ['trackCount', 'skip']

/** What stands under the question of an ingredient: the words of this recipe, then that it is locked, or what it does over a block. */
function RowNotes({ ingredient, recipe, base, blocked }: { ingredient: Ingredient; recipe: RecipeDraft; base: Base; blocked: string | null }) {
    return (
        <>
            {MINE.includes(ingredient) && <small data-mine>{t(`admin.recipes.mine.${ingredient}`, { words: wordsOf(base) })}</small>}
            {blocked ? <small className="lock"><Padlock />{t(`admin.recipes.ingredient.blocked.${blocked}`)}</small>
                : recipe.definition && OVER_BLOCK.includes(ingredient) ? <small data-over-block>{t(`admin.recipes.ingredient.over.${ingredient}`)}</small> : null}
        </>
    )
}

function IngredientRow({ id, ingredient, recipe, onChange }: { id: string; ingredient: Ingredient; recipe: RecipeDraft; onChange: (change: Partial<RecipeDraft>) => void }) {
    const blocked = ingredientBlocked(ingredient, id)
    const on = !blocked && recipe.shown.includes(ingredient)
    const base = baseOfDraft(id, recipe)
    const name = t(ASK[ingredient])
    // the order of the ingredients is the screen's, whatever the order they were turned on in: on, off and on again is no change
    const toggle = (checked: boolean) => onChange({ shown: INGREDIENTS.filter((one) => (one === ingredient ? checked : recipe.shown.includes(one))) })
    const pick = (value: string) => onChange({ start: { ...recipe.start, [ingredient]: Number.isNaN(Number(value)) ? value : Number(value) } })
    const selectId = ['recipe', id, 'start', ingredient].join('-')
    return (
        <div className={['rcp-igr', blocked ? 'locked' : on ? '' : 'is-off'].filter(Boolean).join(' ')} data-ingredient={ingredient}>
            <label className="rcp-ck">
                <input type="checkbox" checked={on} disabled={Boolean(blocked)} onChange={(event) => toggle(event.target.checked)} />
                <span>{name}<RowNotes ingredient={ingredient} recipe={recipe} base={base} blocked={blocked} /></span>
            </label>
            <label className="ak-vh" htmlFor={selectId}>{t('admin.recipes.ingredient.startsAt', { name })}</label>
            <select id={selectId} className="ak-input" disabled={!on} value={String(startOf(ingredient, recipe, base))} onChange={(event) => pick(event.target.value)}>
                {optionsOf(ingredient, recipe, base).map(([value, label]) => <option key={String(value)} value={String(value)}>{label}</option>)}
            </select>
        </div>
    )
}

/** A question the person never adjusts (the priority, the length of the tracks): no box to tick and no select; the recipe decides, and the row says where it changes. */
function FixedRow({ kind, title, hint, from, value }: { kind: string; title: string; hint?: string; from: string; value: string }) {
    return (
        <div className="rcp-igr is-fixed" data-fixed={kind}>
            <div className="rcp-fx"><span>{title}{hint ? <small>{hint}</small> : null}<small>{from}</small></span></div>
            <b className="rcp-fxv">{value}</b>
        </div>
    )
}

/** The title of one of the two groups and its line: «Ingredientes · A base: …», «Temperos · Os ajustes opcionais: …». */
export function SubHead({ kind, id, inBuilder = false, children }: { kind: 'ing' | 'sea'; id?: string; inBuilder?: boolean; children?: ReactNode }) {
    return (
        <div className={inBuilder ? 'rcp-sgh blk' : 'rcp-sgh'} data-subhead={kind}>
            <h2 id={id}>{t(`admin.recipes.sub.${kind}`)}</h2>
            {children}
            <p>{t(`admin.recipes.sub.${kind}Say`)}</p>
        </div>
    )
}

/** One of the two groups of «Configurar»: its title, how many of its three ingredients the person sees, its line, and its four questions. */
function Subgroup({ id, kind, seen, children }: { id: string; kind: 'ing' | 'sea'; seen: number; children: ReactNode }) {
    const titleId = ['sg', id, kind].join('-')
    return (
        <section className="rcp-sg" aria-labelledby={titleId} data-subgroup={kind}>
            <SubHead kind={kind} id={titleId}><span className="ak-badge" data-seen={seen}>{t('admin.recipes.mark.shown', { count: seen, total: 3 })}</span></SubHead>
            <div className="rcp-ig">{children}</div>
        </section>
    )
}

/** The blocks of a recipe, in words, in the two groups: the source, the priority, «Pula nenhuma», «Seleciona 3»; the length of the tracks and the grouping. */
export function BlockSummary({ recipe }: { recipe: RecipeDraft }) {
    const blocks = recipe.definition!
    const base = [
        t(`admin.recipes.builder.sources.${ownSourceIdOf(blocks.source) === null ? blocks.source : 'own'}`), priorityWords(blocks),
        blocks.skip ? t('admin.recipes.sum.skip', { n: blocks.skip }) : t('admin.recipes.sum.skipNone'), t('admin.recipes.sum.take', { n: blocks.take }),
    ]
    const seasonings = [t('admin.recipes.sum.length', { words: lengthWords(blocks) }), t(`ui.recipe.grouping.${camel(blocks.grouping)}.label`)]
    const line = (kind: 'ing' | 'sea', words: string[]) => <div data-summary={kind}><b>{t(`admin.recipes.sub.${kind}`)}</b>{words.map((word) => <span key={word} className="ak-badge">{word}</span>)}</div>
    return <div className="rcp-blocksum two">{line('ing', base)}{line('sea', seasonings)}</div>
}

/** How many ingredients the person sees: the ones turned on that the recipe does not lock (all of them, or the ones of a group). */
export const shownCount = (id: string, recipe: RecipeDraft, of: readonly Ingredient[] = INGREDIENTS): number => of.filter((ingredient) => recipe.shown.includes(ingredient) && !ingredientBlocked(ingredient, id)).length

const OF_BASE: readonly Ingredient[] = ['rankingType', 'skip', 'trackCount']
const OF_SEASONINGS: readonly Ingredient[] = ['groupingStrategy', 'outputMode', 'duration']

/** The inside of «Ingredientes» for a recipe of the list: how to read it, the two groups of four questions, and the blocks (or why there are none). */
export function Ingredients({ recipes, id }: { recipes: Recipes; id: string }) {
    const recipe = recipes.draft.recipes[id]
    const locks = INGREDIENTS.some((ingredient) => ingredientBlocked(ingredient, id))
    const from = t(recipe.definition ? 'admin.recipes.fixed.blocks' : 'admin.recipes.fixed.code')
    const row = (ingredient: Ingredient) => <IngredientRow key={ingredient} id={id} ingredient={ingredient} recipe={recipe} onChange={(change) => recipes.change(id, change)} />
    return (
        <>
            <p className="rcp-pvguide"><b>{t('admin.recipes.builder.howToRead')}</b> {t('admin.recipes.config.how')}</p>
            {locks && <p className="rcp-lockn" data-lock-note><Padlock /><span>{t('admin.recipes.config.lockNote')}</span></p>}
            <div className="rcp-sgs two" role="group" aria-label={t('admin.recipes.config.ingredients')}>
                <Subgroup id={id} kind="ing" seen={shownCount(id, recipe, OF_BASE)}>
                    {row('rankingType')}
                    <FixedRow kind="priority" title={t('admin.recipes.ask.priority')} hint={t('admin.recipes.ask.priorityHint')} from={from} value={priorityWords(baseOfDraft(id, recipe))} />
                    {row('skip')}
                    {row('trackCount')}
                </Subgroup>
                <Subgroup id={id} kind="sea" seen={shownCount(id, recipe, OF_SEASONINGS)}>
                    <FixedRow kind="length" title={t('admin.recipes.ask.length')} from={from} value={lengthWords(recipe.definition)} />
                    {row('groupingStrategy')}
                    {row('outputMode')}
                    {row('duration')}
                </Subgroup>
            </div>
            {recipe.definition
                ? (
                    <div className="rcp-blocks">
                        <h3 className="rcp-sub">{t('admin.recipes.config.blocks')}</h3>
                        <BlockSummary recipe={recipe} />
                        <div><button type="button" className="ak-btn" data-act="edit-blocks" onClick={() => recipes.build({ from: 'edit', id })}>{t('admin.recipes.config.editBlocks')}</button></div>
                    </div>
                )
                : <p className="ak-hint">{t('admin.recipes.config.codeRecipe')}</p>}
        </>
    )
}
