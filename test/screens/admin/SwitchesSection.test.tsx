/**
 * F93 TASK-01 (REQ-01, REQ-02, REQ-08): «Funções» in the Painel: one card per switch of the closed list, with what it does,
 * where it shows and what it is in production; turning one on or off asks first and is live at the answer; the second lock
 * of the Discogs values (the server's) is on the card; «could not be read» is never drawn as off.
 */
import { afterEach, describe, expect, it } from 'vitest'
import { PanelShell, type PanelProps } from '../../../public/js/screens/admin/PanelShell'
import { statesOf, switchesOf } from '../../../public/js/screens/admin/switchesStore'
import { renderScreen, type RenderedScreen } from '../../support/renderScreen'
import { panelProps, type PropsOptions } from './support'

let open: RenderedScreen | null = null
afterEach(async () => { await open?.leave(); open = null })

async function show(options: PropsOptions = {}) {
    const props = panelProps({ section: 'switches', ...options })
    open = await renderScreen<PanelProps>(PanelShell, props, { screen: 'admin' })
    const app = open.app
    const act = open.act
    const click = (selector: string) => act(() => { (app.querySelector(selector) as HTMLElement).click() })
    const card = (id: string) => app.querySelector(`[data-switch="${id}"]`) as HTMLElement
    return { props, app, act, click, card }
}

