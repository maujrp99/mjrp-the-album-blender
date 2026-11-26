/**
 * F101 (REQ-01 to REQ-03; the approved prototype A2, design/proposals/f101-texts/option-a2-side-list-b-index.html): «Textos»
 * organized. The screens are found by area, in a list beside the texts drawn as the kit's index, in place of the row of
 * pills; the search and «só os que aguardam você» look at every screen and answer grouped by screen; a screen shows its
 * first 30 texts; on the phone the list opens in a sheet.
 */
import { describe, it, expect, afterEach } from 'vitest'
import { PanelShell, type PanelProps } from '../../../public/js/screens/admin/PanelShell'
import { admin as adminEn } from '../../../public/js/i18n/en/admin.js'
import { admin as adminPt } from '../../../public/js/i18n/pt/admin.js'
import { arrange, bornApproved, isPending, toKitValues, type Dict } from '../../../public/js/screens/admin/model'
import { AREAS, OWNED, PANEL_SCREENS, knownPanelParts, screenNameKey, screenOf } from '../../../public/js/screens/admin/textsMap'
import { NAME_KEYS } from '../../../public/js/screens/admin/IdentitySection'
import { STOP_KEYS } from '../../../public/js/screens/admin/MenuSection'
import { TAB_TITLE } from '../../../public/js/screens/admin/TabSection'
import { en as siteEn } from '../../../public/js/i18n/en/index.js'
import { renderScreen, type RenderedScreen } from '../../support/renderScreen'
import { panelProps, stored, type, type PropsOptions } from './support'

let open: RenderedScreen | null = null
afterEach(async () => { await open?.leave(); open = null })

/** A site with texts on screens of three areas, and 35 on one screen. */
const many = Object.fromEntries(Array.from({ length: 35 }, (_, index) => [`inventory.row${index + 1}`, `Row ${index + 1}`]))
const EN: Dict = {
    'albums.title': 'Albums', 'albums.count': '{count} albums', 'blend.title': 'Blend', 'start.lead': 'Create a playlist',
    'exportWindow.title': 'Export the playlist', 'shell.menu.open': 'Open the menu', 'notices.saved': 'Playlist saved', ...many,
}
const PT: Dict = {
    'albums.title': 'Álbuns', 'albums.count': '{count} álbuns', 'blend.title': 'Mistura', 'start.lead': 'Crie uma playlist',
    'exportWindow.title': 'Exportar a playlist', 'shell.menu.open': 'Abrir o menu', 'notices.saved': 'Playlist salva',
    ...Object.fromEntries(Object.keys(many).map((key, index) => [key, `Linha ${index + 1}`])),
}
/** Everything approved but the two of «Álbuns» and one of «Avisos». */
const WAITING = ['albums.title', 'albums.count', 'notices.saved']
const site = (approved = Object.keys(PT).filter((key) => !WAITING.includes(key))) => stored({ sources: { code: { en: EN, pt: PT }, published: { en: {}, pt: {} }, approved } })

async function show(options: PropsOptions = {}) {
    const props = panelProps({ start: site(), ...options })
    open = await renderScreen<PanelProps>(PanelShell, props, { screen: 'admin' })
    const app = open.app
    const act = open.act
    const click = (selector: string) => act(() => { (app.querySelector(selector) as HTMLElement).click() })
    const text = (selector: string) => app.querySelector(selector)?.textContent ?? ''
    const all = (selector: string) => [...app.querySelectorAll(selector)].map((el) => el.textContent ?? '')
    const keys = () => [...app.querySelectorAll('.cms-row')].map((row) => row.getAttribute('data-key'))
    const search = (query: string) => act(() => type(app.querySelector('#cms-q') as HTMLInputElement, query))
    return { props, app, act, click, text, all, keys, search }
}

