/**
 * F92 TASK-06, TASK-08 (REQ-01, REQ-02, REQ-03, REQ-06, REQ-07, REQ-09): the Painel's «Receitas da Mistura» section and the builder of a
 * recipe made of blocks, one test per thing the owner does and per state: the list read (the code, published, could not read), show and
 * hide - the recommended cannot hide -, ONE recommended, the order by the arrows, «Configurar» (texts, look, ingredients), the save bar
 * with its confirmation and what it publishes; the builder «Em branco» and «Uma cópia de», its limits, the name it asks for, the preview
 * on a sample album, and the new recipe born hidden at the end.
 */
import { describe, it, expect, afterEach } from 'vitest'
import { PanelShell, type PanelProps } from '../../../public/js/screens/admin/PanelShell'
import { PREVIEW_KEY, setLocale } from '../../../public/js/i18n/t.js'
import { readRecipesDocument } from '../../../shared/content/recipes.js'
import { codeRecipesShape } from '../../../public/js/algorithms/recipeCatalog.js'
import { renderScreen, type RenderedScreen } from '../../support/renderScreen'
import { panelProps, recipesRead, type, type PropsOptions } from './support'

let open: RenderedScreen | null = null
afterEach(async () => { await open?.leave(); open = null; window.localStorage.removeItem(PREVIEW_KEY); await setLocale('en') })

/** Types into a field of the builder, as the owner does. */
const typeIn = (app: Element, act: RenderedScreen['act'], selector: string, text: string) => act(() => type(app.querySelector(selector) as HTMLInputElement, text))

/** The number a stepper of the builder shows. */
const numberOf = (app: Element, name: string): string => (app.querySelector(`[data-stepper="${name}"] input`) as HTMLInputElement).value

async function show(options: PropsOptions = {}) {
    const props = panelProps({ section: 'recipes', ...options })
    open = await renderScreen<PanelProps>(PanelShell, props, { screen: 'admin' })
    const app = open.app
    const act = open.act
    const click = (selector: string) => act(() => { (app.querySelector(selector) as HTMLElement).click() })
    const text = (selector: string) => app.querySelector(selector)?.textContent ?? ''
    const order = () => [...app.querySelectorAll('[data-rid]')].map((row) => row.getAttribute('data-rid')).join(' ')
    const row = (id: string) => `[data-rid="${id}"]`
    return { props, app, act, click, text, order, row, store: props.recipes.store }
}

const CODE_ORDER = 'mjrp-balanced-cascade top-n-popular top-n-acclaimed top-n-user deep-cuts least-played'

describe('the list that is read', () => {
    it('with nothing published: the recipes of the code in their order, all shown, the balanced one recommended, and it says so', async () => {
        const { app, order, text, row } = await show()
        expect(app.querySelector('h1')?.firstChild?.textContent).toBe('Blend recipes')
        expect(order()).toBe(CODE_ORDER)
        expect(text('[data-recipes-source="code"]')).toContain('the recipes of the code')
        expect(app.querySelectorAll('[role="switch"][aria-checked="true"]')).toHaveLength(6)
        expect(text(`${row('mjrp-balanced-cascade')} [data-tag="recommended"]`)).toBe('★ recommended')
        expect(app.querySelectorAll('[data-tag="recommended"]')).toHaveLength(1)
        expect(text('.cms-bar-info b')).toBe('All saved')
        // UAT-321: with nothing published, «Save» is on, to publish the list as it is
        expect((app.querySelector('[data-act="save"]') as HTMLButtonElement).disabled).toBe(false)
    })

    it('a published list with nothing changed has nothing to save', async () => {
        const { app } = await show({ recipes: { start: recipesRead({ source: 'published', rev: 2 }) } })
        expect((app.querySelector('[data-act="save"]') as HTMLButtonElement).disabled).toBe(true)
    })

    it('when the list could not be read: the code, and the notice that it is the fallback', async () => {
        const { app } = await show({ recipes: { start: recipesRead({ source: 'failed' }) } })
        expect(app.querySelector('[data-recipes-source="failed"] .ak-badge')?.textContent).toContain('could not read')
    })

    it('in Portuguese the section is «Receitas da Mistura», and never says «discos»', async () => {
        window.localStorage.setItem(PREVIEW_KEY, 'pt')
        expect(await setLocale('pt')).toBe(true)
        const { app } = await show()
        expect(app.querySelector('.ak-nav a[aria-current="page"]')?.textContent).toBe('Receitas da Mistura')
        expect(app.textContent).not.toMatch(/disco/i)
    })
})

