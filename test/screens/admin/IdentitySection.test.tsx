/**
 * F100 TASK-02 (REQ-02): «Identidade e marca» in the Painel: the name of the app in English and Portuguese side by side,
 * saved as the published texts it is; the places where the name shows, read from the texts; the places of the code and the
 * mark, which change only in a delivery.
 */
import { afterEach, describe, expect, it } from 'vitest'
import { PanelShell, type PanelProps } from '../../../public/js/screens/admin/PanelShell'
import { handWritten, renamed } from '../../../public/js/screens/admin/IdentitySection'
import { toKitValues } from '../../../public/js/screens/admin/model'
import { renderScreen, type RenderedScreen } from '../../support/renderScreen'
import { CODE, panelProps, stored, type, type PropsOptions } from './support'

const NAMED = {
    en: { ...CODE.en, 'shell.logo.title': 'The Album Blender', 'shell.phone.appName': 'The Album Blender', 'start.welcome': 'Welcome to The Album Blender' },
    pt: { ...CODE.pt, 'shell.logo.title': 'The Album Blender', 'shell.phone.appName': 'The Album Blender', 'start.welcome': 'Boas-vindas ao The Album Blender' },
}
const start = () => stored({ sources: { code: NAMED, published: { en: {}, pt: {} }, approved: Object.keys(NAMED.en) } })

let open: RenderedScreen | null = null
afterEach(async () => { await open?.leave(); open = null })

async function show(options: PropsOptions = {}) {
    const props = panelProps({ section: 'identity', start: start(), ...options })
    open = await renderScreen<PanelProps>(PanelShell, props, { screen: 'admin' })
    const app = open.app
    const act = open.act
    const click = (selector: string) => act(() => { (app.querySelector(selector) as HTMLElement).click() })
    return { props, app, act, click }
}

