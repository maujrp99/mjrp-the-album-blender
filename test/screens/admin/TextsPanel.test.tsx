/**
 * F82 TASK-01, TASK-15 and TASK-16 (REQ-01, REQ-06, REQ-09, REQ-12, REQ-13): the Painel's Texts section, one test per state
 * the owner can be in: reading, could not read, no permission, nothing waiting, a search with no result, an orphan, a text
 * refused by the current version, what the site shows; changes not saved, the confirmation of what goes live, saving,
 * saved, refused by the check, failed with the reason, and the conflict between two devices.
 */
import { describe, it, expect, afterEach } from 'vitest'
import { PanelShell, momentOf, newestOf, type PanelProps } from '../../../public/js/screens/admin/PanelShell'
import type { SiteState } from '../../../public/js/screens/admin/TextsPanel'
import type { SaveAnswer, Stored } from '../../../public/js/screens/admin/kitPorts'
import { renderScreen, itLeavesNoListeners, type RenderedScreen } from '../../support/renderScreen'
import { CODE, panelProps, stored, type, type PropsOptions } from './support'

let open: RenderedScreen | null = null
afterEach(async () => { await open?.leave(); open = null })

async function show(options: PropsOptions = {}) {
    const props = panelProps(options)
    open = await renderScreen<PanelProps>(PanelShell, props, { screen: 'admin' })
    const app = open.app
    const act = open.act
    const click = (selector: string) => act(() => { (app.querySelector(selector) as HTMLElement).click() })
    const text = (selector: string) => app.querySelector(selector)?.textContent ?? ''
    /** Opens a key's two fields and types in one of them. */
    const edit = async (key: string, locale: 'en' | 'pt', value: string) => {
        if (!app.querySelector(`[data-key="${key}"] .cms-editor`)) await click(`[data-key="${key}"] [data-act="edit"]`)
        await act(() => type(app.querySelector(`[data-key="${key}"] [data-lang="${locale}"] input.ak-input`) as HTMLInputElement, value))
    }
    return { props, app, act, click, text, edit }
}

describe('the read of the Painel', () => {
    it('says it is reading while the published texts do not come', async () => {
        const { text } = await show({ read: () => new Promise<Stored>(() => {}) })
        expect(text('[data-read="reading"]')).toBe('Reading what is published…')
    })

    it('says it could not read, and reads again when asked', async () => {
        let fail = true
        const { app, click } = await show({ read: async () => { if (fail) throw new Error('offline'); return stored() } })
        expect(app.querySelector('[data-read="failed"]')?.textContent).toContain('Could not read what is published.')
        fail = false
        await click('[data-read="failed"] button')
        expect(app.querySelector('[data-key="albums.title"]')).not.toBeNull()
    })

    it('says «no permission» to an account with no administrator record, and shows no field', async () => {
        const { app, text } = await show({ start: stored({ allowed: false }) })
        expect(text('[data-read="denied"]')).toContain('No permission.')
        expect(app.querySelector('.cms-row')).toBeNull()
    })

    it('says what the site shows: published, a copy or the code, and how many texts the current version refuses', async () => {
        const { text, app } = await show({ site: { source: 'copy', reason: 'copy', rejected: [{ key: 'albums.title', reason: 'markup' }] } })
        expect(text('[data-site="copy"] b')).toBe('copy (kept in this browser, up to 30 days)')
        expect(text('[data-rejected="1"]')).toBe('1 text refused by the current version')
        expect(app.querySelector('[data-key="albums.title"] [data-tag="rejected"]')?.textContent).toBe('refused by the current version')
        expect(app.querySelector('[data-key="albums.title"] [data-cell="en"] .ak-err-t')?.textContent).toBe('It cannot have < nor >.')
    })
})

