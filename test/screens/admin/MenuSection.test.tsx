/**
 * F100 TASK-05 (REQ-05): «Topo e menu» in the Painel: the names of the five stops of the app's menu (one list for the bar of
 * the computer and the bar of the phone), in English and Portuguese, saved as the published texts they are, and the bar as
 * it reads. The order of the stops is still the code's, and the screen says so.
 */
import { afterEach, describe, expect, it } from 'vitest'
import { PanelShell, type PanelProps } from '../../../public/js/screens/admin/PanelShell'
import { STOP_KEYS } from '../../../public/js/screens/admin/MenuSection'
import { PHONE_TABS } from '../../../public/js/shell/phoneTabs'
import { renderScreen, type RenderedScreen } from '../../support/renderScreen'
import { CODE, panelProps, stored, type, type PropsOptions } from './support'

const NAMES = {
    en: { 'shell.phone.tabStart': 'Create', 'shell.phone.tabAlbums': 'Albums', 'shell.phone.tabBlend': 'Blend', 'shell.phone.tabPlaylists': 'Playlists', 'shell.phone.tabInventory': 'Inventory' },
    pt: { 'shell.phone.tabStart': 'Criar', 'shell.phone.tabAlbums': 'Álbuns', 'shell.phone.tabBlend': 'Mistura', 'shell.phone.tabPlaylists': 'Playlists', 'shell.phone.tabInventory': 'Acervo' },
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
    const click = (selector: string) => act(() => { (app.querySelector(selector) as HTMLElement).click() })
    const bar = (locale: string) => [...app.querySelectorAll(`[data-bar-lang="${locale}"] li`)].map((item) => item.textContent)
    return { props, app, act, click, bar }
}

describe('«Topo e menu» (F100, REQ-05)', () => {
    it('edits the very names the bars of the app read, in their order', () => {
        expect([...STOP_KEYS]).toEqual(PHONE_TABS.map((tab) => tab.labelKey))
    })

    it('is a section of the side menu, with the name of each stop in English and Portuguese', async () => {
        const { app } = await show()
        expect(app.querySelector('.ak-nav a[aria-current="page"]')?.textContent).toBe('Top and menu')
        const fields = [...app.querySelectorAll('[data-block="menu-names"] [data-field]')]
        expect(fields.map((field) => field.getAttribute('data-field'))).toEqual([...STOP_KEYS])
        expect(fields.map((field) => field.querySelector('.cms-named-h b')?.textContent)).toEqual(['Stop 1 · Create', 'Stop 2 · Albums', 'Stop 3 · Blend', 'Stop 4 · Playlists', 'Stop 5 · Inventory'])
        expect(app.querySelector('[data-block="menu-names"]')?.textContent).not.toContain('shell.phone')
        expect(app.querySelectorAll('.cms-bar')).toHaveLength(1)
    })

    it('the bar reads as the names on screen, in the order of the code, and the screen says the order comes later', async () => {
        const { app, bar } = await show()
        expect(bar('en')).toEqual(['Create', 'Albums', 'Blend', 'Playlists', 'Inventory'])
        expect(bar('pt')).toEqual(['Criar', 'Álbuns', 'Mistura', 'Playlists', 'Acervo'])
        expect(app.querySelector('[data-order="code"]')?.textContent).toContain('order')
    })

    it('a new name shows on the bar at once and is saved as the published text it is', async () => {
        const { app, act, click, bar, props } = await show()
        await act(() => type(app.querySelector('[data-field="shell.phone.tabInventory"] [data-lang="pt"] input.ak-input') as HTMLInputElement, 'Coleção'))
        expect(bar('pt')).toEqual(['Criar', 'Álbuns', 'Mistura', 'Playlists', 'Coleção'])
        await click('[data-act="save"]')
        await click('[data-act="save-confirm"]')
        expect(props.store.saves).toEqual([{ locale: 'pt', loadedRev: 5, edits: { 'shell.phone.tabInventory': 'Coleção' } }])
    })
})
