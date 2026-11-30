/**
 * The two groups of a recipe on its screen, as two tabs (F103, REQ-01; the approved prototype, design/proposals/f103-recipe-screen/
 * option-c-tabs.html): «Ingredientes» - what the person sees on the Blend screen and where each starts, and the blocks of a recipe made of
 * blocks - and «Texto e aparência» - the name, the description and the badge in both languages, the colour, the icon and the card as the
 * Blend screen draws it. One group on view at a time; the tab says what its group holds while it is out of view: a dot for a change not
 * saved, «1 erro», «falta o nome». The tabs follow the ARIA tabs pattern (the arrows, Home and End move between them, and the focus goes along).
 *
 * The same pieces serve «Configurar», in the open row of the list (RecipesPanel.tsx), and the builder of a recipe of blocks (RecipeBuilder.tsx).
 */
import { useRef, type KeyboardEvent, type ReactNode } from 'react'
import { RECIPE_COLORS, RECIPE_ICONS } from '@shared/content/recipes.js'
import { ownSourceIdOf } from '@shared/content/recipeDefinition.js'
import { getLocale, t, tPlural } from '../../i18n/t.js'
import { Icon } from '../../ui/Icon'
import { RecipeCards, type RecipeOfCard } from '../../ui/recipe/RecipeCards'
import { DEFAULT_CHOICES, GROUPING_STRATEGIES, OUTPUT_MODES, RANKING_TYPES, skipTopOf } from '../../models/recipeIngredients.js'
import { ICON_NAMES, cardsOf, looksOf } from '../../models/recipeLooks.js'
import {
    GROUPS, INGREDIENTS, LOCALES, TEXT_FIELDS, groupChanged, groupErrors, ingredientBlocked, textLimit,
    type Group, type Ingredient, type Locale, type RecipeDraft, type StartValue, type TextField,
} from './recipesModel'
import { nameOf, type Recipes } from './useRecipes'

/** The gradient of a colour of the closed list, as the site's card draws it. */
export const swatchOf = (color: string): string => {
    const looks = looksOf({ color, icon: 'music' })
    return `bg-gradient-to-br ${looks.from} ${looks.to}`
}

/** The name of a recipe in the list, or «(sem nome)». */
export const shownName = (recipe: RecipeDraft | undefined): string => nameOf(recipe) || t('admin.recipes.noName')

/** The badge of a recipe in the list: its text, or the screen's word for one with none. */
export const badgeOf = (recipe: RecipeDraft): string => recipe.texts[getLocale() === 'pt' ? 'pt' : 'en'].badge.trim() || recipe.texts.pt.badge.trim() || recipe.texts.en.badge.trim() || t('ui.recipe.badgeDefault')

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

/** The padlock of a locked ingredient (the site's icon set has none; this one is drawn here, in the Painel's own code). */
const Padlock = () => (
    <svg className="rcp-lock-i" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
)

/* ---------- the tabs ---------- */

/** What a tab says of its group: how many errors, a change not saved, and (the builder, before it is tried) that the name is missing. */
export interface GroupMarks { errors: number; changed: boolean; noName?: boolean }

/** The name of a group; in the builder «Ingredientes» is the blocks. */
const groupName = (group: Group, inBuilder: boolean): string => t(`admin.recipes.group.${group === 'ing' && inBuilder ? 'ingBuilder' : group}`)

const tabId = (id: string, group: Group): string => ['tab', id, group].join('-')
/** The id of the panel of a recipe: the one its two tabs control. */
const panelId = (id: string): string => ['tabp', id].join('-')

/** The marks a recipe of the list has in each group. */
export function marksOf(now: RecipeDraft, was: RecipeDraft | undefined, missingName = false, noName = false): Record<Group, GroupMarks> {
    return {
        ing: { errors: groupErrors(now, 'ing'), changed: groupChanged(now, was, 'ing') },
        txt: { errors: groupErrors(now, 'txt', missingName), changed: groupChanged(now, was, 'txt'), noName },
    }
}

const STEP: Record<string, (now: Group) => Group> = {
    ArrowRight: (now) => (now === 'ing' ? 'txt' : 'ing'), ArrowLeft: (now) => (now === 'ing' ? 'txt' : 'ing'), Home: () => 'ing', End: () => 'txt',
}

