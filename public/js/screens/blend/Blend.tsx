/**
 * The Blend screen (/blend) in React (F83 wave 7b; the old BlendingMenuView and the four pieces under it): «The Blending Menu», the steps in
 * the metaphor of a bar: 1. choose the mix (a series of albums), 2. the recipe, 3. the ingredients, 4. the seasonings (F106), 5. «Blend it!», which asks the controller to generate
 * and takes the person to the playlists screen. One screen, drawn for the computer (the list of series in a box, the button) or for the phone (a row and
 * a sheet, an action bar).
 *
 * The state is ONE: the series chosen, the recipe, the ingredients, whether it is blending and what the result area says. (The hand-made screen kept
 * the choice in four places, and the recipe and the ingredients each in a piece that drew itself.) The series and their covers are the visit's
 * (blendVisit.ts), read once when the route opens; this screen listens to it and draws again when something comes, nothing else.
 *
 * What it does as the hand-made screen did:
 *   - choosing a series or a recipe, a button of the ingredients, or turning the phone, drew the page anew and the focus went back to the page; the slider
 *     of the duration did not (it keeps the focus). The covers that arrive do NOT let the focus go: the one difference on purpose (see SeriesStep.tsx);
 *   - the step 3 is never the current one (from 2 the stepper goes to 4); the summary says «auto mode» even when the recipe does not use it; the ingredients
 *     are not wiped when the recipe changes and a hidden one is still handed to the generation (defects kept: a migration fixes nothing);
 *   - the bar of the phone and the section of the button were written anew at each `updateGenerateButton` (a choice, a step of the slider, the start and the end of a
 *     generation): they are made anew here too (a new `key` at each draw by a person), so a button that was tapped is a new one (no hover left on it);
 *   - the result area (the progress, or a failure in red) stays until the page is drawn anew by a choice;
 *   - «Blend it!» asks the controller with the recipe and the five keys of the ingredients; the notices of the load are warnings of ten seconds, then a
 *     success, then the move to /playlists?seriesId=… (by the bridge, after this draw, from the click and never from an effect).
 *
 * F92 (REQ-02, REQ-03, REQ-10): the recipes are the CATALOG's (algorithms/recipeCatalog.js, read by the route: services/content/recipeCatalog.js), never
 * the registry's: the visible ones, in the owner's order, the «★ RECOMENDADA» on the one he recommended; each brings what it shows, where its ingredients
 * start, and its blocks, which the generation runs (REQ-07: today's definition). The summary and the bar say «pula K» for a recipe with the skip.
 *
 * F106 (REQ-02, REQ-03; the approved prototype, design/proposals/f106-ingredients-and-seasonings/blend-option-a-v2-fewer-words-chips.html): FIVE
 * steps. The rule «base e ajuste» splits what was step 3: step 3, «Ingredientes», is the base every recipe needs (the source, the priority,
 * how many to skip and to select); step 4, «Tempere!», open, is the optional adjustments (the grouping, the playlist setup, the total
 * duration); «Misture!» is step 5. Each question is in the owner's words and the words of the recipe live in the controls (ui/recipe/RecipeSteps.tsx).
 * The faixa has five marks; from 2 it still goes to the last one. What is above about «step 3» and «step 4» was written when there were four.
 */
