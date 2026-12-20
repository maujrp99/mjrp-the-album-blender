/**
 * The map of genres the owner published (F120, S-93; shared/content/genres.js), as the inventory reads it: ONE read of
 * `published/genres` a visit, asked for when the inventory opens (a visit that never opens it reads nothing). What is published
 * and passes the check becomes the map the albums are classified by (models/genreFamilies.js, useGenreMap). Until the read answers,
 * when it fails, takes more than the deadline, finds nothing or finds what does not pass the check, the map of the code stays:
 * nothing here ever throws.
 */
import { GENRES_ID, readGenresDocument } from '@shared/content/genres.js'
import { useGenreMap } from '../../models/genreFamilies.js'

export const GENRES_DEADLINE_MS = 4000

/**
 * @param {{ read: () => Promise<{ exists: boolean, data?: unknown }>, use: (map: Object) => boolean, deadlineMs?: number }} deps
 */
export function createGenreMapReader({ read, use, deadlineMs = GENRES_DEADLINE_MS }) {
    let opened = null

    async function once() {
        let timer
        const late = new Promise(resolve => { timer = setTimeout(() => resolve(null), deadlineMs) })
        const asked = Promise.resolve().then(read).catch(() => null)
        const answer = await Promise.race([asked, late])
        clearTimeout(timer)
        if (!answer?.exists) return false
        const document = readGenresDocument(answer.data)
        return document.ok ? use(document.value) : false
    }

    return {
        /** The read of the visit: true when the published map was taken (the screen then classifies again). */
        open: () => (opened ??= once()),
        /** The Painel says what it just saved: the app classifies by it at once. */
        set: (map) => use(map)
    }
}

export const publishedGenres = createGenreMapReader({
    read: async () => (await import('../../repositories/publishedContent.js')).publishedContent.read('published', GENRES_ID),
    use: useGenreMap
})