/** The two tabs. A press, or the arrows, Home and End, change the group on view; the keyboard stays on the tab chosen. */
export function GroupTabs({ id, tab, onTab, marks, inBuilder = false }: { id: string; tab: Group; onTab: (group: Group) => void; marks: Record<Group, GroupMarks>; inBuilder?: boolean }) {
    const buttons = useRef<Partial<Record<Group, HTMLButtonElement | null>>>({})
    const onKeyDown = (event: KeyboardEvent) => {
        const step = STEP[event.key]
        if (!step) return
        event.preventDefault()
        const next = step(tab)
        onTab(next)
        buttons.current[next]?.focus()
    }
    return (
        <div className="rcp-tabs" role="tablist" aria-label={t('admin.recipes.group.label')} onKeyDown={onKeyDown}>
            {GROUPS.map((group) => {
                const { errors, changed, noName } = marks[group]
                return (
                    <button key={group} type="button" role="tab" className="rcp-tab" id={tabId(id, group)} data-tab={group} aria-selected={tab === group} aria-controls={panelId(id)} tabIndex={tab === group ? 0 : -1}
                        ref={(element) => { buttons.current[group] = element }} onClick={() => onTab(group)}>
                        {groupName(group, inBuilder)}
                        {errors > 0 ? <span className="ak-badge err" data-mark="errors">{tPlural('admin.recipes.mark.errors', errors, { count: errors })}</span>
                            : noName ? <span className="ak-badge new" data-mark="no-name">{t('admin.recipes.mark.noName')}</span>
                                : changed ? <><span className="dot" data-mark="changed" aria-hidden="true" /><span className="ak-vh">{t('admin.recipes.mark.changedTab')}</span></> : null}
                    </button>
                )
            })}
        </div>
    )
}

/** The group on view: one line of what it holds, its marks (the error is said on the tab only), and its body. */
export function GroupPanel({ id, tab, changed, shown, inBuilder = false, children }: { id: string; tab: Group; changed: boolean; shown?: number; inBuilder?: boolean; children: ReactNode }) {
    return (
        <div className="rcp-tabp" role="tabpanel" id={panelId(id)} aria-labelledby={tabId(id, tab)} data-group={tab}>
            <div className="rcp-tabh">
                <p className="rcp-tabsay">{t(`admin.recipes.group.${tab === 'ing' && inBuilder ? 'ingBuilderSay' : `${tab}Say`}`)}</p>
                <div className="rcp-marks">
                    {shown !== undefined && <span className="ak-badge" data-mark="shown">{t('admin.recipes.mark.shown', { count: shown, total: INGREDIENTS.length })}</span>}
                    {changed && <span className="ak-badge accent" data-mark="changed">{t('admin.recipes.mark.changed')}</span>}
                </div>
            </div>
            <div className={tab === 'txt' ? 'rcp-grp-b split' : 'rcp-grp-b'}>{children}</div>
        </div>
    )
}

/* ---------- «Texto e aparência» ---------- */

/** The id of a text field of a recipe on the page: what «Ir para o campo» looks for. */
export const textFieldId = (id: string, field: TextField, locale: Locale): string => ['recipe', id, field, locale].join('-')

const noNameId = (id: string): string => ['recipe', id, 'no', 'name'].join('-')

/** The count of a text beside its label, from 80% of its limit on; red past it. */
function Count({ length, limit }: { length: number; limit: number }) {
    if (length < limit * 0.8) return null
    return <span className={length > limit ? 'rcp-cnt over' : 'rcp-cnt'} data-count>{t('admin.recipes.text.count', { count: length, limit })}</span>
}

function TextInput({ id, locale, field, value, missing, onChange }: { id: string; locale: Locale; field: TextField; value: string; missing: boolean; onChange: (text: string) => void }) {
    const htmlId = textFieldId(id, field, locale)
    const limit = textLimit(field)
    const length = Array.from(value).length
    const over = length > limit
    // what explains a field marked invalid: by how much it is past its limit, else that the name is missing
    const errorId = [htmlId, 'e'].join('-')
    const explained = over ? errorId : missing ? noNameId(id) : undefined
    const props = {
        id: htmlId, className: 'ak-input', value, 'data-field': `${field}.${locale}`, autoComplete: 'off', 'aria-invalid': explained ? true : undefined, 'aria-describedby': explained,
        onChange: (event: { target: { value: string } }) => onChange(event.target.value),
    }
    return (
        <div className="rcp-fld">
            <label className="ak-lb" htmlFor={htmlId}>{t(`admin.recipes.field.${field}.${locale}`)}<Count length={length} limit={limit} /></label>
            {field === 'description' ? <textarea {...props} /> : <input {...props} />}
            {over && <p className="ak-err-t" aria-live="polite" id={errorId} data-text-error>{t('admin.recipes.text.over', { limit, over: length - limit })}</p>}
            {/* the audit's finding 9: the sentence that asks for the name stands with the first field of the name, not three fields below */}
            {missing && locale === LOCALES[0] && <p className="ak-err-t" role="alert" id={noNameId(id)} data-no-name>{t('admin.recipes.builder.noName')}</p>}
        </div>
    )
}