import { Fragment, useMemo, useState, useSyncExternalStore } from 'react'
import { Icon } from '../../ui/Icon'
import { RecipeCards, recipeWord, type RecipeOfCard } from '../../ui/recipe/RecipeCards'
import type { Choices } from '../../ui/recipe/Ingredients'
import { BaseIngredients, Seasonings, type RecipeBase, type RecipeOfSteps } from '../../ui/recipe/RecipeSteps'
import { broken } from '../../ui/recipe/broken'
import { getLocale, t } from '../../i18n/t.js'
import { baseOf, runOf, visibleRecipes } from '../../algorithms/recipeCatalog.js'
import { cardsOf } from '../../models/recipeLooks.js'
import { DEFAULT_CHOICES, RANKING_TYPES, skipRangeFor, startsOf } from '../../models/recipeIngredients.js'
import { recipeCatalog as siteCatalog } from '../../services/content/recipeCatalog.js'
import { useFocusLikeAfterAnewDraw } from '../../react-bridge/useFocusLikeAfterAnewDraw'
import { useLocale } from '../../react-bridge/useLocale'
import { usePhone } from '../../react-bridge/usePhone'
import { SeriesStep } from './SeriesStep'
import { PhoneBar, PhoneStep } from './phone/PhoneStep'
import type { BlendVisit } from './blendVisit'
import { generate } from './generate'
import type { Results, Series } from './types'

const STEPS = [
    { num: 1, key: 'mix', icon: 'Disc' },
    { num: 2, key: 'recipe', icon: 'FileText' },
    { num: 3, key: 'ingredients', icon: 'List' },
    { num: 4, key: 'seasonings', icon: 'Layers' },
    { num: 5, key: 'blend', icon: 'Sparkles' }
]
/** «Misture!» is the last step. */
const LAST = STEPS.length

const BADGE = 'text-xs text-muted px-2 py-1 bg-white/5 rounded-full'

/** The state of a mark: what its `key` carries, so a mark whose state changes is made anew. */
const markState = (isDone: boolean, isActive: boolean): string => (isDone ? 'done' : isActive ? 'current' : 'waiting')

/** The faixa of the five steps: the current one in orange, the done ones in green with a check. The steps 3 and 4 are never the current one (from 2 it goes to the last: a defect kept). */
function Stepper({ hasSeries, hasRecipe }: { hasSeries: boolean; hasRecipe: boolean }) {
    let current = 1
    if (hasSeries) current = 2
    if (hasRecipe) current = 3
    if (hasSeries && hasRecipe) current = LAST
    return (
        <div className="inline-flex items-center gap-2 md:gap-4 px-4 py-3 rounded-2xl bg-white/5 border border-white/10 blend-stepper blend-stepper--five">
            {STEPS.map((step, index) => {
                const isActive = step.num === current
                const isDone = step.num < current
                const stepClass = isDone ? 'bg-green-500 text-white border-green-500' : isActive ? 'bg-orange-400 text-black border-orange-400 shadow-lg shadow-orange-400/30' : 'bg-white/5 text-muted border-white/20'
                const labelClass = isDone ? 'text-green-400' : isActive ? 'text-orange-400 font-bold' : 'text-muted'
                return (
                    <div key={step.num} className="flex items-center gap-1 md:gap-2 blend-stepper__step" aria-current={isActive ? 'step' : undefined}>
                        <div className="flex flex-col items-center blend-stepper__mark">
                            {/* made anew when its state changes (a `key` with the state), as the hand-made faixa was: no fade of the colours and the glow */}
                            <div key={markState(isDone, isActive)} className={`w-8 h-8 md:w-10 md:h-10 rounded-full border-2 flex items-center justify-center text-sm transition-all ${stepClass}`}>
                                {isDone ? broken('✓', 28, 24) : <Icon name={step.icon} className="w-2/3 h-2/3" />}
                            </div>
                            <span className={`text-[10px] md:text-xs mt-1 blend-stepper__label ${labelClass}`}>{t(`blend.stepper.${step.key}`)}</span>
                        </div>
                        {index < STEPS.length - 1 ? <div className={`w-4 md:w-8 h-0.5 blend-stepper__line ${isDone ? 'bg-green-500' : 'bg-white/20'}`}></div> : null}
                    </div>
                )
            })}
        </div>
    )
}

function Heading({ icon, title, step }: { icon: string; title: string; step: number }) {
    return (
        <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-8 text-orange-400 flex items-center justify-center"><Icon name={icon} className="w-full h-full" /></div>
            <h2 className="text-xl font-bold">{title}</h2>
            <span className={BADGE}>{t('blend.step', { n: step })}</span>
        </div>
    )
}