describe('show, hide, the one recommended and the order (REQ-01, REQ-02, REQ-03)', () => {
    it('the recommended cannot hide: the switch is refused and says why; another recipe hides', async () => {
        const { app, click, row } = await show()
        await click(`${row('mjrp-balanced-cascade')} [data-act="visible"]`)
        expect(app.querySelector('[data-guard]')?.textContent).toContain('cannot leave the Blend screen')
        expect(app.querySelector(`${row('mjrp-balanced-cascade')} [role="switch"]`)?.getAttribute('aria-checked')).toBe('true')
        await click(`${row('least-played')} [data-act="visible"]`)
        expect(app.querySelector(`${row('least-played')} [role="switch"]`)?.getAttribute('aria-checked')).toBe('false')
        expect(app.querySelector(`${row('least-played')} [data-tag="hidden"]`)).not.toBeNull()
        expect((app.querySelector(`${row('least-played')} [data-act="recommend"]`) as HTMLButtonElement).disabled).toBe(true)
        expect(app.querySelector('[data-guard]')).toBeNull()
    })

    it('recommending another moves the one badge; the arrows move a recipe and say where it went', async () => {
        const { app, click, row, order, text } = await show()
        await click(`${row('deep-cuts')} [data-act="recommend"]`)
        expect(app.querySelectorAll('[data-tag="recommended"]')).toHaveLength(1)
        expect(app.querySelector(`${row('deep-cuts')} [data-tag="recommended"]`)).not.toBeNull()
        await click(`${row('deep-cuts')} [data-act="up"]`)
        expect(order()).toBe('mjrp-balanced-cascade top-n-popular top-n-acclaimed deep-cuts top-n-user least-played')
        expect(text('.rcp-said')).toContain('went to place 4')
        expect(text('.cms-bar-info b')).toBe('2 changes not saved')
    })
})

describe('«Configure»: the texts, the look and the ingredients (REQ-02)', () => {
    it('opens the texts in both languages from the dictionary, the closed lists, the ingredients, and the card as the Blend screen draws it', async () => {
        const { app, click, row } = await show()
        await click(`${row('deep-cuts')} [data-act="configure"]`)
        const body = app.querySelector('[data-config="deep-cuts"]')!
        // F103: «Ingredients» is the tab that opens
        // F102 (REQ-01): to configure is to configure - no ingredient of a recipe made of blocks is locked
        expect(body.querySelectorAll('[data-ingredient]')).toHaveLength(6)
        for (const input of body.querySelectorAll<HTMLInputElement>('[data-ingredient] input[type="checkbox"]')) expect(input.disabled, input.closest('[data-ingredient]')!.getAttribute('data-ingredient')!).toBe(false)
        expect(body.querySelector('[data-ingredient] small.lock')).toBeNull()
        expect((body.querySelector('[data-ingredient="skip"] input') as HTMLInputElement).checked).toBe(true)
        await click('[data-config="deep-cuts"] [data-tab="txt"]')
        expect((body.querySelector('[data-field="name.pt"]') as HTMLInputElement).value).toBe('deep-cuts · name · pt')
        expect(body.querySelectorAll('[data-color]')).toHaveLength(14)
        expect(body.querySelectorAll('[data-icon]')).toHaveLength(11)
        expect(body.querySelector('[data-where="deep-cuts"] .blend-recipe-card')).not.toBeNull()
        await click('[data-config="deep-cuts"] [data-color="fire"]')
        expect(app.querySelector('[data-config="deep-cuts"] [data-color="fire"]')?.getAttribute('aria-checked')).toBe('true')
    })

    it('F102 REQ-01: the owner turns on the Top # and the source of a recipe made of blocks and the skip of a «Top N», and the save publishes them', async () => {
        const { app, click, row, store } = await show()
        await click(`${row('deep-cuts')} [data-act="configure"]`)
        await click('[data-config="deep-cuts"] [data-ingredient="trackCount"] input[type="checkbox"]')
        await click('[data-config="deep-cuts"] [data-ingredient="rankingType"] input[type="checkbox"]')
        await click(`${row('top-n-acclaimed')} [data-act="configure"]`)
        const skip = () => app.querySelector<HTMLInputElement>('[data-config="top-n-acclaimed"] [data-ingredient="skip"] input[type="checkbox"]')!
        expect(skip().disabled).toBe(false)
        await click('[data-config="top-n-acclaimed"] [data-ingredient="skip"] input[type="checkbox"]')
        expect(skip().checked).toBe(true)
        await click('[data-act="save"]')
        const saved = store.saves[0].recipes as { recipes: Record<string, { shown: string[] }> }
        expect(saved.recipes['deep-cuts'].shown).toEqual(expect.arrayContaining(['skip', 'trackCount', 'rankingType']))
        expect(saved.recipes['top-n-acclaimed'].shown).toContain('skip')
        expect(readRecipesDocument({ _schemaVersion: 1, rev: 1, ...saved }, { code: codeRecipesShape(), whole: true })).toMatchObject({ ok: true, rejected: [] })
    })

    it('F102 REQ-01: the balanced playlists keep their lock - the skip cannot be turned on, and the row says why', async () => {
        const { app, click, row } = await show()
        await click(`${row('mjrp-balanced-cascade')} [data-act="configure"]`)
        const body = app.querySelector('[data-config="mjrp-balanced-cascade"]')!
        const skip = body.querySelector<HTMLInputElement>('[data-ingredient="skip"] input[type="checkbox"]')!
        expect([skip.disabled, skip.checked]).toEqual([true, false])
        expect(body.querySelector('[data-ingredient="skip"] small.lock')?.textContent).toBe('locked in this recipe: it skips no tracks')
        const locked = [...body.querySelectorAll<HTMLInputElement>('[data-ingredient] input[type="checkbox"]')].filter((input) => input.disabled)
        expect(locked).toHaveLength(1)
    })
})

