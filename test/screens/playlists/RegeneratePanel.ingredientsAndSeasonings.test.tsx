/**
 * F106 (REQ-04; MJRP, 2026-11-30: «Sim, levar»): the panel to generate again, on the playlists screen, asks the questions of the Blend screen -
 * the owner's own words, in the two groups of the rule «base e ajuste» («Ingredientes», the base; «Temperos», the adjustments), with the words
 * of the recipe (no «Top» on a recipe that reads from the bottom). In Portuguese, because the questions are compared letter by letter.
 *
 * Only the labels and the grouping changed: what a press of «Gerar as playlists de novo» hands to the controller is what it was
 * (RegeneratePanel.recipe.test.tsx, and every configuration of RegeneratePanel.sameAsBefore.test.tsx, still against the hand-made panel's file).
 * The catalog is handed to the panel (no document is read from anywhere).
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { RegeneratePanel } from '../../../public/js/screens/playlists/RegeneratePanel'
import { forgetWhatWasChanged } from '../../../public/js/screens/playlists/regenerateMemory'
import { catalogOf } from '../../../public/js/algorithms/recipeCatalog.js'
import { getAllAlgorithms, getAlgorithm } from '../../../public/js/algorithms/index.js'
import { PREVIEW_KEY, setLocale } from '../../../public/js/i18n/t.js'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const entryOf = (over = {}) => ({ visible: true, look: { color: 'gray', icon: 'music' }, texts: {}, shown: ['groupingStrategy', 'outputMode'], start: {}, ...over })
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
    const catalog = catalogOf({ _schemaVersion: 1, rev: 1, order, recommended: 'mjrp-balanced-cascade', recipes: { ...born, ...over } })
    expect(catalog.source).toBe('published')
    return { get: () => catalog, subscribe: () => () => {} }
}

/** The labels of before F106 that must not be beside the owner's questions any more. */
const OF_BEFORE = ['Escolha o seu Top nº', 'Escolha quantas das melhores faixas', 'Quantas das mais populares pular', 'Quantas pular', 'Agrupamento das faixas', 'Estrutura da playlist', 'Duração alvo', 'Fonte do ranking', 'Quanto tempo cada volume deve ter?', 'Uma ou várias Playlists']

