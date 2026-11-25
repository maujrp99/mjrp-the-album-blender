/**
 * What the published identity says of the browser's tab, in the app (F100; UAT-335; TAB-01, TAB-02): the icon the owner sent,
 * and the title of the tab of the Painel. The top bar, on every screen, asks here; the title itself is still written by the
 * one place that writes it (react-bridge/useScreenTitle).
 */
import { useEffect, useSyncExternalStore } from 'react'
import siteIconUrl from '../../favicon.png'
import { publishedIdentity } from '../services/content/publishedIdentity.js'

/**
 * The site's own icon, the file `public/index.html` declares: imported, so the build gives the address it has in the built site
 * (under /assets, with a hash in its name; the root path written by hand is not a file of the built site: UAT-337).
 */
export const SITE_ICON: string = siteIconUrl
export const PANEL_PATH = '/admin'

/** The title the owner gave the tab of the Painel, in the language on screen, while the address is the Painel's; '' anywhere else or when he gave none. */
export function usePanelTitle(locale: string, path: string): string {
    const identity = useSyncExternalStore(publishedIdentity.subscribe, publishedIdentity.get)
    const inPanel = path === PANEL_PATH || path.startsWith(`${PANEL_PATH}/`)
    return inPanel ? identity.panelTitle[locale === 'pt' ? 'pt' : 'en'] : ''
}

/** Puts the icon the owner sent on the tab, and the site's own back when he takes it away. An icon is a data: address of a PNG, checked on reading. */
export function usePublishedIcon(): void {
    const icon = useSyncExternalStore(publishedIdentity.subscribe, publishedIdentity.get).icon
    useEffect(() => {
        document.querySelectorAll<HTMLLinkElement>('link[rel="icon"]').forEach((link) => {
            // the address the page itself declared is kept the first time, and is what comes back: with nothing sent, the tab is never touched
            const own = link.dataset.siteIcon ?? link.getAttribute('href') ?? SITE_ICON
            link.dataset.siteIcon = own
            const next = icon || own
            if (link.getAttribute('href') !== next) link.setAttribute('href', next)
        })
    }, [icon])
}
