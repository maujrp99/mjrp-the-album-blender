/**
 * F100 TASK-05 (REQ-05; UAT-335): «Topo e menu» in the Painel: the ORDER of the five stops of the app's menu, saved in the
 * published identity the bars read, and their names in English and Portuguese (one list for the bar of the computer and the
 * bar of the phone), saved as the published texts they are; the bar as it reads; one «Descartar · Salvar» for both.
 */
import { afterEach, describe, expect, it } from 'vitest'
import { PanelShell, type PanelProps } from '../../../public/js/screens/admin/PanelShell'
import { DESK_KEY, DESK_KEYS, STOP_KEY, STOP_KEYS, moved, takenTo } from '../../../public/js/screens/admin/MenuSection'
import { PHONE_TABS, tabsIn } from '../../../public/js/shell/phoneTabs'
import { STOPS } from '../../../shared/content/identity.js'
import { renderScreen, type RenderedScreen } from '../../support/renderScreen'
import { CODE, identityRead, panelProps, stored, type, type PropsOptions } from './support'

const NAMES = {
    en: { 'shell.phone.tabStart': 'Create', 'shell.phone.tabAlbums': 'Albums', 'shell.phone.tabBlend': 'Blend', 'shell.phone.tabPlaylists': 'Playlists', 'shell.phone.tabInventory': 'Inventory',
        'shell.nav.start': 'Create', 'shell.nav.albums': 'Albums', 'shell.nav.blend': 'Blend', 'shell.nav.playlists': 'Playlists', 'shell.nav.inventory': 'Inventory' },
    pt: { 'shell.phone.tabStart': 'Criar', 'shell.phone.tabAlbums': 'Álbuns', 'shell.phone.tabBlend': 'Mistura', 'shell.phone.tabPlaylists': 'Playlists', 'shell.phone.tabInventory': 'Acervo',
        'shell.nav.start': 'Criar', 'shell.nav.albums': 'Álbuns', 'shell.nav.blend': 'Mistura', 'shell.nav.playlists': 'Playlists', 'shell.nav.inventory': 'Acervo' },
}
const WITH = { en: { ...CODE.en, ...NAMES.en }, pt: { ...CODE.pt, ...NAMES.pt } }
const start = () => stored({ sources: { code: WITH, published: { en: {}, pt: {} }, approved: Object.keys(WITH.en) } })

let open: RenderedScreen | null = null
afterEach(async () => { await open?.leave(); open = null })

async function show(options: PropsOptions = {}) {
    const props = panelProps({ section: 'menu', start: start(), ...options })
    open = await renderScreen<PanelProps>(PanelShell, props, { screen: 'admin' })
    const app = open.app
    const act = open.act
    const click = (selector: string) => act(async () => { (app.querySelector(selector) as HTMLElement).click(); await Promise.resolve() })
    const bar = (locale: string, kind = 'desk') => [...app.querySelectorAll(`[data-bar-lang="${locale}"][data-bar-kind="${kind}"] li`)].map((item) => item.textContent)
    const order = () => app.querySelector('.cms-order')?.getAttribute('data-order')
    return { props, app, act, click, bar, order }
}

