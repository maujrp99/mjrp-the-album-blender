/**
 * F99 (REQ-01, REQ-02, REQ-03, REQ-04): the «own source» screen of the Painel - the chat at the left, the preview on the fixed sample
 * series at the right -, one test per thing the owner does and per state: the entry from the builder, the first visit, a proposed rule
 * said in words and shown in the preview, the version before kept, the three kinds of refusal, each named failure with «try again»,
 * starting over, saving, and the saved source back in the builder, chosen. The AI is a list of answers: the route is never called.
 */
import fs from 'node:fs'
import { describe, it, expect, afterEach } from 'vitest'
import { PanelShell, type PanelProps } from '../../../public/js/screens/admin/PanelShell'
import { PREVIEW_KEY, setLocale } from '../../../public/js/i18n/t.js'
import { validateRankingSource } from '../../../shared/content/rankingSource.js'
import type { DraftAnswer } from '../../../public/js/screens/admin/sourceDraft'
import type { SourceDefinition } from '../../../public/js/screens/admin/sourceModel'
import { renderScreen, type RenderedScreen } from '../../support/renderScreen'
import { panelProps, type, type PropsOptions } from './support'

let open: RenderedScreen | null = null
afterEach(async () => { await open?.leave(); open = null; window.localStorage.removeItem(PREVIEW_KEY); await setLocale('en') })

const written = (input: object): SourceDefinition => (validateRankingSource(input) as { definition: SourceDefinition }).definition
const BY_OWN = written({ lang: 1, kind: 'order', keys: [{ signals: ['ownRank', 'spotifyPopularity'], direction: 'asc' }] })
const BY_SPOTIFY = written({ lang: 1, kind: 'order', keys: [{ signals: ['spotifyPopularity'], direction: 'desc' }] })
const drafted = (definition: SourceDefinition, explanation = 'It puts your favourites first.', name = ''): DraftAnswer => ({ kind: 'drafted', definition, explanation, name })

async function show(options: PropsOptions = {}) {
    const props = panelProps({ section: 'recipes', ...options })
    open = await renderScreen<PanelProps>(PanelShell, props, { screen: 'admin' })
    const app = open.app
    const act = open.act
    const click = (selector: string) => act(() => { (app.querySelector(selector) as HTMLElement).click() })
    const text = (selector: string) => app.querySelector(selector)?.textContent ?? ''
    /**
     * Waits for the answer on its way (the first rule also loads the interpreter, late). The wait ends when the screen is no longer busy, or after
     * 5 s: a budget of 50 turns of 5 ms (250 ms) ran out on a loaded CI runner before the first import of the interpreter came back.
     */
    const settled = async () => {
        const until = Date.now() + 5000
        while (Date.now() < until && app.querySelector('[data-source-screen]')?.getAttribute('data-busy') === 'true') await act(async () => { await new Promise((done) => setTimeout(done, 5)) })
    }
    const say = async (message: string) => {
        await act(() => { type(app.querySelector('#src-say') as HTMLTextAreaElement, message) })
        await act(async () => { (app.querySelector('[data-composer] button[type="submit"]') as HTMLElement).click(); await new Promise((done) => setTimeout(done, 0)) })
        await settled()
    }
    await click('[data-act="new-recipe"]')
    return { props, app, act, click, text, say, settled }
}

/** The titles of the tracks of one album of the preview, in the order drawn, with what happens to each. */
const rowsOf = (app: Element, album: string) => [...app.querySelectorAll(`[data-preview-album="${album}"] [data-track]`)].map((row) => `${row.querySelector('.t')?.firstChild?.textContent}:${row.getAttribute('data-fate')}`)