describe('the texts by area and screen, in the order the owner reads them (the model)', () => {
    it('the areas come in their order, each with its screens in the order of the app, the keys in the order of the dictionary', () => {
        const areas = arrange(toKitValues(site().sources))
        expect(areas.map((area) => [area.id, area.screens.map((screen) => screen.id)])).toEqual([
            ['app', ['start', 'albums', 'blend', 'inventory']], ['export', ['exportWindow']], ['common', ['shell', 'notices']], ['panel', []],
        ])
        expect(areas[0].screens[1]).toEqual({ id: 'albums', area: 'app', keys: ['albums.title', 'albums.count'], waiting: 2 })
        expect(areas.map((area) => [area.count, area.waiting])).toEqual([[39, 2], [1, 0], [2, 1], [0, 0]])
    })

    it('a screen the map does not place is never lost: it goes to the end of «On every screen»', () => {
        const values = toKitValues({ code: { en: { ...EN, 'brandNew.title': 'New' }, pt: PT }, published: { en: {}, pt: { 'gone.text': 'Sumiu' } }, approved: [] })
        expect(arrange(values)[2].screens.map((screen) => screen.id)).toEqual(['shell', 'notices', 'brandNew', 'gone'])
        expect(arrange(values).reduce((sum, area) => sum + area.count, 0)).toBe(Object.keys(values).length)
    })

    it('no screen is in two areas, and a key of the site is of the screen its first part names', () => {
        const placed = AREAS.flatMap((area) => area.screens)
        expect(new Set(placed).size).toBe(placed.length)
        expect(screenOf('albums.card.title')).toBe('albums')
    })
})

describe('the list of the screens beside the texts, in place of the pills (TXT-01)', () => {
    it('one block per area, each screen with how many texts it has and how many wait; the pills are gone', async () => {
        const { app, text, all } = await show()
        expect(app.querySelector('.cms-screens, .cms-chip')).toBeNull()
        expect(app.querySelector('nav.tx-list.ix')?.getAttribute('aria-label')).toBe('Screen')
        expect(all('.tx-list .tx-fold > span:first-child')).toEqual(['Screens of the app', 'Export', 'On every screen'])
        expect(all('.tx-list [data-area="app"] [data-screen] > span:first-child')).toEqual(['Create', 'Albums', 'Blend', 'Inventory'])
        expect(text('.tx-list [data-screen="albums"] .cms-n')).toBe('2')
        expect(text('.tx-list [data-screen="albums"] .tx-c')).toBe('2')
        expect(text('.tx-list [data-screen="inventory"] .tx-c')).toBe('35')
        expect(app.querySelector('.tx-list [data-screen="inventory"] .cms-n')).toBeNull()
        expect(text('.tx-legend')).toBe('on the right, how many texts the screen has · 2 how many wait for you')
    })

    it('the screen on view is marked; an area with neither it nor something waiting folds to one line with its total, and opens by a touch', async () => {
        const { app, click, text } = await show()
        expect(app.querySelector('.tx-list [aria-current="true"]')?.getAttribute('data-screen')).toBe('albums')
        expect(app.querySelector('[data-fold="export"]')?.getAttribute('aria-expanded')).toBe('false')
        expect(text('[data-fold="export"] .tx-c')).toBe('1')
        expect(app.querySelector('.tx-list [data-screen="exportWindow"]')).toBeNull()
        // «On every screen» is open: one of its texts waits
        expect(app.querySelector('[data-fold="common"]')?.getAttribute('aria-expanded')).toBe('true')
        await click('[data-fold="export"]')
        expect(app.querySelector('.tx-list [data-screen="exportWindow"]')).not.toBeNull()
        await click('[data-fold="app"]')
        expect(app.querySelector('.tx-list [data-screen="albums"]')).toBeNull()
        expect(text('[data-fold="app"] .cms-n')).toBe('2')
    })

    it('a touch on a screen opens its texts, with its name, its area and its counts, and writes the address', async () => {
        const { click, text, keys, props } = await show()
        expect(text('[data-screen-head="albums"] h2')).toBe('Albums')
        expect(text('[data-screen-head="albums"] p')).toBe('Screens of the app · 2 texts · 2 wait for you')
        await click('.tx-list [data-screen="notices"]')
        expect(keys()).toEqual(['notices.saved'])
        expect(text('[data-screen-head="notices"] p')).toBe('On every screen · 1 text · 1 waits for you')
        expect(props.went).toEqual([{ path: 'texts', itemId: 'notices', replace: true }])
        await click('.tx-list [data-screen="blend"]')
        expect(text('[data-screen-head="blend"] p')).toBe('Screens of the app · 1 text')
    })

    it('with no screen in the address, the first of the list opens: «Create»', async () => {
        const { text } = await show({ screen: '' })
        expect(text('[data-screen-head] h2')).toBe('Create')
    })
})