describe('the order of the stops (F100, REQ-05)', () => {
    it('the stops the Painel orders and names are the very stops of the bars, and the bars take an order that is every stop once', () => {
        expect(Object.keys(STOP_KEY)).toEqual([...STOPS])
        expect(Object.keys(STOP_KEY)).toEqual(PHONE_TABS.map((tab) => tab.id))
        expect([...STOP_KEYS]).toEqual(PHONE_TABS.map((tab) => tab.labelKey))
        expect([...DESK_KEYS]).toEqual(['shell.nav.start', 'shell.nav.albums', 'shell.nav.blend', 'shell.nav.playlists', 'shell.nav.inventory'])
        expect(Object.keys(DESK_KEY)).toEqual([...STOPS])
        expect(tabsIn(['inventory', 'home', 'albums', 'blend', 'playlists']).map((tab) => tab.id)).toEqual(['inventory', 'home', 'albums', 'blend', 'playlists'])
        for (const bad of [['home'], ['home', 'home', 'albums', 'blend', 'playlists'], ['home', 'albums', 'blend', 'playlists', 'admin'], []]) expect(tabsIn(bad)).toBe(PHONE_TABS)
    })

    it('a stop moves one place up or down, and stays at an end', () => {
        expect(moved(STOPS, 'albums', -1)).toEqual(['albums', 'home', 'blend', 'playlists', 'inventory'])
        expect(moved(STOPS, 'albums', 1)).toEqual(['home', 'blend', 'albums', 'playlists', 'inventory'])
        expect(moved(STOPS, 'home', -1)).toEqual([...STOPS])
        expect(moved(STOPS, 'inventory', 1)).toEqual([...STOPS])
    })

    it('a stop dragged to the place of another takes it, and the rows have the handle to drag (UAT-339)', async () => {
        expect(takenTo(STOPS, 'inventory', 'albums')).toEqual(['home', 'inventory', 'albums', 'blend', 'playlists'])
        expect(takenTo(STOPS, 'home', 'playlists')).toEqual(['albums', 'blend', 'playlists', 'home', 'inventory'])
        expect(takenTo(STOPS, 'blend', 'blend')).toEqual([...STOPS])
        const { app } = await show()
        const rows = [...app.querySelectorAll('.cms-order-row')]
        expect(rows).toHaveLength(5)
        for (const row of rows) { expect(row.getAttribute('draggable')).toBe('true'); expect(row.querySelector('[data-act="stop-grip"]')).not.toBeNull() }
    })

    it('shows the order that is live, each stop with its place and its name in Portuguese and English, ↑ off at the top and ↓ off at the foot', async () => {
        const { app, order } = await show({ identity: { start: identityRead({ order: ['albums', 'home', 'blend', 'playlists', 'inventory'] }, 3) } })
        expect(order()).toBe('albums home blend playlists inventory')
        expect([...app.querySelectorAll('.cms-order-row')].map((row) => row.textContent?.replace(/[↑↓]/g, ''))).toEqual(['1ÁlbunsAlbums', '2CriarCreate', '3MisturaBlend', '4PlaylistsPlaylists', '5AcervoInventory'])
        expect((app.querySelector('[data-stop="albums"] [data-act="stop-up"]') as HTMLButtonElement).disabled).toBe(true)
        expect((app.querySelector('[data-stop="inventory"] [data-act="stop-down"]') as HTMLButtonElement).disabled).toBe(true)
        expect(app.querySelector('[data-order-said]')?.getAttribute('data-order-said')).toBe('0')
    })

    it('moving a stop marks the rows out of their saved place, says so, changes the bar sample, and «Save» in the top bar puts the order live', async () => {
        const { app, click, bar, order, props } = await show()
        await click('[data-stop="inventory"] [data-act="stop-up"]')
        expect(order()).toBe('home albums blend inventory playlists')
        expect([...app.querySelectorAll('.cms-order-row[data-moved]')].map((row) => row.getAttribute('data-stop'))).toEqual(['inventory', 'playlists'])
        expect(app.querySelector('[data-order-said]')?.textContent).toContain('Acervo, Playlists')
        expect(bar('pt')).toEqual(['Criar', 'Álbuns', 'Mistura', 'Acervo', 'Playlists'])
        expect(app.querySelector('.ak-top > .cms-bar')?.getAttribute('data-unsaved')).toBe('1')
        await click('.ak-top [data-act="save"]')
        expect(props.identity.store.saves.map((save) => [save.loadedRev, save.value.order.join(' ')])).toEqual([[0, 'home albums blend inventory playlists']])
        expect(app.querySelector('[data-identity-state="saved"]')?.textContent).toBe('✓ Saved and live: the order of the menu.')
        expect(app.querySelectorAll('.cms-order-row[data-moved]')).toHaveLength(0)
        expect(app.querySelector('.ak-top > .cms-bar')?.getAttribute('data-unsaved')).toBe('0')
    })

    it('«Discard» puts the order back; an order saved elsewhere in between is not overwritten: the Painel takes the live one and says so', async () => {
        const theirs = { status: 'conflict' as const, rev: 4, value: identityRead({ order: ['blend', 'home', 'albums', 'playlists', 'inventory'] }).value }
        const { app, click, order, props } = await show({ identity: { answer: async () => theirs } })
        await click('[data-stop="home"] [data-act="stop-down"]')
        await click('.ak-top [data-act="discard"]')
        expect(order()).toBe('home albums blend playlists inventory')
        await click('[data-stop="home"] [data-act="stop-down"]')
        await click('.ak-top [data-act="save"]')
        expect(app.querySelector('[data-identity-state="conflict"]')).not.toBeNull()
        expect(order()).toBe('blend home albums playlists inventory')
        expect(props.identity.store.saves).toHaveLength(1)
    })
})