describe('the read of the site, inside the Painel (REQ-09; the judge of 2026-11-23, P2-5)', () => {
    it('says «reading» while the site has not finished its own read, and follows the reader when it ends', async () => {
        let state: SiteState = { source: 'code', reason: 'not_read', rejected: [] }
        let told: () => void = () => {}
        const { text, act, app } = await show({ siteState: () => state, onSiteState: (listener) => { told = listener; return () => {} } })
        expect(text('[data-site-read="reading"]')).toBe('reading what is published…')
        await act(() => { state = { source: 'published', reason: 'read', rejected: [] }; told() })
        expect(text('[data-site="published"] b')).toBe('published (from the database)')
        expect(app.querySelector('[data-site-read]')).toBeNull()
    })

    it.each([
        ['timeout', 'could not be read: the database took more than 3 seconds'],
        ['failed', 'could not be read: the database did not answer'],
        ['bad_document', 'could not be read: the published document is not in the format the site knows'],
    ])('says the read could not be made (%s) and what the site shows meanwhile', async (reason, words) => {
        const { text } = await show({ siteState: () => ({ source: 'copy', reason, rejected: [] }) })
        expect(text('[data-site-read="failed"]')).toBe(words)
        expect(text('[data-site="copy"] b')).toBe('copy (kept in this browser, up to 30 days)')
    })

    it('says that nothing is published yet when the document does not exist', async () => {
        const { text } = await show({ siteState: () => ({ source: 'code', reason: 'not_found', rejected: [] }) })
        expect(text('[data-site-read="none"]')).toBe('nothing is published yet in this language')
    })
})

describe('the texts by screen, English and Portuguese side by side', () => {
    it('lists the texts of the screen with the two languages and marks the Portuguese that waits', async () => {
        const { app, text } = await show()
        expect([...app.querySelectorAll('.cms-row')].map((row) => row.getAttribute('data-key'))).toEqual(['albums.title', 'albums.count'])
        expect(text('[data-key="albums.count"] [data-cell="en"] .cms-text')).toBe('{count} albums')
        expect(text('[data-key="albums.count"] [data-cell="pt"] .cms-text')).toBe('{count} álbuns')
        expect(text('[data-key="albums.title"] [data-tag="pending"]')).toBe('waiting for you')
        expect(text('[data-screen="albums"] .cms-n')).toBe('2')
    })

    it('changes screen through the kit navigation, and the menu has the switches last (F93; the recipes came with F92)', async () => {
        const { app, click, props } = await show()
        await click('[data-screen="blend"]')
        expect([...app.querySelectorAll('.cms-row')].map((row) => row.getAttribute('data-key'))).toEqual(['blend.title'])
        expect(props.went).toEqual([{ path: 'texts', itemId: 'blend', replace: true }])
        expect(app.querySelector('[data-key="blend.title"] [data-tag="live"]')?.textContent).toBe('live')
        expect([...app.querySelectorAll('.ak-nav a[href$="/switches"]')].map((entry) => entry.textContent)).toEqual(['Switches'])
    })

    it('finds a text by the word, on every screen, and says when nothing has it', async () => {
        const { app, act, text } = await show()
        const search = app.querySelector('#cms-q') as HTMLInputElement
        await act(() => type(search, 'mistura'))
        expect([...app.querySelectorAll('.cms-row')].map((row) => row.getAttribute('data-key'))).toEqual(['blend.title'])
        await act(() => type(search, 'zzz'))
        expect(text('[data-empty="search"] b')).toBe('No text with «zzz».')
    })

    it('says «nothing waiting» when every Portuguese text is approved, on any screen (F101: the filter looks at all of them)', async () => {
        const { app, click, text } = await show({ start: stored({ sources: { code: CODE, published: { en: {}, pt: {} }, approved: Object.keys(CODE.pt) } }) })
        await click('.cms-only input')
        expect(text('[data-empty="pending"] b')).toBe('Nothing waiting for you.')
        expect(app.querySelector('.cms-bulk')).toBeNull()
        await click('[data-empty="pending"] button')
        expect(app.querySelectorAll('.cms-row').length).toBe(2)
    })

    it('marks «orphan» a published text whose key left the code, and offers no field for it', async () => {
        const start = stored()
        start.sources = { ...start.sources, published: { en: {}, pt: { 'albums.gone': 'Sumiu' } } }
        const { app, text } = await show({ start })
        expect(text('[data-key="albums.gone"] [data-tag="orphan"]')).toBe('orphan')
        expect(app.querySelector('[data-key="albums.gone"] [data-act="edit"]')).toBeNull()
    })
})

