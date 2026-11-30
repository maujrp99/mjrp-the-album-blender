/**
 * The Painel's «Receitas da Mistura» section (F92, REQ-01, REQ-02, REQ-03, REQ-07; the approved prototype,
 * design/proposals/f92-recipes/prototype-v1.html, tab «Admin · Receitas»): the recipes the Blend screen offers, in its order. Each shows
 * or hides (the recommended cannot hide), moves by a drag or by its arrows, may be THE recommended one, and opens «Configurar» for its
 * texts in both languages, its look from the closed lists, the ingredients the person sees and where each starts, and - for a recipe made
 * of blocks - «Mudar os blocos». «Nova receita, de blocos» opens the builder (RecipeBuilder.tsx). One «Salvar» that confirms what goes
 * live and publishes at once, as the other sections'.
 *
 * It is drawn with the admin kit's pieces (`ak-*`) and the Painel's own (`cms-*`, `rcp-*`), under the same skin; the card of the
 * Blend screen («Como fica na tela de Blend») is the site's own (ui/recipe/RecipeCards).
 */
import { useEffect, useRef, useState, type DragEvent } from 'react'
import { RECIPES_LIMITS, RECIPE_COLORS, RECIPE_ICONS } from '@shared/content/recipes.js'
import { maxSkipFor } from '@shared/content/recipeDefinition.js'
import { getLocale, t, tPlural } from '../../i18n/t.js'
import { Icon } from '../../ui/Icon'
import { RecipeCards, type RecipeOfCard } from '../../ui/recipe/RecipeCards'
import { DEFAULT_CHOICES, GROUPING_STRATEGIES, OUTPUT_MODES, RANKING_TYPES } from '../../models/recipeIngredients.js'
import { ICON_NAMES, cardsOf, looksOf } from '../../models/recipeLooks.js'
import { FailedMessage, SavingMessage } from './SaveBar'
import { TopKeys } from './TopKeys'
import { ownSourceIdOf } from '@shared/content/recipeDefinition.js'
import { RecipeBuilder } from './RecipeBuilder'
import type { OwnSources } from './useSources'
import { INGREDIENTS, LOCALES, TEXT_FIELDS, ingredientBlocked, isUnsavedCopy, type Ingredient, type Locale, type RecipeDraft, type StartValue } from './recipesModel'
import { nameOf, type Recipes } from './useRecipes'

/** The gradient of a colour of the closed list, as the site's card draws it. */
export const swatchOf = (color: string): string => {
    const looks = looksOf({ color, icon: 'music' })
    return `bg-gradient-to-br ${looks.from} ${looks.to}`
}

/** The name of a recipe in the list, or «(sem nome)». */
const shownName = (recipe: RecipeDraft | undefined): string => nameOf(recipe) || t('admin.recipes.noName')

/** The badge of a recipe in the list: its text, or the screen's word for one with none. */
const badgeOf = (recipe: RecipeDraft): string => recipe.texts[getLocale() === 'pt' ? 'pt' : 'en'].badge.trim() || recipe.texts.pt.badge.trim() || recipe.texts.en.badge.trim() || t('ui.recipe.badgeDefault')

/** A recipe of the draft as the site's card takes it. */
export function cardOf(id: string, recipe: RecipeDraft, isRecommended: boolean): RecipeOfCard {
    const [card] = cardsOf([{ id, isRecommended, look: recipe.look, badge: badgeOf(recipe), definition: recipe.definition, texts: recipe.texts, fromCode: recipe.fromCode }]) as RecipeOfCard[]
    return card
}

/** «Como fica na tela de Blend»: the site's own card. */
export function WhereItShows({ id, recipe, isRecommended }: { id: string; recipe: RecipeDraft; isRecommended: boolean }) {
    return (
        <div className="ak-where rcp-where" data-where={id}>
            <b>{t('admin.recipes.config.where')}</b>
            <div className="rcp-mini"><RecipeCards recipes={[cardOf(id, recipe, isRecommended)]} selectedId={null} onSelect={() => undefined} /></div>
        </div>
    )
}

/* ---------- the texts and the look ---------- */