function Locked({ title, step, about }: { title: string; step: number; about: string }) {
    return (
        <>
            <div className="flex items-center gap-3">
                <span className="text-2xl">🔒</span>
                <h2 className="text-xl font-medium text-muted">{title}</h2>
                <span className={BADGE}>{t('blend.step', { n: step })}</span>
            </div>
            <p className="text-sm text-muted mt-2">{about}</p>
        </>
    )
}

/** A recipe of the catalog as this screen uses it: its card, what it shows, and how the generation runs it. */
export interface CatalogRecipe extends RecipeOfCard {
    shown: Record<string, boolean | undefined>
    skipRange: { min: number; max: number; take: number; byTopNumber?: boolean; plain?: boolean } | null
    start: Partial<Choices>
    run: Record<string, unknown>
    /** F99: why the recipe cannot be generated in this visit (its own ranking source is missing, refused or was not read), when it cannot. */
    unavailable?: string
}

/** F106: a recipe as the steps 3 and 4 take it, with what the words of its questions follow. */
interface BlendRecipe extends CatalogRecipe {
    /** The source the recipe reads and its priority. */
    base: RecipeBase
    /** The blocks of a recipe made of blocks; null for a recipe of the code with none. */
    definition: RecipeOfSteps['definition']
}

/** The catalog the screen draws from (the site's by default; a test hands its own). */
export interface CatalogPort {
    get: () => unknown
    subscribe: (listener: () => void) => () => void
}

interface Entry { id: string; shown: CatalogRecipe['shown']; skipRange: CatalogRecipe['skipRange']; start: Partial<Choices>; definition?: (NonNullable<RecipeOfSteps['definition']> & { source: string; direction: string }) | null; unavailable?: string }

/** F106 (REQ-03): a recipe that lets the source be chosen starts at its own source, when the screen offers it (a «Top N» of the code has no blocks to say it). */
const ownSourceStart = (shown: CatalogRecipe['shown'], base: RecipeBase): Partial<Choices> => (shown.rankingType && RANKING_TYPES.some(({ value }) => value === base.source) ? { rankingType: base.source } : {})

/** The visible recipes of the catalog, as this screen draws them. */
function recipesOfCatalog(catalog: unknown): BlendRecipe[] {
    const entries = visibleRecipes(catalog as Parameters<typeof visibleRecipes>[0]) as Entry[]
    const cards = cardsOf(entries as Parameters<typeof cardsOf>[0]) as RecipeOfCard[]
    return cards.map((card, index) => {
        const entry = entries[index]
        const base = baseOf(entry)
        return { ...card, shown: entry.shown, skipRange: entry.skipRange, start: { ...ownSourceStart(entry.shown, base), ...startsOf(entry) } as Partial<Choices>, base, definition: entry.definition ?? null, run: runOf(entry, getLocale()), ...(entry.unavailable ? { unavailable: entry.unavailable } : {}) }
    })
}

/** The words that name a recipe on this screen: the owner's, else the dictionary's (what a generation writes into a batch name stays the metadata's). */
const recipeName = (recipe: RecipeOfCard): string => recipeWord(recipe, 'name')

/** The skip the recipe will use, when it shows the slider. */
const skipOf = (recipe: CatalogRecipe, choices: Choices): number | null => {
    const range = recipe.shown.skip ? skipRangeFor(recipe.skipRange, choices) : null
    return range ? Math.min(Math.max(choices.skip ?? range.min, range.min), range.max) : null
}

/** What the bar of the phone says: the step that is missing, or what will be blended («pula K» for a recipe with the skip). */
function barNoteOf(chosen: Series | null, recipe: CatalogRecipe | null, choices: Choices): string {
    if (!chosen) return t('blend.bar.step1')
    if (!recipe) return t('blend.bar.step2')
    const skip = skipOf(recipe, choices)
    if (skip !== null) return t('blend.bar.readySkip', { recipe: recipeName(recipe), skip, duration: choices.duration })
    return t('blend.bar.ready', { recipe: recipeName(recipe), duration: choices.duration })
}