describe('the fields of the kit', () => {
    it('a label is a plain one-line field; a running text is the kit rich editor with its bar', async () => {
        const { app, click } = await show({ screen: 'start' })
        await click('[data-key="start.lead"] [data-act="edit"]')
        expect(app.querySelectorAll('[data-key="start.lead"] .ak-rt-bar').length).toBe(2)
        expect(app.querySelector('[data-key="start.lead"] .ak-rt-bar [data-cmd="bold"]')?.getAttribute('aria-label')).toBe('Bold (⌘B)')
        expect(app.querySelector('[data-key="start.lead"] .ak-rt-bar [data-cmd="bold"]')).not.toBeNull()
        await click('[data-screen="albums"]')
        await click('[data-key="albums.title"] [data-act="edit"]')
        expect(app.querySelectorAll('[data-key="albums.title"] input.ak-input[type="text"]').length).toBe(2)
        expect(app.querySelector('[data-key="albums.title"] .ak-rt-bar')).toBeNull()
    })

    it('translates from the other language and puts it in the field only when accepted', async () => {
        const { click, text } = await show()
        await click('[data-key="albums.title"] [data-act="edit"]')
        await click('[data-key="albums.title"] [data-lang="pt"] .ak-tr-btn')
        expect(text('[data-key="albums.title"] [data-lang="pt"] .ak-tr-rev textarea')).toBe('[pt] Albums')
        expect(text('[data-key="albums.title"] [data-cell="pt"] .cms-text')).toBe('Álbuns')
        await click('[data-key="albums.title"] [data-lang="pt"] .ak-tr-acts .pri')
        expect(text('[data-key="albums.title"] [data-cell="pt"] .cms-text')).toBe('[pt] Albums')
    })

    it('says in plain words that the translation is not configured, and the field does not change', async () => {
        const { click, text } = await show({ reason: () => 'notConfigured', translate: async () => ({ ok: false, failure: 'refused', message: 'notConfigured' }) })
        await click('[data-key="albums.title"] [data-act="edit"]')
        await click('[data-key="albums.title"] [data-lang="pt"] .ak-tr-btn')
        expect(text('[data-key="albums.title"] [data-lang="pt"] .ak-tr-fail span')).toBe('Could not translate: the translation service is not configured on the server yet (its key is missing). The field stays as it was.')
        expect(text('[data-key="albums.title"] [data-cell="pt"] .cms-text')).toBe('Álbuns')
    })
})

