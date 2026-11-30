/**
 * F106 (REQ-01, REQ-02, REQ-03): the Painel by the rule «base e ajuste» - one test per state of the approved prototype
 * (design/proposals/f106-ingredients-and-seasonings/panel-ingredients-and-seasonings-v2-his-questions.html; the states `^f106-panel-*` and
 * `^f106-builder-*` of docs/specs/info-arch.md): the rule in bold in the head of «Receitas da Mistura», the two groups inside the tab
 * «Ingredientes» of «Configurar», and the blocks of the builder under the two groups. In Portuguese: every label is one of the owner's
 * questions, compared letter by letter, and no label of before is left beside them.
 */
import { describe, it, expect, afterEach } from 'vitest'
import { PanelShell, type PanelProps } from '../../../public/js/screens/admin/PanelShell'
import { PREVIEW_KEY, setLocale } from '../../../public/js/i18n/t.js'
import { renderScreen, type RenderedScreen } from '../../support/renderScreen'
import { panelProps, type, type PropsOptions } from './support'

let open: RenderedScreen | null = null
afterEach(async () => { await open?.leave(); open = null; window.localStorage.removeItem(PREVIEW_KEY); await setLocale('en') })

async function show(options: PropsOptions = {}) {
    window.localStorage.setItem(PREVIEW_KEY, 'pt')
    expect(await setLocale('pt')).toBe(true)
    const props = panelProps({ section: 'recipes', ...options })
    open = await renderScreen<PanelProps>(PanelShell, props, { screen: 'admin' })
    const app = open.app
    const act = open.act
    const all = (selector: string, within: ParentNode = app) => [...within.querySelectorAll<HTMLElement>(selector)]
    const click = (selector: string) => act(() => { (app.querySelector(selector) as HTMLElement).click() })
    const write = (selector: string, text: string) => act(() => type(app.querySelector(selector) as HTMLInputElement, text))
    const text = (selector: string) => app.querySelector(selector)?.textContent ?? ''
    const configure = (id: string) => click(`[data-rid="${id}"] [data-act="configure"]`)
    /** The rows of a group, in order: an ingredient by its id, a question the recipe decides by its kind. */
    const rows = (kind: 'ing' | 'sea') => all(`[data-subgroup="${kind}"] .rcp-igr`).map((row) => row.getAttribute('data-ingredient') ?? `fixed:${row.getAttribute('data-fixed')}`)
    /** The name of a row: what stands before its small lines. */
    const nameOf = (row: Element) => [...row.querySelector('.rcp-ck > span, .rcp-fx > span')!.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE).map((node) => node.textContent).join('')
    const names = (kind: 'ing' | 'sea') => all(`[data-subgroup="${kind}"] .rcp-igr`).map(nameOf)
    const optionsOf = (ingredient: string) => all(`[data-ingredient="${ingredient}"] select option`).map((option) => option.textContent)
    const startOf = (ingredient: string) => { const select = app.querySelector<HTMLSelectElement>(`[data-ingredient="${ingredient}"] select`)!; return select.selectedOptions[0]?.textContent }
    return { props, app, act, all, click, write, text, configure, rows, names, optionsOf, startOf }
}

/** His six questions, and the one of the playlist setup. */
const Q = {
    source: 'Qual fonte de ranqueamento utilizar?', priority: 'Qual prioridade utilizar, Top or Bottom?', skip: 'Quantas faixas pular?', take: 'Quantas faixas selecionar?',
    length: 'Qual duração das faixas selecionar? Qualquer, curtas ou longas', grouping: 'Qual o agrupamento utilizar', setup: 'Qual a configuração de playlists? Uma ou mais.',
}
const PRIORITY_HINT = '(melhores ou piores, mais populares ou menos populares, mais bem avaliadas ou pior avaliadas.)'
/** The labels of before F106: none may stand beside his questions, in a text or in a name a screen reader hears. */
const OF_BEFORE = ['Fonte do ranking', 'De onde começar', 'Do topo (as mais)', 'Do fim (as menos)', 'Pular, em cada álbum', 'Pegar, em cada álbum', 'Tirar as faixas', 'Tirar faixas', 'Duração máxima', 'Agrupamento das faixas',
    'Estrutura da playlist', 'Quantas por álbum', 'Duração alvo', 'pular 0', 'sem máxima', 'sem mínima']