describe('the names of the stops (F100, REQ-05)', () => {
    it('each stop has a field with its name, in English and Portuguese, never the key of the text', async () => {
        const { app } = await show()
        expect(app.querySelector('.ak-nav a[aria-current="page"]')?.textContent).toBe('Top and menu')
        const fields = [...app.querySelectorAll('[data-block="menu-names"] [data-field]')]
        // UAT-339: one field for the computer's bar and one for the phone's, for each stop, in the order of the menu
        expect(fields.map((field) => field.getAttribute('data-field'))).toEqual(['home', 'albums', 'blend', 'playlists', 'inventory'].flatMap((stop) => [DESK_KEY[stop], STOP_KEY[stop]]))
        expect(fields.map((field) => field.querySelector('.cms-named-h b')?.textContent)).toEqual(
            ['Criar', 'Álbuns', 'Mistura', 'Playlists', 'Acervo'].flatMap((name) => [`${name} · on the computer`, `${name} · on the phone`])) // UAT-338: the stop's name in Portuguese, not «Stop «Create»»
        expect(app.querySelector('[data-block="menu-names"]')?.textContent).not.toContain('shell.phone')
        expect(app.querySelectorAll('.cms-bar')).toHaveLength(1)
    })

    it('a new name shows on the bar sample at once and is saved as the published text it is by one click on «Save», which says «saved and live» (F105)', async () => {
        const { app, act, click, bar, props } = await show()
        await act(() => type(app.querySelector('[data-field="shell.phone.tabInventory"] [data-lang="pt"] input.ak-input') as HTMLInputElement, 'Coleção'))
        expect(bar('pt', 'phone')).toEqual(['Criar', 'Álbuns', 'Mistura', 'Playlists', 'Coleção'])
        expect(bar('pt')).toEqual(['Criar', 'Álbuns', 'Mistura', 'Playlists', 'Acervo']) // the computer's bar did not change (UAT-339)
        await click('[data-act="save"]')
        expect(props.store.saves).toEqual([{ locale: 'pt', loadedRev: 5, edits: { 'shell.phone.tabInventory': 'Coleção' } }])
        expect(app.querySelector('[data-state="saved"] b')?.textContent).toBe('✓ Saved and live: 1 text.')
        expect(props.identity.store.saves).toEqual([])
    })
})

describe('a name for the computer and a name for the phone (UAT-339)', () => {
    it('the name of the computer is its own text: changing it does not touch the phone, and both bars of both languages show on «Como fica»', async () => {
        const { app, act, click, bar, props } = await show()
        await act(() => type(app.querySelector('[data-field="shell.nav.blend"] [data-lang="pt"] input.ak-input') as HTMLInputElement, 'Misturar'))
        expect(bar('pt')).toEqual(['Criar', 'Álbuns', 'Misturar', 'Playlists', 'Acervo'])
        expect(bar('pt', 'phone')).toEqual(['Criar', 'Álbuns', 'Mistura', 'Playlists', 'Acervo'])
        expect(bar('en')).toEqual(['Create', 'Albums', 'Blend', 'Playlists', 'Inventory'])
        expect([...app.querySelectorAll('[data-bar-lang]')].map((list) => list.getAttribute('aria-label'))).toEqual(['English · Computer', 'Portuguese · Computer', 'English · Phone', 'Portuguese · Phone'])
        await click('[data-act="save"]')
        expect(props.store.saves).toEqual([{ locale: 'pt', loadedRev: 5, edits: { 'shell.nav.blend': 'Misturar' } }])
    })

    it('the names of the computer belong to this screen in «Textos» (one owner per text) and each stop of the code has both', () => {
        for (const stop of STOPS) { expect(DESK_KEY[stop]).toMatch(/^shell\.nav\./); expect(STOP_KEY[stop]).toMatch(/^shell\.phone\.tab/) }
        expect(new Set([...DESK_KEYS, ...STOP_KEYS]).size).toBe(10)
    })
})
