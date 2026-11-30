/**
 * RegeneratePanel - the panel «Reconfigure your Music Playlist Blend» of the playlists screen (F83 wave 7a; it was components/playlists/RegeneratePanel.js
 * behind a wrapper that no longer exists): a header that folds, the cards to choose the recipe, the ingredients, and «Regenerate Playlists».
 * The same HTML and the same behaviour as the hand-made panel. The cards and the ingredients are ui/recipe/, shared with the Blend screen.
 *
 * What it does as the hand-made panel did:
 *   - it is made again (a new `key`) whenever what it is made from changes: the playlists on screen, the series, the batch name. It is NOT made again
 *     for another reason (a letter typed in the name field), so what the person changed and did not generate yet is kept by `regenerateMemory`
 *     through every new making; whether it is open is kept here, outside the making;
 *   - choosing a recipe draws the cards and the ingredients anew; a button of the ingredients draws them anew; the slider does not;
 *   - «Regenerate Playlists» hands the controller the configuration in the form of the generation (`algorithmId` and the five keys of the ingredients),
 *     the ones a recipe does not show included: an option chosen for a recipe and hidden by the next one still goes (a defect kept by the migration);
 *   - on the phone the «⋯» of a playlist asks for the panel: it opens (if shut) and the page scrolls to it. The screen counts the asks (`asked`).
 *
 * F92 (REQ-03, REQ-07): the recipes are the CATALOG's (the visible ones, in the owner's order), never the registry's; the recipe runs with its blocks
 * of TODAY. When the recipe of these playlists is hidden now, the panel opens on the recommended one and says why; the saved tracks never change.
 */
import { useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { Icon } from '../../ui/Icon'
import { RecipeCards, recipeWord, type RecipeOfCard } from '../../ui/recipe/RecipeCards'
import { Ingredients, type Choices } from '../../ui/recipe/Ingredients'
import { getLocale, t, tPlural } from '../../i18n/t.js'
import { runOf, visibleRecipes } from '../../algorithms/recipeCatalog.js'
import { cardsOf } from '../../models/recipeLooks.js'
import { choicesOf, configOf } from '../../models/recipeIngredients.js'
import { recipeCatalog as siteCatalog } from '../../services/content/recipeCatalog.js'
import type { CatalogPort, CatalogRecipe } from '../blend/Blend'
import { recipeToShow, remember, type GeneratedRecipe } from './regenerateMemory'

export interface RegeneratePanelProps {
    seriesId?: string
    batchName: string
    ids: string[]
    count: number
    /** The recipe the playlists on screen were generated with (`_meta` of a playlist), or null when they do not say. */
    generatedWith: object | null
    /** How many times the phone asked for the panel (the «⋯» of a playlist, «Reconfigure and regenerate»). */
    asked: number
    /** Called with the recipe in the panel, in the form of the generation, when «Regenerate Playlists» is pressed. */
    onRegenerate: (config: object) => void
    /** The catalog of the recipes; the site's when left out. */
    catalog?: CatalogPort
}

interface CatalogShape { source?: string; rev?: number; recommended?: string | null; recipes: Array<{ id: string; visible: boolean } & Record<string, unknown>> }

/** The recipes of the catalog as the panel draws them: the visible ones, and every one (a hidden recipe is still named). */
function recipesOfCatalog(catalog: CatalogShape): { visible: CatalogRecipe[]; all: CatalogRecipe[] } {
    const toRecipe = (entries: CatalogShape['recipes']): CatalogRecipe[] => (cardsOf(entries as never) as RecipeOfCard[]).map((card, index) => ({
        ...card, isRecommended: card.isRecommended, shown: entries[index].shown as CatalogRecipe['shown'], skipRange: entries[index].skipRange as CatalogRecipe['skipRange'],
        start: entries[index].start as CatalogRecipe['start'], run: runOf(entries[index], getLocale()),
    }))
    return { visible: toRecipe(visibleRecipes(catalog as never) as CatalogShape['recipes']), all: toRecipe(catalog.recipes) }
}

export function RegeneratePanel({ seriesId, batchName, ids, count, generatedWith, asked, onRegenerate, catalog = siteCatalog }: RegeneratePanelProps) {
    const current = useSyncExternalStore(catalog.subscribe, catalog.get) as CatalogShape
    const box = useRef<HTMLDivElement>(null)
    const [expanded, setExpanded] = useState(false)
    // the phone asked for the panel: it opens in this same draw (the old panel toggled first and scrolled after)
    const [seen, setSeen] = useState(asked)
    if (asked !== seen) {
        setSeen(asked)
        setExpanded(true)
    }
    useLayoutEffect(() => {
        if (asked) box.current?.querySelector('.regenerate-panel')?.scrollIntoView({ block: 'start' })
    }, [asked])
    // the panel is made again when the owner's catalog arrives (a recipe may have been hidden or redefined)
    const made = JSON.stringify({ seriesId, batchName, ids, count, generatedWith, catalog: `${current.source}.${current.rev ?? ''}` })
    const recipes = useMemo(() => recipesOfCatalog(current), [current])
    return (
        <div ref={box} id="regeneratePanelMount" className="mb-6 fade-in" style={{ animationDelay: '0.05s' }}>
            <PanelBody key={made} recipes={recipes.visible} every={recipes.all} recommended={current.recommended ?? null} seriesId={seriesId ?? ''} batchName={batchName} playlistCount={count || ids.length} generatedWith={generatedWith as GeneratedRecipe | null} expanded={expanded} onToggle={() => setExpanded(open => !open)} onRegenerate={onRegenerate} />
        </div>
    )
}

interface BodyProps {
    recipes: CatalogRecipe[]
    every: CatalogRecipe[]
    recommended: string | null
    seriesId: string
    batchName: string
    playlistCount: number
    generatedWith: GeneratedRecipe | null
    expanded: boolean
    onToggle: () => void
    onRegenerate: (config: object) => void
}

function PanelBody({ recipes, every, recommended, seriesId, batchName, playlistCount, generatedWith, expanded, onToggle, onRegenerate }: BodyProps) {
    const wanted = recipeToShow(generatedWith).algorithmId
    // a recipe hidden now (REQ-07): the panel opens on the recommended one and says why
    const [hidden] = useState(() => (recipes.some(recipe => recipe.id === wanted) ? null : every.find(recipe => recipe.id === wanted) ?? null))
    // made from what was changed and not generated yet, else the recipe of the playlists, else the recommended one
    const [recipeId, setRecipeId] = useState(() => recipes.find(recipe => recipe.id === wanted)?.id ?? recipes.find(recipe => recipe.id === recommended)?.id ?? recipes[0]?.id ?? wanted)
    const recipe = recipes.find(candidate => candidate.id === recipeId) ?? null
    const config = (id: string, chosen: Choices) => {
        const entry = recipes.find(candidate => candidate.id === id)
        return { algorithmId: id, ...configOf(chosen, entry ? entry.shown : id), ...(entry?.run ?? {}) }
    }
    const [choices, setChoices] = useState<Choices>(() => {
        const from = recipeToShow(generatedWith) as GeneratedRecipe & { skip?: number }
        const made = choicesOf(from)
        // playlists made before their recipe had the skip (F102): the slider opens on the recipe's own skip, not on another recipe's
        return from.skip === undefined && recipe?.shown.skip && recipe.skipRange ? { ...made, skip: recipe.skipRange.min } : made
    })
    const [recipeChosen, setRecipeChosen] = useState(0)

    const chooseRecipe = (recipe: RecipeOfCard) => {
        setRecipeId(recipe.id)
        setRecipeChosen(count => count + 1)
        remember(config(recipe.id, choices))
    }
    const change = (next: Choices) => {
        setChoices(next)
        remember(config(recipeId, next))
    }

    return (
        <div className="regenerate-panel bg-surface rounded-xl border border-white/10 mb-6" data-series-id={seriesId} data-batch-name={batchName}>
            <button className="regenerate-header w-full p-4 flex items-center justify-between text-left hover:bg-white/5 transition-colors" data-action="toggle-regenerate-panel" onClick={onToggle}>
                <div className="flex items-center gap-3">
                    <Icon name="RefreshCw" className="w-5 h-5 text-brand-orange" />
                    <h3 className="regenerate-header text-lg font-bold flex-1">{t('playlists.regenerate.title')}</h3>
                    <span className="text-sm text-muted">{tPlural('playlists.regenerate.count', playlistCount, { count: playlistCount })}</span>
                </div>
                <div className={`regenerate-chevron transition-transform ${expanded ? 'rotate-180' : ''}`}>
                    <Icon name="ChevronDown" className="w-5 h-5" />
                </div>
            </button>
            <div className={`regenerate-content ${expanded ? '' : 'hidden'} border-t border-white/10 p-4 space-y-4`}>
                {hidden ? <p className="text-sm text-muted" data-recipe-hidden={hidden.id}>{t('playlists.regenerate.hidden', { recipe: recipeWord(hidden, 'name') })}</p> : null}
                <div id="regenerate-recipe-container">
                    <RecipeCards recipes={recipes} selectedId={recipeId} onSelect={chooseRecipe} />
                </div>
                <div id="regenerate-ingredients-container">
                    <Ingredients recipeId={recipeId} shown={recipe?.shown} skipRange={recipe?.skipRange} choices={choices} onChange={change} recipeChosen={recipeChosen} />
                </div>
                <button className="btn btn-primary w-full flex items-center justify-center gap-2" data-action="regenerate-playlists" onClick={() => onRegenerate(config(recipeId, choices))}>
                    <Icon name="RefreshCw" className="w-5 h-5" />
                    <span>{t('playlists.regenerate.button')}</span>
                </button>
            </div>
        </div>
    )
}
