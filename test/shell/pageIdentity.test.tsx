/**
 * F100 (UAT-335; TAB-01, TAB-02): in the app, the icon the owner sent goes on the browser's tab, and the Painel has the title
 * he gave its tab (shell/pageIdentity.ts, asked by the top bar on every screen).
 */
import { afterEach, describe, expect, it } from 'vitest'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { publishedIdentity } from '../../public/js/services/content/publishedIdentity.js'
import { SITE_ICON, usePanelTitle, usePublishedIcon } from '../../public/js/shell/pageIdentity'
import { codeIdentity } from '../../shared/content/identity.js'

const PNG = 'data:image/png;base64,iVBORw=='
function Tab({ locale, path }: { locale: string; path: string }) {
    usePublishedIcon()
    return <output data-title="">{usePanelTitle(locale, path)}</output>
}

let root: Root | null = null
afterEach(async () => { await act(async () => { root?.unmount() }); root = null; publishedIdentity.set(codeIdentity()); document.body.innerHTML = ''; document.head.innerHTML = '' })

async function draw(locale: string, path: string) {
    document.head.innerHTML = `<link rel="icon" type="image/png" href="${SITE_ICON}">`
    const host = document.body.appendChild(document.createElement('div'))
    root = createRoot(host)
    await act(async () => { root!.render(<Tab locale={locale} path={path} />) })
    return { title: () => host.querySelector('[data-title]')?.textContent, icon: () => document.querySelector('link[rel="icon"]')?.getAttribute('href') }
}

describe('the tab of the browser, from the published identity', () => {
    it('the icon is the site\'s file, becomes the one the owner sent, and goes back when he takes it away', async () => {
        const { icon } = await draw('en', '/albums')
        expect(icon()).toBe(SITE_ICON)
        await act(async () => { publishedIdentity.set({ ...codeIdentity(), icon: PNG }) })
        expect(icon()).toBe(PNG)
        await act(async () => { publishedIdentity.set(codeIdentity()) })
        expect(icon()).toBe(SITE_ICON)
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