describe('the save (F82: saving publishes)', () => {
    it('F105: «Save» publishes at once, with no step that confirms - ONE document the validator takes -, and «Saved and live» says what shows, what is hidden and the recommended', async () => {
        const { app, click, row, store, text } = await show()
        await click(`${row('least-played')} [data-act="visible"]`)
        await click(`${row('deep-cuts')} [data-act="recommend"]`)
        await click('[data-act="save"]')
        expect(app.querySelector('[data-state="confirm"]')).toBeNull()
        expect(app.querySelector('[data-act="save-confirm"]')).toBeNull()
        expect(store.saves).toHaveLength(1)
        expect(text('[data-state="saved"]')).toContain('Saved and live')
        expect(text('[data-state="saved"]')).toContain('The recommended one: deep-cuts · name · en.')
        expect(text('[data-state="saved"]')).toContain('Hidden: least-played · name · en.')
        expect(text('[data-state="saved"] ul > li')).toMatch(/^5 show, in this order: mjrp-balanced-cascade · name · en · /)
        expect(app.querySelectorAll('[data-state="saved"] ul > li')).toHaveLength(3)
        const saved = store.saves[0].recipes as { recommended: string; recipes: Record<string, { visible: boolean }> }
        expect(saved.recommended).toBe('deep-cuts')
        expect(saved.recipes['least-played'].visible).toBe(false)
        expect(readRecipesDocument({ _schemaVersion: 1, rev: 1, ...saved }, { code: codeRecipesShape() }).ok).toBe(true)
        expect(app.querySelector('[data-state="saved"]')).not.toBeNull()
        expect(text('.cms-bar-info b')).toBe('All saved')
    })
})

