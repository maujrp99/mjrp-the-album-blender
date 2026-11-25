/**
 * F100 TASK-02 (REQ-02): «Identidade e marca» in the Painel: the name of the app in English and Portuguese side by side,
 * saved as the published texts it is; the places where the name shows, read from the texts; the places of the code and the
 * mark, which change only in a delivery.
 */
import { afterEach, describe, expect, it } from 'vitest'
import { PanelShell, type PanelProps } from '../../../public/js/screens/admin/PanelShell'
import { handWritten } from '../../../public/js/screens/admin/IdentitySection'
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

    it('a new name is saved as the published text it is, after the confirmation, and «Discard» is there', async () => {
        const { app, act, click, props } = await show()
        await act(() => type(app.querySelector('[data-field="shell.logo.title"] [data-lang="pt"] input.ak-input') as HTMLInputElement, 'O Misturador de Álbuns'))
        expect(app.querySelector('.cms-bar')?.getAttribute('data-unsaved')).toBe('1')
        expect((app.querySelector('[data-act="discard"]') as HTMLButtonElement).disabled).toBe(false)
        await click('[data-act="save"]')
        await click('[data-act="save-confirm"]')
        expect(props.store.saves).toEqual([{ locale: 'pt', loadedRev: 5, edits: { 'shell.logo.title': 'O Misturador de Álbuns' } }])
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
        expect(app.querySelector('[data-block="name-places"] header p')?.textContent).toBe('6 places')
        await click('[data-act="open-place"]')
        expect(props.went.at(-1)).toEqual({ path: 'texts', itemId: 'start', replace: true })
    })

    it('a text is written by hand when it carries the saved name in either language, and the name itself is not', () => {
        const values = toKitValues(start().sources)
        expect(handWritten(values, values).map((place) => place.key)).toEqual(['start.welcome'])
        expect(handWritten({}, {})).toEqual([])
    })

    it('says the mark changes in a delivery: nothing is uploaded from here', async () => {
        const { app } = await show()
        expect(app.querySelector('[data-block="mark"] img.cms-wordmark')).not.toBeNull() // the name in fire, not the app's icon (UAT-336)
        expect(app.querySelector('[data-block="mark"] input[type="file"]')).toBeNull()
        expect(app.querySelector('[data-block="mark"] .ak-hint')?.textContent).toContain('delivery')
    })
})