const noneOfBefore = (element: Element) => { for (const words of OF_BEFORE) expect(element.outerHTML, words).not.toContain(words) }

describe('REQ-01: the rule «base e ajuste» in the head of «Receitas da Mistura»', () => {
    it('^f106-panel-rule: in bold, over the list - what the ingredients are and what the seasonings are - and not in the builder', async () => {
        const { app, all, click } = await show()
        const rule = app.querySelector('[data-rule]')!
        expect(rule.getAttribute('role')).toBe('note')
        expect(rule.getAttribute('aria-label')).toBe('A regra base e ajuste')
        expect(rule.querySelector('.rcp-rule-k')?.textContent).toBe('Base e ajuste')
        // the two sentences are bold whole, and each starts with the name of its group
        expect(all('strong', rule).map((sentence) => sentence.textContent)).toEqual([
            'Ingredientes são a base que toda receita precisa: qual fonte de ranqueamento, qual prioridade (do topo ou do fim), quantas faixas pular e quantas selecionar.',
            'Temperos são os ajustes opcionais, que começam em «qualquer»: a duração das faixas, o agrupamento, a estrutura da playlist e a duração total.',
        ])
        expect(all('strong > em', rule).map((name) => name.textContent)).toEqual(['Ingredientes', 'Temperos'])
        // it is of the head: it comes before the line of what the Blend screen shows and before the list
        const after = (other: Element) => Boolean(rule.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING)
        expect(after(app.querySelector('[data-recipes-source]')!)).toBe(true)
        expect(after(app.querySelector('.rcp-list')!)).toBe(true)
        expect(app.querySelector('h1')?.textContent).toContain('Receitas da Mistura')
        await click('[data-act="new-recipe"]')
        expect(app.querySelector('[data-rule]')).toBeNull()
    })
})

