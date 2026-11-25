/**
 * F100 TASK-03 (REQ-03): «Ícone e aba» in the Painel: the title of the browser's tab in English and Portuguese, saved as the
 * published text it is, with the sample of the tab following what is typed; the icon, which changes only in a delivery.
 */
import { afterEach, describe, expect, it } from 'vitest'
import { PanelShell, type PanelProps } from '../../../public/js/screens/admin/PanelShell'
import { renderScreen, type RenderedScreen } from '../../support/renderScreen'
import { CODE, panelProps, stored, type, type PropsOptions } from './support'

const TITLED = {
    en: { ...CODE.en, 'shell.tab.title': 'MJRP The Album Blender - Playlist Generator' },
    pt: { ...CODE.pt, 'shell.tab.title': 'MJRP The Album Blender - Playlist Generator' },
}
const start = () => stored({ sources: { code: TITLED, published: { en: {}, pt: {} }, approved: Object.keys(TITLED.en) } })

let open: RenderedScreen | null = null
afterEach(async () => { await open?.leave(); open = null })

async function show(options: PropsOptions = {}) {
    const props = panelProps({ section: 'tab', start: start(), ...options })
    open = await renderScreen<PanelProps>(PanelShell, props, { screen: 'admin' })
    const app = open.app
    const act = open.act
    const click = (selector: string) => act(() => { (app.querySelector(selector) as HTMLElement).click() })
    return { props, app, act, click }
}

describe('«Ícone e aba» (F100, REQ-03)', () => {
    it('is a section of the side menu, with the title of the tab in English and Portuguese and the sample of the tab, dark and light', async () => {
        const { app } = await show()
        expect(app.querySelector('.ak-nav a[aria-current="page"]')?.textContent).toBe('Icon and tab')
        expect([...app.querySelectorAll('[data-block="tab-title"] [data-field]')].map((field) => field.getAttribute('data-field'))).toEqual(['shell.tab.title'])
        expect(app.querySelector('[data-block="tab-title"] .cms-named-h b')?.textContent).toBe('Title of the tab')
        expect(app.querySelector('[data-block="tab-title"]')?.textContent).not.toContain('shell.tab.title')
        const samples = [...app.querySelectorAll('[data-tab-sample]')]
        expect(samples.map((sample) => sample.getAttribute('data-tab-sample'))).toEqual(['en', 'pt'])
        expect([...samples[0].querySelectorAll('.ak-tab')].map((tab) => tab.className)).toEqual(['ak-tab dark', 'ak-tab light'])
        expect(samples[0].querySelector('.ak-tab span')?.textContent).toBe('MJRP The Album Blender - Playlist Generator')
        expect(samples[0].querySelector('.ak-tab img')?.getAttribute('src')).toBe('/favicon.png')
    })

    it('the sample follows what is typed, and the save sends the title as the published text it is', async () => {
        const { app, act, click, props } = await show()
        await act(() => type(app.querySelector('[data-field="shell.tab.title"] [data-lang="pt"] input.ak-input') as HTMLInputElement, 'The Album Blender · playlists'))
        expect(app.querySelector('[data-tab-sample="pt"] .ak-tab span')?.textContent).toBe('The Album Blender · playlists')
        expect(app.querySelector('[data-tab-sample="en"] .ak-tab span')?.textContent).toBe('MJRP The Album Blender - Playlist Generator')
        await click('[data-act="save"]')
        await click('[data-act="save-confirm"]')
        expect(props.store.saves).toEqual([{ locale: 'pt', loadedRev: 5, edits: { 'shell.tab.title': 'The Album Blender · playlists' } }])
    })

    it('says when each thing counts, and uploads no icon from here', async () => {
        const { app } = await show()
        expect([...app.querySelectorAll('[data-when]')].map((line) => line.getAttribute('data-when'))).toEqual(['title', 'icon', 'others'])
        expect(app.querySelector('[data-block="tab-icon"] img')?.getAttribute('src')).toBe('/favicon.png')
        expect(app.querySelector('[data-block="tab-icon"] input[type="file"]')).toBeNull()
    })
})