function TextField({ id, locale, field, value, invalid, onChange }: { id: string; locale: Locale; field: string; value: string; invalid?: boolean; onChange: (text: string) => void }) {
    const htmlId = ['recipe', id, field, locale].join('-')
    const props = { id: htmlId, className: 'ak-input', value, 'data-field': `${field}.${locale}`, onChange: (event: { target: { value: string } }) => onChange(event.target.value) }
    return (
        <div className="rcp-fld">
            <label className="ak-lb" htmlFor={htmlId}>{t(`admin.recipes.field.${field}.${locale}`)}</label>
            {field === 'description' ? <textarea {...props} /> : <input {...props} aria-invalid={invalid ? true : undefined} />}
        </div>
    )
}

/** The name, description and badge, in Portuguese and in English. */
export function TextsFields({ id, recipe, invalid, onChange }: { id: string; recipe: RecipeDraft; invalid?: boolean; onChange: (texts: RecipeDraft['texts']) => void }) {
    const set = (locale: Locale, field: (typeof TEXT_FIELDS)[number], text: string) => onChange({ ...recipe.texts, [locale]: { ...recipe.texts[locale], [field]: text } })
    return (
        <div className="rcp-two">
            {LOCALES.map((locale) => (
                <div key={locale} className="rcp-fset">
                    {TEXT_FIELDS.map((field) => <TextField key={field} id={id} locale={locale} field={field} value={recipe.texts[locale][field]} invalid={invalid && field === 'name'} onChange={(text) => set(locale, field, text)} />)}
                </div>
            ))}
        </div>
    )
}

/** The colour and the icon, each from its closed list. */
export function LookPicker({ recipe, onChange }: { recipe: RecipeDraft; onChange: (look: RecipeDraft['look']) => void }) {
    return (
        <>
            <div className="rcp-fld">
                <span className="ak-lb">{t('admin.recipes.color')} <span className="ak-badge">{t('admin.recipes.closedList')}</span></span>
                <div className="rcp-sws" role="radiogroup" aria-label={t('admin.recipes.color')}>
                    {RECIPE_COLORS.map((color) => (
                        <button key={color} type="button" role="radio" aria-checked={recipe.look.color === color} aria-label={t(`admin.recipes.colors.${color}`)} title={t(`admin.recipes.colors.${color}`)}
                            className={`rcp-sw-c ${swatchOf(color)}`} data-color={color} onClick={() => onChange({ ...recipe.look, color })} />
                    ))}
                </div>
            </div>
            <div className="rcp-fld">
                <span className="ak-lb">{t('admin.recipes.icon')} <span className="ak-badge">{t('admin.recipes.closedList')}</span></span>
                <div className="rcp-sws" role="radiogroup" aria-label={t('admin.recipes.icon')}>
                    {RECIPE_ICONS.map((icon) => (
                        <button key={icon} type="button" role="radio" aria-checked={recipe.look.icon === icon} aria-label={t(`admin.recipes.icons.${icon}`)} title={t(`admin.recipes.icons.${icon}`)}
                            className="rcp-sw-i" data-icon={icon} onClick={() => onChange({ ...recipe.look, icon })}>
                            <Icon name={(ICON_NAMES as Record<string, string>)[icon]} className="w-5 h-5" />
                        </button>
                    ))}
                </div>
            </div>
        </>
    )
}

/* ---------- the ingredients ---------- */

const camel = (value: string): string => value.replace(/_(\w)/g, (_, letter: string) => letter.toUpperCase())
const range = (from: number, to: number): number[] => Array.from({ length: Math.max(0, to - from + 1) }, (_, index) => from + index)
const DURATIONS = [30, 45, 60, 75, 90, 120, 150, 180]

/** The options of an ingredient where it may start, as the Blend screen offers them. */
function optionsOf(ingredient: Ingredient, recipe: RecipeDraft): Array<[StartValue, string]> {
    switch (ingredient) {
        case 'trackCount': return range(1, 10).map((n) => [n, t('admin.recipes.option.top', { n })])
        case 'skip': { const from = recipe.definition?.skip ?? 0; return range(from, maxSkipFor(recipe.definition?.take ?? 3)).map((n) => [n, t('admin.recipes.option.skip', { n })]) }
        case 'groupingStrategy': return GROUPING_STRATEGIES.filter(({ value }) => !(recipe.definition && value === 'shuffle')).map(({ value }) => [value, t(`ui.recipe.grouping.${camel(value)}.label`)])
        case 'outputMode': return OUTPUT_MODES.map(({ value }) => [value, t(`ui.recipe.structure.${value}.label`)])
        case 'duration': return DURATIONS.map((n) => [n, t('admin.recipes.option.minutes', { n })])
        default: return RANKING_TYPES.map(({ value }) => [value, t(`ui.recipe.source.${value}.label`)])
    }
}