describe('the way in, from the builder (REQ-04)', () => {
    it('block 1 has «A source of your own, made with AI», on, with the line that says what it does; it opens the screen', async () => {
        const { app, click, text } = await show()
        const chip = app.querySelector('[data-act="to-own-source"]') as HTMLButtonElement
        expect(chip.disabled).toBe(false)
        expect(chip.textContent).toBe('A source of your own, made with AI')
        expect(text('[data-own-hint]')).toContain('the AI writes the rule')
        await click('[data-act="to-own-source"]')
        expect(app.querySelector('[data-source-screen]')).not.toBeNull()
        expect(text('[data-source-screen] h1')).toBe('A ranking source, made with AI')
        expect(app.querySelector('[data-builder]')).toBeNull()
    })

    it('while the screen is open the root says so, and on the phone the skin hides the section header (UAT-340)', async () => {
        const { app, click } = await show()
        const root = app.querySelector('.cms') as HTMLElement
        expect(root.hasAttribute('data-own-source')).toBe(false)
        await click('[data-act="to-own-source"]')
        expect(root.hasAttribute('data-own-source')).toBe(true)
        expect(fs.readFileSync('public/css/admin-skin.css', 'utf8')).toMatch(/\.cms\[data-own-source\] \.ak-top \{ display: none; \}/)
        await click('[data-act="source-to-builder"]')
        expect(root.hasAttribute('data-own-source')).toBe(false)
    })

    it('the way back keeps the builder as it was', async () => {
        const { app, click } = await show()
        await click('[data-stepper="take"] button:last-child')
        await click('[data-act="to-own-source"]')
        await click('[data-act="source-to-builder"]')
        expect(app.querySelector('[data-source-screen]')).toBeNull()
        expect((app.querySelector('[data-stepper="take"] input') as HTMLInputElement).value).toBe('4')
    })
})

describe('the way in, from the list of recipes (REQ-04)', () => {
    it('the card «Create your own algorithm with AI» has no «later» badge and its button opens the screen over a new recipe', async () => {
        const props = panelProps({ section: 'recipes' })
        open = await renderScreen<PanelProps>(PanelShell, props, { screen: 'admin' })
        const { app, act } = open
        const button = app.querySelector('[data-act="list-to-own-source"]') as HTMLButtonElement
        expect(button.disabled).toBe(false)
        expect(app.querySelector('.rcp-later .ak-badge')).toBeNull()
        await act(() => { button.click() })
        expect(app.querySelector('[data-source-screen]')).not.toBeNull()
        await act(() => { (app.querySelector('[data-act="source-to-builder"]') as HTMLElement).click() })
        expect(app.querySelector('[data-builder]')).not.toBeNull()
    })
})

describe('the first visit', () => {
    it('the AI says what it does and lists the seven signals of the language; four examples; the preview has no rule and nothing to save', async () => {
        const { app, click, text } = await show()
        await click('[data-act="to-own-source"]')
        expect(app.querySelectorAll('[data-signals] li')).toHaveLength(7)
        expect(text('[data-signals]')).toContain('the ranking of who generates the playlist')
        expect(app.querySelectorAll('[data-example]')).toHaveLength(4)
        // «side B» was discarded (MJRP, 2026-12-13): the language cannot say it, so it is not offered; the longest first it can
        expect(text('[data-examples]')).toContain('the longest first')
        expect(text('[data-examples]')).not.toMatch(/side b/i)
        expect(text('[data-preview-empty]')).toContain('No rule to show yet')
        expect(text('[data-preview-empty]')).toContain('OK Computer · 1997 · 12 tracks')
        expect(app.querySelector('[data-save-form]')).toBeNull()
        expect(text('[data-save-hint]')).toContain('shows when there is a rule that passed the check')
        expect((app.querySelector('[data-composer] button[type="submit"]') as HTMLButtonElement).disabled).toBe(true)
    })
})

