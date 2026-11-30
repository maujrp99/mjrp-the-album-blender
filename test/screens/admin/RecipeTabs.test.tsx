/**
 * F103 TASK-01 (REQ-01): the screen of a recipe in two tabs, «Ingredientes» and «Texto e aparência», in «Configurar» and in the builder
 * of a recipe of blocks - one test per state of the approved prototype (design/proposals/f103-recipe-screen/option-c-tabs.html; the
 * states `^f103-*` of docs/specs/info-arch.md). The state `^f103-recipe-confirm` is not built: F105 took the step that confirms away
 * (RecipesPanel.test.tsx proves the save with no step); `^f103-list-duplicated` is F104's.
 */
import { describe, it, expect, afterEach } from 'vitest'
import { PanelShell, type PanelProps } from '../../../public/js/screens/admin/PanelShell'
import { PREVIEW_KEY, setLocale } from '../../../public/js/i18n/t.js'
import { RECIPES_LIMITS } from '../../../shared/content/recipes.js'
import { blend as en } from '../../../public/js/i18n/en/blend.js'
import { blend as pt } from '../../../public/js/i18n/pt/blend.js'
import { blankRecipe, groupChanged, groupErrors, invalidRecipes, textErrors, type RecipeDraft } from '../../../public/js/screens/admin/recipesModel'
import { renderScreen, type RenderedScreen } from '../../support/renderScreen'
import { panelProps, recipesRead, type, type PropsOptions } from './support'

let open: RenderedScreen | null = null
afterEach(async () => { await open?.leave(); open = null; window.localStorage.removeItem(PREVIEW_KEY); await setLocale('en') })

async function show(options: PropsOptions = {}) {
    const props = panelProps({ section: 'recipes', ...options })
    open = await renderScreen<PanelProps>(PanelShell, props, { screen: 'admin' })
    const app = open.app
    const act = open.act
    const click = (selector: string) => act(() => { (app.querySelector(selector) as HTMLElement).click() })
    const write = (selector: string, text: string) => act(() => type(app.querySelector(selector) as HTMLInputElement, text))
    const press = (selector: string, key: string) => act(() => { app.querySelector(selector)!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })) })
    const text = (selector: string) => app.querySelector(selector)?.textContent ?? ''
    const configure = (id: string) => click(`[data-rid="${id}"] [data-act="configure"]`)
    const tab = (group: 'ing' | 'txt') => app.querySelector<HTMLButtonElement>(`[role="tab"][data-tab="${group}"]`)!
    const selected = () => app.querySelector('[role="tab"][aria-selected="true"]')?.getAttribute('data-tab')
    const save = () => app.querySelector<HTMLButtonElement>('[data-act="save"]')!
    return { props, app, act, click, write, press, text, configure, tab, selected, save, store: props.recipes.store }
}

/** A badge of 30 characters: 6 past its limit of 24. */
const LONG_BADGE = 'AS QUE VÊM DEPOIS DOS SUCESSOS'

