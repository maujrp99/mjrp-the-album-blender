/**
 * F106 (REQ-06): step 4, «Tempere!», opens only when the person ends step 3, and the faixa of the steps follows. One test per state.
 * MJRP (2026-11-30): «os passos só são liberados quando você completa o passo anterior, e o progresso não está seguindo isso, e o Tempere
 * está aparecendo junto com o ingrediente; só liberar quando terminar os ingredientes»; the answer he agreed to: «sim, segue com o botão Tempere!».
 *
 *   - step 3 has something to adjust: the button «Tempere!» at its foot, step 4 and «Misture!» locked, the faixa at 3;
 *   - the button pressed: no button, step 4 open with the focus on its title, «Misture!» open, the faixa at 4;
 *   - every ingredient «já pronto»: no button, step 4 open by itself;
 *   - step 4 with nothing to adjust: it does not hold the faixa, which goes to 5;
 *   - another recipe: step 4 waits again (or opens by itself, when the new one leaves nothing to adjust in step 3).
 *
 * In Portuguese, as Blend.ingredientsAndSeasonings.test.tsx (the names of the steps are the owner's). The catalog is handed to the screen.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

vi.mock('../../../public/js/controllers/BlendingController.js', async () => (await import('../../support/blendStandIns.js')).controller())
vi.mock('../../../public/js/stores/albumSeries.js', async () => (await import('../../support/blendStandIns.js')).seriesStore())
vi.mock('../../../public/js/services/SeriesService.js', async () => (await import('../../support/blendStandIns.js')).seriesService())
vi.mock('../../../public/js/services/OptimizedAlbumLoader.js', async () => (await import('../../support/blendStandIns.js')).albumLoader())
vi.mock('../../../public/js/stores/toasts.js', async () => (await import('../../support/blendStandIns.js')).toastStandIn())

import { Blend } from '../../../public/js/screens/blend/Blend'
import { BlendVisit } from '../../../public/js/screens/blend/blendVisit'
import { catalogOf } from '../../../public/js/algorithms/recipeCatalog.js'
import { getAllAlgorithms, getAlgorithm } from '../../../public/js/algorithms/index.js'
import { PREVIEW_KEY, setLocale } from '../../../public/js/i18n/t.js'
import { renderScreen, type RenderedScreen } from '../../support/renderScreen'
import { asPhone } from '../../support/playlistsScenarios.js'
import { reset, world } from '../../support/blendStandIns.js'

const entryOf = (over = {}) => ({ visible: true, look: { color: 'gray', icon: 'music' }, texts: {}, shown: ['groupingStrategy', 'outputMode'], start: {}, ...over })
const blocksOf = (id: string) => ({ ...(getAlgorithm(id) as unknown as { definition: object }).definition })

/** The catalog of a document the owner published: step 3 of «Top Spotify» and of the balanced one has something to adjust; «As menos ouvidas» has every ingredient ready. */
function catalogWith(over: Record<string, object> = {}) {
    const order = getAllAlgorithms().map((recipe: { id: string }) => recipe.id)
    const born: Record<string, object> = {
        'mjrp-balanced-cascade': entryOf({ shown: ['duration', 'rankingType'] }),
        'top-n-popular': entryOf({ shown: ['trackCount', 'groupingStrategy', 'outputMode'] }),
        'top-n-acclaimed': entryOf({ shown: ['trackCount', 'groupingStrategy', 'outputMode'] }),
        'top-n-user': entryOf({ shown: ['trackCount'] }),
        'deep-cuts': entryOf({ shown: ['skip', 'groupingStrategy', 'outputMode'], definition: blocksOf('deep-cuts') }),
        'least-played': entryOf({ definition: blocksOf('least-played') }),
    }
    const catalog = catalogOf({ _schemaVersion: 1, rev: 1, order, recommended: 'mjrp-balanced-cascade', recipes: { ...born, ...over } })
    expect(catalog.source).toBe('published')
    return { get: () => catalog, subscribe: () => () => {} }
}

const SEASON = '#blend-season-btn'
const LOCKED_WORDS = 'Conclua os passos anteriores para liberar'