describe('the builder of a recipe made of blocks (REQ-01, REQ-06, REQ-09)', () => {
    it('«Blank»: refuses a recipe with no name, then puts the named one at the end of the list, hidden', async () => {
        const { app, act, click, order, row } = await show()
        await click('[data-act="new-recipe"]')
        expect(app.querySelector('[data-builder="new"]')).not.toBeNull()
        await click('[data-act="keep-builder"]')
        expect(app.querySelector('[data-no-name]')).not.toBeNull()
        await act(() => type(app.querySelector('[data-field="name.pt"]') as HTMLInputElement, 'Lado B'))
        await click('[data-act="keep-builder"]')
        expect(order()).toBe(`${CODE_ORDER} blocks-1`)
        expect(app.querySelector(`${row('blocks-1')} [role="switch"]`)?.getAttribute('aria-checked')).toBe('false')
        expect(app.querySelector(`${row('blocks-1')} [data-tag="new"]`)).not.toBeNull()
    })

    it('«A copy of Deep cuts» previews OK Computer by the one engine: the 4th to the 6th most popular go in', async () => {
        const { app, click } = await show()
        await click('[data-act="new-recipe"]')
        const copy = [...app.querySelectorAll<HTMLButtonElement>('[data-start-from] button')].find((button) => button.textContent?.startsWith('A copy of deep-cuts'))!
        await act2(copy)
        const fates = [...app.querySelectorAll('.rcp-pvr')].map((li) => `${li.querySelector('.tt')?.firstChild?.textContent}:${li.getAttribute('data-fate')}`)
        expect(fates.slice(0, 6)).toEqual(['Karma Police:skip', 'No Surprises:skip', 'Let Down:skip', 'Paranoid Android:in', 'Exit Music (For a Film):in', 'Airbag:in'])
        await click('[data-builder] [data-tab="txt"]')
        expect((app.querySelector('[data-field="name.en"]') as HTMLInputElement).value).toBe('deep-cuts · name · en (copy)')

        async function act2(button: HTMLButtonElement) { await open!.act(() => { button.click() }) }
    })

    it('F102 REQ-04: past the old ceilings (skip 11, take 6) it goes on the list, nothing warns and the preview runs', async () => {
        const { app, act, click, store } = await show()
        await click('[data-act="new-recipe"]')
        for (let i = 0; i < 11; i++) await click('[data-stepper="skip"] button:last-child')
        for (let i = 0; i < 3; i++) await click('[data-stepper="take"] button:last-child')
        expect(numberOf(app, 'skip')).toBe('11')
        expect(numberOf(app, 'take')).toBe('6')
        expect((app.querySelector('[data-stepper="skip"] button:last-child') as HTMLButtonElement).disabled).toBe(false)
        expect(app.querySelector('[data-over]')).toBeNull()
        expect(app.querySelector('.rcp-meter')).toBeNull()
        expect(app.querySelector('[data-preview-waits]')).toBeNull()
        expect(app.querySelector('.rcp-pvlist')).not.toBeNull()
        expect((app.querySelector('[data-act="keep-builder"]') as HTMLButtonElement).disabled).toBe(false)
        await click('[data-builder] [data-tab="txt"]')
        await typeIn(app, act, '[data-field="name.en"]', 'Far down')
        await click('[data-act="keep-builder"]')
        await click('[data-act="save"]')
        const saved = store.saves[0].recipes as { recipes: Record<string, { definition?: object }> }
        expect(saved.recipes['blocks-1'].definition).toMatchObject({ skip: 11, take: 6 })
        expect(readRecipesDocument({ _schemaVersion: 1, rev: 1, ...saved }, { code: codeRecipesShape() }).ok).toBe(true)
    })

    it('F102 REQ-04: the number of a stepper is a field: a larger one is typed, what is not a whole number is not taken', async () => {
        const { app, act, click } = await show()
        await click('[data-act="new-recipe"]')
        await typeIn(app, act, '[data-stepper="take"] input', '40')
        await typeIn(app, act, '[data-stepper="skip"] input', '25')
        expect(app.querySelector('[data-preview-album="okc"] [data-taken]')?.getAttribute('data-taken')).toBe('0')
        expect((app.querySelector('[data-act="keep-builder"]') as HTMLButtonElement).disabled).toBe(false)
        // the − and the + go on from what was typed
        await click('[data-stepper="take"] button:last-child')
        expect(numberOf(app, 'take')).toBe('41')
        // «2.5», «abc», nothing and a take of 0 are not taken: the field says so and the recipe keeps its number
        for (const wrong of ['2.5', 'abc', '', '0']) {
            await typeIn(app, act, '[data-stepper="take"] input', wrong)
            expect((app.querySelector('[data-stepper="take"] input') as HTMLInputElement).getAttribute('aria-invalid'), wrong).toBe('true')
            expect((app.querySelector('[data-act="keep-builder"]') as HTMLButtonElement).disabled, wrong).toBe(false)
        }
        await click('[data-stepper="take"] button:first-child')
        expect(numberOf(app, 'take')).toBe('40')
        // the floor stays: skip 0 cannot go down
        await typeIn(app, act, '[data-stepper="skip"] input', '0')
        expect((app.querySelector('[data-stepper="skip"] button:first-child') as HTMLButtonElement).disabled).toBe(true)
    })

    it('F102 REQ-04: the lengths take any number of seconds, typed beside the slider; the one rule left is the longest above the shortest', async () => {
        const { app, act, click } = await show()
        await click('[data-act="new-recipe"]')
        await typeIn(app, act, '#rcp-short-seconds', '3600')
        await typeIn(app, act, '#rcp-long-seconds', '10800')
        expect((app.querySelector('#rcp-short') as HTMLInputElement).max).toBe('3600')
        expect((app.querySelector('#rcp-long') as HTMLInputElement).max).toBe('10800')
        expect(app.querySelector('[data-crossed]')).toBeNull()
        expect((app.querySelector('[data-act="keep-builder"]') as HTMLButtonElement).disabled).toBe(false)
        expect(app.querySelector('.rcp-pvlist')).not.toBeNull()
        await typeIn(app, act, '#rcp-long-seconds', '3000')
        expect(app.querySelector('[data-crossed]')?.textContent).toContain('must be above that of the long ones')
        expect(app.querySelector('[data-preview-waits]')?.textContent).toBe('The preview comes back when the time of the short ones is above that of the long ones.')
        expect((app.querySelector('[data-act="keep-builder"]') as HTMLButtonElement).disabled).toBe(true)
    })

    it('F102 REQ-04: the builder says no ceiling anywhere, in either language', async () => {
        for (const locale of ['en', 'pt']) {
            window.localStorage.setItem(PREVIEW_KEY, locale)
            await setLocale(locale)
            const { app, click } = await show()
            await click('[data-act="new-recipe"]')
            const said = [...app.querySelectorAll('.rcp-blk-h p')].map((hint) => hint.textContent).join(' | ')
            expect(said, locale).not.toMatch(/\d/)
            await open!.leave(); open = null
        }
    })

    it('a track with no data never goes in: «Least played» on The Velvet Underground & Nico', async () => {
        const { app, click, row } = await show()
        await click(`${row('least-played')} [data-act="configure"]`)
        await click('[data-config="least-played"] [data-act="edit-blocks"]')
        expect(app.querySelector('[data-builder="edit"]')).not.toBeNull()
        const nodata = [...app.querySelectorAll('.rcp-pvr[data-fate="nodata"] .tt')].map((cell) => cell.firstChild?.textContent)
        expect(nodata).toEqual(['European Son'])
        const taken = [...app.querySelectorAll('[data-preview-album="vu"] .rcp-pvr[data-fate="in"] .tt')].map((cell) => cell.firstChild?.textContent)
        expect(taken).toEqual(["The Black Angel's Death Song", 'There She Goes Again', 'Run Run Run'])
    })

    it('REQ-14: the preview runs the recipe on a sample series: each album, and the playlist that comes out of the whole series', async () => {
        const { app, click } = await show()
        await click('[data-act="new-recipe"]')
        const copy = [...app.querySelectorAll<HTMLButtonElement>('[data-start-from] button')].find((button) => button.textContent?.startsWith('A copy of deep-cuts'))!
        await open!.act(() => { copy.click() })
        expect([...app.querySelectorAll('[data-preview-album]')].map((section) => section.getAttribute('data-preview-album'))).toEqual(['okc', 'vu', 'wywh'])
        const takenOf = (id: string) => [...app.querySelectorAll(`[data-preview-album="${id}"] .rcp-pvr[data-fate="in"] .tt`)].map((cell) => cell.firstChild?.textContent)
        expect(takenOf('vu')).toEqual(['Femme Fatale', 'Heroin', "All Tomorrow's Parties"])
        expect(takenOf('wywh')).toEqual(['Have a Cigar', 'Shine On You Crazy Diamond (Parts VI–IX)'])
        const total = app.querySelector('[data-playlist-tracks]')!
        expect(total.getAttribute('data-playlist-tracks')).toBe('8')
        expect(total.textContent).toContain('8 tracks · 48:55')
    })

    it('REQ-13: «leave out tracks longer than» takes the long ones out before the skip, and a longest not above the shortest is refused', async () => {
        const { app, act, click } = await show()
        await click('[data-act="new-recipe"]')
        const long = app.querySelector('#rcp-long') as HTMLInputElement
        await act(() => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(long, '600'); long.dispatchEvent(new Event('input', { bubbles: true })) })
        const longOnes = [...app.querySelectorAll('[data-preview-album="wywh"] .rcp-pvr[data-fate="long"] .tt')].map((cell) => cell.firstChild?.textContent)
        expect(longOnes).toEqual(['Shine On You Crazy Diamond (Parts I–V)', 'Shine On You Crazy Diamond (Parts VI–IX)'])
        expect(app.querySelector('[data-count="long"]')?.textContent).toBe('2 too long')
        const short = app.querySelector('#rcp-short') as HTMLInputElement
        await act(() => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(long, '120'); long.dispatchEvent(new Event('input', { bubbles: true })) })
        await act(() => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(short, '120'); short.dispatchEvent(new Event('input', { bubbles: true })) })
        expect(app.querySelector('[data-crossed]')?.textContent).toContain('must be above that of the long ones')
        expect((app.querySelector('[data-act="keep-builder"]') as HTMLButtonElement).disabled).toBe(true)
        expect(app.querySelector('.rcp-pvlist')).toBeNull()
    })
})