describe('«Configure»: the two tabs of a recipe of the list', () => {
    it('^f103-recipe-open: a recipe of the code opens on «Ingredients» - the guide, the six ingredients all free, how many are on view, and why there are no blocks', async () => {
        const { app, configure, tab, selected, text } = await show({ recipes: { start: recipesRead({ source: 'published', rev: 2 }) } })
        await configure('top-n-popular')
        const tabs = [...app.querySelectorAll('[data-config="top-n-popular"] [role="tablist"] [role="tab"]')]
        expect(tabs.map((one) => one.textContent)).toEqual(['Ingredients', 'Text and look'])
        expect(selected()).toBe('ing')
        expect([tab('ing').tabIndex, tab('txt').tabIndex]).toEqual([0, -1])
        const panel = app.querySelector('[role="tabpanel"]')!
        expect(panel.getAttribute('aria-labelledby')).toBe(tab('ing').id)
        expect(tab('ing').getAttribute('aria-controls')).toBe(panel.id)
        expect(text('.rcp-tabsay')).toBe('The base and the adjustments: what the person sees on the Blend screen, and where each one starts.')
        expect(text('.rcp-pvguide')).toContain('How to read: checked, the person sees the question')
        // F106: the six ingredients stand in the two groups of the rule «base e ajuste»
        expect(panel.querySelectorAll('.rcp-sgs.two [data-ingredient]')).toHaveLength(6)
        expect(panel.querySelector('.rcp-sgs')?.getAttribute('role')).toBe('group')
        expect(panel.querySelectorAll('[data-ingredient] input[type="checkbox"]:disabled')).toHaveLength(0)
        const on = panel.querySelectorAll('[data-ingredient] input[type="checkbox"]:checked').length
        expect(text('[data-mark="shown"]')).toBe(`${on} of 6 on view`)
        expect(panel.querySelector('[data-lock-note]')).toBeNull()
        expect(panel.querySelector('[data-over-block]')).toBeNull()
        expect(panel.querySelector('[data-act="edit-blocks"]')).toBeNull()
        expect(panel.textContent).toContain('A recipe of the code')
        // nothing of the other group is on the page, and nothing is marked
        expect(panel.querySelector('[data-field]')).toBeNull()
        expect(app.querySelector('[data-mark="changed"], [data-mark="errors"]')).toBeNull()
    })

    it('^f103-recipe-text-look: «Text and look» holds the name, description and badge in both languages, the colour, the icon and the card of the Blend screen', async () => {
        const { app, configure, click, tab, selected, text } = await show()
        await configure('top-n-popular')
        await click('[data-tab="txt"]')
        expect(selected()).toBe('txt')
        expect([tab('ing').tabIndex, tab('txt').tabIndex]).toEqual([-1, 0])
        const panel = app.querySelector('[role="tabpanel"]')!
        expect(panel.getAttribute('aria-labelledby')).toBe(tab('txt').id)
        expect(text('.rcp-tabsay')).toBe('What the recipe is called and looks like, in Portuguese and in English.')
        expect([...panel.querySelectorAll('[data-field]')].map((field) => field.getAttribute('data-field'))).toEqual(['name.pt', 'description.pt', 'badge.pt', 'name.en', 'description.en', 'badge.en'])
        expect(panel.querySelectorAll('[data-color]')).toHaveLength(14)
        expect(panel.querySelectorAll('[data-icon]')).toHaveLength(11)
        expect(panel.querySelector('.rcp-g-side [data-where="top-n-popular"] .blend-recipe-card')).not.toBeNull()
        expect(panel.querySelector('[data-ingredient]')).toBeNull()
        expect(panel.querySelector('[data-mark="shown"]')).toBeNull()
        // typing changes the card at once
        await open!.act(() => type(panel.querySelector('[data-field="name.en"]') as HTMLInputElement, 'Most played'))
        expect(app.querySelector('[data-where="top-n-popular"]')?.textContent).toContain('Most played')
    })

    it('the keyboard, as a tab list: the arrows, Home and End change the group on view and the focus goes along', async () => {
        const { configure, press, tab, selected } = await show()
        await configure('top-n-popular')
        tab('ing').focus()
        await press('[data-tab="ing"]', 'ArrowRight')
        expect(selected()).toBe('txt')
        expect(document.activeElement).toBe(tab('txt'))
        await press('[data-tab="txt"]', 'ArrowRight')
        expect(selected()).toBe('ing')
        expect(document.activeElement).toBe(tab('ing'))
        await press('[data-tab="ing"]', 'ArrowLeft')
        expect(selected()).toBe('txt')
        await press('[data-tab="txt"]', 'Home')
        expect(selected()).toBe('ing')
        expect(document.activeElement).toBe(tab('ing'))
        await press('[data-tab="ing"]', 'End')
        expect(selected()).toBe('txt')
        expect(document.activeElement).toBe(tab('txt'))
        expect([tab('ing').tabIndex, tab('txt').tabIndex]).toEqual([-1, 0])
    })

    it('^f103-recipe-unsaved: changes in both groups - the group on view says «changed · not saved», the tab out of view carries the dot, the bar counts one recipe', async () => {
        const { app, configure, click, write, tab, text } = await show({ recipes: { start: recipesRead({ source: 'published', rev: 2 }) } })
        await configure('top-n-popular')
        await click('[data-ingredient="duration"] input[type="checkbox"]')
        expect(text('.rcp-tabp [data-mark="changed"]')).toBe('changed · not saved')
        expect(tab('txt').querySelector('[data-mark]')).toBeNull()
        await click('[data-tab="txt"]')
        expect(tab('ing').querySelector('.dot[data-mark="changed"]')).not.toBeNull()
        expect(tab('ing').textContent).toBe('Ingredientschanged, not saved')
        expect(app.querySelector('.rcp-tabp [data-mark="changed"]')).toBeNull()
        await write('[data-field="badge.pt"]', 'MAIS OUVIDAS')
        expect(text('.rcp-tabp [data-mark="changed"]')).toBe('changed · not saved')
        expect(tab('txt').querySelector('.dot')).not.toBeNull()
        expect(text('.cms-bar-info b')).toBe('1 change not saved')
    })

    it('an ingredient turned off and on again is no change', async () => {
        const { app, configure, click, text } = await show({ recipes: { start: recipesRead({ source: 'published', rev: 2 }) } })
        await configure('top-n-popular')
        const first = '[data-ingredient="trackCount"] input[type="checkbox"]'
        const was = (app.querySelector(first) as HTMLInputElement).checked
        await click(first)
        expect(text('.cms-bar-info b')).toBe('1 change not saved')
        expect(app.querySelector('[data-ingredient="trackCount"]')?.classList.contains('is-off')).toBe(was)
        expect((app.querySelector('[data-ingredient="trackCount"] select') as HTMLSelectElement).disabled).toBe(was)
        await click(first)
        expect(text('.cms-bar-info b')).toBe('All saved')
        expect(app.querySelector('[data-mark="changed"]')).toBeNull()
    })

    it('^f103-recipe-saved: after the save the marks are gone, with the recipe still open', async () => {
        const { app, configure, click, write, text, store } = await show({ recipes: { start: recipesRead({ source: 'published', rev: 2 }) } })
        await configure('top-n-popular')
        await click('[data-ingredient="duration"] input[type="checkbox"]')
        await click('[data-tab="txt"]')
        await write('[data-field="badge.pt"]', 'MAIS OUVIDAS')
        await click('[data-act="save"]')
        expect(store.saves).toHaveLength(1)
        expect(text('[data-state="saved"]')).toContain('Saved and live')
        expect(app.querySelector('[data-config="top-n-popular"]')).not.toBeNull()
        expect(app.querySelector('[data-mark="changed"]')).toBeNull()
        expect(text('.cms-bar-info b')).toBe('All saved')
    })

    it('^f103-recipe-text-invalid: a badge past its limit - the count, the red field and by how much, «1 error» on the tab, the bar and «Save» held; closed, the notice leads to the field', async () => {
        const { app, configure, click, write, tab, selected, save, text, store } = await show()
        await configure('deep-cuts')
        await click('[data-tab="txt"]')
        const badge = () => app.querySelector<HTMLInputElement>('[data-field="badge.pt"]')!
        // near the limit the count shows, and nothing is wrong yet
        await write('[data-field="badge.pt"]', 'A'.repeat(20))
        expect(text('.rcp-cnt')).toBe('20 of 24')
        expect(app.querySelector('.rcp-cnt.over')).toBeNull()
        expect(badge().getAttribute('aria-invalid')).toBeNull()
        expect(save().disabled).toBe(false)
        await write('[data-field="badge.pt"]', LONG_BADGE)
        expect(text('.rcp-cnt.over')).toBe('30 of 24')
        expect(badge().getAttribute('aria-invalid')).toBe('true')
        const sentence = app.querySelector(`#${badge().getAttribute('aria-describedby')}`)
        expect(sentence?.textContent).toBe('Past the limit of 24 characters: take 6 out.')
        expect(tab('txt').querySelector('.ak-badge.err')?.textContent).toBe('1 error')
        // the error is said once between the tab and its panel
        expect(app.querySelector('.rcp-tabp [data-mark="errors"]')).toBeNull()
        expect(app.querySelector('.cms-bar.bad')).not.toBeNull()
        expect(text('.cms-bar-info b')).toBe('1 text past its limit')
        expect(save().disabled).toBe(true)
        await click('[data-act="save"]')
        expect(store.saves).toHaveLength(0)
        // with the recipe open the notice stays out: the screen does not move under what is typed
        expect(app.querySelector('[data-invalid-notice]')).toBeNull()
        // on the other tab, the tab out of view says the error
        await click('[data-tab="ing"]')
        expect(tab('txt').querySelector('.ak-badge.err')?.textContent).toBe('1 error')
        // closed, the notice over the list says which and leads to the field
        await configure('deep-cuts')
        expect(app.querySelector('[data-config]')).toBeNull()
        expect(text('[data-invalid-notice="deep-cuts"] span')).toBe('«deep-cuts · name · en»: badge in portuguese has 30 characters and the limit is 24. Saving comes back when the text fits.')
        await click('[data-act="goto-error"]')
        expect(app.querySelector('[data-config="deep-cuts"]')).not.toBeNull()
        expect(selected()).toBe('txt')
        expect(document.activeElement).toBe(badge())
        expect(app.querySelector('[data-invalid-notice]')).toBeNull()
        // fixed, the save comes back
        await write('[data-field="badge.pt"]', 'DEEP CUTS')
        expect(app.querySelector('.cms-bar.bad')).toBeNull()
        expect(save().disabled).toBe(false)
        expect(tab('txt').querySelector('.ak-badge.err')).toBeNull()
    })

    it('^f103-recipe-ze-locks: only the balanced playlists keep a lock - the notice, the one locked row with its reason, the other five free', async () => {
        const { app, configure, text } = await show()
        await configure('mjrp-balanced-cascade')
        expect(text('[data-lock-note]')).toBe('Only this recipe keeps locks: the locked ingredient, it decides by itself. In the others, everything can be turned on.')
        const locked = [...app.querySelectorAll('.rcp-igr.locked')]
        expect(locked.map((row) => row.getAttribute('data-ingredient'))).toEqual(['skip'])
        expect(locked[0].querySelector('small.lock')?.textContent).toBe('locked in this recipe: it skips no tracks')
        expect(locked[0].querySelector('small.lock svg')).not.toBeNull()
        expect((locked[0].querySelector('input') as HTMLInputElement).disabled).toBe(true)
        expect((locked[0].querySelector('select') as HTMLSelectElement).disabled).toBe(true)
        expect(app.querySelectorAll('[data-ingredient] input[type="checkbox"]:not(:disabled)')).toHaveLength(5)
        // the locked one is not counted as on view
        const on = app.querySelectorAll('[data-ingredient] input[type="checkbox"]:checked').length
        expect(text('[data-mark="shown"]')).toBe(`${on} of 6 on view`)
    })

    it('^f103-recipe-blocks: a recipe of blocks - the Top # and the source say they count over their block, and «The blocks» has the summary and «Change the blocks»', async () => {
        const { app, configure, text } = await show()
        await configure('deep-cuts')
        expect(text('[data-ingredient="trackCount"] [data-over-block]')).toBe('turned on, what the person picks counts over block 4')
        expect(text('[data-ingredient="rankingType"] [data-over-block]')).toBe('turned on, what the person picks counts over block 1')
        expect(app.querySelectorAll('[data-over-block]')).toHaveLength(2)
        expect(app.querySelectorAll('[data-ingredient] input[type="checkbox"]:disabled')).toHaveLength(0)
        expect(text('.rcp-blocks .rcp-sub')).toBe('The blocks')
        // F106: four of the base and two of the seasonings
        expect(app.querySelectorAll('.rcp-blocks .rcp-blocksum .ak-badge').length).toBe(6)
        expect(app.querySelector('.rcp-blocks [data-act="edit-blocks"]')).not.toBeNull()
    })

    it('opening another recipe starts on «Ingredients» again', async () => {
        const { configure, click, selected } = await show()
        await configure('deep-cuts')
        await click('[data-tab="txt"]')
        await configure('top-n-popular')
        expect(selected()).toBe('ing')
    })
})