function RecipeSection({ chosen, recipes, recipeId, onSelect }: { chosen: Series | null; recipes: CatalogRecipe[]; recipeId: string | null; onSelect: (recipe: RecipeOfCard) => void }) {
    if (!chosen) {
        return (
            <section className="glass-panel rounded-2xl p-6 mb-6 opacity-40">
                <Locked title={t('blend.step2.title')} step={2} about={t('blend.step2.locked')} />
            </section>
        )
    }
    return (
        <section className="glass-panel rounded-2xl p-6 mb-6 animate-fadeIn">
            <Heading icon="FileText" title={t('blend.step2.title')} step={2} />
            <div id="blend-recipe-cards">
                <RecipeCards recipes={recipes} selectedId={recipeId} onSelect={onSelect} />
            </div>
        </section>
    )
}

interface StepsProps { recipe: BlendRecipe | null; choices: Choices; onChange: (next: Choices) => void; draws: number }

/** Step 3, the base: what the recipe already decides, and the ingredients the owner lets the person adjust. */
function IngredientsSection({ recipe, choices, onChange, draws }: StepsProps) {
    if (!recipe) return null
    return (
        <section className="glass-panel rounded-2xl p-6 mb-6 animate-fadeIn" data-step="ingredients">
            <Heading icon="List" title={t('blend.step3.title')} step={3} />
            <div id="blend-ingredients-panel">
                <BaseIngredients recipe={recipe} choices={choices} onChange={onChange} recipeChosen={draws} />
            </div>
        </section>
    )
}

/** Step 4, «Tempere!»: the optional adjustments, open (F106: the option A of the prototype). */
function SeasoningsSection({ recipe, choices, onChange, draws }: StepsProps) {
    if (!recipe) return null
    return (
        <section className="glass-panel rounded-2xl p-6 mb-6 animate-fadeIn" data-step="seasonings">
            <Heading icon="Layers" title={t('blend.seasonings.title')} step={4} />
            <div id="blend-seasonings-panel">
                <Seasonings recipe={recipe} choices={choices} onChange={onChange} recipeChosen={draws} />
            </div>
        </section>
    )
}

interface GenerateProps {
    chosen: Series | null
    recipe: CatalogRecipe | null
    choices: Choices
    generating: boolean
    onGenerate: () => void
}

/** The button of the blend: the icon and the words (in the plural for «multiple»), or the spinner and «Blending...». The text keeps the white space of the hand-made template. */
function GenerateButton({ choices, generating, onGenerate }: Omit<GenerateProps, 'chosen' | 'recipe'>) {
    return (
        <button
            id="blend-generate-btn"
            className="tech-btn-primary px-8 py-4 text-lg font-bold rounded-xl transition-all duration-300 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
            disabled={generating}
            onClick={onGenerate}
        >
            {generating ? (
                <span className="inline-flex items-center gap-2">
                    <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                    {broken(t('blend.generate.busy'), 31, 27)}
                </span>
            ) : (
                <>
                    <Icon name="Sparkles" className="w-5 h-5 inline mr-2" />
                    {broken(t(choices.outputMode === 'multiple' ? 'blend.generate.multiple' : 'blend.generate.one'), 0, 16)}
                </>
            )}
        </button>
    )
}

/** «Using <recipe> on <series> (60 min, auto mode)»: three texts and two names, each text as the hand-made template broke it in lines. */
function Summary({ recipe, chosen, choices }: { recipe: CatalogRecipe; chosen: Series; choices: Choices }) {
    const skip = skipOf(recipe, choices)
    const mode = t(`blend.mode.${choices.outputMode}`)
    const settings = skip === null ? t('blend.summary.settings', { duration: choices.duration, mode }) : t('blend.summary.settingsSkip', { duration: choices.duration, skip, mode })
    return (
        <p className="text-sm text-muted">
            {`\n${' '.repeat(24)}${t('blend.summary.using')} `}
            <strong>{recipeName(recipe)}</strong>
            {` ${t('blend.summary.on')} \n${' '.repeat(24)}`}
            <strong>{chosen.name}</strong>
            {`\n${' '.repeat(24)}${settings}\n${' '.repeat(20)}`}
        </p>
    )
}