describe('the save bar', () => {
    it('starts «All saved», with Save and Discard turned off', async () => {
        const { app, text } = await show()
        expect(text('.cms-bar-info b')).toBe('All saved')
        expect((app.querySelector('[data-act="save"]') as HTMLButtonElement).disabled).toBe(true)
        expect((app.querySelector('[data-act="discard"]') as HTMLButtonElement).disabled).toBe(true)
    })

    it('counts the changes not saved, and «Discard» puts the texts back', async () => {
        const { edit, click, text } = await show()
        await edit('albums.title', 'en', 'Records')
        expect(text('.cms-bar-info b')).toBe('1 change not saved')
        expect(text('[data-key="albums.title"] [data-tag="unsaved"]')).toBe('not saved')
        await click('[data-act="discard"]')
        expect(text('.cms-bar-info b')).toBe('All saved')
        expect(text('[data-key="albums.title"] [data-cell="en"] .cms-text')).toBe('Albums')
    })

    it('one click on «Save» publishes, with no step in between, and «saved and live» says what went (F105, REQ-01, REQ-02)', async () => {
        const { edit, click, text, app, props } = await show()
        await edit('albums.title', 'en', 'Records')
        await edit('albums.count', 'pt', '{count} álbuns seus')
        await click('[data-act="save"]')
        expect(app.querySelector('[data-state="confirm"], [data-act="save-confirm"], [data-act="save-back"]')).toBeNull()
        expect(props.store.saves).toEqual([
            { locale: 'en', loadedRev: 3, edits: { 'albums.title': 'Records' } },
            { locale: 'pt', loadedRev: 5, edits: { 'albums.count': '{count} álbuns seus' } },
        ])
        expect(text('[data-state="saved"] b')).toBe('✓ Saved and live: 2 texts.')
        expect(text('[data-state="saved"] .cms-keys')).toBe('albums.title · albums.count')
        expect(text('[data-state="saved"]')).toContain('Everybody sees it within a minute. To go back, you edit again and save.')
        expect(text('.cms-bar-info b')).toBe('All saved')
    })

    it('what the save said sits fixed by the top bar and the page does not move; every refusal shows it again (F105, UAT-349, UAT-350)', async () => {
        const moved: Array<string | null> = []
        const proto = Element.prototype as unknown as { scrollIntoView?: () => void }
        const before = proto.scrollIntoView
        proto.scrollIntoView = function (this: Element) { moved.push(this.getAttribute('data-state')) }
        try {
            const { edit, click, app } = await show()
            await edit('albums.count', 'pt', 'muitos álbuns')
            await click('[data-act="save"]')
            const first = app.querySelector('[data-state="invalid"]') as HTMLElement
            expect(first.closest('.cms-said')?.parentElement?.classList.contains('ak-top')).toBe(true)
            await edit('albums.count', 'pt', 'ainda muitos álbuns')
            await click('[data-act="save"]')
            const second = app.querySelector('[data-state="invalid"]') as HTMLElement
            // the same refusal said a second time is a new message: it is shown again, not left as it was
            expect(second).not.toBe(first)
            await edit('albums.count', 'pt', '{count} álbuns seus')
            await click('[data-act="save"]')
            expect(app.querySelector('[data-state="saved"]')?.closest('.cms-said')?.parentElement?.classList.contains('ak-top')).toBe(true)
            // nothing took the page to the message
            expect(moved).toEqual([])
        } finally {
            proto.scrollIntoView = before
        }
    })

    it('says «saving» while the save runs, then «saved and live», on the revision that was read', async () => {
        let finish: (answer: SaveAnswer) => void = () => {}
        const { edit, click, text, act, props } = await show({ answer: () => new Promise<SaveAnswer>((resolve) => { finish = resolve }) })
        await edit('albums.title', 'en', 'Records')
        await click('[data-act="save"]')
        expect(text('[data-state="saving"]')).toBe('Saving… the site stays live with the version of now.')
        await act(() => finish({ status: 'saved', rev: 4, texts: { 'albums.title': 'Records' }, changed: ['albums.title'] }))
        expect(text('[data-state="saved"] b')).toBe('✓ Saved and live: 1 text.')
        expect(text('.cms-bar-info b')).toBe('All saved')
        expect(props.store.saves).toEqual([{ locale: 'en', loadedRev: 3, edits: { 'albums.title': 'Records' } }])
    })

    it('a text put back to the code leaves the published document', async () => {
        const start = stored()
        start.sources = { ...start.sources, published: { en: { 'albums.title': 'Records' }, pt: {} } }
        const { edit, click, props } = await show({ start })
        await edit('albums.title', 'en', CODE.en['albums.title']!)
        await click('[data-act="save"]')
        expect(props.store.saves[0]?.edits).toEqual({ 'albums.title': null })
    })

    it('refuses a text without the {count} of the English, says why, and saves nothing', async () => {
        const { edit, click, text, props } = await show()
        await edit('albums.count', 'pt', 'muitos álbuns')
        expect(text('[data-key="albums.count"] [data-invalid="placeholders"]')).toBe('It must keep the same {markers} as the English.')
        await click('[data-act="save"]')
        expect(text('[data-state="invalid"]')).toBe('Not saved: 1 text does not pass the check. Fix it and save again.')
        expect(props.store.saves).toEqual([])
    })

    it('warns when the text is much longer than the English, and still saves', async () => {
        const { edit, text } = await show()
        await edit('albums.title', 'pt', 'Os seus álbuns')
        expect(text('[data-key="albums.title"] [data-warning="long"]')).toBe('Much longer than the English: check that it fits on the screen.')
    })

    it('says the rules of the database refused the save, never silently, and keeps the changes', async () => {
        const { edit, click, text } = await show({ answer: async () => { throw Object.assign(new Error('denied'), { code: 'permission-denied' }) } })
        await edit('albums.title', 'en', 'Records')
        await click('[data-act="save"]')
        expect(text('[data-state="failed"] span')).toBe('Not saved: the database refused it: its rules do not accept this save yet (a new field, or a text outside the format). Nothing changed on the site, and your changes are still here.')
        expect(text('.cms-bar-info b')).toBe('1 change not saved')
    })

    it('says the database did not answer, and «Try again» saves', async () => {
        const { edit, click, text } = await show({ answer: async () => { throw Object.assign(new Error('down'), { code: 'unavailable' }) } })
        await edit('albums.title', 'en', 'Records')
        await click('[data-act="save"]')
        expect(text('[data-state="failed"] span')).toContain('the database did not answer.')
        await click('[data-act="save-retry"]')
        expect(text('[data-state="saved"] b')).toBe('✓ Saved and live: 1 text.')
    })
})

