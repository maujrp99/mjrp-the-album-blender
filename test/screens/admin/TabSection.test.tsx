/**
 * F100 TASK-03 (REQ-03; UAT-335): «Ícone e aba» in the Painel: one band per tab (the app, the entry page, this Painel), each
 * with its title in English and Portuguese and the sample of the tab following what is typed; the icon the owner sends. The
 * title of the app's tab is a published text; the other two titles and the icon are in the published identity.
 */
import { afterEach, describe, expect, it } from 'vitest'
import { PanelShell, type PanelProps } from '../../../public/js/screens/admin/PanelShell'
import { renderScreen, type RenderedScreen } from '../../support/renderScreen'
import { CODE, identityRead, panelProps, stored, type, type PropsOptions } from './support'

const TITLED = {
    en: { ...CODE.en, 'shell.tab.title': 'MJRP The Album Blender - Playlist Generator' },
    pt: { ...CODE.pt, 'shell.tab.title': 'MJRP The Album Blender - Playlist Generator' },
}
const start = () => stored({ sources: { code: TITLED, published: { en: {}, pt: {} }, approved: Object.keys(TITLED.en) } })
const PNG = 'data:image/png;base64,iVBORw=='

let open: RenderedScreen | null = null
afterEach(async () => { await open?.leave(); open = null })

async function show(options: PropsOptions = {}) {
    const props = panelProps({ section: 'tab', start: start(), ...options })
    open = await renderScreen<PanelProps>(PanelShell, props, { screen: 'admin' })
    const app = open.app
    const act = open.act
    const click = (selector: string) => act(async () => { (app.querySelector(selector) as HTMLElement).click(); await Promise.resolve() })
    const sample = (band: string, locale: string) => app.querySelector(`[data-band="${band}"] [data-tab-sample="${locale}"] .ak-tab span`)?.textContent
    const pick = (file: File) => act(async () => {
        const input = app.querySelector('[data-act="upload-icon"] input[type="file"]') as HTMLInputElement
        Object.defineProperty(input, 'files', { configurable: true, value: [file] })
        input.dispatchEvent(new Event('change', { bubbles: true }))
        await new Promise((resolve) => setTimeout(resolve, 40))
    })
    return { props, app, act, click, sample, pick }
}