describe('REQ-02, REQ-03: «Configurar», the two groups inside the tab «Ingredientes»', () => {
    it('^f106-panel-config-top: a recipe from the top - four questions in each group in the order of the rule, his words as the names, «Top (mais populares)» and «Qualquer» as what the recipe decides', async () => {
        const { app, all, configure, rows, names, optionsOf, startOf, text } = await show()
        await configure('top-n-popular')
        // the tab keeps its name
        expect(all('[data-config] [role="tab"]').map((tab) => tab.textContent)).toEqual(['Ingredientes', 'Texto e aparência'])
        expect(text('.rcp-tabsay')).toBe('A base e os ajustes: o que a pessoa vê na tela de Mistura, e onde cada um começa.')
        expect(all('[data-subgroup] h2').map((title) => title.textContent)).toEqual(['Ingredientes', 'Temperos'])
        expect(all('[data-subgroup] .rcp-sgh p').map((line) => line.textContent)).toEqual(['A base: as quatro perguntas que toda receita responde.', 'Os ajustes opcionais: quatro, e nenhum é obrigatório.'])
        expect(all('[data-subgroup]').map((group) => document.getElementById(group.getAttribute('aria-labelledby')!)?.textContent)).toEqual(['Ingredientes', 'Temperos'])
        expect(rows('ing')).toEqual(['rankingType', 'fixed:priority', 'skip', 'trackCount'])
        expect(rows('sea')).toEqual(['fixed:length', 'groupingStrategy', 'outputMode', 'duration'])
        expect(names('ing')).toEqual([Q.source, Q.priority, Q.skip, Q.take])
        expect(names('sea')).toEqual([Q.length, Q.grouping, Q.setup, 'Duração total de cada playlist'])
        // the two the person never adjusts: no box, no select, the value in words and where it changes
        expect(all('[data-fixed] input, [data-fixed] select')).toHaveLength(0)
        expect(all('[data-fixed="priority"] small').map((line) => line.textContent)).toEqual([PRIORITY_HINT, 'a receita decide · é do código'])
        expect(text('[data-fixed="priority"] .rcp-fxv')).toBe('Top (mais populares)')
        expect(all('[data-fixed="length"] small').map((line) => line.textContent)).toEqual(['a receita decide · é do código'])
        expect(text('[data-fixed="length"] .rcp-fxv')).toBe('Qualquer')
        // the words of this recipe under the two questions, and the options as the Blend screen offers them
        expect(text('[data-ingredient="trackCount"] [data-mine]')).toBe('nesta receita: quantas das mais populares por álbum')
        expect(text('[data-ingredient="skip"] [data-mine]')).toBe('nesta receita: quantas das mais populares pular; na tela de Mistura é um deslizador')
        expect(optionsOf('trackCount')).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => `Top ${n}`))
        expect(startOf('trackCount')).toBe('Top 3')
        // the source starts at the recipe's own, as the Blend screen starts it
        expect(startOf('rankingType')).toBe('Popularidade no Spotify')
        expect(optionsOf('skip')).toEqual(['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10'])
        // how many the person sees: in each group of three, and in all
        expect(all('[data-subgroup] [data-seen]').map((mark) => mark.textContent)).toEqual(['1 de 3 à vista', '2 de 3 à vista'])
        expect(text('.rcp-tabh [data-mark="shown"]')).toBe('3 de 6 à vista')
        // the name a screen reader hears of each select is the question too
        expect(all('[data-subgroup="ing"] label.ak-vh').map((label) => label.textContent)).toEqual([`Começa em: ${Q.source}`, `Começa em: ${Q.skip}`, `Começa em: ${Q.take}`])
        noneOfBefore(app.querySelector('[data-config]')!)
    })

    it('^f106-panel-config-bottom (REQ-03): a recipe from the bottom - «Bottom (menos populares)», the words «menos ouvidas», the start in numbers and never «Top», and the blocks in his verbs', async () => {
        const { app, all, click, configure, optionsOf, startOf, text } = await show()
        await configure('least-played')
        await click('[data-ingredient="trackCount"] input[type="checkbox"]')
        await click('[data-ingredient="skip"] input[type="checkbox"]')
        expect(text('[data-fixed="priority"] .rcp-fxv')).toBe('Bottom (menos populares)')
        expect(all('[data-fixed="priority"] small').map((line) => line.textContent)).toEqual([PRIORITY_HINT, 'a receita decide · muda em «Mudar os blocos»'])
        expect(text('[data-ingredient="trackCount"] [data-mine]')).toBe('nesta receita: quantas das menos ouvidas por álbum')
        expect(text('[data-ingredient="skip"] [data-mine]')).toBe('nesta receita: quantas das menos ouvidas pular; na tela de Mistura é um deslizador')
        expect(optionsOf('trackCount')).toEqual(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'])
        expect(startOf('trackCount')).toBe('3')
        expect(text('[data-ingredient="trackCount"] [data-over-block]')).toBe('ligado, o que a pessoa escolher vale por cima do bloco 4')
        expect(text('[data-ingredient="rankingType"] [data-over-block]')).toBe('ligado, o que a pessoa escolher vale por cima do bloco 1')
        expect(all('[data-subgroup] [data-seen]').map((mark) => mark.textContent)).toEqual(['2 de 3 à vista', '2 de 3 à vista'])
        // «Os blocos»: the summary in the two groups, in his verbs
        expect(all('[data-summary="ing"] > *').map((word) => word.textContent)).toEqual(['Ingredientes', 'Popularidade no Spotify', 'Bottom (menos populares)', 'Pula nenhuma', 'Seleciona 3'])
        expect(all('[data-summary="sea"] > *').map((word) => word.textContent)).toEqual(['Temperos', 'Duração das faixas: Qualquer', 'Por álbum'])
        expect(app.querySelector('[data-config]')!.textContent).not.toMatch(/Top \d/)
        noneOfBefore(app.querySelector('[data-config]')!)
    })

    it('^f106-panel-config-bottom, the block takes 5 (REQ-03): the start of «Quantas faixas selecionar?» follows the block', async () => {
        const { click, configure, startOf, text, all } = await show()
        await configure('least-played')
        await click('[data-act="edit-blocks"]')
        await click('[data-stepper="take"] button:last-child')
        await click('[data-stepper="take"] button:last-child')
        await click('[data-stepper="skip"] button:last-child')
        await click('[data-act="keep-builder"]')
        expect(startOf('trackCount')).toBe('5')
        expect(startOf('skip')).toBe('1')
        expect(all('[data-summary="ing"] .ak-badge').map((word) => word.textContent)).toEqual(['Popularidade no Spotify', 'Bottom (menos populares)', 'Pula 1', 'Seleciona 5'])
        // what the owner picks himself stands over it
        await click('[data-ingredient="trackCount"] input[type="checkbox"]')
        expect(text('[data-ingredient="trackCount"] select option:checked')).toBe('5')
    })

    it('^f106-panel-config-ze: the recipe that keeps a lock - the locked one inside the group «Ingredientes», not counted as on view', async () => {
        const { app, all, configure, text } = await show()
        await configure('mjrp-balanced-cascade')
        const locked = all('[data-subgroup="ing"] .rcp-igr.locked')
        expect(locked.map((row) => row.getAttribute('data-ingredient'))).toEqual(['skip'])
        expect((locked[0].querySelector('input') as HTMLInputElement).disabled).toBe(true)
        expect(text('[data-ingredient="skip"] small.lock')).toBe('travado nesta receita: ela não pula faixas')
        expect(text('[data-lock-note]')).toBe('Só esta receita mantém travas: o ingrediente travado, ela decide sozinha. Nas outras, tudo se liga.')
        expect(text('[data-fixed="priority"] .rcp-fxv')).toBe('Top (melhores)')
        expect(all('[data-subgroup] [data-seen]').map((mark) => mark.textContent)).toEqual(['1 de 3 à vista', '1 de 3 à vista'])
        expect(app.querySelector('[data-act="edit-blocks"]')).toBeNull()
        noneOfBefore(app.querySelector('[data-config]')!)
    })

    it('the titles do not skip a level: the two groups are second-level titles under the title of the section, «Os blocos» a third (the audit\'s P2)', async () => {
        const { app, configure } = await show()
        await configure('deep-cuts')
        expect(app.querySelector('[data-subgroup="ing"] .rcp-sgh')!.firstElementChild!.tagName).toBe('H2')
        expect(app.querySelector('.rcp-blocks .rcp-sub')!.tagName).toBe('H3')
    })
})