describe('step 4 opens when step 3 is ended, and the faixa follows (F106, REQ-06)', () => {
    let screen: RenderedScreen | null = null
    const $ = <T extends HTMLElement = HTMLElement>(selector: string) => screen!.app.querySelector<T>(selector)
    const all = (selector: string) => [...screen!.app.querySelectorAll<HTMLElement>(selector)]
    const click = (selector: string) => screen!.act(async () => { $(selector)!.click() })
    const controls = (step: string) => all(`[data-step="${step}"] [data-ingredient]`).map((control) => control.getAttribute('data-ingredient'))
    /** The faixa: the number of the current mark, and how many are done (green, with the check). */
    const faixa = () => {
        const marks = all('.blend-stepper__step')
        return { marks: marks.length, current: marks.findIndex((mark) => mark.getAttribute('aria-current') === 'step') + 1, done: marks.filter((mark) => mark.querySelector('.bg-green-500.border-green-500')).length }
    }
    /** The section of a step, by its title. */
    const sectionOf = (title: string) => all('section').find((section) => section.querySelector('h2')?.textContent === title)!
    const isLocked = (title: string) => { const section = sectionOf(title); return section.className.includes('opacity-40') && section.textContent!.includes('🔒') && section.textContent!.includes(LOCKED_WORDS) }
    const scrolled = vi.fn()

    async function open(over: Record<string, object> = {}, steps: { series?: boolean; recipe?: string } = { series: true }) {
        const visit = new BlendVisit()
        screen = await renderScreen(Blend, { visit, catalog: catalogWith(over) }, { screen: 'blend', view: { prepare: async () => { visit.start() }, dispose: () => visit.dispose() } })
        if (steps.series !== false) await click('.blend-series-card')
        if (steps.recipe) await click(`[data-recipe-id="${steps.recipe}"]`)
    }
    const openOn = (recipe: string, over: Record<string, object> = {}) => open(over, { recipe })

    beforeEach(async () => {
        reset({ series: [{ id: 's1', name: 'Floyd', albumQueries: ['A - B'] }], db: null, cover: 'none' })
        asPhone(false)
        window.scrollTo = () => {}
        scrolled.mockClear()
        Element.prototype.scrollIntoView = function (this: Element) { scrolled(this.tagName, this.textContent) }
        vi.spyOn(console, 'log').mockImplementation(() => {})
        window.localStorage.setItem(PREVIEW_KEY, 'pt')
        expect(await setLocale('pt')).toBe(true)
    })
    afterEach(async () => { world.release?.(); await screen?.leave(); screen = null; document.body.innerHTML = ''; vi.restoreAllMocks(); window.localStorage.removeItem(PREVIEW_KEY); await setLocale('en') })

    it('the faixa counts five steps and is at 1 with nothing chosen, at 2 with a series', async () => {
        await open({}, { series: false })
        expect(faixa()).toEqual({ marks: 5, current: 1, done: 0 })
        await click('.blend-series-card')
        expect(faixa()).toEqual({ marks: 5, current: 2, done: 1 })
        expect($(SEASON)).toBeNull()
    })

    it('step 3 has something to adjust: the button «Tempere!» at its foot, step 4 and «Misture!» locked, the faixa at 3', async () => {
        await openOn('top-n-popular')
        const button = $<HTMLButtonElement>(SEASON)!
        expect(button.tagName).toBe('BUTTON')
        expect(button.type).toBe('button')
        expect(button.disabled).toBe(false)
        expect(button.textContent).toBe('Tempere!')
        // at the foot of step 3: inside its section, after its controls
        const ingredients = $('[data-step="ingredients"]')!
        expect(ingredients.contains(button)).toBe(true)
        expect($('#blend-ingredients-panel')!.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
        expect(controls('ingredients')).toEqual(['trackCount'])
        // step 4 waits as step 2 waits before a series: dimmed, the lock, its name and number, and none of its controls
        expect($('[data-step="seasonings"]')!.getAttribute('data-locked')).toBe('true')
        expect(isLocked('Tempere!')).toBe(true)
        expect(sectionOf('Tempere!').querySelector('h2')!.nextElementSibling!.textContent).toBe('Passo 4')
        expect(controls('seasonings')).toEqual([])
        expect($('[data-ready="seasonings"]')).toBeNull()
        // and «Misture!» waits with it
        expect(isLocked('Misture!')).toBe(true)
        expect($('#blend-generate-btn')).toBeNull()
        expect(faixa()).toEqual({ marks: 5, current: 3, done: 2 })
    })

    it('adjusting an ingredient does not open step 4: only the button does', async () => {
        await openOn('top-n-popular')
        await click('.blend-track-count-btn[data-count="7"]')
        expect($(SEASON)).not.toBeNull()
        expect(isLocked('Tempere!')).toBe(true)
        expect(isLocked('Misture!')).toBe(true)
        expect(faixa().current).toBe(3)
    })

    it('«Tempere!» pressed: the button leaves, step 4 opens with the focus on its title, «Misture!» opens, the faixa goes to 4', async () => {
        await openOn('top-n-popular')
        await click(SEASON)
        expect($(SEASON)).toBeNull()
        expect($('[data-step="seasonings"]')!.hasAttribute('data-locked')).toBe(false)
        expect(sectionOf('Tempere!').className).not.toContain('opacity-40')
        expect(controls('seasonings')).toEqual(['groupingStrategy', 'outputMode', 'duration'])
        // the focus is on the title of step 4 (a heading that takes the focus by the script, not by Tab), and the page goes to it
        const title = sectionOf('Tempere!').querySelector('h2')!
        expect(document.activeElement).toBe(title)
        expect(title.getAttribute('tabindex')).toBe('-1')
        expect(scrolled).toHaveBeenCalledWith('H2', 'Tempere!')
        expect($('#blend-generate-btn')).not.toBeNull()
        expect(sectionOf('Misture!').textContent).not.toContain(LOCKED_WORDS)
        expect(faixa()).toEqual({ marks: 5, current: 4, done: 3 })
        // what was chosen in step 3 is what the open steps work on
        expect(controls('ingredients')).toEqual(['trackCount'])
    })

    it('every ingredient «já pronto»: step 4 opens by itself, with no button', async () => {
        await openOn('least-played')
        expect(controls('ingredients')).toEqual([])
        expect($(SEASON)).toBeNull()
        expect($('[data-step="seasonings"]')!.hasAttribute('data-locked')).toBe(false)
        expect(controls('seasonings')).toEqual(['groupingStrategy', 'outputMode', 'duration'])
        expect($('#blend-generate-btn')).not.toBeNull()
        expect(faixa()).toEqual({ marks: 5, current: 4, done: 3 })
        // nothing took the focus to step 4: the person pressed nothing there
        expect(scrolled).not.toHaveBeenCalledWith('H2', 'Tempere!')
    })

    it('nothing to adjust in step 3 nor in step 4: neither holds the person, the faixa is at 5', async () => {
        await openOn('least-played', { 'least-played': entryOf({ shown: [], definition: blocksOf('least-played') }) })
        expect($(SEASON)).toBeNull()
        expect($('[data-no-seasonings]')).not.toBeNull()
        expect($('#blend-generate-btn')).not.toBeNull()
        expect(faixa()).toEqual({ marks: 5, current: 5, done: 4 })
    })

    it('step 3 to adjust and step 4 with nothing: the button still ends step 3, and then the faixa goes to 5', async () => {
        await openOn('top-n-user')
        expect($(SEASON)).not.toBeNull()
        expect(isLocked('Tempere!')).toBe(true)
        expect(faixa().current).toBe(3)
        await click(SEASON)
        expect($('[data-no-seasonings]')).not.toBeNull()
        expect($('#blend-generate-btn')).not.toBeNull()
        expect(faixa()).toEqual({ marks: 5, current: 5, done: 4 })
    })

    it('another recipe: step 3 is open and step 4 waits again; one with every ingredient ready opens it by itself', async () => {
        await openOn('top-n-popular')
        await click(SEASON)
        expect(faixa().current).toBe(4)
        await click('[data-recipe-id="top-n-acclaimed"]')
        expect(controls('ingredients')).toEqual(['trackCount'])
        expect($(SEASON)).not.toBeNull()
        expect(isLocked('Tempere!')).toBe(true)
        expect(isLocked('Misture!')).toBe(true)
        expect(faixa()).toEqual({ marks: 5, current: 3, done: 2 })
        await click('[data-recipe-id="least-played"]')
        expect($(SEASON)).toBeNull()
        expect($('[data-step="seasonings"]')!.hasAttribute('data-locked')).toBe(false)
        expect(faixa().current).toBe(4)
        // and back to one that has something to adjust: it waits, although step 4 was open a moment ago
        await click('[data-recipe-id="mjrp-balanced-cascade"]')
        expect(controls('ingredients')).toEqual(['rankingType'])
        expect($(SEASON)).not.toBeNull()
        expect(isLocked('Tempere!')).toBe(true)
        expect(faixa().current).toBe(3)
    })

    it('a seasoning adjusted keeps step 4 open, and while it blends the faixa is at «Misture!»', async () => {
        world.generate = 'hold'
        await openOn('top-n-popular')
        await click(SEASON)
        await click('.blend-grouping-btn[data-grouping="shuffle"]')
        expect($(SEASON)).toBeNull()
        expect(controls('seasonings')).toEqual(['groupingStrategy', 'outputMode', 'duration'])
        expect(faixa().current).toBe(4)
        await click('#blend-generate-btn')
        expect(faixa()).toEqual({ marks: 5, current: 5, done: 4 })
        expect(world.calls.some((call: string) => call.startsWith('generate '))).toBe(true)
    })

    it('on the phone the bar waits with the last step: off and «Passo 3 de 5» until «Tempere!», then ready', async () => {
        asPhone(true)
        await open({}, { series: false })
        await click('#blend-series-pick')
        await screen!.act(async () => { document.querySelector<HTMLElement>('.blend-sheet__row')!.click() })
        await screen!.act(async () => { await new Promise(resolve => setTimeout(resolve, 30)) })
        await click('[data-recipe-id="top-n-popular"]')
        expect($('.blend-bar__note')!.textContent).toBe('Passo 3 de 5: conclua os ingredientes')
        expect($<HTMLButtonElement>('#blend-bar-btn')!.disabled).toBe(true)
        await click(SEASON)
        expect($('.blend-bar__note')!.textContent).toBe('Top Faixas por Popularidade no Spotify · 60 min')
        expect($<HTMLButtonElement>('#blend-bar-btn')!.disabled).toBe(false)
        expect(faixa().current).toBe(4)
    })
})