describe('a long screen shows its first 30 texts (TXT-11)', () => {
    it('«See more» says how many come and how many are left, and brings them', async () => {
        const { click, keys, text, app } = await show({ screen: 'inventory' })
        expect(keys().length).toBe(30)
        expect(text('[data-act="more"]')).toBe('See 5 more · 5 left')
        await click('[data-act="more"]')
        expect(keys().length).toBe(35)
        expect(app.querySelector('[data-act="more"]')).toBeNull()
    })
})

describe('«only the ones waiting for you» looks at every screen (TXT-03)', () => {
    it('counts what waits on all the screens, and shows it grouped by screen, in the order of the areas', async () => {
        const { app, click, text, all, keys } = await show({ screen: 'blend' })
        expect(text('.cms-only')).toBe(' Only the ones waiting for you (3)')
        await click('.cms-only input')
        expect(text('.tx-sum')).toBe('3 texts wait for you, on 2 screens')
        expect([...app.querySelectorAll('[data-group]')].map((group) => group.getAttribute('data-group'))).toEqual(['albums', 'notices'])
        expect(all('.tx-gh h3')).toEqual(['Albums', 'Notices'])
        expect(text('[data-group="notices"] .tx-gh .tx-c')).toBe('On every screen · 1 of 1')
        expect(keys()).toEqual(['albums.title', 'albums.count', 'notices.saved'])
        expect(app.querySelector('[data-screen-head]')).toBeNull()
    })

    it('the list says how many the filter found on each screen, and dims the ones with none without moving them', async () => {
        const { app, click, text, all } = await show({ screen: 'blend' })
        await click('.cms-only input')
        expect(text('.tx-legend')).toBe('on the right, how many texts this list found on each screen')
        expect(all('.tx-list [data-area="app"] [data-screen]')).toEqual(['Create0', 'Albums2', 'Blend0', 'Inventory0'])
        expect(app.querySelector('.tx-list [data-screen="blend"]')?.className).toBe('dim')
        expect(app.querySelector('.tx-list [data-screen="albums"]')?.className).toBe('')
        expect(app.querySelector('.tx-list [aria-current]')).toBeNull()
    })

    it('each group approves its own: the selected ones, or all of that screen', async () => {
        const { app, click, props, text } = await show({ screen: 'blend' })
        await click('.cms-only input')
        expect(app.querySelector('[data-group="albums"] [data-act="approve-selected"]')?.hasAttribute('disabled')).toBe(true)
        await click('[data-group="notices"] [data-act="approve-screen"]')
        expect(props.store.approved.at(-1)).toContain('notices.saved')
        expect(props.store.approved.at(-1)).not.toContain('albums.title')
        expect(app.querySelector('[data-group="notices"]')).toBeNull()
        expect(text('.cms-only')).toBe(' Only the ones waiting for you (2)')
        await click('[data-key="albums.count"] .cms-chk input')
        await click('[data-group="albums"] [data-act="approve-selected"]')
        expect(props.store.approved.at(-1)).toContain('albums.count')
        expect(text('.tx-sum')).toBe('1 text waits for you, on 1 screen')
    })

    it('a touch on a screen of the list opens it and leaves the filter', async () => {
        const { app, click, keys } = await show({ screen: 'blend' })
        await click('.cms-only input')
        await click('[data-group="albums"] [data-act="open-screen"]')
        expect((app.querySelector('.cms-only input') as HTMLInputElement).checked).toBe(false)
        expect(keys()).toEqual(['albums.title', 'albums.count'])
    })
})

describe('the search answers grouped by screen (TXT-02)', () => {
    it('says how many texts on how many screens, «N of M» by screen, and six rows of each before «See more»', async () => {
        const { text, all, keys, search, click } = await show()
        await search('playlist')
        expect(text('.tx-sum')).toBe('3 texts with «playlist», on 3 screens')
        expect(all('.tx-gh h3')).toEqual(['Create', 'Export window', 'Notices'])
        expect(text('[data-group="start"] .tx-gh .tx-c')).toBe('Screens of the app · 1 of 1')
        await search('linha')
        expect(text('.tx-sum')).toBe('35 texts with «linha», on 1 screen')
        expect(text('[data-group="inventory"] .tx-gh .tx-c')).toBe('Screens of the app · 35 of 35')
        expect(keys().length).toBe(6)
        expect(text('[data-group="inventory"] [data-act="more"]')).toBe('See 6 more · 29 left')
        await click('[data-group="inventory"] [data-act="more"]')
        expect(keys().length).toBe(12)
    })

    it('«Open the screen» leaves the search for the whole screen; a search with nothing says so and clears', async () => {
        const { app, click, text, keys, search } = await show()
        await search('salva')
        await click('[data-group="notices"] [data-act="open-screen"]')
        expect((app.querySelector('#cms-q') as HTMLInputElement).value).toBe('')
        expect(keys()).toEqual(['notices.saved'])
        await search('xilofone')
        expect(text('[data-empty="search"] b')).toBe('No text with «xilofone».')
        await click('[data-empty="search"] button')
        expect(keys()).toEqual(['notices.saved'])
    })
})