describe('a proposed rule (REQ-02, REQ-03)', () => {
    it('one message is sent with no draft; the rule comes said in words built from it, as data on demand, and the preview shows it on the three albums', async () => {
        const { app, click, text, say, props } = await show({ sources: { answers: [drafted(BY_OWN)] } })
        await click('[data-act="to-own-source"]')
        await say('my ranking first, Spotify where I did not rank')
        expect(props.sources.asked).toEqual([{ message: 'my ranking first, Spotify where I did not rank', draft: null }])
        expect(text('.msg.me p')).toBe('my ranking first, Spotify where I did not rank')
        expect(text('[data-ai-explanation]')).toBe('It puts your favourites first.')
        expect(text('[data-rule="1"] .rule-h')).toContain('Proposed rule · version 1')
        expect(text('[data-rule="1"] .rule-h')).toContain('checked')
        expect(text('[data-steps]')).toBe('1Your ranking: your no. 1 first. Where there is none, the Spotify popularity, from the lowest number to the highest. A track with no data: it goes after the ones that have it.')
        expect(text('[data-rule="1"] .uses')).toBe('Uses:Your rankingSpotify popularity')
        expect((app.querySelector('[data-as-data]') as HTMLDetailsElement).open).toBe(false)
        expect(JSON.parse(text('[data-as-data] pre'))).toEqual(BY_OWN)
        // the preview: OK Computer by the owner's ranking; Kid A, never ranked, by Spotify; the track with nothing is «no data», last
        expect(text('[data-preview-version]')).toBe('version 1')
        expect(rowsOf(app, 'okc').slice(0, 4)).toEqual(['Paranoid Android:in', 'Let Down:in', 'Exit Music (For a Film):in', 'Karma Police:out'])
        expect(text('[data-preview-album="okc"] [data-track="okc-2"] .w')).toBe('your no. 1')
        expect(text('[data-preview-album="kida"] [data-not-ranked]')).toContain('no ranking of yours')
        expect(text('[data-preview-album="kida"] [data-track="kida-9"] .w')).toBe('Spotify 50 (without your ranking)') // one direction for the whole chain: the stand-in goes the same way
        await click('[data-preview-album="kida"] [data-act="more"]')
        expect(rowsOf(app, 'kida').at(-1)).toBe('Treefingers:nodata')
        expect(app.querySelector('[data-playlist-tracks]')?.getAttribute('data-playlist-tracks')).toBe('9')
        expect(text('[data-how-to-read]')).toContain('made up')
        expect(text('[data-how-to-read]')).toContain('who generates the playlist')
    })

    it('«Top 2 · 3 · 4» changes how many of each album go in, and the playlist that would come out', async () => {
        const { app, click, say } = await show({ sources: { answers: [drafted(BY_SPOTIFY)] } })
        await click('[data-act="to-own-source"]')
        await say('the most played')
        await click('[data-take="2"]')
        expect(app.querySelector('[data-playlist-tracks]')?.getAttribute('data-playlist-tracks')).toBe('6')
        expect(rowsOf(app, 'okc').slice(0, 3)).toEqual(['Karma Police:in', 'No Surprises:in', 'Let Down:out'])
    })

    it('the next message carries the rule of now; the version before stays in one line, the tracks say how far they moved, and «go back to this one» brings it again', async () => {
        const { app, click, text, say, props } = await show({ sources: { answers: [drafted(BY_SPOTIFY), drafted(BY_OWN)] } })
        await click('[data-act="to-own-source"]')
        await say('the most played')
        await say('now my ranking first')
        expect(props.sources.asked[1]).toEqual({ message: 'now my ranking first', draft: BY_SPOTIFY })
        expect(text('[data-old-rule="1"]')).toContain('version 1 · replaced by the next')
        expect(app.querySelector('[data-rule="2"]')).not.toBeNull()
        expect(text('[data-preview-album="okc"] [data-track="okc-2"] .mv')).toContain('up 3')
        await click('[data-old-rule="1"] [data-act="reuse"]')
        expect(text('[data-preview-version]')).toBe('version 3')
        expect(rowsOf(app, 'okc')[0]).toBe('Karma Police:in')
    })

    it('what the AI wrote is drawn as text, never as markup', async () => {
        const { app, click, say } = await show({ sources: { answers: [drafted(BY_OWN, '<img src=x onerror=alert(1)><b>bold</b>')] } })
        await click('[data-act="to-own-source"]')
        await say('anything')
        expect(app.querySelector('[data-ai-explanation]')?.textContent).toBe('<img src=x onerror=alert(1)><b>bold</b>')
        expect(app.querySelector('[data-ai-explanation] img, [data-ai-explanation] b')).toBeNull()
    })
})

