/**
 * F100 (UAT-335; TAB-01, TAB-02): in the app, the icon the owner sent goes on the browser's tab, and the Painel has the title
 * he gave its tab (shell/pageIdentity.ts, asked by the top bar on every screen).
 */
import { afterEach, describe, expect, it } from 'vitest'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { publishedIdentity } from '../../public/js/services/content/publishedIdentity.js'
import { PANEL_ICON, SITE_ICON, usePanelTitle, usePublishedIcon } from '../../public/js/shell/pageIdentity'
import { codeIdentity } from '../../shared/content/identity.js'

const PNG = 'data:image/png;base64,iVBORw=='
/** The address of the icon as the built page declares it. */
const BUILT = '/assets/favicon-DVBstM4o.png'
function Tab({ locale, path }: { locale: string; path: string }) {
    usePublishedIcon(path)
    return <output data-title="">{usePanelTitle(locale, path)}</output>
}

let root: Root | null = null
afterEach(async () => { await act(async () => { root?.unmount() }); root = null; publishedIdentity.set(codeIdentity()); document.body.innerHTML = ''; document.head.innerHTML = '' })

async function draw(locale: string, path: string) {
    document.head.innerHTML = `<link rel="icon" type="image/png" href="${BUILT}">`
    const host = document.body.appendChild(document.createElement('div'))
    root = createRoot(host)
    await act(async () => { root!.render(<Tab locale={locale} path={path} />) })
    return { title: () => host.querySelector('[data-title]')?.textContent, icon: () => document.querySelector('link[rel="icon"]')?.getAttribute('href') }
}

describe('the tab of the browser, from the published identity', () => {
    it('the icon is the site\'s file, becomes the one the owner sent, and goes back when he takes it away', async () => {
        const { icon } = await draw('en', '/albums')
        expect(icon()).toBe(BUILT)
        await act(async () => { publishedIdentity.set({ ...codeIdentity(), icon: PNG }) })
        expect(icon()).toBe(PNG)
        await act(async () => { publishedIdentity.set(codeIdentity()) })
        expect(icon()).toBe(BUILT) // the address the page itself declared, never one written by hand (UAT-337)
        expect(SITE_ICON).not.toBe('/favicon.png')
    })

    it('with nothing sent, the icon the page declared is never touched, on any reading of the identity (UAT-337)', async () => {
        const { icon } = await draw('en', '/albums')
        await act(async () => { publishedIdentity.set({ ...codeIdentity(), order: ['albums', 'home', 'blend', 'playlists', 'inventory'] }) })
        expect(icon()).toBe(BUILT)
    })

    it('the Painel\'s tab has its own icon, the logo with a gear, even when the owner sent one for the site; it leaves with the Painel', async () => {
        const { icon } = await draw('pt', '/admin/texts')
        expect(icon()).toBe(PANEL_ICON)
        await act(async () => { publishedIdentity.set({ ...codeIdentity(), icon: PNG }) })
        expect(icon()).toBe(PANEL_ICON)
        expect(PANEL_ICON).not.toBe(SITE_ICON)
        expect((await draw('en', '/administer')).icon()).toBe(PNG) // outside the Painel, the owner's icon
    })

    it('the Painel has the title he gave its tab, in the language on screen; no other screen has it, and none given is none', async () => {
        const inPanel = await draw('pt', '/admin/texts/blend')
        expect(inPanel.title()).toBe('')
        await act(async () => { publishedIdentity.set({ ...codeIdentity(), panelTitle: { en: 'Panel', pt: 'Painel' } }) })
        expect(inPanel.title()).toBe('Painel')
        await act(async () => { root?.unmount() }); root = null
        expect((await draw('en', '/admin')).title()).toBe('Panel')
        await act(async () => { root?.unmount() }); root = null
        expect((await draw('en', '/administer')).title()).toBe('')
        await act(async () => { root?.unmount() }); root = null
        expect((await draw('en', '/albums')).title()).toBe('')
    })
})