describe('the builder of a recipe of blocks, in the two tabs', () => {
    it('^f103-builder-edit: «Change the blocks» - the name of the recipe as the title with the keyboard on it, «Ingredients · the blocks» with the six blocks and the preview, the texts and the card on the other tab; kept, the list comes back to the recipe', async () => {
        const { app, configure, click, selected, text } = await show()
        await configure('deep-cuts')
        await click('[data-act="edit-blocks"]')
        const builder = app.querySelector('[data-builder="edit"]')!
        expect(builder.querySelector('h1')?.textContent).toBe('deep-cuts · name · en')
        expect(document.activeElement).toBe(builder.querySelector('h1'))
        expect([...builder.querySelectorAll('[role="tab"]')].map((tab) => tab.textContent)).toEqual(['Ingredients · the blocks', 'Text and look'])
        expect(selected()).toBe('ing')
        expect(text('.rcp-tabsay')).toBe('The blocks of the recipe: the base first, the adjustments after.')
        expect([...builder.querySelectorAll('[data-block]')].map((block) => block.getAttribute('data-block'))).toEqual(['1', '2', '3', '4', '5', '6'])
        expect(builder.querySelector('.rcp-fixed')).not.toBeNull()
        expect(builder.querySelector('.rcp-bcols [data-preview="series"] .rcp-pvlist')).not.toBeNull()
        expect(builder.querySelector('[data-where]')).toBeNull()
        expect(builder.querySelector('[data-mark="shown"]')).toBeNull()
        // the keys of the top bar wait while the builder is on screen
        expect([...app.querySelectorAll<HTMLButtonElement>('[data-act="discard"], [data-act="save"]')].map((key) => key.disabled)).toEqual([true, true])
        await click('[data-builder] [data-tab="txt"]')
        expect(builder.querySelectorAll('[data-field]')).toHaveLength(6)
        expect(builder.querySelector('.rcp-g-side [data-where="builder"] .blend-recipe-card')).not.toBeNull()
        expect(builder.querySelector('[data-block]')).toBeNull()
        await click('[data-builder] [data-tab="ing"]')
        await click('[data-stepper="take"] button:last-child')
        expect(text('.rcp-tabp [data-mark="changed"]')).toBe('changed · not saved')
        await click('[data-act="keep-builder"]')
        expect(app.querySelector('[data-builder]')).toBeNull()
        expect(app.querySelector('[data-config="deep-cuts"]')).not.toBeNull()
        expect(selected()).toBe('ing')
    })

    it('^f103-builder-new: a blank recipe says «the name is missing» on the tab of the texts before any try, and nothing is an error yet', async () => {
        const { app, click, write, tab } = await show()
        await click('[data-act="new-recipe"]')
        expect(app.querySelector('[data-builder="new"] [data-start-from]')).not.toBeNull()
        expect(app.querySelector('[data-builder] h1')?.textContent).toBe('New recipe, of blocks')
        expect(tab('txt').querySelector('.ak-badge.new')?.textContent).toBe('the name is missing')
        expect(app.querySelector('.ak-badge.err')).toBeNull()
        expect(app.querySelector('[data-refusal]')).toBeNull()
        await click('[data-builder] [data-tab="txt"]')
        expect(app.querySelector('[data-no-name]')).toBeNull()
        await write('[data-field="name.pt"]', 'As segundas da crítica')
        expect(tab('txt').querySelector('[data-mark]')).toBeNull()
        await click('[data-act="keep-builder"]')
        // the new recipe is on the list, open on «Ingredients»
        expect(app.querySelector('[data-config="blocks-1"]')).not.toBeNull()
        expect(app.querySelector('[data-rid="blocks-1"] [data-tag="new"]')).not.toBeNull()
    })

    it('^f103-builder-no-name: refused with no name - the builder goes to «Text and look» with the keyboard on the name, the field red with its sentence beside it, «1 error» on the tab and where the name is by the button', async () => {
        const { app, click, write, tab, selected, text } = await show()
        await click('[data-act="new-recipe"]')
        await click('[data-act="keep-builder"]')
        expect(app.querySelector('[data-builder="new"]')).not.toBeNull()
        expect(selected()).toBe('txt')
        const name = app.querySelector<HTMLInputElement>('[data-field="name.pt"]')!
        expect(document.activeElement).toBe(name)
        expect(name.getAttribute('aria-invalid')).toBe('true')
        expect(app.querySelector('[data-field="name.en"]')?.getAttribute('aria-invalid')).toBe('true')
        const sentence = app.querySelector(`#${name.getAttribute('aria-describedby')}`)!
        expect(sentence.textContent).toContain('Give the recipe a name')
        // the sentence stands in the field of the name it explains (the audit's finding 9)
        expect(sentence.parentElement).toBe(name.parentElement)
        expect(app.querySelectorAll('[data-no-name]')).toHaveLength(1)
        expect(tab('txt').querySelector('.ak-badge.err')?.textContent).toBe('1 error')
        expect(tab('txt').querySelector('.ak-badge.new')).toBeNull()
        expect(text('[data-refusal]')).toBe('The name is missing, in «Text and look».')
        // back on the blocks, the line by the button leads to the name
        await click('[data-builder] [data-tab="ing"]')
        expect(text('[data-refusal]')).toContain('Go to the name')
        await click('[data-act="goto-name"]')
        expect(selected()).toBe('txt')
        expect(document.activeElement).toBe(app.querySelector('[data-field="name.pt"]'))
        await write('[data-field="name.pt"]', 'Lado B')
        expect(app.querySelector('[data-refusal], [data-no-name], .ak-badge.err')).toBeNull()
    })

    it('^f103-builder-out-of-bounds: blocks the validator refuses (the longest not above the shortest) - block 5 red, «1 error» on «Ingredients · the blocks», the button held and the preview waiting', async () => {
        const { app, click, write, tab } = await show()
        await click('[data-act="new-recipe"]')
        await write('#rcp-short-seconds', '3600')
        await write('#rcp-long-seconds', '3000')
        expect(app.querySelector('[data-block="5"]')?.classList.contains('bad')).toBe(true)
        expect(app.querySelector('[data-crossed]')).not.toBeNull()
        expect(tab('ing').querySelector('.ak-badge.err')?.textContent).toBe('1 error')
        expect((app.querySelector('[data-act="keep-builder"]') as HTMLButtonElement).disabled).toBe(true)
        expect(app.querySelector('[data-preview-waits]')).not.toBeNull()
        await write('#rcp-long-seconds', '10800')
        expect(tab('ing').querySelector('.ak-badge.err')).toBeNull()
    })
})

