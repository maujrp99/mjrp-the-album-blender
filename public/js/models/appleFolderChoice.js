/**
 * appleFolderChoice - the folder of the Apple Music export (F90): what the person picked last time
 * for a series, and how a pick becomes the name the export uses.
 *
 * The memory is the browser's `localStorage`, key `mjrp_apple_music_folder:<series name>`, value
 * `{"name":"<folder name>"}` or `{"none":true}`: nothing but the folder's name. Every access is in a
 * try/catch (a private window or blocked storage just forgets).
 *
 * The folders used most recently, in any series, are kept under `mjrp_apple_music_folder_recent`:
 * a list of names, the latest first, at most RECENT_LIMIT. The step lists them right after
 * «New folder», so the folders the person keeps exporting to are at the top.
 */

export const FOLDER_KEY_PREFIX = 'mjrp_apple_music_folder:'
export const RECENT_KEY = 'mjrp_apple_music_folder_recent'
export const RECENT_LIMIT = 8

const keyOf = (seriesName) => `${FOLDER_KEY_PREFIX}${seriesName}`
const sameName = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase()

/** @returns {{ name: string } | { none: true } | null} what was picked last time for the series */
export function readChoice(seriesName, storage = globalThis.localStorage) {
    try {
        const saved = JSON.parse(storage.getItem(keyOf(seriesName)))
        if (saved?.none === true) return { none: true }
        return typeof saved?.name === 'string' && saved.name.trim() ? { name: saved.name } : null
    } catch {
        return null
    }
}

/** Remember the pick for the series. @param {{ name: string } | { none: true }} choice */
export function saveChoice(seriesName, choice, storage = globalThis.localStorage) {
    try {
        storage.setItem(keyOf(seriesName), JSON.stringify(choice.none ? { none: true } : { name: choice.name }))
    } catch {
        // storage blocked: the next export starts from the series' name again
    }
}

/** The folder with that name, ignoring case (as createOrGetFolder reuses one). */
export const findFolder = (folders, name) => folders.find(folder => sameName(folder.name, name)) || null

/**
 * Which row is selected when the step opens: the one remembered for the series if it is still a
 * choice, else the series' own folder.
 * @returns {{ mode: 'series'|'existing'|'new'|'none', name: string }}
 */
export function initialPick({ seriesName, folders, remembered }) {
    if (!remembered) return { mode: 'series', name: seriesName }
    if (remembered.none) return { mode: 'none', name: '' }
    if (sameName(remembered.name, seriesName)) return { mode: 'series', name: seriesName }
    const existing = findFolder(folders, remembered.name)
    return existing ? { mode: 'existing', name: existing.name } : { mode: 'new', name: remembered.name }
}

/**
 * What the export is told for a pick.
 * @returns {{ ok: true, folderName?: string, noFolder?: boolean } | { ok: false, reason: 'name', message: string }}
 */
export function folderForExport({ mode, name }) {
    if (mode === 'none') return { ok: true, noFolder: true }
    const trimmed = String(name || '').trim()
    if (!trimmed) return { ok: false, reason: 'name', message: 'Type a name for the new folder.' }
    return { ok: true, folderName: trimmed }
}

/** @returns {string[]} the names of the folders used most recently, the latest first */
export function readRecent(storage = globalThis.localStorage) {
    try {
        const saved = JSON.parse(storage.getItem(RECENT_KEY))
        return Array.isArray(saved) ? saved.filter(name => typeof name === 'string' && name.trim()) : []
    } catch {
        return []
    }
}

/** Put the folder at the head of the recent ones (once, ignoring case), keeping at most RECENT_LIMIT. */
export function rememberRecent(name, storage = globalThis.localStorage) {
    const trimmed = String(name || '').trim()
    if (!trimmed) return
    const next = [trimmed, ...readRecent(storage).filter(other => !sameName(other, trimmed))].slice(0, RECENT_LIMIT)
    try {
        storage.setItem(RECENT_KEY, JSON.stringify(next))
    } catch {
        // storage blocked: the list keeps the library's order
    }
}

/**
 * The library's folders, minus the series' own, split for the step: the recent ones the library
 * still has, in the order they were used, then the others in the library's order.
 * @returns {{ recent: Array<{id: string, name: string}>, rest: Array<{id: string, name: string}> }}
 */
export function orderFolders({ folders, seriesName, recent }) {
    const others = folders.filter(folder => !sameName(folder.name, seriesName))
    const recentFolders = []
    for (const name of recent) {
        const folder = findFolder(others, name)
        if (folder && !recentFolders.includes(folder)) recentFolders.push(folder)
    }
    return { recent: recentFolders, rest: others.filter(folder => !recentFolders.includes(folder)) }
}
