/**
 * The Painel's «Receitas da Mistura» section (F92, REQ-01, REQ-02, REQ-03, REQ-07; the approved prototype,
 * design/proposals/f92-recipes/prototype-v1.html, tab «Admin · Receitas»): the recipes the Blend screen offers, in its order. Each shows
 * or hides (the recommended cannot hide), moves by a drag or by its arrows, may be THE recommended one, and opens «Configurar» for its
 * texts in both languages, its look from the closed lists, the ingredients the person sees and where each starts, and - for a recipe made
 * of blocks - «Mudar os blocos». «Nova receita, de blocos» opens the builder (RecipeBuilder.tsx). One «Salvar» that confirms what goes
 * live and publishes at once, as the other sections'.
 *
 * F103 (REQ-01): the open recipe is two tabs, «Ingredientes» and «Texto e aparência» (RecipeGroups.tsx); a text past its limit holds
 * «Salvar», the bar says so and, with that recipe closed, a notice over the list leads to the field. F105 (REQ-01, REQ-02): «Salvar»
 * publishes at once, with no step that confirms; «Salvo e no ar» then says what is live - what shows, in which order, the recommended.
 * F106 (REQ-01): the head of the section carries the rule «base e ajuste» in bold (`RecipesRule`), over the list.
 *
 * It is drawn with the admin kit's pieces (`ak-*`) and the Painel's own (`cms-*`, `rcp-*`), under the same skin; the card of the
 * Blend screen («Como fica na tela de Blend») is the site's own (ui/recipe/RecipeCards).
 */
import { useEffect, useRef, useState, type DragEvent } from 'react'
import { RECIPES_LIMITS } from '@shared/content/recipes.js'
import { getLocale, t, tPlural } from '../../i18n/t.js'
import { Icon } from '../../ui/Icon'
import { looksOf } from '../../models/recipeLooks.js'
import { FailedMessage, SavingMessage } from './SaveBar'
import { TopKeys } from './TopKeys'
import { RecipeBuilder } from './RecipeBuilder'
import { RecipeConfig, badgeOf, shownName, textFieldId } from './RecipeGroups'
import type { OwnSources } from './useSources'
import { isUnsavedCopy, textErrors, type Draft, type Group, type RecipeDraft } from './recipesModel'
import type { Recipes } from './useRecipes'

/* ---------- a recipe of the list ---------- */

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

interface RowProps { recipes: Recipes; id: string; index: number; open: boolean; onOpen: (id: string | null) => void; tab: Group; onTab: (group: Group) => void; drag: DragHandlers }