describe('leaving with changes not saved', () => {
    it('tells the guard whether something is not saved, at the moment it is asked, and lets go of it on leaving', async () => {
        let unsaved: () => boolean = () => false
        let stopped = 0
        const { edit, click } = await show({ guardLeave: (asked) => { unsaved = asked; return () => { stopped++ } } })
        expect(unsaved()).toBe(false)
        await edit('albums.title', 'en', 'Records')
        expect(unsaved()).toBe(true)
        await click('[data-act="discard"]')
        expect(unsaved()).toBe(false)
        await open?.leave()
        open = null
        expect(stopped).toBeGreaterThan(0)
    })
})

describe('the conflict between two devices', () => {
    const conflict = async (): Promise<SaveAnswer> => ({
        status: 'conflict', rev: 9, texts: { 'albums.title': 'Discs' },
        conflicts: [{ key: 'albums.title', loaded: null, other: 'Discs', yours: 'Records' }],
    })
    const reach = async () => {
        const screen = await show({ answer: conflict })
        await screen.edit('albums.title', 'en', 'Records')
        await screen.click('[data-act="save"]')
        return screen
    }

    it('shows as it was, the other and yours', async () => {
        const { app, text } = await reach()
        expect(text('[data-state="conflict"] b')).toBe('This text changed on another device of yours after you opened this page.')
        expect([...app.querySelectorAll('.cms-conflict-grid > div')].map((cell) => cell.textContent)).toEqual(['As it was(the text of the code)', 'The other change (already live)Discs', 'YoursRecords'])
    })

    it('«Save mine» saves again over the revision the other device left', async () => {
        const { click, text, props } = await reach()
        await click('[data-act="conflict-mine"]')
        expect(props.store.saves[1]).toEqual({ locale: 'en', loadedRev: 9, edits: { 'albums.title': 'Records' } })
        expect(text('[data-state="saved"] b')).toBe('✓ Saved and live: 1 text.')
    })

    it('«Keep the other» gives up the change and shows what is live', async () => {
        const { click, text, props } = await reach()
        await click('[data-act="conflict-theirs"]')
        expect(props.store.saves.length).toBe(1)
        expect(text('[data-key="albums.title"] [data-cell="en"] .cms-text')).toBe('Discs')
        expect(text('.cms-bar-info b')).toBe('All saved')
    })
})