describe('«Funções» in the Painel (F93, REQ-01)', () => {
    it('is a section of the side menu with one card per switch of the closed list, each with what it does, where it shows and what the person sees with it off', async () => {
        const { app, card } = await show({ switches: { start: { discogsValues: true }, rev: 3, lock: 'on' } })
        expect(app.querySelector('.ak-nav a[aria-current="page"]')?.textContent).toBe('Switches')
        expect(app.querySelector('h1')?.firstChild?.textContent).toBe('Switches (on and off)')
        expect([...app.querySelectorAll('[data-switch]')].map((entry) => entry.getAttribute('data-switch'))).toEqual(['discogsValues', 'usageMeasurement', 'portugueseForAll'])
        expect([...card('discogsValues').querySelectorAll('dt')].map((term) => term.textContent)).toEqual(['What it does', 'Where it shows', 'Turned off, the person sees', 'For whom'])
        expect([...card('usageMeasurement').querySelectorAll('dt')].map((term) => term.textContent)).toEqual(['What it does', 'Where it shows', 'Turned off, the person sees'])
        // the state in production: what was read, else the default of the key (the measurement follows the build unless turned off)
        expect([...app.querySelectorAll('[data-switch]')].map((entry) => entry.getAttribute('data-state'))).toEqual(['on', 'on', 'off'])
        expect(card('discogsValues').querySelector('[data-switch-tag]')?.textContent).toBe('on in production')
        expect(card('discogsValues').querySelector('[role="switch"]')?.getAttribute('aria-checked')).toBe('true')
    })

    it('one click turns a switch off, with no question before: it saves that one key, it is live, and the card says «saved and live» (F105, REQ-01, REQ-02)', async () => {
        const { click, card, app, props } = await show({ switches: { start: { discogsValues: true }, rev: 3, lock: 'on' } })
        await click('[data-switch="discogsValues"] [data-act="switch-toggle"]')
        expect(app.querySelector('[data-switch-ask], [data-act="switch-confirm"], [data-act="switch-cancel"]')).toBeNull()
        expect(card('discogsValues').querySelector('[data-switch-save="saved"]')?.textContent).toBe('✓ Saved and live: «Discogs values» is off. It leaves for everybody at the next opening of the site (the server, within 1 minute). You can turn it back on here.')
        expect(props.switches.store.saves).toEqual([{ loadedRev: 3, id: 'discogsValues', on: false }])
        expect(card('discogsValues').getAttribute('data-state')).toBe('off')
        expect(card('discogsValues').querySelector('[data-switch-save]')?.getAttribute('data-switch-save')).toBe('saved')
        expect(card('discogsValues').querySelector('[data-switch-tag]')?.textContent).toBe('off in production')
        // the server is asked again after the save: the second lock follows
        expect(props.switches.store.asked).toBe(2)
    })

    it('one click turns one on too, and the next save follows the rev of the one before', async () => {
        const { click, card, props } = await show()
        await click('[data-switch="discogsValues"] [data-act="switch-toggle"]')
        expect(card('discogsValues').querySelector('[data-switch-save="saved"]')?.textContent).toContain('Saved and live: «Discogs values» is on.')
        await click('[data-switch="usageMeasurement"] [data-act="switch-toggle"]')
        expect(props.switches.store.saves).toEqual([{ loadedRev: 0, id: 'discogsValues', on: true }, { loadedRev: 1, id: 'usageMeasurement', on: false }])
    })

    it('the second lock of the Discogs values is on the card: what the server answers, and «unknown» is never drawn as off (REQ-08)', async () => {
        for (const [lock, warned] of [['on', false], ['off', true], ['unknown', true], ['no_answer', true]] as const) {
            const { card } = await show({ switches: { start: { discogsValues: true }, lock } })
            const line = card('discogsValues').querySelector('[data-switch-lock]') as HTMLElement
            expect(line.getAttribute('data-switch-lock')).toBe(lock)
            expect(line.classList.contains('warn')).toBe(warned)
            expect(card('usageMeasurement').querySelector('[data-switch-lock]')).toBeNull()
            await open?.leave(); open = null
        }
        const { card } = await show({ switches: { start: { discogsValues: true }, lock: 'unknown' } })
        expect(card('discogsValues').querySelector('[data-switch-lock]')?.textContent).toContain('Not the same as off')
    })

    it('a key stored in a shape the validator refuses is «could not be read», not off; the others go on', async () => {
        const { card } = await show({ switches: { start: { discogsValues: 'yes', usageMeasurement: false } } })
        expect(card('discogsValues').getAttribute('data-state')).toBe('unknown')
        expect(card('discogsValues').querySelector('[data-switch-tag]')?.textContent).toBe('could not be read')
        expect(card('usageMeasurement').getAttribute('data-state')).toBe('off')
    })

    it('a read that fails says so, with the way to read again, and draws no switch', async () => {
        const { app } = await show({ switches: { unread: true } })
        expect(app.querySelector('[data-read="failed"]')).not.toBeNull()
        expect(app.querySelector('[data-switch]')).toBeNull()
    })

    it('a save that fails, or that finds another save in between, changes nothing and says so', async () => {
        const failing = await show({ switches: { start: { discogsValues: true }, answer: async () => { throw new Error('unavailable') } } })
        await failing.click('[data-switch="discogsValues"] [data-act="switch-toggle"]')
        expect(failing.card('discogsValues').querySelector('[data-switch-save]')?.getAttribute('data-switch-save')).toBe('failed')
        expect(failing.card('discogsValues').getAttribute('data-state')).toBe('on')
        await open?.leave(); open = null

        const other = await show({ switches: { start: { discogsValues: true }, rev: 2, answer: async () => ({ status: 'conflict', rev: 3, switches: { discogsValues: true, usageMeasurement: false } }) } })
        await other.click('[data-switch="discogsValues"] [data-act="switch-toggle"]')
        expect(other.card('discogsValues').querySelector('[data-switch-save]')?.getAttribute('data-switch-save')).toBe('conflict')
        expect(other.card('usageMeasurement').getAttribute('data-state')).toBe('off') // what is live now
    })

    it('«Portuguese for everybody» is shown and not turned: it closes nothing until the owner decides', async () => {
        const { card } = await show()
        expect((card('portugueseForAll').querySelector('[role="switch"]') as HTMLButtonElement).disabled).toBe(true)
        expect((card('discogsValues').querySelector('[role="switch"]') as HTMLButtonElement).disabled).toBe(false)
    })

    it('the overview says how many are on, and opens the section', async () => {
        const { app } = await show({ section: '', switches: { start: { discogsValues: true } } })
        const area = [...(app.querySelector('[data-area="switches"]')?.children ?? [])].map((part) => part.textContent)
        expect(area).toEqual(['Switches', '2 on', 'Open →'])
    })
})

describe('the switches as the Painel reads them', () => {
    it('no document is every key at its default; the map out of shape is all unknown', () => {
        expect(switchesOf({ exists: false })).toEqual({ states: { discogsValues: 'off', usageMeasurement: 'on', portugueseForAll: 'off' }, rev: 0 })
        expect(statesOf('nonsense')).toEqual({ discogsValues: 'unknown', usageMeasurement: 'unknown', portugueseForAll: 'unknown' })
        expect(switchesOf({ exists: true, data: { rev: 4, switches: { portugueseForAll: true, madeUp: true } } })).toEqual({ states: { discogsValues: 'off', usageMeasurement: 'on', portugueseForAll: 'on' }, rev: 4 })
    })
})

describe('the candidates line (UAT-346)', () => {
    it('has the title in bold, apart from the list of candidates', async () => {
        const { app } = await show()
        const later = app.querySelector('.cms-feat-later') as HTMLElement
        expect(later.querySelector('b')?.textContent).toBe('Candidates for a switch later')
        expect(later.textContent).toContain(': ')
    })
})