describe('in Portuguese', () => {
    it('the tabs are «Ingredientes» and «Texto e aparência», the marks and the sentences are the prototype\'s, and nothing says «disco»', async () => {
        window.localStorage.setItem(PREVIEW_KEY, 'pt')
        expect(await setLocale('pt')).toBe(true)
        const { app, configure, click, write, text, tab } = await show()
        await configure('mjrp-balanced-cascade')
        expect([...app.querySelectorAll('[role="tab"]')].map((one) => one.textContent)).toEqual(['Ingredientes', 'Texto e aparência'])
        expect(app.querySelector('[role="tablist"]')?.getAttribute('aria-label')).toBe('Grupos da receita')
        expect(text('[data-mark="shown"]')).toMatch(/^\d de 6 à vista$/)
        expect(text('.rcp-pvguide')).toBe('Como ler: marcado, a pessoa vê a pergunta na tela de Mistura (os Ingredientes no passo 3, os Temperos no passo 4) e ajusta; a caixa ao lado é onde ela começa. Desmarcado, a receita decide sozinha. «A receita decide» marca o que só muda nos blocos.')
        expect(text('[data-lock-note]')).toBe('Só esta receita mantém travas: o ingrediente travado, ela decide sozinha. Nas outras, tudo se liga.')
        expect(text('small.lock')).toBe('travado nesta receita: ela não pula faixas')
        await click('[data-tab="txt"]')
        await write('[data-field="badge.pt"]', LONG_BADGE)
        expect(text('.rcp-cnt.over')).toBe('30 de 24')
        expect(text('[data-text-error]')).toBe('Passa do limite de 24 caracteres: tire 6.')
        expect(tab('txt').querySelector('.ak-badge.err')?.textContent).toBe('1 erro')
        expect(text('.cms-bar-info b')).toBe('1 texto fora do limite')
        await click('[data-tab="ing"]')
        await click('[data-ingredient="duration"] input[type="checkbox"]')
        expect(text('.rcp-tabp [data-mark="changed"]')).toBe('mudou · não salvo')
        await configure('mjrp-balanced-cascade')
        expect(text('[data-invalid-notice] span')).toBe('«mjrp-balanced-cascade · name · pt»: selo em português tem 30 caracteres e o limite é 24. Salvar volta quando o texto couber.')
        expect(text('[data-act="goto-error"]')).toBe('Ir para o campo')
        await click('[data-act="new-recipe"]')
        expect([...app.querySelectorAll('[role="tab"]')].map((one) => one.textContent)).toEqual(['Ingredientes · os blocos', 'Texto e aparênciafalta o nome'])
        await click('[data-act="keep-builder"]')
        expect(text('[data-refusal]')).toBe('Falta o nome, em «Texto e aparência».')
        expect(app.textContent).not.toMatch(/disco/i)
    })
})