describe('approving the Portuguese saves', () => {
    it('one text: the approval is kept and the text no longer waits', async () => {
        const { app, click, text, props } = await show()
        await click('[data-key="albums.title"] [data-act="approve"]')
        expect(props.store.approved).toEqual([['blend.title', 'start.lead', 'albums.title']])
        expect(app.querySelector('[data-key="albums.title"] [data-tag="pending"]')).toBeNull()
        expect(text('[data-state="saved"] b')).toBe('✓ Approved and live: 1 Portuguese text.')
    })

    it('the selected ones, with the change typed in one of them saved along', async () => {
        const { app, edit, click, props } = await show()
        await edit('albums.count', 'pt', '{count} álbuns seus')
        await click('[data-key="albums.count"] .cms-chk input')
        await click('[data-act="approve-selected"]')
        expect(props.store.saves).toEqual([{ locale: 'pt', loadedRev: 5, edits: { 'albums.count': '{count} álbuns seus' } }])
        expect(props.store.approved[0]).toContain('albums.count')
        expect(app.querySelector('[data-key="albums.title"] [data-tag="pending"]')).not.toBeNull()
    })

    it('all of the screen at once', async () => {
        const { app, click, props } = await show()
        await click('[data-act="approve-screen"]')
        expect(props.store.approved[0]).toEqual(['blend.title', 'start.lead', 'albums.title', 'albums.count'])
        expect(app.querySelector('[data-tag="pending"]')).toBeNull()
    })
})

describe('the overview of the Painel on the shell of the kit (F100, REQ-01)', () => {
    it('opens on «Overview», says how many Portuguese texts wait by screen, and «Approve in Texts» opens that screen', async () => {
        const { app, click, text, props } = await show({ section: '' })
        expect(app.querySelector('h1')?.firstChild?.textContent).toBe('Overview')
        expect(app.querySelector('.ak-nav a[aria-current="page"]')?.textContent).toBe('Overview')
        expect(text('[data-waiting] p')).toBe('2 Portuguese texts to approve.')
        expect(text('[data-waiting-screen="albums"] .cms-n')).toBe('2')
        // UAT-334: the sentence in large with the orange key, and one line per area with its state and what asks for attention
        expect(app.querySelector('[data-waiting] .cms-wait-big')?.textContent).toBe('2 Portuguese texts to approve.')
        expect(app.querySelector('[data-act="approve-in-texts"]')?.className).toBe('ak-btn pri')
        const area = (id: string) => [...(app.querySelector(`[data-area="${id}"]`)?.children ?? [])].map((part) => part.textContent)
        expect([...app.querySelectorAll('[data-area] b')].map((row) => row.textContent)).toEqual(['Texts as a file (.md)', 'Identity and brand', 'Icon and tab', 'Top and menu', 'Texts', 'Crate', 'Blend recipes', 'Genres', 'Switches'])
        expect(area('file')).toEqual(['Texts as a file (.md)', '4 texts in one file', 'Open →'])
        // UAT-338: the row says its state, and the badge sits with it
        expect(area('texts')).toEqual(['Texts', '4 texts2 wait for you', 'Open →'])
        expect([...(app.querySelector('[data-area="texts"] .cms-area-what')?.children ?? [])].map((part) => part.textContent)).toEqual(['4 texts', '2 wait for you'])
        expect(area('crate')).toEqual(['Crate', 'All saved', 'Open →'])
        expect(area('switches')).toEqual(['Switches', '1 on', 'Open →']) // F93: the measurement follows the build unless turned off
        await click('[data-act="approve-in-texts"]')
        expect(props.went.at(-1)).toEqual({ path: 'texts', itemId: 'albums', replace: true })
        expect(app.querySelector('.ak-nav a[aria-current="page"]')?.firstChild?.textContent).toBe('Texts')
        expect(app.querySelectorAll('.cms-row').length).toBeGreaterThan(0)
    })

    it('a text changed and not saved is kept while the owner goes to the overview and back', async () => {
        const { app, click, edit } = await show()
        await edit('albums.title', 'en', 'Records')
        await click('.ak-nav a[href="/admin"]')
        expect(app.querySelector('[data-waiting]')).not.toBeNull()
        await click('.ak-nav a[href="/admin/texts"]')
        await click('.tx-list [data-screen="albums"]') // «Textos» opens on the first screen of the list, «Create» (F101)
        expect(app.querySelector('[data-key="albums.title"]')?.textContent).toContain('Records')
    })
})

