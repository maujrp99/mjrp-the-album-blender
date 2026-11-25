/**
 * What the published identity says of the browser's tab, in the app (F100; UAT-335; TAB-01, TAB-02): the icon the owner sent,
 * and the title of the tab of the Painel. The top bar, on every screen, asks here; the title itself is still written by the
 * one place that writes it (react-bridge/useScreenTitle).
 */
import { useEffect, useSyncExternalStore } from 'react'
import { publishedIdentity } from '../services/content/publishedIdentity.js'

/** The icon of the tab as the page's own HTML has it. */
export const SITE_ICON = '/favicon.png'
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
        document.querySelectorAll('link[rel="icon"]').forEach((link) => link.setAttribute('href', icon || SITE_ICON))
    }, [icon])
}