describe('on the phone, the list opens in a sheet (the button is drawn always and shown by the skin under 960 px)', () => {
    it('the button says the area and the screen; the sheet has every area open, and a touch on a screen opens it and closes the sheet', async () => {
        const { app, click, text, all, keys } = await show()
        expect(text('.tx-pick small')).toBe('Screen · Screens of the app')
        expect(text('.tx-pick b')).toBe('Albums')
        expect(app.querySelector('[data-sheet]')).toBeNull()
        await click('.tx-pick')
        const sheet = app.querySelector('[data-sheet] [role="dialog"]')
        expect(sheet?.getAttribute('aria-label')).toBe('Pick the screen')
        expect(sheet?.getAttribute('aria-modal')).toBe('true')
        expect(all('[data-sheet] .tx-fold[aria-expanded="true"] > span:first-child')).toEqual(['Screens of the app', 'Export', 'On every screen'])
        expect(document.activeElement?.getAttribute('data-act')).toBe('sheet-close')
        await click('[data-sheet] [data-screen="exportWindow"]')
        expect(app.querySelector('[data-sheet]')).toBeNull()
        expect(keys()).toEqual(['exportWindow.title'])
    })

    it('«Close», Escape and a touch outside close it, and the focus goes back to the button', async () => {
        const { app, click, act } = await show()
        await click('.tx-pick')
        await click('[data-act="sheet-close"]')
        expect(app.querySelector('[data-sheet]')).toBeNull()
        expect(document.activeElement?.className).toBe('tx-pick')
        await click('.tx-pick')
        await act(() => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })) })
        expect(app.querySelector('[data-sheet]')).toBeNull()
        await click('.tx-pick')
        await click('[data-sheet]')
        expect(app.querySelector('[data-sheet]')).toBeNull()
    })
})