/** Where an ingredient starts: the owner's, else the screen's own start (the skip: the recipe's). */
const startOf = (ingredient: Ingredient, recipe: RecipeDraft): StartValue => recipe.start[ingredient]
    ?? (ingredient === 'skip' ? recipe.definition?.skip ?? 0 : (DEFAULT_CHOICES as Record<string, StartValue>)[ingredient])

function IngredientRow({ id, ingredient, recipe, onChange }: { id: string; ingredient: Ingredient; recipe: RecipeDraft; onChange: (change: Partial<RecipeDraft>) => void }) {
    const blocked = ingredientBlocked(ingredient, id)
    const on = !blocked && recipe.shown.includes(ingredient)
    const toggle = (checked: boolean) => onChange({ shown: checked ? [...recipe.shown, ingredient] : recipe.shown.filter((one) => one !== ingredient) })
    const pick = (value: string) => onChange({ start: { ...recipe.start, [ingredient]: Number.isNaN(Number(value)) ? value : Number(value) } })
    const selectId = ['recipe', id, 'start', ingredient].join('-')
    return (
        <div className={on ? 'rcp-igr' : 'rcp-igr dim'} data-ingredient={ingredient}>
            <label className="rcp-ck">
                <input type="checkbox" checked={on} disabled={Boolean(blocked)} onChange={(event) => toggle(event.target.checked)} />
                <span>{t(`admin.recipes.ingredient.${ingredient}`)}{blocked && <small>{t(`admin.recipes.ingredient.blocked.${blocked}`)}</small>}</span>
            </label>
            <label className="ak-vh" htmlFor={selectId}>{t('admin.recipes.ingredient.startsAt', { name: t(`admin.recipes.ingredient.${ingredient}`) })}</label>
            <select id={selectId} className="ak-input" disabled={!on} value={String(startOf(ingredient, recipe))} onChange={(event) => pick(event.target.value)}>
                {optionsOf(ingredient, recipe).map(([value, label]) => <option key={String(value)} value={String(value)}>{label}</option>)}
            </select>
        </div>
    )
}

/* ---------- a recipe of the list ---------- */

function Config({ recipes, id }: { recipes: Recipes; id: string }) {
    const recipe = recipes.draft.recipes[id]
    const change = (next: Partial<RecipeDraft>) => recipes.change(id, next)
    return (
        <div className="rcp-body" data-config={id}>
            <div className="rcp-col">
                <fieldset className="rcp-fset"><legend>{t('admin.recipes.config.texts')}</legend>
                    <TextsFields id={id} recipe={recipe} onChange={(texts) => change({ texts })} />
                    {recipe.fromCode && <p className="ak-hint">{t('admin.recipes.config.textsHint')}</p>}
                </fieldset>
                <fieldset className="rcp-fset"><legend>{t('admin.recipes.config.look')}</legend><LookPicker recipe={recipe} onChange={(look) => change({ look })} /></fieldset>
                <fieldset className="rcp-fset"><legend>{t('admin.recipes.config.ingredients')}</legend>
                    <div className="rcp-ig">{INGREDIENTS.map((ingredient) => <IngredientRow key={ingredient} id={id} ingredient={ingredient} recipe={recipe} onChange={change} />)}</div>
                </fieldset>
                {recipe.definition
                    ? <fieldset className="rcp-fset"><legend>{t('admin.recipes.config.blocks')}</legend><BlockSummary recipe={recipe} />
                        <div><button type="button" className="ak-btn" data-act="edit-blocks" onClick={() => recipes.build({ from: 'edit', id })}>{t('admin.recipes.config.editBlocks')}</button></div></fieldset>
                    : <p className="ak-hint">{t('admin.recipes.config.codeRecipe')}</p>}
            </div>
            <div className="rcp-side">
                <WhereItShows id={id} recipe={recipe} isRecommended={recipes.draft.recommended === id} />
                <p className="ak-hint">{t(recipe.visible ? 'admin.recipes.config.visible' : 'admin.recipes.config.invisible')}{recipes.draft.recommended === id ? ` ${t('admin.recipes.config.isRecommended')}` : ''}</p>
            </div>
        </div>
    )
}