/**
 * The section of the last step, «Misture!». The section itself stays on the page: only its contents are made anew at each draw (a `key` on the contents), as the hand-made
 * screen did. A section taken out and put back in the same update, with the focused button of the ingredients taken out in between, makes Chromium lay the
 * page out without it and clamp the scroll (the page jumped up): the outer element never leaves.
 */
function GenerateSection({ chosen, recipe, choices, generating, onGenerate, draws }: GenerateProps & { draws: number }) {
    if (!chosen) return null
    if (!recipe) {
        return (
            <section key="locked" className="glass-panel rounded-2xl p-6 opacity-40">
                <Locked title={t('blend.step4.title')} step={LAST} about={t('blend.step4.locked')} />
            </section>
        )
    }
    return (
        <section key="ready" className="glass-panel rounded-2xl p-6 border-2 border-orange-400/30 animate-fadeIn">
            <Fragment key={draws}>
                <Heading icon="Sparkles" title={t('blend.step4.title')} step={LAST} />
                <div id="blend-generate-section" className="text-center py-4">
                    <div className="space-y-4">
                        <GenerateButton choices={choices} generating={generating} onGenerate={onGenerate} />
                        <Summary recipe={recipe} chosen={chosen} choices={choices} />
                    </div>
                </div>
            </Fragment>
        </section>
    )
}

/** The result area: nothing (hidden), the progress of the generation, or the message of a failure in red. It stays until the page is drawn anew by a choice. */
function ResultsArea({ results }: { results: Results }) {
    return (
        <section id="blend-results" className={results ? 'mt-8' : 'mt-8 hidden'}>
            {results?.kind === 'progress' ? (
                <div className="glass-panel rounded-2xl p-6 text-center">
                    <div className="animate-spin rounded-full h-10 w-10 border-3 border-orange-400 border-t-transparent mx-auto mb-4"></div>
                    <p className="text-muted">{results.message}</p>
                </div>
            ) : null}
            {results?.kind === 'error' ? (
                <div className="glass-panel rounded-2xl p-6 border-2 border-red-400/30">
                    <div className="flex items-center gap-3 text-red-400">
                        <Icon name="AlertCircle" className="w-6 h-6" />
                        <span className="font-semibold">{results.message}</span>
                    </div>
                </div>
            ) : null}
        </section>
    )
}

interface Props {
    visit: BlendVisit
    /** The catalog of the recipes; the site's when left out. */
    catalog?: CatalogPort
}