describe('the texts of the Painel itself, in «Texts» (REQ-02; TXT-08)', () => {
    const OWN_EN = adminEn as Record<string, string>
    const OWN_PT = adminPt as Record<string, string>
    const own = () => stored({ sources: { code: { en: { ...EN, ...OWN_EN }, pt: { ...PT, ...OWN_PT } }, published: { en: {}, pt: {} }, approved: Object.keys(PT).filter((key) => !WAITING.includes(key)) } })

    it('every word of the Painel has a screen of the area «The Painel»: no part of an admin.* key falls into the frame for want of a home', () => {
        const parts = [...new Set(Object.keys(OWN_EN).map((key) => key.split('.')[1]))]
        expect(parts.filter((part) => !knownPanelParts().includes(part))).toEqual([])
        expect(screenOf('admin.bar.save')).toBe('panelSave')
        expect(screenOf('admin.source.title')).toBe('panelSource')
        const panel = arrange(toKitValues(own().sources))[3]
        expect(panel.screens.map((screen) => screen.id)).toEqual(Object.keys(PANEL_SCREENS))
        expect(panel.count).toBe(Object.keys(OWN_EN).length)
    })

    it('every screen of the Painel has a name, in English and in Portuguese', () => {
        const keys = Object.keys(PANEL_SCREENS).map(screenNameKey)
        expect(keys.filter((key) => !OWN_EN[key] || !OWN_PT[key])).toEqual([])
        expect(OWN_PT[screenNameKey('panelMenu')]).toBe('Topo e menu')
        expect(OWN_PT[screenNameKey('panelSave')]).toBe('Salvar, confirmar e conflito')
    })

    it('they are born approved: none waits for the owner, whatever the list of approvals holds (the decision of the plan)', () => {
        const values = toKitValues({ code: { en: OWN_EN, pt: OWN_PT }, published: { en: {}, pt: {} }, approved: [] })
        expect(Object.keys(values).length).toBeGreaterThan(800)
        expect(Object.keys(values).filter((key) => isPending(values, key))).toEqual([])
        expect(bornApproved('admin.bar.save')).toBe(true)
        expect(bornApproved('albums.title')).toBe(false)
        // a text of the site still waits by the old rule, beside them
        expect(arrange(toKitValues(own().sources)).map((area) => area.waiting)).toEqual([2, 0, 1, 0])
    })

    it('the area «The Painel» is in the list, folded, marked «new», and counts no text as waiting', async () => {
        const { app, text, click, all } = await show({ start: own() })
        expect(text('[data-fold="panel"] > span:first-child')).toBe('The Painel new')
        expect(app.querySelector('[data-fold="panel"]')?.getAttribute('aria-expanded')).toBe('false')
        expect(text('[data-fold="panel"] .tx-c')).toBe(String(Object.keys(OWN_EN).length))
        expect(app.querySelector('[data-fold="panel"] .cms-n')).toBeNull()
        expect(text('.cms-only')).toBe(' Only the ones waiting for you (3)')
        await click('[data-fold="panel"]')
        expect(all('.tx-list [data-area="panel"] [data-screen] > span:first-child')).toEqual([
            'Menu and frame of the Painel', 'Overview', 'Texts as a file (.md)', 'Identity and brand', 'Icon and tab', 'Top and menu', 'Texts',
            'Save, confirm and conflict', 'Crate', 'Blend recipes', 'Ranking source, with AI', 'Switches', 'Editor and pieces of the Painel',
        ])
    })

    it('a text of the Painel is a row like the others: «live», «Edit», no approval; changed and saved, it goes to the published texts', async () => {
        const { app, click, text, act, props } = await show({ start: own(), screen: 'panelSave' })
        expect(text('[data-screen-head="panelSave"] h2')).toBe('Save, confirm and conflict')
        expect(text('[data-screen-head="panelSave"] p')).toMatch(/^The Painel · \d+ texts$/)
        expect(text('[data-key="admin.bar.save"] [data-cell="pt"] .cms-text')).toBe(OWN_PT['admin.bar.save'])
        expect(text('[data-key="admin.bar.save"] [data-tag="live"]')).toBe('live')
        expect(app.querySelector('[data-key="admin.bar.save"] [data-act="approve"]')).toBeNull()
        expect(app.querySelector('.cms-bulk')).toBeNull()
        await click('[data-key="admin.bar.save"] [data-act="edit"]')
        await act(() => type(app.querySelector('[data-key="admin.bar.save"] [data-lang="pt"] input.ak-input') as HTMLInputElement, 'Salvar agora'))
        expect(app.querySelector('.cms-bar')?.getAttribute('data-unsaved')).toBe('1')
        await click('[data-act="save"]')
        await click('[data-act="save-confirm"]')
        expect(props.store.saves).toEqual([{ locale: 'pt', loadedRev: 5, edits: { 'admin.bar.save': 'Salvar agora' } }])
        expect(text('[data-state="saved"]')).toContain('Saved and live')
    })

    it('the search finds a word of the Painel beside the words of the site, each on its own screen', async () => {
        const { all, search } = await show({ start: own() })
        await search('Discard')
        expect(all('.tx-gh h3')).toContain('Save, confirm and conflict')
    })
})