/** The blocks of a recipe, in words. */
function BlockSummary({ recipe }: { recipe: RecipeDraft }) {
    const blocks = recipe.definition!
    const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
    const minutes = blocks.minSeconds ? t('admin.recipes.builder.shortUnder', { time: clock(blocks.minSeconds) }) : t('admin.recipes.builder.shortNone')
    const words = [
        t(`admin.recipes.builder.sources.${ownSourceIdOf(blocks.source) === null ? blocks.source : 'own'}`), t(`admin.recipes.builder.${blocks.direction}`), t('admin.recipes.option.skip', { n: blocks.skip }),
        `${t('admin.recipes.builder.take')}: ${blocks.take}`, `${t('admin.recipes.builder.shortLabel')}: ${minutes}`,
        `${t('admin.recipes.builder.longLabel')}: ${blocks.maxSeconds ? t('admin.recipes.builder.longOver', { time: clock(blocks.maxSeconds) }) : t('admin.recipes.builder.shortNone')}`,
        t(`ui.recipe.grouping.${camel(blocks.grouping)}.label`),
    ]
    return <div className="rcp-blocksum">{words.map((word) => <span key={word} className="ak-badge">{word}</span>)}</div>
}

const UP = <Icon name="UpChevron" className="w-4 h-4" />
const DOWN = <Icon name="ChevronDown" className="w-4 h-4" />

/** What a recipe of the list is: the recommended, its badge, hidden, new and not saved. */
function Tags({ recipe, isRecommended }: { recipe: RecipeDraft; isRecommended: boolean }) {
    return (
        <div className="rcp-tags">
            {isRecommended && <span className="ak-badge accent" data-tag="recommended">{t('admin.recipes.tag.recommended')}</span>}
            <span className="ak-badge">{badgeOf(recipe)}</span>
            {!recipe.visible && <span className="ak-badge rcp-hid" data-tag="hidden">{t('admin.recipes.tag.hidden')}</span>}
            {recipe.isNew && <span className="ak-badge rcp-new" data-tag="new">{t('admin.recipes.tag.new')}</span>}
        </div>
    )
}

/** F104: «Duplicar» - on every recipe that has blocks to copy (the one that has none says why on its row); off when the list is full. */
function Duplicate({ recipes, id, name }: { recipes: Recipes; id: string; name: string }) {
    if (!recipes.duplicable(id)) return null
    const full = recipes.draft.order.length >= RECIPES_LIMITS.recipes
    return (
        <button type="button" className="ak-btn" data-act="duplicate" aria-label={t('admin.recipes.duplicateOf', { name })} disabled={full}
            title={full ? t('admin.recipes.duplicateFull', { max: RECIPES_LIMITS.recipes }) : undefined} onClick={() => recipes.duplicate(id)}>{t('admin.recipes.duplicate')}</button>
    )
}

/** F104: «Tirar a cópia» - only on a copy not saved yet; it leaves alone, the other changes stay. The recommended one stays until another is. */
function RemoveCopy({ recipes, id, name, onGone }: { recipes: Recipes; id: string; name: string; onGone: () => void }) {
    if (!isUnsavedCopy(recipes.draft.recipes[id])) return null
    const held = recipes.draft.recommended === id
    return (
        <button type="button" className="ak-btn" data-act="remove-copy" aria-label={t('admin.recipes.removeCopyOf', { name })} disabled={held}
            title={held ? t('admin.recipes.removeCopyHeld') : undefined} onClick={() => { recipes.removeCopy(id); onGone() }}>{t('admin.recipes.removeCopy')}</button>
    )
}

interface RowProps { recipes: Recipes; id: string; index: number; open: boolean; onOpen: (id: string | null) => void; drag: DragHandlers }