describe('REQ-02, REQ-03: the builder, the blocks under the two groups', () => {
    it('^f106-builder-bottom: blocks 1 to 4 under «Ingredientes» and 5 and 6 under «Temperos», his questions as the titles, and the priority in his words for the source', async () => {
        const { app, all, click, configure } = await show()
        await configure('least-played')
        await click('[data-act="edit-blocks"]')
        const builder = app.querySelector('.rcp-builder')!
        const order = all('.rcp-bcols > .rcp-col > *', builder).map((piece) => (piece.getAttribute('data-subhead') ? `head:${piece.getAttribute('data-subhead')}` : piece.getAttribute('data-block') ? `block:${piece.getAttribute('data-block')}` : piece.className))
        expect(order).toEqual(['head:ing', 'block:1', 'block:2', 'block:3', 'block:4', 'head:sea', 'block:5', 'block:6', 'rcp-later-s', 'rcp-fixed'])
        expect(all('[data-subhead] h2', builder).map((title) => title.textContent)).toEqual(['Ingredientes', 'Temperos'])
        expect(all('[data-subhead] p', builder).map((line) => line.textContent)).toEqual(['A base: as quatro perguntas que toda receita responde.', 'Os ajustes opcionais: quatro, e nenhum é obrigatório.'])
        expect(all('[data-block] .rcp-blk-h b', builder).map((title) => title.textContent)).toEqual([Q.source, Q.priority, Q.skip, Q.take, Q.length, Q.grouping])
        const hints = () => all('[data-block] .rcp-blk-h p', builder).map((line) => line.textContent)
        expect(hints().slice(1, 5)).toEqual([
            PRIORITY_HINT,
            'nesta receita: quantas das menos ouvidas deixar passar, em cada álbum, antes de selecionar',
            'nesta receita: quantas das menos ouvidas entram, em cada álbum, depois das puladas',
            'começa em «Qualquer»; curtas vão até um tempo, longas começam num tempo',
        ])
        const priority = () => all('[data-block="2"] .rcp-seg button', builder).map((button) => `${button.textContent}${button.getAttribute('aria-pressed') === 'true' ? ' ✓' : ''}`)
        expect(priority()).toEqual(['Top (mais populares)', 'Bottom (menos populares) ✓'])
        expect(builder.querySelector('[data-block="2"] .rcp-seg')!.getAttribute('aria-label')).toBe(Q.priority)
        // the names a screen reader hears of the − and the + are the questions
        expect(all('[data-stepper] button', builder).map((button) => button.getAttribute('aria-label'))).toEqual([`${Q.skip}: menos`, `${Q.skip}: mais`, `${Q.take}: menos`, `${Q.take}: mais`])
        // another source: the pair of the priority and the words of blocks 3 and 4 follow it
        await click('[data-block="1"] .rcp-chip:nth-child(2)')
        expect(priority()).toEqual(['Top (mais bem avaliadas)', 'Bottom (pior avaliadas) ✓'])
        expect(hints()[2]).toBe('nesta receita: quantas das pior avaliadas deixar passar, em cada álbum, antes de selecionar')
        await click('[data-block="2"] [data-direction="top"]')
        expect(priority()).toEqual(['Top (mais bem avaliadas) ✓', 'Bottom (pior avaliadas)'])
        expect(hints()[3]).toBe('nesta receita: quantas das mais bem avaliadas entram, em cada álbum, depois das puladas')
        // the two seasonings that are not blocks: where they are adjusted
        expect(builder.querySelector('[data-not-blocks]')!.textContent).toBe('Os outros dois temperos, a estrutura da playlist e a duração total, não são blocos: a pessoa ajusta no passo «Temperos» da tela de Mistura, e onde começam se escolhe em «Configurar».')
        noneOfBefore(builder)
    })

    it('^f106-builder-length: block 5 says what is in use now in his three words - «Qualquer», «Curtas», «Longas» - over its two sliders, and the preview counts what is left out', async () => {
        const { app, all, click, write, text } = await show()
        await click('[data-act="new-recipe"]')
        const builder = app.querySelector('.rcp-builder')!
        const sliders = () => all('[data-block="5"] .rcp-rng', builder).map((row) => `${row.querySelector('label')!.textContent} · ${row.querySelector('output')!.textContent}`)
        expect(text('[data-length-now]')).toBe('Agora: Qualquer')
        expect(app.querySelector('[data-length-now]')!.getAttribute('aria-live')).toBe('polite')
        expect(sliders()).toEqual(['Curtas · desligado', 'Longas · desligado'])
        expect(all('[data-block="5"] .rcp-sec input', builder).map((field) => field.getAttribute('aria-label'))).toEqual(['Curtas, em segundos', 'Longas, em segundos'])
        await write('#rcp-long-seconds', '240')
        expect(text('[data-length-now]')).toBe('Agora: Curtas (até 4:00)')
        expect(sliders()).toEqual(['Curtas · até 4:00', 'Longas · desligado'])
        await write('#rcp-long-seconds', '0')
        await write('#rcp-short-seconds', '360')
        expect(text('[data-length-now]')).toBe('Agora: Longas (a partir de 6:00)')
        expect(sliders()).toEqual(['Curtas · desligado', 'Longas · a partir de 6:00'])
        await write('#rcp-short-seconds', '90')
        await write('#rcp-long-seconds', '480')
        expect(text('[data-length-now]')).toBe('Agora: De 1:30 a 8:00')
        expect(app.querySelector('[data-count="short"]')).not.toBeNull()
        expect(app.querySelector('[data-count="long"]')).not.toBeNull()
        // the one rule left, in the same two words
        await write('#rcp-long-seconds', '60')
        expect(text('[data-crossed]')).toBe('Com as duas ligadas, o tempo das curtas (1:00) precisa passar do das longas (1:30): aumente o das curtas, ou diminua o das longas.')
        expect(text('[data-preview-waits]')).toBe('A prévia volta quando o tempo das curtas passar do das longas.')
        noneOfBefore(builder)
    })
})