describe('one owner per text: the texts of the menu and of the frame with a screen of their own (REQ-03; TXT-09, TXT-10)', () => {
    const MENU_EN: Dict = { ...EN, 'shell.phone.tabBlend': 'Blend', 'shell.tab.title': 'The Album Blender', 'shell.logo.title': 'The Album Blender', 'shell.phone.appName': 'The Album Blender', 'admin.menu.order.title': 'The order of the menu' }
    const MENU_PT: Dict = { ...PT, 'shell.phone.tabBlend': 'Mistura', 'shell.tab.title': 'The Album Blender', 'shell.logo.title': 'The Album Blender', 'shell.phone.appName': 'The Album Blender', 'admin.menu.order.title': 'A ordem do menu' }
    const menu = (approved = Object.keys(MENU_PT).filter((key) => key !== 'shell.phone.tabBlend')) => stored({ sources: { code: { en: MENU_EN, pt: MENU_PT }, published: { en: {}, pt: {} }, approved } })

    it('the list of the owned texts is exactly what «Top and menu», «Icon and tab» and «Identity and brand» edit, and every one is a text of the site', () => {
        const edited = { ...Object.fromEntries(STOP_KEYS.map((key) => [key, 'menu'])), [TAB_TITLE]: 'tab', ...Object.fromEntries(NAME_KEYS.map((key) => [key, 'identity'])) }
        expect(OWNED).toEqual(edited)
        expect(Object.keys(OWNED).length).toBe(8)
        expect(Object.keys(OWNED).filter((key) => !(key in siteEn))).toEqual([])
        expect(Object.keys(OWNED).filter((key) => screenOf(key) !== 'shell')).toEqual([])
    })

    it('its row says where it changes and sends there, with no «Edit» and no field; a text of the same screen with no owner is edited as before', async () => {
        const { app, text, click, props } = await show({ start: menu(), screen: 'shell' })
        const row = '[data-key="shell.phone.tabBlend"]'
        expect(app.querySelector(row)?.className).toBe('cms-row owned')
        expect(text(`${row} [data-tag="owned"]`)).toBe('changes in Top and menu')
        expect(text(`${row} [data-act="open-owner"]`)).toBe('Open Top and menu →')
        expect(app.querySelector(`${row} [data-act="edit"]`)).toBeNull()
        expect(text('[data-key="shell.tab.title"] [data-tag="owned"]')).toBe('changes in Icon and tab')
        expect(text('[data-key="shell.logo.title"] [data-act="open-owner"]')).toBe('Open Identity and brand →')
        expect(text('[data-key="shell.phone.appName"] [data-tag="owned"]')).toBe('changes in Identity and brand')
        expect(app.querySelector('[data-key="shell.menu.open"]')?.className).toBe('cms-row')
        expect(app.querySelector('[data-key="shell.menu.open"] [data-act="edit"]')).not.toBeNull()
        await click(`${row} [data-act="open-owner"]`)
        expect(props.went.at(-1)).toEqual({ path: 'menu', replace: true })
        expect(app.querySelector('.cms')?.getAttribute('data-section')).toBe('menu')
        // there, and only there, it is a field
        expect(app.querySelector('[data-field="shell.phone.tabBlend"] [data-lang="pt"] input.ak-input')).not.toBeNull()
    })

    it('the approval of its Portuguese stays in «Texts»', async () => {
        const { app, click, text, props } = await show({ start: menu(), screen: 'shell' })
        expect(text('[data-key="shell.phone.tabBlend"] [data-tag="pending"]')).toBe('waiting for you')
        await click('[data-key="shell.phone.tabBlend"] [data-act="approve"]')
        expect(props.store.approved.at(-1)).toContain('shell.phone.tabBlend')
        expect(app.querySelector('[data-key="shell.phone.tabBlend"] [data-tag="pending"]')).toBeNull()
        expect(app.querySelector('[data-key="shell.phone.tabBlend"]')?.className).toBe('cms-row owned')
    })

    it('the search finds it, on its screen, and the row sends to the owner there too', async () => {
        const { text, search, keys } = await show({ start: menu() })
        await search('mistura')
        expect(keys()).toEqual(['blend.title', 'shell.phone.tabBlend'])
        expect(text('[data-group="shell"] [data-key="shell.phone.tabBlend"] [data-act="open-owner"]')).toBe('Open Top and menu →')
    })

    it('«Menu and frame» opens with the note of who owns what, the three screens named in bold; a screen with no note has none', async () => {
        const { app, text, all, click } = await show({ start: menu(), screen: 'shell' })
        expect(text('[data-note="shell"]')).toBe('Eight texts here have a screen of their own in the Painel: the name of the app (Identity and brand), the title of the tab (Icon and tab) and the five names of the menu (Top and menu). They show here so the search finds them; they change there.')
        expect(all('[data-note="shell"] b')).toEqual(['Identity and brand', 'Icon and tab', 'Top and menu'])
        await click('[data-fold="panel"]')
        await click('.tx-list [data-screen="panelMenu"]')
        expect(text('[data-note="panelMenu"]')).toBe('The labels and the hints of the screen Top and menu of the Painel. The names of the menu of the app are in Menu and frame.')
        await click('[data-fold="app"]') // folded: it holds neither the screen on view nor something waiting
        await click('.tx-list [data-screen="albums"]')
        expect(app.querySelector('.tx-note')).toBeNull()
    })
})
