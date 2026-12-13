/**
 * F102 (REQ-02, REQ-03): the Blend screen with the recipes as the owner configured them in the Painel. What he turned on in «Configurar» is
 * drawn for the person, starts where the recipe itself stands (never at the choice of another recipe), and goes to the generation:
 *   - «Top Spotify» with «Quantas pular» on: the slider from 0, as far as the Top # chosen lets it, and the skip chosen is what is generated;
 *   - a recipe made of blocks with the Top # and the source on: they start at its blocks, and what the person chooses is handed over them.
 * The catalog is handed to the screen (no document is read from anywhere); the generation is the stand-in, which records what it was asked.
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
import { BlockRecipeAlgorithm } from '../../../public/js/algorithms/BlockRecipeAlgorithm.js'
import { renderScreen, type RenderedScreen } from '../../support/renderScreen'
import { asPhone } from '../../support/playlistsScenarios.js'
import { reset, world } from '../../support/blendStandIns.js'

const entryOf = (over = {}) => ({ visible: true, look: { color: 'gray', icon: 'music' }, texts: {}, shown: ['groupingStrategy', 'outputMode'], start: {}, ...over })
const madeOfBlocks = (id: string) => (getAlgorithm(id) as unknown as { prototype: object }).prototype instanceof BlockRecipeAlgorithm

/** The catalog of a document the owner published: every recipe of the code, with what he turned on in «Configurar». */
function catalogWith(over: Record<string, object>) {
    const order = getAllAlgorithms().map((recipe: { id: string }) => recipe.id)
    const recipes = Object.fromEntries(order.map((id: string) => [id, entryOf(madeOfBlocks(id) ? { definition: { ...(getAlgorithm(id) as unknown as { definition: object }).definition } } : {})]))
    const catalog = catalogOf({ _schemaVersion: 1, rev: 1, order, recommended: 'mjrp-balanced-cascade', recipes: { ...recipes, ...over } })
    expect(catalog.source).toBe('published')
    return { get: () => catalog, subscribe: () => () => {} }
}

