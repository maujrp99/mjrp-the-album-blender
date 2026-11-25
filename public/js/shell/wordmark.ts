/**
 * The mark of the site: «The Album Blender» in fire, the same picture the home's bar carries (public/splash/wordmark.jpg). Imported, so the build gives
 * it its address: written as text it would be left out of the published site.
 */
import { useSyncExternalStore } from 'react'
import wordmarkUrl from '../../splash/wordmark.jpg'
import { publishedIdentity } from '../services/content/publishedIdentity.js'

export const WORDMARK_URL: string = wordmarkUrl

/** The image of the name the bars draw: the one the owner sent from the Painel (F100; the published identity), or the site's own. */
export function useWordmark(): string {
    return useSyncExternalStore(publishedIdentity.subscribe, publishedIdentity.get).mark || WORDMARK_URL
}
/** The picture's own size, so the page reserves its place before it loads (the bar does not jump). */
export const WORDMARK_WIDTH = 900
export const WORDMARK_HEIGHT = 149