function RowHead({ recipes, id, index, open, onOpen }: Omit<RowProps, 'drag'>) {
    const recipe = recipes.draft.recipes[id]
    const last = index === recipes.draft.order.length - 1
    const isRecommended = recipes.draft.recommended === id
    const name = shownName(recipe)
    const looks = looksOf(recipe.look)
    return (
        <div className="rcp-row-h">
            <span className="rcp-ctl">
                <span className="rcp-grip" title={t('admin.recipes.grip')} aria-hidden="true"><Icon name="GripVertical" className="w-4 h-4" /></span>
                <span className="rcp-ord">
                    <button type="button" className="ak-icon" data-act="up" aria-label={t('admin.recipes.up', { name })} disabled={index === 0} onClick={() => recipes.move(id, index - 1)}>{UP}</button>
                    <button type="button" className="ak-icon" data-act="down" aria-label={t('admin.recipes.down', { name })} disabled={last} onClick={() => recipes.move(id, index + 1)}>{DOWN}</button>
                </span>
                <span className="rcp-pos">{index + 1}</span>
            </span>
            <span className={`rcp-ico bg-gradient-to-br ${looks.from} ${looks.to}`}><Icon name={looks.icon} className="w-5 h-5 text-white" /></span>
            <div className="rcp-row-t">
                <b>{name}</b>
                <small>{recipe.texts[getLocale() === 'pt' ? 'en' : 'pt'].name || '—'} · {t(`admin.recipes.kind.${recipe.definition ? 'blocks' : 'code'}`)}</small>
                <Tags recipe={recipe} isRecommended={isRecommended} />
                {!recipes.duplicable(id) && <small data-no-duplicate>{t('admin.recipes.duplicateNo')}</small>}
            </div>
            <div className="rcp-acts">
                <button type="button" className="ak-switch" role="switch" aria-checked={recipe.visible} aria-label={t('admin.recipes.shows', { name })} data-act="visible" onClick={() => recipes.show(id, !recipe.visible)}>
                    <i aria-hidden="true" /><span>{t(recipe.visible ? 'admin.recipes.on' : 'admin.recipes.off')}</span>
                </button>
                <button type="button" className="rcp-star" aria-pressed={isRecommended} data-act="recommend" disabled={!recipe.visible} title={recipe.visible ? undefined : t('admin.recipes.recommendHidden')} onClick={() => recipes.recommend(id)}>
                    <Icon name="Star" className="w-4 h-4" />{t(isRecommended ? 'admin.recipes.recommended' : 'admin.recipes.recommend')}
                </button>
                <Duplicate recipes={recipes} id={id} name={name} />
                {/* its «Configurar» closes with it: the next copy may take the same id */}
                <RemoveCopy recipes={recipes} id={id} name={name} onGone={() => onOpen(null)} />
                <button type="button" className="ak-btn" data-act="configure" aria-expanded={open} onClick={() => onOpen(open ? null : id)}>{t(open ? 'admin.recipes.close' : 'admin.recipes.configure')}</button>
            </div>
        </div>
    )
}

function Row(props: RowProps) {
    const { recipes, id, open, drag } = props
    const recipe = recipes.draft.recipes[id]
    const classes = ['rcp-row', recipe.visible ? '' : 'off', open ? 'open' : '', recipes.moved === id ? 'moved' : '', drag.over === id ? 'over' : ''].filter(Boolean).join(' ')
    return (
        <li className={classes} data-rid={id} draggable onDragStart={(event) => drag.start(event, id)} onDragOver={(event) => drag.overOn(event, id)} onDrop={(event) => drag.drop(event, id)} onDragEnd={drag.end}>
            <RowHead {...props} />
            {open && <Config recipes={recipes} id={id} />}
        </li>
    )
}

/* ---------- the drag to reorder (the arrows do the same without dragging; Esc gives a drag up) ---------- */

interface DragHandlers {
    over: string | null
    start: (event: DragEvent, id: string) => void
    overOn: (event: DragEvent, id: string) => void
    drop: (event: DragEvent, id: string) => void
    end: () => void
}