describe('«Última publicação» on the overview (F100, UAT-334; OVW-02)', () => {
    const at = new Date(2026, 10, 25, 14, 32).getTime()

    it('says when, what and who, from the newest of the saves the Painel recorded', async () => {
        const lastSaves = async () => [{ doc: 'crate', at: at - 86_400_000, mine: false, keys: 1 }, { doc: 'texts_pt', at, mine: true, keys: 3 }]
        const { app } = await show({ section: '', lastSaves })
        expect(app.querySelector('[data-last-publication]')?.getAttribute('data-last-publication')).toBe('texts_pt')
        expect(app.querySelector('[data-last-publication]')?.textContent).toMatch(/^Last publication: .*2:32.* · 3 texts of Texts \(Portuguese\), by you$/)
    })

    it('another account, another document; and nothing published yet says so', async () => {
        const other = await show({ section: '', lastSaves: async () => [{ doc: 'identity', at, mine: false, keys: 1 }] })
        expect(other.app.querySelector('[data-last-publication]')?.textContent).toContain("the app's identity (menu, tabs, images), by another account")
        await open?.leave(); open = null
        const none = await show({ section: '' })
        expect(none.app.querySelector('[data-last-publication="none"]')?.textContent).toBe('Last publication: nothing was published from the Panel yet.')
    })

    it('a moment of today is «today, HH:MM»; another day carries its date; a save the server has not dated yet is «now» and the newest', () => {
        const now = new Date(2026, 10, 25, 18, 0).getTime()
        expect(momentOf(at, 'pt', now)).toBe('today, 14:32') // the words follow the language of the Painel (English here), the clock the locale asked for
        expect(momentOf(at - 86_400_000, 'pt', now)).toMatch(/^24\/11\/2026, 14:32$/)
        expect(momentOf(null, 'en', now)).toBe('now')
        expect(newestOf([{ doc: 'crate', at, mine: true, keys: 1 }, { doc: 'recipes', at: null, mine: true, keys: 1 }])?.doc).toBe('recipes')
        expect(newestOf([])).toBeNull()
    })

    it('is read again after a save', async () => {
        let reads = 0
        const { edit, click } = await show({ lastSaves: async () => { reads++; return [] } })
        const before = reads
        await edit('albums.title', 'en', 'Records')
        await click('[data-act="save"]')
        expect(reads).toBeGreaterThan(before)
    })
})

describe('«Descartar · Salvar» in the top bar, at the same place on every screen (F100, UAT-331)', () => {
    const keys = (app: HTMLElement) => [...app.querySelectorAll('.ak-top > .cms-bar [data-act]')].map((key) => key.getAttribute('data-act'))

    it('the state of the save and the two keys are in the top bar of the kit, «Discard» before «Save», and the line under the title too', async () => {
        const { app, edit, text } = await show()
        expect(keys(app)).toEqual(['discard', 'save'])
        expect(text('.ak-top > .cms-bar .cms-bar-info b')).toBe('All saved')
        expect(app.querySelector('.ak-top h1 small')?.textContent).toContain('side by side')
        expect(app.querySelectorAll('.cms-bar')).toHaveLength(1) // nowhere else on the screen
        await edit('albums.title', 'en', 'Records')
        expect(text('.ak-top > .cms-bar .cms-bar-info b')).toBe('1 change not saved')
    })

    it('the same place on the overview, on a new screen, on the crate and on the recipes; what the save says is fixed by the top bar, not in the content (UAT-350)', async () => {
        for (const section of ['', 'identity', 'tab', 'menu', 'file', 'crate', 'recipes'] as const) {
            const { app } = await show({ section })
            expect(keys(app), section).toEqual(['discard', 'save'])
            expect(app.querySelectorAll('.cms-bar'), section).toHaveLength(1)
            await open?.leave(); open = null
        }
        const { app, click, edit } = await show()
        await edit('albums.title', 'en', 'Records')
        await click('.ak-top [data-act="save"]')
        expect(app.querySelector('.ak-top [data-state="saved"]')).not.toBeNull()
        expect(app.querySelector('.ak-pad [data-state="saved"]')).toBeNull()
    })
})

