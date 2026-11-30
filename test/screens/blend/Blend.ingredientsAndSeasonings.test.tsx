/**
 * F106 (REQ-02, REQ-03): the Blend screen by the rule «base e ajuste» - one test per state of the approved prototype
 * (design/proposals/f106-ingredients-and-seasonings/blend-option-a-v2-fewer-words-chips.html; the states `^f106-blend-*` of
 * docs/specs/info-arch.md). Step 3 is the base («Ingredientes»), step 4 the adjustments («Tempere!», open), «Misture!» is step 5.
 * In Portuguese, because the six questions are the owner's own words and are compared letter by letter.
 *
 * `^f106-blend-seasonings-folded` and `^f106-blend-seasonings-adjusted` are of the option B, which the owner refused: they are not built.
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
import { catalogOf, baseOf } from '../../../public/js/algorithms/recipeCatalog.js'
import { getAllAlgorithms, getAlgorithm } from '../../../public/js/algorithms/index.js'
import { BlockRecipeAlgorithm } from '../../../public/js/algorithms/BlockRecipeAlgorithm.js'
import { PREVIEW_KEY, setLocale } from '../../../public/js/i18n/t.js'
import { renderScreen, type RenderedScreen } from '../../support/renderScreen'
import { asPhone } from '../../support/playlistsScenarios.js'
import { reset, world } from '../../support/blendStandIns.js'

const entryOf = (over = {}) => ({ visible: true, look: { color: 'gray', icon: 'music' }, texts: {}, shown: ['groupingStrategy', 'outputMode'], start: {}, ...over })
const madeOfBlocks = (id: string) => (getAlgorithm(id) as unknown as { prototype: object }).prototype instanceof BlockRecipeAlgorithm
const blocksOf = (id: string) => ({ ...(getAlgorithm(id) as unknown as { definition: object }).definition })

/** The catalog of a document the owner published: the recipes as they are born in the code, with what he changed in «Configurar». */
function catalogWith(over: Record<string, object> = {}) {
    const order = getAllAlgorithms().map((recipe: { id: string }) => recipe.id)
    const born: Record<string, object> = {
        'mjrp-balanced-cascade': entryOf({ shown: ['duration', 'rankingType'] }),
        'top-n-popular': entryOf({ shown: ['trackCount', 'groupingStrategy', 'outputMode'] }),
        'top-n-acclaimed': entryOf({ shown: ['trackCount', 'groupingStrategy', 'outputMode'] }),
        'top-n-user': entryOf({ shown: ['trackCount', 'groupingStrategy', 'outputMode'] }),
        'deep-cuts': entryOf({ shown: ['skip', 'groupingStrategy', 'outputMode'], definition: blocksOf('deep-cuts') }),
        'least-played': entryOf({ definition: blocksOf('least-played') }),
    }
    expect(order.filter((id: string) => madeOfBlocks(id)).sort()).toEqual(['deep-cuts', 'least-played'])
    const catalog = catalogOf({ _schemaVersion: 1, rev: 1, order, recommended: 'mjrp-balanced-cascade', recipes: { ...born, ...over } })
    expect(catalog.source).toBe('published')
    return { get: () => catalog, subscribe: () => () => {} }
}

/** The labels of before F106 that must not be beside the owner's questions any more. */
const OF_BEFORE = ['Escolha o seu Top nº', 'Escolha quantas das melhores faixas', 'Quantas das mais populares pular', 'Quantas pular', 'Agrupamento das faixas', 'Estrutura da playlist', 'Duração alvo', 'Fonte do ranking', 'Quanto tempo cada volume deve ter?']