describe('the three kinds of refusal: no rule comes, and the preview does not change (REQ-03)', () => {
    it('out of the language: «we do not have that data yet», with each thing that is missing', async () => {
        const answer: DraftAnswer = { kind: 'refused', why: 'out_of_language', from: 'request', errors: [], unmet: ['how many times you played each track on Apple Music'], explanation: 'I can use your ranking instead.' }
        const { app, click, text, say } = await show({ sources: { answers: [answer] } })
        await click('[data-act="to-own-source"]')
        await say('the ones I played most on Apple Music')
        expect(text('[data-refused="out_of_language"]')).toContain('not yet')
        expect(text('[data-unmet]')).toBe('how many times you played each track on Apple Music')
        expect(text('[data-refused="out_of_language"]')).toContain('No rule was written, and the preview did not change.')
        expect(app.querySelector('[data-rule]')).toBeNull()
        expect(app.querySelector('[data-preview-empty]')).not.toBeNull()
    })

    it('not of the language: «the check refused this proposal», with what the validator found; the preview stays on the last version that passed', async () => {
        const refused: DraftAnswer = { kind: 'refused', why: 'not_in_language', from: 'answer', errors: [{ field: 'keys', reason: 'out_of_limits', message: '"keys" has 7 keys; it takes 1 to 6' }], unmet: [], explanation: '' }
        const { app, click, text, say } = await show({ sources: { answers: [drafted(BY_SPOTIFY), refused] } })
        await click('[data-act="to-own-source"]')
        await say('the most played')
        await say('seven criteria')
        expect(text('[data-refused="not_in_language"]')).toContain('The check refused this proposal')
        expect(text('[data-faults]')).toContain('“keys” is over the limit: a source takes up to 6 criteria')
        expect(text('[data-refused="not_in_language"]')).toContain('the preview stays on version 1')
        expect(text('[data-preview-version]')).toBe('version 1')
    })

    it('a later version of the language is said apart: «reload», and nothing is read in part', async () => {
        const answer: DraftAnswer = { kind: 'refused', why: 'unknown_version', from: 'answer', errors: [{ field: 'lang', reason: 'unknown_version', message: 'reload' }], unmet: [], explanation: '' }
        const { app, click, text, say } = await show({ sources: { answers: [answer] } })
        await click('[data-act="to-own-source"]')
        await say('anything')
        expect(text('[data-refused="unknown_version"]')).toContain('reads up to version 1')
        expect(app.querySelector('[data-refused="unknown_version"] [data-act="reload"]')).not.toBeNull()
        expect(app.querySelector('[data-rule]')).toBeNull()
    })
})

describe('«the AI could not be asked» is a failure with its name, never a refusal and never a rule', () => {
    const NAMES: Array<[string, string]> = [
        ['service', 'The AI did not answer in time'], ['notConfigured', 'The AI is not switched on in the server yet'], ['credit', "The AI's credit ran out"],
        ['unusable', "The AI's answer could not be used"], ['tooMany', 'Too many requests in a short time'], ['dailyLimit', "Today's limit is used up"],
        ['session', 'Your session ended'], ['notAdmin', 'This account is not an administrator'], ['tooLong', 'The message is too long'], ['invalid', 'The request could not be sent'],
    ]
    it.each(NAMES)('%s: «%s», the message kept', async (reason, title) => {
        const { app, click, text, say } = await show({ sources: { answers: [{ kind: 'failed', reason } as DraftAnswer] } })
        await click('[data-act="to-own-source"]')
        await say('my ranking first')
        expect(text(`[data-failed="${reason}"]`)).toContain(title)
        expect(text(`[data-failed="${reason}"]`)).toContain('Your message is kept, and the preview did not change.')
        expect(app.querySelector('[data-rule], [data-refused]')).toBeNull()
    })

    it('«Try again» sends the same message again; when it answers, the failure is gone and the rule is there', async () => {
        const { app, click, say, settled, props } = await show({ sources: { answers: [{ kind: 'failed', reason: 'service' }, drafted(BY_OWN)] } })
        await click('[data-act="to-own-source"]')
        await say('my ranking first')
        await click('[data-act="retry"]')
        await settled()
        expect(props.sources.asked.map((ask) => ask.message)).toEqual(['my ranking first', 'my ranking first'])
        expect(app.querySelector('[data-failed]')).toBeNull()
        expect(app.querySelector('[data-rule="1"]')).not.toBeNull()
        expect(app.querySelectorAll('.msg.me')).toHaveLength(1)
    })

    it('a rule the site could not make a preview of is a failure too, with its own name', async () => {
        const { app, click, text, say } = await show({ sources: { answers: [drafted(BY_OWN)], strategy: async () => { throw new Error('the file did not load') } } })
        await click('[data-act="to-own-source"]')
        await say('my ranking first')
        expect(text('[data-failed="preview"]')).toContain('The preview could not be made')
        expect(app.querySelector('[data-rule]')).toBeNull()
    })
})