export function Blend({ visit, catalog = siteCatalog }: Props) {
    useSyncExternalStore(visit.subscribe, visit.getVersion)
    const current = useSyncExternalStore(catalog.subscribe, catalog.get)
    const locale = useLocale()
    const phone = usePhone()
    // the page drawn anew by something the person did: the focus goes back to the page (the covers that arrive are not that)
    const [draws, setDraws] = useState(0)
    const drawnAnew = () => setDraws(count => count + 1)
    // the sections of the ingredients drawn anew by a choice of series or recipe or a turn (a button of their own draws them anew by itself, the slider does not)
    const [ingredientDraws, setIngredientDraws] = useState(0)
    useFocusLikeAfterAnewDraw({ keep: (held) => held.id === 'blend-duration-slider' || held.id === 'blend-skip-slider', after: draws })

    // undefined: the person chose nothing yet (the series of the address, if any, is the one chosen)
    const [picked, setPicked] = useState<Series | null | undefined>(undefined)
    const chosen = picked === undefined ? visit.fromAddress : picked
    const [recipeId, setRecipeId] = useState<string | null>(null)
    const [choices, setChoices] = useState<Choices>({ ...DEFAULT_CHOICES })
    const [generating, setGenerating] = useState(false)
    const [results, setResults] = useState<Results>(null)

    /** The page drawn anew by a choice: the result area is wiped, the ingredients are made again and the focus goes back to the page. */
    const startOver = () => { setResults(null); setIngredientDraws(count => count + 1); drawnAnew() }
    // turning the phone draws the page anew too
    const [wasPhone, setWasPhone] = useState(phone)
    if (wasPhone !== phone) {
        setWasPhone(phone)
        startOver()
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps -- the words of a new recipe follow the language
    const recipes = useMemo(() => recipesOfCatalog(current), [current, locale])
    const recipe = recipes.find(candidate => candidate.id === recipeId) ?? null
    const choose = (series: Series) => { setPicked(series); startOver() }
    const chooseEntity = (entity: string) => { setPicked(null); startOver(); visit.setEntity(entity) }
    // a recipe brings where its ingredients start (the owner's, in the Painel; else, for what stands over its blocks, the recipe's own value - F102); a recipe of the code brings none: the choices stay as they were
    const chooseRecipe = (next: RecipeOfCard) => {
        setRecipeId(next.id)
        const start = recipes.find(candidate => candidate.id === next.id)?.start
        if (start && Object.keys(start).length) setChoices(now => ({ ...now, ...start }))
        startOver()
        // F99: a recipe whose own ranking source this visit could not read says so at once, and is never generated with another order
        if (recipes.find(candidate => candidate.id === next.id)?.unavailable) setResults({ kind: 'error', message: t('blend.sourceUnavailable') })
    }
    const change = (next: Choices) => { setChoices(next); drawnAnew() }

    const run = async () => {
        if (!chosen || !recipe) return
        if (recipe.unavailable) { setResults({ kind: 'error', message: t('blend.sourceUnavailable') }); return }
        setGenerating(true)
        drawnAnew()
        const failure = await generate({ visit, chosen, recipe, choices, onProgress: (message) => setResults({ kind: 'progress', message }) })
        if (failure) setResults({ kind: 'error', message: failure })
        setGenerating(false)
        drawnAnew()
    }
    const start = () => { void run() }

    const Step1 = phone ? PhoneStep : SeriesStep
    return (
        <div className="container mx-auto px-4 py-8 max-w-5xl">
            <div className="text-center mb-8 blend-head">
                <div className="inline-flex items-center gap-3 mb-3">
                    <span className="text-4xl">🍹</span>
                    <h1 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-orange-400 to-amber-300 bg-clip-text text-transparent">{t('blend.title')}</h1>
                </div>
                <p className="text-muted text-lg mb-6 blend-head__motto">{t('blend.motto')}</p>
                <Stepper hasSeries={Boolean(chosen)} hasRecipe={Boolean(recipe)} />
            </div>
            <section className="glass-panel rounded-2xl p-6 mb-6">
                <Heading icon="Disc" title={t('blend.step1.title')} step={1} />
                <Step1 visit={visit} chosen={chosen} onChoose={choose} onEntity={chooseEntity} />
            </section>
            <RecipeSection chosen={chosen} recipes={recipes} recipeId={recipeId} onSelect={chooseRecipe} />
            <IngredientsSection recipe={recipe} choices={choices} onChange={change} draws={ingredientDraws} />
            <SeasoningsSection recipe={recipe} choices={choices} onChange={change} draws={ingredientDraws} />
            <GenerateSection draws={draws} chosen={chosen} recipe={recipe} choices={choices} generating={generating} onGenerate={start} />
            <ResultsArea results={results} />
            {phone ? <PhoneBar drawn={draws} note={barNoteOf(chosen, recipe, choices)} ready={Boolean(chosen && recipe)} generating={generating} onGenerate={start} /> : null}
        </div>
    )
}