describe('the panel to generate again by the rule «base e ajuste» (F106, REQ-04)', () => {
    let root: Root
    let regenerate: ReturnType<typeof vi.fn>

    const $ = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)
    const all = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)]
    const text = (selector: string) => $(selector)?.textContent ?? ''
    const click = (selector: string) => act(async () => { $(selector)!.click() })
    /** What a chip says to the eye: its words without the name a screen reader hears before them. */
    const chips = (kind: string) => all(`[data-ready="${kind}"] [data-chip]`).map((chip) => [...chip.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE).map((node) => node.textContent).join(''))
    const controls = (group: string) => all(`[data-group="${group}"] [data-ingredient]`).map((control) => control.getAttribute('data-ingredient'))
    const asks = (group: string) => all(`[data-group="${group}"] .blend-ask`).map((ask) => ask.textContent)
    const options = () => all('.blend-track-count-btn').map((button) => button.textContent)
    const getConfig = async () => {
        await click('[data-action="regenerate-playlists"]')
        return regenerate.mock.calls.at(-1)![0]
    }
    const open = async (generatedWith: object, over: Record<string, object> = {}) => {
        await act(async () => { root.render(<RegeneratePanel seriesId="sA" batchName="Road trip" ids={['a', 'b']} count={2} generatedWith={generatedWith} asked={0} onRegenerate={regenerate} catalog={catalogWith(over)} />) })
        await click('[data-action="toggle-regenerate-panel"]')
    }

    beforeEach(async () => {
        document.body.innerHTML = ''
        root = createRoot(document.body.appendChild(document.createElement('div')))
        regenerate = vi.fn()
        forgetWhatWasChanged()
        window.localStorage.setItem(PREVIEW_KEY, 'pt')
        expect(await setLocale('pt')).toBe(true)
    })
    afterEach(async () => {
        await act(async () => { root.unmount() })
        window.localStorage.removeItem(PREVIEW_KEY)
        await setLocale('en')
    })

    it('the two groups, each with its name, in the order of the rule: «Ingredientes», then «Temperos», under the recipes and above the button', async () => {
        await open({ algorithmId: 'top-n-popular', rankingId: 'spotify', trackCount: 4, outputMode: 'multiple', groupingStrategy: 'flat_ranked', targetDuration: 50 * 60 })
        const groups = all('#regenerate-ingredients-container > [data-group]')
        expect(groups.map((group) => group.getAttribute('data-group'))).toEqual(['ingredients', 'seasonings'])
        expect(groups.map((group) => group.querySelector('h4')!.textContent)).toEqual(['Ingredientes', 'Temperos'])
        // each group is named by its title
        for (const group of groups) expect(group.getAttribute('aria-labelledby')).toBe(group.querySelector('h4')!.id)
        const order = all('#regenerate-recipe-container, #regenerate-ingredients-container, [data-action="regenerate-playlists"]').map((piece) => piece.id || piece.getAttribute('data-action'))
        expect(order).toEqual(['regenerate-recipe-container', 'regenerate-ingredients-container', 'regenerate-playlists'])
    })

    it('a recipe from the top: the owner\'s questions letter by letter, the chips of what the recipe decides, «Top 1» to «Top 10», and no label of before', async () => {
        await open({ algorithmId: 'top-n-popular', rankingId: 'spotify', trackCount: 4, outputMode: 'multiple', groupingStrategy: 'flat_ranked', targetDuration: 50 * 60 })
        expect(text('[data-ready="ingredients"] b')).toBe('Ingredientes já prontos:')
        expect(chips('ingredients')).toEqual(['Popularidade no Spotify', 'Top · mais populares', 'Pula nenhuma'])
        expect(controls('ingredients')).toEqual(['trackCount'])
        expect(asks('ingredients')).toEqual(['Quantas faixas selecionar? por álbum'])
        expect(options()).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => `Top ${n}`))
        // the panel opens on what the playlists were generated with
        expect(all('.blend-track-count-btn[aria-pressed="true"]').map((button) => button.textContent)).toEqual(['Top 4'])
        expect(text('[data-ready="seasonings"] b')).toBe('Temperos já prontos:')
        expect(chips('seasonings')).toEqual(['Faixas de qualquer duração'])
        expect(controls('seasonings')).toEqual(['groupingStrategy', 'outputMode', 'duration'])
        // F115: «Por posição» shows its «Faixas por bloco»
        expect(asks('seasonings')).toEqual(['Qual o agrupamento utilizar', 'Faixas por bloco de cada álbum', 'Qual a configuração de playlists? Uma ou mais.', 'Duração total de cada playlist (minutos)'])
        expect(text('[data-block-says]')).toBe('1, depois 2, depois 3, depois 4 de cada álbum')
        for (const words of OF_BEFORE) expect(text('#regeneratePanelMount'), words).not.toContain(words)
    })

    it('the recommended recipe: «Qual fonte de ranqueamento utilizar?» is an ingredient, the duration a seasoning', async () => {
        await open({ algorithmId: 'mjrp-balanced-cascade', rankingId: 'balanced', targetDuration: 75 * 60 })
        expect(chips('ingredients')).toEqual(['Top · melhores', 'Seleciona pela duração da playlist'])
        expect(controls('ingredients')).toEqual(['rankingType'])
        expect(asks('ingredients')).toEqual(['Qual fonte de ranqueamento utilizar?'])
        expect(controls('seasonings')).toEqual(['duration'])
        expect($('label.blend-ask[for="blend-duration-slider"]')!.textContent).toBe('Duração total de cada playlist (minutos)')
        expect($<HTMLInputElement>('#blend-duration-slider')!.value).toBe('75')
    })

    it('a recipe from the bottom: «Bottom · menos ouvidas», the buttons 1 to 10 and never «Top», the skip in the words of the recipe', async () => {
        await open({ algorithmId: 'least-played', trackCount: 3, outputMode: 'single', groupingStrategy: 'by_album' }, { 'least-played': entryOf({ shown: ['trackCount', 'skip', 'groupingStrategy', 'outputMode'], definition: blocksOf('least-played') }) })
        expect(chips('ingredients')).toEqual(['Popularidade no Spotify', 'Bottom · menos ouvidas'])
        expect(controls('ingredients')).toEqual(['skip', 'trackCount'])
        expect(asks('ingredients')).toEqual(['Quantas faixas pular? por álbum', 'Quantas faixas selecionar? por álbum'])
        expect(options()).toEqual(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'])
        expect($('[data-group="ingredients"]')!.textContent).not.toMatch(/Top \d/)
        expect($('[data-ingredient="trackCount"] [role="group"]')!.getAttribute('aria-label')).toBe('Quantas faixas selecionar? Quantas das menos ouvidas por álbum')
        expect(text('#blend-skip-says')).toBe('Não pula nenhuma: pega as 3 menos ouvidas de cada álbum no Spotify.')
        expect(text('[data-skip-first]')).toBe('1 = a menos ouvida')
    })

    it('a recipe that decides everything by itself says so in the chips, and the group «Temperos» keeps the two it lets be adjusted', async () => {
        await open({ algorithmId: 'least-played', outputMode: 'single', groupingStrategy: 'by_album' })
        expect(chips('ingredients')).toEqual(['Popularidade no Spotify', 'Bottom · menos ouvidas', 'Pula nenhuma', 'Seleciona 3 por álbum'])
        expect(controls('ingredients')).toEqual([])
        expect(controls('seasonings')).toEqual(['groupingStrategy', 'outputMode'])
    })

    it('the same behaviour: a choice in each group goes to the controller as before, and one group keeps its choice when the other is pressed', async () => {
        // F115: playlists made with «By Artist then By Rank» (it left the menu) open on «By Ranking»
        await open({ algorithmId: 'top-n-user', rankingId: 'user', trackCount: 5, outputMode: 'multiple', groupingStrategy: 'artist_rank', targetDuration: 45 * 60 })
        expect(await getConfig()).toEqual({ algorithmId: 'top-n-user', rankingId: 'balanced', trackCount: 5, outputMode: 'multiple', groupingStrategy: 'flat_ranked', targetDuration: 45 * 60 })
        await click('[data-group="ingredients"] .blend-track-count-btn[data-count="8"]')
        await click('[data-group="seasonings"] .blend-output-btn[data-output="single"]')
        await click('[data-group="seasonings"] .blend-grouping-btn[data-grouping="by_album"]')
        expect(all('.blend-track-count-btn[aria-pressed="true"]').map((button) => button.textContent)).toEqual(['Top 8'])
        expect(await getConfig()).toMatchObject({ algorithmId: 'top-n-user', trackCount: 8, outputMode: 'single', groupingStrategy: 'by_album' })
    })
})