describe('the model of the two groups (recipesModel.ts)', () => {
    const recipe = (over: Partial<RecipeDraft> = {}): RecipeDraft => ({ ...blankRecipe(), ...over })

    it('a text past its limit is an error of «Text and look», counted by characters, Portuguese first; a recipe with one holds the save', () => {
        const texts = { pt: { name: 'n'.repeat(81), description: 'd'.repeat(300), badge: 'ÁÉÍ'.repeat(8) }, en: { name: '', description: '', badge: 'b'.repeat(25) } }
        const bad = recipe({ texts })
        expect(textErrors(bad)).toEqual([{ locale: 'pt', field: 'name', length: 81, limit: 80 }, { locale: 'en', field: 'badge', length: 25, limit: 24 }])
        expect(groupErrors(bad, 'txt')).toBe(2)
        expect(groupErrors(bad, 'txt', true)).toBe(3)
        expect(groupErrors(bad, 'ing')).toBe(0)
        expect(invalidRecipes({ order: ['a', 'b'], recommended: 'a', recipes: { a: recipe(), b: bad } })).toEqual(['b'])
    })

    it('blocks the validator refuses are one error of «Ingredients»', () => {
        const blocks = blankRecipe().definition!
        expect(groupErrors(recipe({ definition: { ...blocks, minSeconds: 300, maxSeconds: 200 } }), 'ing')).toBe(1)
        expect(groupErrors(recipe({ definition: null }), 'ing')).toBe(0)
    })

    it('each group changes by its own fields; a recipe never read has nothing to differ from', () => {
        const was = recipe()
        expect(groupChanged(recipe({ look: { color: 'fire', icon: 'music' } }), was, 'txt')).toBe(true)
        expect(groupChanged(recipe({ look: { color: 'fire', icon: 'music' } }), was, 'ing')).toBe(false)
        expect(groupChanged(recipe({ shown: ['duration'] }), was, 'ing')).toBe(true)
        expect(groupChanged(recipe({ start: { duration: 90 } }), was, 'ing')).toBe(true)
        expect(groupChanged(recipe({ shown: ['duration'] }), was, 'txt')).toBe(false)
        expect(groupChanged(recipe({ visible: true }), was, 'ing') || groupChanged(recipe({ visible: true }), was, 'txt')).toBe(false)
        expect(groupChanged(recipe({ shown: ['duration'] }), undefined, 'ing')).toBe(false)
    })

    it('the words of the recipes of the code are inside the limits in both languages: an untouched list never holds the save', () => {
        for (const [locale, words] of Object.entries({ en, pt }) as Array<[string, Record<string, string>]>) {
            for (const [key, text] of Object.entries(words)) {
                const field = /^blend\.recipes\.\w+\.(name|description|badge)$/.exec(key)?.[1] as 'name' | 'description' | 'badge' | undefined
                if (field) expect(Array.from(text).length, `${locale} ${key}`).toBeLessThanOrEqual(RECIPES_LIMITS[field])
            }
        }
    })
})