/** The name, description and badge, in Portuguese and in English; each says its count near its limit, and by how much it is past it. */
export function TextsFields({ id, recipe, missingName = false, onChange }: { id: string; recipe: RecipeDraft; missingName?: boolean; onChange: (texts: RecipeDraft['texts']) => void }) {
    const set = (locale: Locale, field: TextField, text: string) => onChange({ ...recipe.texts, [locale]: { ...recipe.texts[locale], [field]: text } })
    return (
        <div className="rcp-two">
            {LOCALES.map((locale) => (
                <div key={locale} className="rcp-fset">
                    {TEXT_FIELDS.map((field) => <TextInput key={field} id={id} locale={locale} field={field} value={recipe.texts[locale][field]} missing={missingName && field === 'name'} onChange={(text) => set(locale, field, text)} />)}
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

/** The inside of «Texto e aparência»: the texts and the look, with the card of the Blend screen beside them (above them on a phone). */
export function TextAndLook({ id, recipe, missingName, onChange, side }: { id: string; recipe: RecipeDraft; missingName?: boolean; onChange: (change: Partial<RecipeDraft>) => void; side: ReactNode }) {
    return (
        <>
            <div className="rcp-g-main">
                <TextsFields id={id} recipe={recipe} missingName={missingName} onChange={(texts) => onChange({ texts })} />
                {recipe.fromCode && <p className="ak-hint">{t('admin.recipes.config.textsHint')}</p>}
                <LookPicker recipe={recipe} onChange={(look) => onChange({ look })} />
            </div>
            <div className="rcp-g-side">{side}</div>
        </>
    )
}

/* ---------- «Ingredientes» ---------- */

const camel = (value: string): string => value.replace(/_(\w)/g, (_, letter: string) => letter.toUpperCase())
const range = (from: number, to: number): number[] => Array.from({ length: Math.max(0, to - from + 1) }, (_, index) => from + index)
const DURATIONS = [30, 45, 60, 75, 90, 120, 150, 180]

/** The options of an ingredient where it may start, as the Blend screen offers them. */
function optionsOf(ingredient: Ingredient, recipe: RecipeDraft): Array<[StartValue, string]> {
    switch (ingredient) {
        case 'trackCount': return range(1, 10).map((n) => [n, t('admin.recipes.option.top', { n })])
        case 'skip': { const from = recipe.definition?.skip ?? 0; return range(from, skipTopOf(from)).map((n) => [n, t('admin.recipes.option.skip', { n })]) }
        case 'groupingStrategy': return GROUPING_STRATEGIES.filter(({ value }) => !(recipe.definition && value === 'shuffle')).map(({ value }) => [value, t(`ui.recipe.grouping.${camel(value)}.label`)])
        case 'outputMode': return OUTPUT_MODES.map(({ value }) => [value, t(`ui.recipe.structure.${value}.label`)])
        case 'duration': return DURATIONS.map((n) => [n, t('admin.recipes.option.minutes', { n })])
        default: return RANKING_TYPES.map(({ value }) => [value, t(`ui.recipe.source.${value}.label`)])
    }
}

/** Where an ingredient starts: the owner's, else the screen's own start (the skip: the recipe's). */
const startOf = (ingredient: Ingredient, recipe: RecipeDraft): StartValue => recipe.start[ingredient]
    ?? (ingredient === 'skip' ? recipe.definition?.skip ?? 0 : (DEFAULT_CHOICES as Record<string, StartValue>)[ingredient])

/** F102 REQ-03: the two ingredients that, turned on in a recipe made of blocks, count over a block of it. */
const OVER_BLOCK: readonly Ingredient[] = ['trackCount', 'rankingType']

function IngredientRow({ id, ingredient, recipe, onChange }: { id: string; ingredient: Ingredient; recipe: RecipeDraft; onChange: (change: Partial<RecipeDraft>) => void }) {
    const blocked = ingredientBlocked(ingredient, id)
    const on = !blocked && recipe.shown.includes(ingredient)
    // the order of the ingredients is the screen's, whatever the order they were turned on in: on, off and on again is no change
    const toggle = (checked: boolean) => onChange({ shown: INGREDIENTS.filter((one) => (one === ingredient ? checked : recipe.shown.includes(one))) })
    const pick = (value: string) => onChange({ start: { ...recipe.start, [ingredient]: Number.isNaN(Number(value)) ? value : Number(value) } })
    const selectId = ['recipe', id, 'start', ingredient].join('-')
    return (
        <div className={['rcp-igr', blocked ? 'locked' : on ? '' : 'is-off'].filter(Boolean).join(' ')} data-ingredient={ingredient}>
            <label className="rcp-ck">
                <input type="checkbox" checked={on} disabled={Boolean(blocked)} onChange={(event) => toggle(event.target.checked)} />
                <span>
                    {t(`admin.recipes.ingredient.${ingredient}`)}
                    {blocked ? <small className="lock"><Padlock />{t(`admin.recipes.ingredient.blocked.${blocked}`)}</small>
                        : recipe.definition && OVER_BLOCK.includes(ingredient) ? <small data-over-block>{t(`admin.recipes.ingredient.over.${ingredient}`)}</small> : null}
                </span>
            </label>
            <label className="ak-vh" htmlFor={selectId}>{t('admin.recipes.ingredient.startsAt', { name: t(`admin.recipes.ingredient.${ingredient}`) })}</label>
            <select id={selectId} className="ak-input" disabled={!on} value={String(startOf(ingredient, recipe))} onChange={(event) => pick(event.target.value)}>
                {optionsOf(ingredient, recipe).map(([value, label]) => <option key={String(value)} value={String(value)}>{label}</option>)}
            </select>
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

/** How many ingredients the person sees: the ones turned on that the recipe does not lock. */
const shownCount = (id: string, recipe: RecipeDraft): number => recipe.shown.filter((ingredient) => !ingredientBlocked(ingredient, id)).length

/** The inside of «Ingredientes» for a recipe of the list: how to read it, the six ingredients, and the blocks (or why there are none). */
function Ingredients({ recipes, id }: { recipes: Recipes; id: string }) {
    const recipe = recipes.draft.recipes[id]
    const locks = INGREDIENTS.some((ingredient) => ingredientBlocked(ingredient, id))
    return (
        <>
            <p className="rcp-pvguide"><b>{t('admin.recipes.builder.howToRead')}</b> {t('admin.recipes.config.how')}</p>
            {locks && <p className="rcp-lockn" data-lock-note><Padlock /><span>{t('admin.recipes.config.lockNote')}</span></p>}
            <div className="rcp-ig two" role="group" aria-label={t('admin.recipes.config.ingredients')}>
                {INGREDIENTS.map((ingredient) => <IngredientRow key={ingredient} id={id} ingredient={ingredient} recipe={recipe} onChange={(change) => recipes.change(id, change)} />)}
            </div>
            {recipe.definition
                ? (
                    <div className="rcp-blocks">
                        <h4 className="rcp-sub">{t('admin.recipes.config.blocks')}</h4>
                        <BlockSummary recipe={recipe} />
                        <div><button type="button" className="ak-btn" data-act="edit-blocks" onClick={() => recipes.build({ from: 'edit', id })}>{t('admin.recipes.config.editBlocks')}</button></div>
                    </div>
                )
                : <p className="ak-hint">{t('admin.recipes.config.codeRecipe')}</p>}
        </>
    )
}

/* ---------- the open recipe of the list ---------- */

/** «Configurar»: the two tabs of a recipe of the list, «Ingredientes» first. */
export function RecipeConfig({ recipes, id, tab, onTab }: { recipes: Recipes; id: string; tab: Group; onTab: (group: Group) => void }) {
    const recipe = recipes.draft.recipes[id]
    const marks = marksOf(recipe, recipes.saved.recipes[id])
    const isRecommended = recipes.draft.recommended === id
    return (
        <div className="rcp-open" data-config={id}>
            <GroupTabs id={id} tab={tab} onTab={onTab} marks={marks} />
            <GroupPanel id={id} tab={tab} changed={marks[tab].changed} shown={tab === 'ing' ? shownCount(id, recipe) : undefined}>
                {tab === 'ing' ? <Ingredients recipes={recipes} id={id} /> : (
                    <TextAndLook id={id} recipe={recipe} onChange={(change) => recipes.change(id, change)} side={(
                        <>
                            <WhereItShows id={id} recipe={recipe} isRecommended={isRecommended} />
                            <p className="ak-hint">{t(recipe.visible ? 'admin.recipes.config.visible' : 'admin.recipes.config.invisible')}{isRecommended ? ` ${t('admin.recipes.config.isRecommended')}` : ''}</p>
                        </>
                    )} />
                )}
            </GroupPanel>
        </div>
    )
}