describe('«Identidade e marca» (F100, REQ-02)', () => {
    it('is a section of the side menu, with the name of the app in English and Portuguese side by side', async () => {
        const { app } = await show()
        expect(app.querySelector('.ak-nav a[aria-current="page"]')?.textContent).toBe('Identity and brand')
        expect(app.querySelector('h1')?.firstChild?.textContent).toBe('Identity and brand')
        const fields = [...app.querySelectorAll('[data-block="app-name"] [data-field]')]
        expect(fields.map((field) => field.getAttribute('data-field'))).toEqual(['shell.logo.title', 'shell.phone.appName'])
        expect([...fields[0].querySelectorAll('.cms-field')].map((cell) => cell.getAttribute('data-lang'))).toEqual(['en', 'pt'])
        // UAT-332: fields with a name, never the rows of «Texts»: no key, no checkbox, no «Approve the Portuguese»
        expect(fields.map((field) => field.querySelector('.cms-named-h b')?.textContent)).toEqual(["The computer's bar (the text of the name's image)", "The phone's bar"])
        expect(app.querySelector('[data-block="app-name"]')?.textContent).not.toContain('shell.')
        expect(app.querySelector('[data-block="app-name"] .cms-row, [data-block="app-name"] input[type="checkbox"], [data-block="app-name"] [data-act="approve"]')).toBeNull()
    })

    it('a new name is saved as the published text it is by one click on «Save», which says «saved and live», and «Discard» is there (F105)', async () => {
        const { app, act, click, props } = await show()
        await act(() => type(app.querySelector('[data-field="shell.logo.title"] [data-lang="pt"] input.ak-input') as HTMLInputElement, 'O Misturador de Álbuns'))
        expect(app.querySelector('.cms-bar')?.getAttribute('data-unsaved')).toBe('1')
        expect((app.querySelector('[data-act="discard"]') as HTMLButtonElement).disabled).toBe(false)
        await click('[data-act="save"]')
        expect(props.store.saves).toEqual([{ locale: 'pt', loadedRev: 5, edits: { 'shell.logo.title': 'O Misturador de Álbuns' } }])
        expect(app.querySelector('[data-state="confirm"]')).toBeNull()
        expect(app.querySelector('[data-state="saved"] b')?.textContent).toBe('✓ Saved and live: 1 text.')
        expect(app.querySelector('[data-state="saved"] .cms-keys')?.textContent).toBe('shell.logo.title')
    })

    it('lists where the name shows: the two that follow it, the texts that write it by hand, and the places of the code', async () => {
        const { app, click, props } = await show()
        const how = (kind: string) => [...app.querySelectorAll(`[data-block="name-places"] [data-how="${kind}"]`)].map((place) => place.getAttribute('data-place'))
        expect(how('follows')).toEqual(['shell.logo.title', 'shell.phone.appName'])
        expect(how('hand')).toEqual(['start.welcome'])
        // UAT-332: a place is named by the screen it is on, never by its key
        expect(app.querySelector('[data-how="hand"] b')?.textContent).toBe('Create')
        expect(app.querySelector('[data-block="name-places"]')?.textContent).not.toContain('start.welcome')
        expect(how('code')).toEqual(['entryPage', 'exports', 'appleMusic'])
        expect(app.querySelector('[data-places-count]')?.textContent).toMatch(/^6 places · /)
        await click('[data-act="open-place"]')
        expect(props.went.at(-1)).toEqual({ path: 'texts', itemId: 'start', replace: true })
    })

    it('a text is written by hand when it carries the saved name in either language, and the name itself is not', () => {
        const values = toKitValues(start().sources)
        expect(handWritten(values, values).map((place) => place.key)).toEqual(['start.welcome'])
        expect(handWritten({}, {})).toEqual([])
    })

    it('«Replace with the name» puts the name being typed in a text that carries the saved one, in the two languages, and it is saved with the name (UAT-335; IDN-02)', async () => {
        const { app, act, click, props } = await show()
        const swap = () => app.querySelector('[data-place="start.welcome"] [data-act="swap-name"]') as HTMLButtonElement
        expect(swap().disabled).toBe(true) // the name did not change: nothing to replace
        for (const locale of ['en', 'pt']) await act(() => type(app.querySelector(`[data-field="shell.logo.title"] [data-lang="${locale}"] input.ak-input`) as HTMLInputElement, 'Blendy'))
        expect(swap().disabled).toBe(false)
        await click('[data-place="start.welcome"] [data-act="swap-name"]')
        expect(app.querySelector('[data-place="start.welcome"] span')?.textContent).toBe('Welcome to Blendy')
        expect(swap().disabled).toBe(true)
        await click('[data-act="save"]')
        expect(props.store.saves).toEqual([
            { locale: 'en', loadedRev: 3, edits: { 'shell.logo.title': 'Blendy', 'start.welcome': 'Welcome to Blendy' } },
            { locale: 'pt', loadedRev: 5, edits: { 'shell.logo.title': 'Blendy', 'start.welcome': 'Boas-vindas ao Blendy' } },
        ])
        expect(renamed('The Album Blender and The Album Blender', 'The Album Blender', 'Blendy')).toBe('Blendy and Blendy')
        expect(renamed('same', 'same', 'same')).toBe('same')
        expect(renamed('text', '', 'x')).toBe('text')
    })

    it('«Send another mark»: a PNG, JPEG or WebP that fits is on screen at once and goes live at the save, inside the published identity (UAT-335; IDN-03)', async () => {
        const { app, click, props } = await show()
        const pick = (file: File) => open!.act(async () => {
            const input = app.querySelector('[data-act="upload-mark"] input[type="file"]') as HTMLInputElement
            Object.defineProperty(input, 'files', { configurable: true, value: [file] })
            input.dispatchEvent(new Event('change', { bubbles: true }))
            await new Promise((resolve) => setTimeout(resolve, 40))
        })
        expect(app.querySelector('[data-image="mark"] [data-image-state]')?.textContent).toBe("the site's file")
        await pick(new File(['<svg/>'], 'mark.svg', { type: 'image/svg+xml' }))
        expect(app.querySelector('[data-image-refused="type"]')?.textContent).toBe('That file will not do: only PNG, JPEG, WEBP.')
        await pick(new File([new Uint8Array(170_000)], 'huge.png', { type: 'image/png' }))
        expect(app.querySelector('[data-image-refused="size"]')?.textContent).toBe('The file is too large: up to 146 kB.')
        expect(props.identity.store.saves).toEqual([])
        await pick(new File([new Uint8Array([137, 80, 78, 71])], 'mark.png', { type: 'image/png' }))
        expect(app.querySelector('[data-image-refused]')).toBeNull()
        expect(app.querySelector('[data-image="mark"] img')?.getAttribute('src')).toBe('data:image/png;base64,iVBORw==')
        expect(app.querySelector('.ak-top > .cms-bar')?.getAttribute('data-unsaved')).toBe('1')
        await click('.ak-top [data-act="save"]')
        expect(props.identity.store.saves.map((save) => save.value.mark)).toEqual(['data:image/png;base64,iVBORw=='])
        expect(app.querySelector('[data-image="mark"] [data-image-state]')?.textContent).toBe('sent by you')
        await click('[data-act="clear-mark"]')
        expect(app.querySelector('[data-image="mark"] img')?.getAttribute('src')).not.toContain('data:')
    })
})