describe('the Blend screen by the rule «base e ajuste» (F106)', () => {
    let screen: RenderedScreen | null = null
    const $ = <T extends HTMLElement = HTMLElement>(selector: string) => screen!.app.querySelector<T>(selector)
    const all = (selector: string) => [...screen!.app.querySelectorAll<HTMLElement>(selector)]
    const text = (selector: string) => $(selector)?.textContent ?? ''
    const click = (selector: string) => screen!.act(async () => { $(selector)!.click() })
    const slide = (value: number) => screen!.act(async () => {
        const slider = $<HTMLInputElement>('#blend-skip-slider')!
        slider.value = String(value)
        slider.dispatchEvent(new Event('input', { bubbles: true }))
    })
    /** What a chip says to the eye: its words without the name a screen reader hears before them. */
    const chips = (kind: string) => all(`[data-ready="${kind}"] [data-chip]`).map((chip) => [...chip.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE).map((node) => node.textContent).join(''))
    const controls = (step: string) => all(`[data-step="${step}"] [data-ingredient]`).map((control) => control.getAttribute('data-ingredient'))
    const options = () => all('.blend-track-count-btn').map((button) => button.textContent)
    const pressed = (selector: string) => all(`${selector}[aria-pressed="true"]`).map((button) => button.textContent)
    const asked = () => JSON.parse(world.calls.find((call: string) => call.startsWith('generate '))!.replace(/^generate \S+ /, '')) as Record<string, unknown>
    /** F106 (REQ-06): step 4 and «Misture!» wait until step 3 is ended with the button «Tempere!», when the recipe has something to adjust in it (test/screens/blend/Blend.seasoningsGate.test.tsx). */
    const season = async () => { if ($('#blend-season-btn')) await click('#blend-season-btn') }
    const generateNow = async () => {
        await season()
        await click('#blend-generate-btn')
        await screen!.act(async () => { await new Promise(resolve => setTimeout(resolve, 30)) })
    }

    async function open(over: Record<string, object> = {}, recipe?: string) {
        const visit = new BlendVisit()
        screen = await renderScreen(Blend, { visit, catalog: catalogWith(over) }, { screen: 'blend', view: { prepare: async () => { visit.start() }, dispose: () => visit.dispose() } })
        await click('.blend-series-card')
        if (recipe) { await click(`[data-recipe-id="${recipe}"]`); await season() }
    }

    beforeEach(async () => {
        reset({ series: [{ id: 's1', name: 'Floyd', albumQueries: ['A - B'] }], db: null, cover: 'none' })
        asPhone(false)
        window.scrollTo = () => {}
        Element.prototype.scrollIntoView = vi.fn()
        vi.spyOn(console, 'log').mockImplementation(() => {})
        window.localStorage.setItem(PREVIEW_KEY, 'pt')
        expect(await setLocale('pt')).toBe(true)
    })
    afterEach(async () => { await screen?.leave(); screen = null; document.body.innerHTML = ''; vi.restoreAllMocks(); window.localStorage.removeItem(PREVIEW_KEY); await setLocale('en') })

    it('REQ-02: five steps - «Ingredientes» is step 3, «Tempere!» step 4 and open, «Misture!» step 5; before a recipe is chosen neither 3 nor 4 is drawn', async () => {
        await open()
        expect(all('.blend-stepper__label').map((label) => label.textContent)).toEqual(['Mistura', 'Receita', 'Ingredientes', 'Temperos', 'Misture! Pronto!'])
        expect($('[data-step]')).toBeNull()
        // with a series and no recipe, the last step waits, and it is the fifth
        expect(all('section h2').map((title) => `${title.textContent} · ${title.nextElementSibling?.textContent}`)).toEqual(['Escolha a Sua Mistura · Passo 1', 'Escolha a Sua Receita · Passo 2', 'Misture! · Passo 5'])
        await click('[data-recipe-id="top-n-popular"]')
        expect(all('section h2').map((title) => `${title.textContent} · ${title.nextElementSibling?.textContent}`))
            .toEqual(['Escolha a Sua Mistura · Passo 1', 'Escolha a Sua Receita · Passo 2', 'Escolha os Seus Ingredientes · Passo 3', 'Tempere! · Passo 4', 'Misture! · Passo 5'])
        // REQ-06: the faixa follows the steps - step 3 is the current one until it is ended, then step 4
        expect(all('.blend-stepper__step').map((step) => step.getAttribute('aria-current'))).toEqual([null, null, 'step', null, null])
        await season()
        expect(all('.blend-stepper__step').map((step) => step.getAttribute('aria-current'))).toEqual([null, null, null, 'step', null])
        // open, not folded: its controls are on the page with no press
        expect(controls('seasonings').length).toBeGreaterThan(0)
        expect($('[data-step="seasonings"] [aria-expanded]')).toBeNull()
    })

    it('^f106-blend-top: a recipe from the top - the chips of what it decides, «Quantas faixas selecionar?» with «Top 1» to «Top 10», and the three seasonings in step 4', async () => {
        await open({}, 'top-n-popular')
        expect(text('[data-ready="ingredients"] b')).toBe('Ingredientes já prontos:')
        expect(chips('ingredients')).toEqual(['Popularidade no Spotify', 'Top · mais populares', 'Pula nenhuma'])
        expect(controls('ingredients')).toEqual(['trackCount'])
        expect(text('[data-ingredient="trackCount"] .blend-ask')).toBe('Quantas faixas selecionar? por álbum')
        expect(options()).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => `Top ${n}`))
        expect(pressed('.blend-track-count-btn')).toEqual(['Top 3'])
        expect($('[data-ingredient="trackCount"] [role="group"]')!.getAttribute('aria-label')).toBe('Quantas faixas selecionar? Quantas das mais populares por álbum')
        expect(text('[data-ready="seasonings"] b')).toBe('Temperos já prontos:')
        expect(chips('seasonings')).toEqual(['Faixas de qualquer duração'])
        expect(controls('seasonings')).toEqual(['groupingStrategy', 'outputMode', 'duration'])
        expect(all('[data-step="seasonings"] .blend-ask').map((ask) => ask.textContent)).toEqual(['Qual o agrupamento utilizar', 'Qual a configuração de playlists? Uma ou mais.', 'Duração total de cada playlist (minutos)'])
        // his «clutter»: no sentence under a step's title, no line under a question, and no label of before beside his questions
        for (const words of OF_BEFORE) expect(screen!.app.textContent, words).not.toContain(words)
    })

    it('^f106-blend-bottom (REQ-03): a recipe from the bottom - «Bottom · menos ouvidas», the buttons 1 to 10 and never «Top», and the skip in the words of the recipe', async () => {
        await open({ 'least-played': entryOf({ shown: ['trackCount', 'skip', 'groupingStrategy', 'outputMode'], definition: blocksOf('least-played') }) }, 'least-played')
        expect(chips('ingredients')).toEqual(['Popularidade no Spotify', 'Bottom · menos ouvidas'])
        expect(controls('ingredients')).toEqual(['skip', 'trackCount'])
        expect(options()).toEqual(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'])
        expect(pressed('.blend-track-count-btn')).toEqual(['3'])
        expect($('[data-step="ingredients"]')!.textContent).not.toMatch(/Top \d/)
        expect($('[data-ingredient="trackCount"] [role="group"]')!.getAttribute('aria-label')).toBe('Quantas faixas selecionar? Quantas das menos ouvidas por álbum')
        expect(text('[data-ingredient="skip"] .blend-ask')).toBe('Quantas faixas pular? por álbum')
        expect($('label.blend-ask[for="blend-skip-slider"]')).not.toBeNull()
        // the sentence stays for a screen reader (the strip shows it to the eye), and is what the slider says of its value
        const says = $('#blend-skip-says')!
        expect(says.className).toBe('sr-only')
        expect(says.getAttribute('aria-live')).toBe('polite')
        expect(says.textContent).toBe('Não pula nenhuma: pega as 3 menos ouvidas de cada álbum no Spotify.')
        expect(text('[data-skip-first]')).toBe('1 = a menos ouvida')
        await slide(2)
        expect(says.textContent).toBe('Pula as 2 menos ouvidas de cada álbum no Spotify e pega as 3 seguintes (da 3ª à 5ª).')
        expect($('#blend-skip-slider')!.getAttribute('aria-valuetext')).toBe(says.textContent)
        expect(all('#blend-skip-strip [data-cell="taken"]').map((cell) => cell.textContent)).toEqual(['3', '4', '5'])
        await slide(1)
        expect(says.textContent).toBe('Pula a menos ouvida de cada álbum no Spotify e pega as 3 seguintes (da 2ª à 4ª).')
        await click('[data-count="1"]')
        expect(text('#blend-skip-says')).toBe('Pula a menos ouvida de cada álbum no Spotify e pega a seguinte (a 2ª).')
    })

    it('^f106-blend-start-follows-block (REQ-03): a shown ingredient starts at the value of the recipe\'s block, never at what was chosen for another recipe', async () => {
        await open({ 'least-played': entryOf({ shown: ['trackCount', 'skip', 'groupingStrategy', 'outputMode'], definition: { ...blocksOf('least-played'), take: 5 } }) }, 'top-n-popular')
        await click('[data-count="7"]')
        expect(pressed('.blend-track-count-btn')).toEqual(['Top 7'])
        await click('[data-recipe-id="least-played"]')
        expect(pressed('.blend-track-count-btn')).toEqual(['5'])
        expect(text('#blend-skip-says')).toBe('Não pula nenhuma: pega as 5 menos ouvidas de cada álbum no Spotify.')
        // and back: a «Top N» of the code starts at its own 3, not at the 5 of the other recipe
        await click('[data-recipe-id="top-n-popular"]')
        expect(pressed('.blend-track-count-btn')).toEqual(['Top 3'])
        await generateNow()
        expect(asked()).toMatchObject({ algorithmId: 'top-n-popular', trackCount: 3 })
    })

    it('^f106-blend-skip-top: a recipe that skips from the top - the slider from its own 3, «Seleciona 3 por álbum» among the chips, and position 1 is the most popular', async () => {
        await open({}, 'deep-cuts')
        expect(chips('ingredients')).toEqual(['Popularidade no Spotify', 'Top · mais populares', 'Seleciona 3 por álbum'])
        expect(controls('ingredients')).toEqual(['skip'])
        const slider = $<HTMLInputElement>('#blend-skip-slider')!
        expect([slider.min, slider.max, slider.value]).toEqual(['3', '10', '3'])
        expect(text('#blend-skip-extra')).toBe('as 3 da receita')
        expect(text('#blend-skip-says')).toBe('Pula as 3 mais populares de cada álbum no Spotify e pega as 3 seguintes (da 4ª à 6ª).')
        expect(text('[data-skip-first]')).toBe('1 = a mais popular')
        // a recipe of blocks is not offered the shuffle, and says why (a text of before that warns of an exception: it stays)
        expect(text('[data-no-shuffle]')).toBe('Sem «Aleatório»: esta receita dá sempre as mesmas faixas.')
    })

    it('^f106-blend-ze: the recommended one - the source to choose in step 3, «Seleciona pela duração da playlist», and only the duration in step 4', async () => {
        await open({}, 'mjrp-balanced-cascade')
        expect(chips('ingredients')).toEqual(['Top · melhores', 'Seleciona pela duração da playlist'])
        expect(controls('ingredients')).toEqual(['rankingType'])
        expect(text('[data-ingredient="rankingType"] .blend-ask')).toBe('Qual fonte de ranqueamento utilizar?')
        expect(pressed('.blend-ranking-btn').length).toBe(1)
        expect(controls('seasonings')).toEqual(['duration'])
        expect($('label.blend-ask[for="blend-duration-slider"]')!.textContent).toBe('Duração total de cada playlist (minutos)')
        expect($('#blend-duration-slider')!.getAttribute('aria-valuetext')).toBe('60 minutos')
        // the words follow the source the person chooses
        await click('[data-ranking="spotify"]')
        expect(chips('ingredients')).toEqual(['Top · mais populares', 'Seleciona pela duração da playlist'])
        await click('[data-ranking="bea"]')
        expect(chips('ingredients')).toEqual(['Top · mais bem avaliadas', 'Seleciona pela duração da playlist'])
    })

    it('^f106-blend-base-fixed: nothing of the base to adjust - step 3 is the row of chips alone, with the four answers', async () => {
        await open({}, 'least-played')
        expect(chips('ingredients')).toEqual(['Popularidade no Spotify', 'Bottom · menos ouvidas', 'Pula nenhuma', 'Seleciona 3 por álbum'])
        expect(controls('ingredients')).toEqual([])
        expect($('#blend-ingredients-panel button, #blend-ingredients-panel input')).toBeNull()
    })

    it('^f106-blend-no-seasonings: the owner turned the three off - step 4 says there is no other seasoning to adjust', async () => {
        await open({ 'top-n-popular': entryOf({ shown: ['trackCount'] }) }, 'top-n-popular')
        expect(chips('seasonings')).toEqual(['Faixas de qualquer duração'])
        expect(text('[data-no-seasonings]')).toBe('Esta receita não tem outros temperos para ajustar.')
        expect(controls('seasonings')).toEqual([])
    })

    it('the chip of the length of the tracks says what the blocks keep, and the chips of a source the owner did not name fall back to plain words', async () => {
        await open({
            'least-played': entryOf({ definition: { ...blocksOf('least-played'), minSeconds: 90, maxSeconds: 480, skip: 2 } }),
            'deep-cuts': entryOf({ definition: { ...blocksOf('deep-cuts'), source: 'user', maxSeconds: 240 } }),
        }, 'least-played')
        expect(chips('ingredients')).toEqual(['Popularidade no Spotify', 'Bottom · menos ouvidas', 'Pula 2 por álbum', 'Seleciona 3 por álbum'])
        expect(chips('seasonings')).toEqual(['Faixas de 1:30 a 8:00'])
        await click('[data-recipe-id="deep-cuts"]')
        expect(chips('ingredients')).toEqual(['A sua classificação', 'Top · primeiras do seu ranking', 'Pula 3 por álbum', 'Seleciona 3 por álbum'])
        expect(chips('seasonings')).toEqual(['Faixas de até 4:00'])
    })

    it('a screen reader hears each answer once, and each list by the name of its row (the audit\'s P2 of the chips)', async () => {
        await open({}, 'least-played')
        for (const kind of ['ingredients', 'seasonings']) {
            const list = $(`[data-ready="${kind}"] ul`)!
            expect(document.getElementById(list.getAttribute('aria-labelledby')!)).toBe($(`[data-ready="${kind}"] b`))
        }
        // only the two answers whose words do not name their question carry its name; «Pula nenhuma» is not said «Pula: Pula nenhuma»
        expect(all('[data-ready] .sr-only').map((name) => name.textContent)).toEqual(['Fonte: ', 'Prioridade: '])
    })

    it('what is chosen in the two steps goes to the generation as before: the five keys, the base and the seasonings together', async () => {
        await open({ 'least-played': entryOf({ shown: ['trackCount', 'skip', 'groupingStrategy', 'outputMode'], definition: blocksOf('least-played') }) }, 'least-played')
        await click('[data-count="4"]')
        await slide(2)
        await click('[data-grouping="flat_ranked"]')
        await click('[data-output="multiple"]')
        expect(pressed('.blend-grouping-btn').length).toBe(1)
        await generateNow()
        expect(asked()).toMatchObject({ algorithmId: 'least-played', trackCount: 4, skip: 2, groupingStrategy: 'flat_ranked', outputMode: 'multiple', targetDuration: 3600, adjustableTake: true, adjustableSkip: true })
    })

    it('on the phone the bar counts five steps', async () => {
        asPhone(true)
        const visit = new BlendVisit()
        screen = await renderScreen(Blend, { visit, catalog: catalogWith() }, { screen: 'blend', view: { prepare: async () => { visit.start() }, dispose: () => visit.dispose() } })
        expect(text('#blend-phone-bar')).toContain('Passo 1 de 5: escolha uma série')
        expect($('.blend-stepper')!.classList.contains('blend-stepper--five')).toBe(true)
    })
})

describe('the base of a recipe: the source it reads and its priority (F106, REQ-03)', () => {
    it('a recipe of blocks by its blocks, a «Top N» of the code by its fixed definition, and the balanced playlists by the duration', () => {
        expect(baseOf({ id: 'least-played', definition: { source: 'spotify', direction: 'bottom' } })).toEqual({ source: 'spotify', direction: 'bottom', byDuration: false })
        expect(baseOf({ id: 'top-n-popular', definition: null })).toEqual({ source: 'spotify', direction: 'top', byDuration: false })
        expect(baseOf({ id: 'top-n-acclaimed', definition: null })).toEqual({ source: 'bea', direction: 'top', byDuration: false })
        expect(baseOf({ id: 'top-n-user', definition: null })).toEqual({ source: 'user', direction: 'top', byDuration: false })
        expect(baseOf({ id: 'mjrp-balanced-cascade', definition: null })).toEqual({ source: 'combined', direction: 'top', byDuration: true })
        // a recipe the owner made carries its blocks
        expect(baseOf({ id: 'recipe-7', definition: { source: 'bea', direction: 'bottom' } })).toEqual({ source: 'bea', direction: 'bottom', byDuration: false })
    })
})