function useDrag(recipes: Recipes): DragHandlers {
    const [dragged, setDragged] = useState<string | null>(null)
    const [over, setOver] = useState<string | null>(null)
    useEffect(() => {
        const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') { setDragged(null); setOver(null) } }
        window.addEventListener('keydown', escape)
        return () => window.removeEventListener('keydown', escape)
    }, [])
    return {
        over,
        start: (event, id) => { setDragged(id); event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', id) },
        overOn: (event, id) => { if (!dragged) return; event.preventDefault(); setOver(id === dragged ? null : id) },
        drop: (event, id) => {
            if (!dragged) return
            event.preventDefault()
            recipes.move(dragged, recipes.draft.order.indexOf(id))
            setDragged(null); setOver(null)
        },
        end: () => { setDragged(null); setOver(null) },
    }
}

/* ---------- the save bar ---------- */

function Confirm({ recipes }: { recipes: Recipes }) {
    const { draft } = recipes
    const names = (ids: string[]) => ids.map((id) => shownName(draft.recipes[id])).join(' · ')
    const visible = draft.order.filter((id) => draft.recipes[id].visible)
    const hidden = draft.order.filter((id) => !draft.recipes[id].visible)
    return (
        <div className="cms-msg conf" role="alertdialog" aria-label={t('admin.confirm.label')} data-state="confirm">
            <b>{t('admin.recipes.confirm.title')}</b>
            <ul>
                <li>{tPlural('admin.recipes.confirm.visible', visible.length, { count: visible.length, names: names(visible) })}</li>
                {hidden.length > 0 && <li>{t('admin.recipes.confirm.hidden', { names: names(hidden) })}</li>}
                <li>{t('admin.recipes.confirm.recommended', { name: shownName(draft.recipes[draft.recommended]) })}</li>
            </ul>
            <span className="cms-soft">{t('admin.recipes.confirm.note')}</span>
            <div className="cms-acts">
                <button type="button" className="ak-btn pri" data-act="save-confirm" onClick={recipes.confirm}>{t('admin.recipes.confirm.go')}</button>
                <button type="button" className="ak-btn" data-act="save-back" onClick={recipes.back}>{t('admin.confirm.back')}</button>
            </div>
        </div>
    )
}

function Message({ recipes }: { recipes: Recipes }) {
    const state = recipes.save
    switch (state.step) {
        case 'confirm': return <Confirm recipes={recipes} />
        case 'saving': return <SavingMessage />
        case 'saved': return <div className="cms-msg ok" role="status" data-state="saved">✓ {t('admin.recipes.saved')}</div>
        case 'failed': return <FailedMessage reason={state.reason} detail={state.detail} onRetry={recipes.confirm} />
        case 'conflict': return (
            <div className="cms-msg conf" role="alert" data-state="conflict">
                <b>{t('admin.recipes.conflict.title')}</b>
                <span>{t('admin.recipes.conflict.theirs', { count: state.theirs.order.filter((id) => state.theirs.recipes[id].visible).length, name: shownName(state.theirs.recipes[state.theirs.recommended]) })}</span>
                <div className="cms-acts">
                    <button type="button" className="ak-btn" data-act="conflict-mine" onClick={() => recipes.resolve('mine')}>{t('admin.conflict.mine')}</button>
                    <button type="button" className="ak-btn" data-act="conflict-theirs" onClick={() => recipes.resolve('theirs')}>{t('admin.conflict.theirs')}</button>
                </div>
            </div>
        )
        default: return null
    }
}

function RecipesBar({ recipes }: { recipes: Recipes }) {
    const count = recipes.unsaved
    const busy = recipes.save.step === 'saving'
    const held = busy || recipes.save.step === 'confirm' || recipes.save.step === 'conflict'
    return (
        <>
            <TopKeys>
                <div className={count ? 'cms-bar has' : 'cms-bar'} data-unsaved={count}>
                    <div className="cms-bar-info" aria-live="polite">
                        <b>{count ? tPlural('admin.recipes.bar.unsaved', count, { count }) : t('admin.bar.saved')}</b>
                        <span>{count ? t('admin.bar.unsavedHint') : t('admin.bar.savedHint')}</span>
                    </div>
                    <div className="cms-acts">
                        <button type="button" className="ak-btn" data-act="discard" disabled={!count || busy} onClick={recipes.discard}>{t('admin.bar.discard')}</button>
                        <button type="button" className="ak-btn pri" data-act="save" disabled={!recipes.publishable || held} onClick={recipes.askSave}>{t('admin.bar.save')}</button>
                    </div>
                </div>
            </TopKeys>
            <Message recipes={recipes} />
        </>
    )
}

/* ---------- the head and the section ---------- */

/** What the Blend screen shows now: the list published here, or the recipes of the code and why. */
export function RecipesSource({ recipes }: { recipes: Recipes }) {
    const source = recipes.read?.source ?? 'code'
    return (
        <>
            <p className="cms-site" data-recipes-source={source}>
                <span className="cms-soft">{t('admin.recipes.source.label')}:</span> <b>{t(`admin.recipes.source.${source}`)}</b>
                {source === 'code' && <span className="cms-soft"> · {t('admin.recipes.source.codeNote')}</span>}
                {source === 'failed' && <span className="ak-badge warn">{t('admin.recipes.source.failedTag')}</span>}
            </p>
            {source === 'failed' && <div className="ak-notice warn" role="status">{t('admin.recipes.source.failedNote')}</div>}
        </>
    )
}

function Said({ recipes }: { recipes: Recipes }) {
    const said = recipes.said
    return <p className="rcp-said" aria-live="polite">{said ? t(`admin.recipes.said.${said.key}`, { name: said.name, place: said.place ?? '' }) : ''}</p>
}

function List({ recipes }: { recipes: Recipes }) {
    const [open, setOpen] = useState<string | null>(null)
    const drag = useDrag(recipes)
    const box = useRef<HTMLOListElement>(null)
    // after an arrow, the keyboard stays on the recipe that moved: its button of the same direction, or the other at an end
    const [focus, setFocus] = useState<{ id: string; act: string } | null>(null)
    useEffect(() => {
        if (!focus) return
        const row = box.current?.querySelector(`[data-rid="${focus.id}"]`)
        const wanted = row?.querySelector<HTMLButtonElement>(`[data-act="${focus.act}"]:not(:disabled)`) ?? row?.querySelector<HTMLButtonElement>('[data-act="up"]:not(:disabled), [data-act="down"]:not(:disabled)')
        wanted?.focus()
        setFocus(null)
    }, [focus])
    const onClick = (event: { target: EventTarget }) => {
        const button = (event.target as HTMLElement).closest?.('[data-act="up"], [data-act="down"]')
        const row = button?.closest('[data-rid]')
        if (button && row) setFocus({ id: row.getAttribute('data-rid') ?? '', act: button.getAttribute('data-act') ?? 'up' })
    }
    return (
        <ol className="rcp-list" aria-label={t('admin.recipes.list')} ref={box} onClick={onClick}>
            {recipes.draft.order.map((id, index) => <Row key={id} recipes={recipes} id={id} index={index} open={open === id} onOpen={setOpen} drag={drag} />)}
        </ol>
    )
}

export function RecipesSection({ recipes, own }: { recipes: Recipes; own?: OwnSources }) {
    if (recipes.builder) return <RecipeBuilder recipes={recipes} own={own} />
    return (
        <>
            <RecipesBar recipes={recipes} />
            {recipes.guard && <div className="ak-notice err" role="alert" data-guard>{t('admin.recipes.guard')}</div>}
            <List recipes={recipes} />
            <Said recipes={recipes} />
            <div className="rcp-addrow">
                <button type="button" className="ak-btn pri" data-act="new-recipe" onClick={() => recipes.build({ from: 'blank' })}><Icon name="Plus" className="w-4 h-4" />{t('admin.recipes.add')}</button>
                <span className="ak-hint">{t('admin.recipes.addHint')}</span>
            </div>
            <section className="rcp-later" aria-label={t('admin.recipes.later.title')}>
                <h3><Icon name="Wand" className="w-4 h-4" />{t('admin.recipes.later.title')}</h3>
                <p>{t('admin.recipes.later.body')}</p>
                {/* the chat lives over the builder (F99): a new recipe opens under it, and the source saved there comes back chosen in its block 1 */}
                <div><button type="button" className="ak-btn" data-act="list-to-own-source" disabled={!own} onClick={() => { recipes.build({ from: 'blank' }); own?.show() }}>{t('admin.recipes.later.button')}</button></div>
            </section>
        </>
    )
}