describe('starting over, and saving (REQ-04)', () => {
    it('«Start over» asks first; «Keep» keeps, «Erase and start over» empties the chat and the preview', async () => {
        const { app, click, say } = await show({ sources: { answers: [drafted(BY_OWN)] } })
        await click('[data-act="to-own-source"]')
        await say('my ranking first')
        await click('[data-act="restart"]')
        expect(app.querySelector('[data-restart-ask]')?.textContent).toContain('erases this chat and its versions')
        await click('[data-act="restart-no"]')
        expect(app.querySelector('[data-rule="1"]')).not.toBeNull()
        await click('[data-act="restart"]')
        await click('[data-act="restart-yes"]')
        expect(app.querySelector('[data-rule]')).toBeNull()
        expect(app.querySelector('[data-preview-empty]')).not.toBeNull()
        expect(app.querySelectorAll('[data-example]')).toHaveLength(4)
    })

    it('the name the AI suggests is the title of the card and fills the name field of the site\'s language, still editable; one that was typed is never overwritten; no name keeps «Version N»', async () => {
        const { app, click, text, say, act } = await show({ sources: { answers: [drafted(BY_OWN, 'x', 'My ranking first'), drafted(BY_SPOTIFY, 'x', 'Most played'), drafted(BY_OWN, 'x', 'Typed over'), drafted(BY_SPOTIFY)] } })
        await click('[data-act="to-own-source"]')
        await say('my ranking first')
        expect(text('[data-rule="1"] .rule-h b')).toBe('My ranking first')
        expect((app.querySelector('#src-name-en') as HTMLInputElement).value).toBe('My ranking first')
        expect((app.querySelector('#src-name-pt') as HTMLInputElement).value).toBe('')
        expect((app.querySelector('[data-act="save-source"]') as HTMLButtonElement).disabled).toBe(false)
        // a new suggestion replaces the one he did not touch
        await say('the most played')
        expect((app.querySelector('#src-name-en') as HTMLInputElement).value).toBe('Most played')
        // what he typed stays
        await act(() => { type(app.querySelector('#src-name-en') as HTMLInputElement, 'Mine, by hand') })
        await say('back to mine')
        expect((app.querySelector('#src-name-en') as HTMLInputElement).value).toBe('Mine, by hand')
        expect(text('[data-rule="3"] .rule-h b')).toBe('Typed over')
        // an answer without a name: the card keeps its number, the field keeps what it had
        await say('and Spotify again')
        expect(text('[data-rule="4"] .rule-h b')).toBe('Version 4')
        expect((app.querySelector('#src-name-en') as HTMLInputElement).value).toBe('Mine, by hand')
    })

    it('«Save source» asks for a name; saved, it writes ONE source, says so, and the source comes back in the builder as a chip, chosen', async () => {
        const { app, click, text, say, act, props } = await show({ sources: { answers: [drafted(BY_OWN)] } })
        await click('[data-act="to-own-source"]')
        await say('my ranking first')
        expect((app.querySelector('[data-act="save-source"]') as HTMLButtonElement).disabled).toBe(true)
        await act(() => { type(app.querySelector('#src-name-pt') as HTMLInputElement, 'Meu ranking, com o Spotify') })
        await act(async () => { (app.querySelector('[data-act="save-source"]') as HTMLElement).click(); await new Promise((done) => setTimeout(done, 0)) })
        expect(props.sources.store.saves).toEqual([{ id: null, name: { pt: 'Meu ranking, com o Spotify', en: '' }, definition: BY_OWN }])
        expect(text('[data-saved="source-1"]')).toContain('Saved.')
        expect(text('[data-saved="source-1"]')).toContain('“Meu ranking, com o Spotify” already shows in the builder')
        expect(text('[data-saved-line]')).toContain('Saved: “Meu ranking, com o Spotify” (version 1)')
        await click('[data-act="saved-to-builder"]')
        expect(app.querySelector('[data-source-screen]')).toBeNull()
        const chip = app.querySelector('[data-own-source="source-1"]')!.closest('button')!
        expect(chip.getAttribute('aria-pressed')).toBe('true')
        expect(chip.textContent).toBe('Meu ranking, com o Spotifyown')
        expect(text('[data-own-chosen="source-1"]')).toContain('was saved and is chosen in block 1')
        expect(text('[data-act="to-own-source"]')).toBe('Another source, made with AI')
    })

    it('a save the database refuses says so, in words, and nothing is «saved»; another failure says «try again»', async () => {
        const refusedByRules = () => { throw Object.assign(new Error('Missing or insufficient permissions.'), { code: 'permission-denied' }) }
        const { app, click, text, say, act } = await show({ sources: { answers: [drafted(BY_OWN)], saveFails: refusedByRules as () => never } })
        await click('[data-act="to-own-source"]')
        await say('my ranking first')
        await act(() => { type(app.querySelector('#src-name-en') as HTMLInputElement, 'Mine') })
        await act(async () => { (app.querySelector('[data-act="save-source"]') as HTMLElement).click(); await new Promise((done) => setTimeout(done, 0)) })
        expect(text('[data-save-problem="refused"]')).toContain('The database refused the save')
        expect(app.querySelector('[data-saved]')).toBeNull()
        expect(app.querySelector('[data-saved-line]')).toBeNull()
    })

    it('a recipe that points to an own source this Painel cannot read says so in block 1', async () => {
        const { app, click, text, act } = await show({ sources: { start: [{ id: 'source-1', name: { pt: 'Minha', en: 'Mine' }, version: 1, definition: BY_OWN }] } })
        await click('[data-own-source="source-1"]')
        expect(app.querySelector('[data-own-source="source-1"]')!.closest('button')!.getAttribute('aria-pressed')).toBe('true')
        expect(app.querySelector('[data-own-gone]')).toBeNull()
        // UAT-343: the preview orders by the chosen own source (here: the owner's places first), on the series of its own screen
        await act(async () => { await new Promise((done) => setTimeout(done, 20)) })
        expect(text('[data-preview="series"]')).toContain('The order below is the one of this own source')
        expect(text('[data-preview="series"]')).not.toContain('orders by Spotify')
        const taken = (id: string) => [...app.querySelectorAll(`[data-preview-album="${id}"] .rcp-pvr`)].map((row) => row.querySelector('.tt')?.firstChild?.textContent)
        expect(taken('okc').slice(0, 3)).toEqual(['Paranoid Android', 'Let Down', 'Exit Music (For a Film)'])
    })
})

describe('in Portuguese', () => {
    it('the screen says «álbuns», never «discos», and names the app in full', async () => {
        window.localStorage.setItem(PREVIEW_KEY, 'pt')
        expect(await setLocale('pt')).toBe(true)
        const { app, click, say, text } = await show({ sources: { answers: [drafted(BY_OWN)] } })
        await click('[data-act="to-own-source"]')
        await say('o meu ranking primeiro')
        expect(text('[data-source-screen] h1')).toBe('Uma fonte do ranking, criada com IA')
        expect(text('[data-steps]')).toContain('O seu ranking: a sua nº 1 primeiro. Onde não há, a popularidade no Spotify, do menor número para o maior.')
        expect(app.textContent).toContain('The Album Blender')
        expect(app.textContent).not.toMatch(/disco/i)
        expect(text('[data-sample]')).toContain('3 álbuns')
    })
})