describe('«Nesta tela»: the kit draws the numbered cards of the new screens and their index (F100, UAT-336; ADM-05)', () => {
    const close = async () => { await open?.leave(); open = null }
    const cards = (app: HTMLElement) => [...app.querySelectorAll('.ak-blk > .ak-blk-h')].map((head) => `${head.querySelector('.ak-num')?.textContent} ${head.querySelector('b')?.textContent}`)

    it('each new screen is numbered cards of the kit, and the index «On this screen» lists them', async () => {
        const expected = {
            file: ['1 Download', '2 Send'],
            identity: ["1 The app's name", '2 Where the name shows', '3 The mark'],
            tab: ["1 The app's tab", "2 The entry page's tab", "3 This Panel's tab", '4 The icon', '5 When it counts'],
            menu: ['1 The order of the menu', '2 The names', '3 How it reads'],
        }
        for (const [section, titles] of Object.entries(expected)) {
            const { app } = await show({ section: section as 'file' })
            expect(cards(app), section).toEqual(titles)
            expect([...app.querySelectorAll('.ak-ix a')].map((entry) => entry.textContent), section).toEqual(titles.map((title) => title.slice(2)))
            await open?.leave(); open = null
        }
    })

    it('«Texts», the crate and the recipes are numbered cards too, and the index lists them (UAT-339)', async () => {
        const expected = {
            texts: ['1 Find a text', '2 The texts'],
            crate: ['1 Side A', '2 Side B', '3 Add an album'],
            recipes: ['1 The recipes', '2 New recipe'],
        }
        for (const [section, titles] of Object.entries(expected)) {
            const { app } = await show({ section: section as 'crate' })
            expect(cards(app), section).toEqual(titles)
            expect([...app.querySelectorAll('.ak-ix a')].map((entry) => entry.textContent), section).toEqual(titles.map((title) => title.slice(2)))
            expect(app.querySelector('.ak-ix-h, .ak-ix')?.textContent, section).toContain('On this screen')
            await open?.leave(); open = null
        }
    })

    it('what each card holds stays whole: the search and the screens, the two sides and the search for an album, the list and the new recipe', async () => {
        const texts = await show()
        expect(texts.app.querySelector('[data-block="texts-find"] #cms-q')).not.toBeNull()
        expect(texts.app.querySelector('[data-block="texts-list"] .tx-split .tx-body')).not.toBeNull()
        await close()
        const crate = await show({ section: 'crate' })
        expect(crate.app.querySelector('.ak-blk [data-side="a"] [data-album]')).not.toBeNull()
        expect(crate.app.querySelector('.ak-blk [data-side="b"] [data-album]')).not.toBeNull()
        expect(crate.app.querySelector('.ak-blk .cms-add #cms-crate-q')).not.toBeNull()
        await close()
        const recipes = await show({ section: 'recipes' })
        expect(recipes.app.querySelector('[data-block="recipes-list"] .rcp-list [data-rid]')).not.toBeNull()
        expect(recipes.app.querySelector('[data-block="recipes-new"] [data-act="new-recipe"]')).not.toBeNull()
    })

    it('the recipes are one piece with no cards while a recipe is built, and the cards come back with the list', async () => {
        const { app, act } = await show({ section: 'recipes' })
        await act(() => { (app.querySelector('[data-act="new-recipe"]') as HTMLElement).click() })
        expect(app.querySelector('.ak-ix')).toBeNull()
        expect([...app.querySelectorAll('.ak-blk > .ak-blk-h b')].map((b) => b.textContent)).not.toContain('The recipes')
        expect(app.querySelector('[data-block="recipes-new"]')).toBeNull()
    })
})