describe('the Blend screen with the recipes the owner configured (F102)', () => {
    let screen: RenderedScreen | null = null
    const $ = <T extends HTMLElement = HTMLElement>(selector: string) => screen!.app.querySelector<T>(selector)
    const click = (selector: string) => screen!.act(async () => { $(selector)!.click() })
    const slide = (value: number) => screen!.act(async () => {
        const slider = $<HTMLInputElement>('#blend-skip-slider')!
        slider.value = String(value)
        slider.dispatchEvent(new Event('input', { bubbles: true }))
    })
    const asked = () => JSON.parse(world.calls.find((call: string) => call.startsWith('generate '))!.replace(/^generate \S+ /, '')) as Record<string, unknown>
    const generateNow = async () => {
        // F106 (REQ-06): «Blend It!» waits until step 3 is ended with the button at its foot, when the recipe has one
        if ($('#blend-season-btn')) await click('#blend-season-btn')
        await click('#blend-generate-btn')
        await screen!.act(async () => { await new Promise(resolve => setTimeout(resolve, 30)) })
    }

    async function open(over: Record<string, object>) {
        const visit = new BlendVisit()
        screen = await renderScreen(Blend, { visit, catalog: catalogWith(over) }, { screen: 'blend', view: { prepare: async () => { visit.start() }, dispose: () => visit.dispose() } })
        await click('.blend-series-card')
    }

    beforeEach(() => {
        reset({ series: [{ id: 's1', name: 'Floyd', albumQueries: ['A - B'] }], db: null, cover: 'none' })
        asPhone(false)
        window.scrollTo = () => {}
        Element.prototype.scrollIntoView = vi.fn()
        vi.spyOn(console, 'log').mockImplementation(() => {})
    })
    afterEach(async () => { await screen?.leave(); screen = null; document.body.innerHTML = ''; vi.restoreAllMocks() })

    it('REQ-02: «Top Spotify» with the skip on - the slider starts at 0, goes to 10 whatever the Top # (REQ-04), and the skip chosen is generated', async () => {
        await open({ 'top-n-popular': entryOf({ shown: ['trackCount', 'skip', 'groupingStrategy', 'outputMode'] }) })
        await click('[data-recipe-id="top-n-popular"]')
        const slider = () => $<HTMLInputElement>('#blend-skip-slider')!
        expect([slider().min, slider().max, slider().value]).toEqual(['0', '10', '0'])
        expect($('#blend-skip-display')!.textContent).toBe('0')
        // a recipe that skips none of its own says no «the recipe's 0»
        expect($('#blend-skip-extra')).toBeNull()
        // F102 REQ-04: Top 10 no longer shortens the slider (the old skip + take of 15 stopped it at 5)
        await click('[data-count="10"]')
        expect(slider().max).toBe('10')
        await slide(9)
        expect($('#blend-skip-display')!.textContent).toBe('9')
        expect($('#blend-skip-says')!.textContent).toContain('takes the next 10 (from the 10th to the 19th)')
        await generateNow()
        expect(asked()).toMatchObject({ algorithmId: 'top-n-popular', trackCount: 10, skip: 9 })
    })

    it('REQ-02: a «Top N» of another source says the skip in the words of its source (F106), and one with the skip off is handed none', async () => {
        await open({ 'top-n-acclaimed': entryOf({ shown: ['trackCount', 'skip'], start: { skip: 2 } }) })
        await click('[data-recipe-id="top-n-acclaimed"]')
        expect($<HTMLInputElement>('#blend-skip-slider')!.value).toBe('2')
        expect($('#blend-ingredients-panel')!.textContent).toContain('How many tracks to skip?')
        expect($('#blend-ingredients-panel')!.textContent).not.toContain('Spotify')
        expect($('#blend-skip-says')!.textContent).toBe('Skips the 2 best rated tracks of each album and takes the next 3 (from the 3th to the 5th).')
        await click('[data-recipe-id="top-n-user"]')
        expect($('#blend-skip-slider')).toBeNull()
        await generateNow()
        expect(asked()).toMatchObject({ algorithmId: 'top-n-user' })
        expect(asked()).not.toHaveProperty('skip')
    })

    it('REQ-03: a recipe made of blocks with the Top # and the source on - they start at its blocks, and what is chosen is handed over them', async () => {
        await open({ 'deep-cuts': entryOf({ shown: ['skip', 'trackCount', 'rankingType'], definition: { source: 'spotify', direction: 'top', skip: 3, take: 3 } }) })
        // the person had another Top # and another source chosen, on another recipe
        await click('[data-recipe-id="top-n-popular"]')
        await click('[data-recipe-id="deep-cuts"]')
        expect($('[data-count="3"]')!.className).toContain('border-orange-400')
        expect($('[data-ranking="spotify"]')!.className).toContain('border-orange-400')
        expect($<HTMLInputElement>('#blend-skip-slider')!.value).toBe('3')
        await click('[data-count="5"]')
        await click('[data-ranking="bea"]')
        await generateNow()
        expect(asked()).toMatchObject({ algorithmId: 'deep-cuts', trackCount: 5, rankingId: 'bea', skip: 3, adjustableSkip: true, adjustableTake: true, adjustableSource: true })
    })

    it('REQ-03: a recipe made of blocks that shows neither is generated as its blocks say (no mark of an adjustment)', async () => {
        await open({ 'deep-cuts': entryOf({ shown: ['skip', 'groupingStrategy'], definition: { source: 'spotify', direction: 'top', skip: 3, take: 3 } }) })
        await click('[data-recipe-id="deep-cuts"]')
        expect($('[data-count="3"]')).toBeNull()
        expect($('[data-ranking="spotify"]')).toBeNull()
        await generateNow()
        expect(asked()).toMatchObject({ algorithmId: 'deep-cuts', adjustableSkip: true })
        expect(asked()).not.toHaveProperty('adjustableTake')
        expect(asked()).not.toHaveProperty('adjustableSource')
    })

    it('UAT-341: choosing a recipe whose own source cannot be read says so by the cards, not in the results area below', async () => {
        await open({ 'deep-cuts': entryOf({ shown: ['skip'], definition: { source: 'own:gone', direction: 'top', skip: 0, take: 3 } }) })
        await click('[data-recipe-id="deep-cuts"]')
        const note = $('#blend-recipe-cards [data-own-source-unavailable], [data-own-source-unavailable]')!
        expect(note.textContent).toContain('could not be read now')
        expect(note.closest('section')).toBe($('#blend-recipe-cards')!.closest('section'))
        expect($('#blend-results')!.textContent).toBe('')
        await click('[data-recipe-id="top-n-popular"]')
        expect($('[data-own-source-unavailable]')).toBeNull()
    })
})