function RowHead({ recipes, id, index, open, onOpen }: Omit<RowProps, 'drag' | 'tab' | 'onTab'>) {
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
    const { recipes, id, open, tab, onTab, drag } = props
    const recipe = recipes.draft.recipes[id]
    const classes = ['rcp-row', recipe.visible ? '' : 'off', open ? 'open' : '', recipes.moved === id ? 'moved' : '', drag.over === id ? 'over' : ''].filter(Boolean).join(' ')
    return (
        <li className={classes} data-rid={id} draggable onDragStart={(event) => drag.start(event, id)} onDragOver={(event) => drag.overOn(event, id)} onDrop={(event) => drag.drop(event, id)} onDragEnd={drag.end}>
            <RowHead {...props} />
            {open && <RecipeConfig recipes={recipes} id={id} tab={tab} onTab={onTab} />}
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

/** What is live after a save (F105 REQ-02): what shows and in which order, what is hidden, the recommended - what the step that confirmed used to say. */
function Saved({ draft }: { draft: Draft }) {
    const names = (ids: string[]) => ids.map((id) => shownName(draft.recipes[id])).join(' · ')
    const visible = draft.order.filter((id) => draft.recipes[id].visible)
    const hidden = draft.order.filter((id) => !draft.recipes[id].visible)
    return (
        <div className="cms-msg ok sum" role="status" data-state="saved">
            <b>✓ {t('admin.recipes.saved')}</b>
            <ul>
                <li>{tPlural('admin.recipes.confirm.visible', visible.length, { count: visible.length, names: names(visible) })}</li>
                {hidden.length > 0 && <li>{t('admin.recipes.confirm.hidden', { names: names(hidden) })}</li>}
                <li>{t('admin.recipes.confirm.recommended', { name: shownName(draft.recipes[draft.recommended]) })}</li>
            </ul>
        </div>
    )
}

function Message({ recipes }: { recipes: Recipes }) {
    const state = recipes.save
    switch (state.step) {
        case 'saving': return <SavingMessage />
        case 'saved': return <Saved draft={recipes.saved} />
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

/** What the bar says: a text past its limit first (it holds the save), else what is not saved, else that all is saved. */
function barWords(count: number, invalid: number): { state: string; title: string; hint: string } {
    if (invalid) return { state: 'cms-bar bad', title: tPlural('admin.recipes.bar.invalid', invalid, { count: invalid }), hint: t('admin.recipes.bar.invalidHint') }
    if (count) return { state: 'cms-bar has', title: tPlural('admin.recipes.bar.unsaved', count, { count }), hint: t('admin.bar.unsavedHint') }
    return { state: 'cms-bar', title: t('admin.bar.saved'), hint: t('admin.bar.savedHint') }
}

/** The keys of the top bar. In the builder they wait: what it holds joins the list first («Guardar os blocos», «Pôr na lista»). */
function RecipesBar({ recipes, inBuilder = false }: { recipes: Recipes; inBuilder?: boolean }) {
    const count = recipes.unsaved
    const invalid = recipes.invalid.length
    const busy = recipes.save.step === 'saving'
    const held = busy || recipes.save.step === 'conflict' || inBuilder
    const words = barWords(count, invalid)
    return (
        <>
            <TopKeys>
                <div className={words.state} data-unsaved={count} data-invalid={invalid}>
                    <div className="cms-bar-info" aria-live="polite">
                        <b>{words.title}</b>
                        <span>{words.hint}</span>
                    </div>
                    <div className="cms-acts">
                        <button type="button" className="ak-btn" data-act="discard" disabled={!count || busy || inBuilder} onClick={recipes.discard}>{t('admin.bar.discard')}</button>
                        <button type="button" className="ak-btn pri" data-act="save" disabled={!recipes.publishable || held} onClick={recipes.askSave}>{t('admin.bar.save')}</button>
                    </div>
                </div>
            </TopKeys>
            {!inBuilder && <Message recipes={recipes} />}
        </>
    )
}

/** A text past its limit in a recipe that is closed (F103): which one, and the way to the field. With the recipe open the field says it, and this stays out so the screen does not move under what is typed. */
function InvalidNotice({ recipes, open, onGo }: { recipes: Recipes; open: string | null; onGo: (id: string, fieldId: string) => void }) {
    const id = recipes.invalid.find((one) => one !== open)
    if (!id) return null
    const recipe = recipes.draft.recipes[id]
    const [error] = textErrors(recipe)
    return (
        <div className="ak-notice err rcp-inv" role="alert" data-invalid-notice={id}>
            <span>{t('admin.recipes.invalid.notice', { name: shownName(recipe), field: t(`admin.recipes.field.${error.field}.${error.locale}`).toLowerCase(), count: error.length, limit: error.limit })}</span>
            <button type="button" className="ak-btn" data-act="goto-error" onClick={() => onGo(id, textFieldId(id, error.field, error.locale))}>{t('admin.recipes.invalid.go')}</button>
        </div>
    )
}

/* ---------- the head and the section ---------- */

/**
 * F106 (REQ-01): the rule «base e ajuste», in bold, in the head of the section: what the ingredients are and what the seasonings are. A band
 * under the bar of the top, of the same panel; it is said once, here, and the groups of a recipe carry one short line each. It scrolls with the page.
 */
export function RecipesRule() {
    return (
        <div className="rcp-rule" role="note" aria-label={t('admin.recipes.rule.label')} data-rule="base-and-adjustment">
            <p className="rcp-rule-k">{t('admin.recipes.rule.name')}</p>
            <p><strong><em>{t('admin.recipes.sub.ing')}</em> {t('admin.recipes.rule.ing')}</strong></p>
            <p><strong><em>{t('admin.recipes.sub.sea')}</em> {t('admin.recipes.rule.sea')}</strong></p>
        </div>
    )
}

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

function List({ recipes, open, onOpen, tab, onTab }: { recipes: Recipes; open: string | null; onOpen: (id: string | null) => void; tab: Group; onTab: (group: Group) => void }) {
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
            {recipes.draft.order.map((id, index) => <Row key={id} recipes={recipes} id={id} index={index} open={open === id} onOpen={onOpen} tab={tab} onTab={onTab} drag={drag} />)}
        </ol>
    )
}

/** What the list of the recipes keeps while it is on screen: which recipe is open and on which tab, and the field a message asked to go to. */
export interface RecipesView {
    open: string | null
    tab: Group
    setTab: (group: Group) => void
    setWanted: (id: string | null) => void
    /** Opens a recipe on a tab (the first one when none is said). */
    openAt: (id: string | null, group?: Group) => void
}

/**
 * The state of the list, for the two cards of the section («As receitas» and «Nova receita», UAT-339: the kit draws each card, so it lives
 * above them); kept while the builder is on screen, so «Mudar os blocos» comes back to the recipe it left.
 */
export function useRecipesView(): RecipesView {
    const [open, setOpen] = useState<string | null>(null)
    const [tab, setTab] = useState<Group>('ing')
    const [wanted, setWanted] = useState<string | null>(null)
    const openAt = (id: string | null, group: Group = 'ing') => { setOpen(id); setTab(group) }
    // «Ir para o campo»: the field is on the page only after the recipe opened on its tab; it lands in the middle of the window, its sentence in sight
    useEffect(() => {
        if (!wanted) return
        const field = document.getElementById(wanted)
        field?.scrollIntoView?.({ block: 'center' })
        field?.focus({ preventScroll: true })
        setWanted(null)
    }, [wanted])
    return { open, tab, setTab, setWanted, openAt }
}

/** The builder of a recipe, and the bar of the top over it; the section has no cards while it is on screen. */
export function RecipesBuilding({ recipes, own, view }: { recipes: Recipes; own?: OwnSources; view: RecipesView }) {
    return <><RecipesBar recipes={recipes} inBuilder /><RecipeBuilder recipes={recipes} own={own} onKept={(id) => view.openAt(id)} /></>
}

/** Card 1, «As receitas»: the bar, the rule, what the Blend shows now, the list with its messages. */
export function RecipesListCard({ recipes, view }: { recipes: Recipes; view: RecipesView }) {
    return (
        <div data-block="recipes-list">
            <RecipesBar recipes={recipes} />
            {/* F106: the rule «base e ajuste» is the first thing of the section, right under the bar of its title */}
            <RecipesRule />
            <RecipesSource recipes={recipes} />
            <InvalidNotice recipes={recipes} open={view.open} onGo={(id, fieldId) => { view.openAt(id, 'txt'); view.setWanted(fieldId) }} />
            {recipes.guard && <div className="ak-notice err" role="alert" data-guard>{t('admin.recipes.guard')}</div>}
            <List recipes={recipes} open={view.open} onOpen={(id) => view.openAt(id)} tab={view.tab} onTab={view.setTab} />
            <Said recipes={recipes} />
        </div>
    )
}

/** Card 2, «Nova receita»: from blocks, or an own source made by chatting with the AI. */
export function RecipesNewCard({ recipes, own }: { recipes: Recipes; own?: OwnSources }) {
    return (
        <div data-block="recipes-new">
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
        </div>
    )
}