describe('«Ícone e aba» (F100, REQ-03)', () => {
    it('has one band per tab: the app, the entry page and this Painel, each with its sample, dark and light, in the two languages (TAB-01)', async () => {
        const { app, sample } = await show()
        expect(app.querySelector('.ak-nav a[aria-current="page"]')?.textContent).toBe('Icon and tab')
        expect([...app.querySelectorAll('[data-band]')].map((band) => band.getAttribute('data-band'))).toEqual(['app', 'entry', 'panel'])
        // UAT-338: one card per tab, each titled with the tab it is
        expect([...app.querySelectorAll('.ak-blk > .ak-blk-h b')].slice(0, 3).map((title) => title.textContent)).toEqual(["The app's tab", "The entry page's tab", "This Panel's tab"])
        expect(['tab-app', 'tab-entry', 'tab-panel'].map((id) => app.querySelectorAll(`[data-block="${id}"] [data-band]`).length)).toEqual([1, 1, 1])
        expect([...app.querySelectorAll('[data-band="app"] [data-tab-sample="en"] .ak-tab')].map((tab) => tab.className)).toEqual(['ak-tab dark', 'ak-tab light'])
        expect(sample('app', 'en')).toBe('MJRP The Album Blender - Playlist Generator')
        // UAT-338: a blank title shows the title the tab really has (the entry page's own), never the sentence about it
        expect(sample('entry', 'pt')).toBe('The Album Blender — para quem ouve álbuns inteiros')
        expect(sample('entry', 'en')).toBe('The Album Blender — for people who listen to whole albums')
        expect(sample('panel', 'en')).toBe('MJRP The Album Blender - Playlist Generator') // no title of its own: the app's
        expect(app.querySelector('[data-block="tab-app"]')?.textContent).not.toContain('shell.tab.title')
    })

    it('the title of the app\'s tab: the sample follows what is typed, and one click on «Save» sends it as the published text it is and says «saved and live» (F105)', async () => {
        const { app, act, click, sample, props } = await show()
        await act(() => type(app.querySelector('[data-field="shell.tab.title"] [data-lang="pt"] input.ak-input') as HTMLInputElement, 'The Album Blender · playlists'))
        expect(sample('app', 'pt')).toBe('The Album Blender · playlists')
        expect(sample('app', 'en')).toBe('MJRP The Album Blender - Playlist Generator')
        await click('[data-act="save"]')
        expect(props.store.saves).toEqual([{ locale: 'pt', loadedRev: 5, edits: { 'shell.tab.title': 'The Album Blender · playlists' } }])
        expect(app.querySelector('[data-state="saved"] b')?.textContent).toBe('✓ Saved and live: 1 text.')
    })

    it('the titles of the tabs of the entry page and of the Painel are saved in the published identity, from the top bar (UAT-335)', async () => {
        const { app, act, click, sample, props } = await show()
        await act(() => type(app.querySelector('[data-title="entryTitle"] [data-lang="pt"] input') as HTMLInputElement, 'The Album Blender — álbuns inteiros'))
        await act(() => type(app.querySelector('[data-title="panelTitle"] [data-lang="en"] input') as HTMLInputElement, 'Panel · The Album Blender'))
        expect(sample('entry', 'pt')).toBe('The Album Blender — álbuns inteiros')
        expect(sample('panel', 'en')).toBe('Panel · The Album Blender')
        expect(app.querySelector('.ak-top > .cms-bar')?.getAttribute('data-unsaved')).toBe('2')
        await click('.ak-top [data-act="save"]')
        expect(props.identity.store.saves.map((save) => [save.value.entryTitle, save.value.panelTitle])).toEqual([[{ en: '', pt: 'The Album Blender — álbuns inteiros' }, { en: 'Panel · The Album Blender', pt: '' }]])
        expect(props.store.saves).toEqual([])
        expect(app.querySelector('[data-identity-state="saved"]')?.textContent).toBe("✓ Saved and live: the tab's title on the entry page · the tab's title in the Panel.")
        expect((app.querySelector('[data-title="entryTitle"] input') as HTMLInputElement).maxLength).toBe(120)
    })

    it('«Send another icon»: only a PNG that fits; it is on the three samples at once and goes live at the save (UAT-335; TAB-02)', async () => {
        const { app, click, pick, props } = await show()
        expect(app.querySelector('[data-image="icon"] img')?.getAttribute('src')).toMatch(/favicon.*\.png$/) // the site's own file, imported (UAT-337)
        expect(app.querySelector('[data-image="icon"] img')?.getAttribute('src')).toBe(app.querySelector('[data-tab-sample] .ak-tab img')?.getAttribute('src'))
        await pick(new File([new Uint8Array(8)], 'icon.jpg', { type: 'image/jpeg' }))
        expect(app.querySelector('[data-image-refused="type"]')?.textContent).toBe('That file will not do: only PNG.')
        await pick(new File([new Uint8Array(90_000)], 'huge.png', { type: 'image/png' }))
        expect(app.querySelector('[data-image-refused="size"]')?.textContent).toBe('The file is too large: up to 73 kB.')
        await pick(new File([new Uint8Array([137, 80, 78, 71])], 'icon.png', { type: 'image/png' }))
        expect([...app.querySelectorAll('[data-tab-sample] .ak-tab img')].every((image) => image.getAttribute('src') === PNG)).toBe(true)
        await click('.ak-top [data-act="save"]')
        expect(props.identity.store.saves.map((save) => save.value.icon)).toEqual([PNG])
    })

    it('shows what is live: the titles and the icon the identity already has', async () => {
        const { app, sample } = await show({ identity: { start: identityRead({ icon: PNG, panelTitle: { en: 'Panel', pt: 'Painel' } }, 2) } })
        expect(sample('panel', 'pt')).toBe('Painel')
        expect(app.querySelector('[data-image="icon"] img')?.getAttribute('src')).toBe(PNG)
        expect(app.querySelector('[data-image="icon"] [data-image-state]')?.textContent).toBe('sent by you')
        expect([...app.querySelectorAll('[data-when]')].map((line) => line.getAttribute('data-when'))).toEqual(['title', 'icon', 'others'])
    })
})

describe('the title a blank entry tab shows (UAT-338)', () => {
    it('is the title of the entry page itself, in both languages', async () => {
        const { COPY } = await import('../../../public/splash/copy.js')
        const { sample } = await show()
        expect(sample('entry', 'pt')).toBe(COPY.pt['meta.title'])
        expect(sample('entry', 'en')).toBe(COPY.en['meta.title'])
    })
})
