/**
 * The identity of the app the owner published (F100; UAT-335; shared/content/identity.js), as the app reads it: the order of
 * the menu, the titles of the tabs, the icon and the mark. Until the read answers, when it fails, takes more than the deadline,
 * finds nothing or finds what does not pass the check, the app keeps the identity of the code: nothing here ever throws.
 *
 * The order and the titles of the last read are kept in this browser (never the images: they are large), so the menu does not
 * change places a moment after the page opens.
 */
import { IDENTITY_ID, codeIdentity, readIdentityDocument, validateIdentity } from '@shared/content/identity.js'

export const IDENTITY_DEADLINE_MS = 3000
export const IDENTITY_COPY_KEY = 'albumblender:identity'

/** The copy kept in this browser, read back through the check; the identity of the code when there is none. */
function copyOf(storage) {
    try {
        const kept = JSON.parse(storage?.getItem(IDENTITY_COPY_KEY) ?? 'null')
        const checked = validateIdentity({ ...codeIdentity(), ...kept })
        return checked.ok ? checked.value : codeIdentity()
    } catch {
        return codeIdentity()
    }
}

function keep(storage, value) {
    try {
        storage?.setItem(IDENTITY_COPY_KEY, JSON.stringify({ order: value.order, entryTitle: value.entryTitle, panelTitle: value.panelTitle }))
    } catch { /* a browser that refuses the storage goes on without the copy */ }
}

/**
 * @param {{ read: () => Promise<{ exists: boolean, data?: unknown }>, storage?: { getItem: Function, setItem: Function }, deadlineMs?: number }} deps
 */
export function createIdentityReader({ read, storage, deadlineMs = IDENTITY_DEADLINE_MS }) {
    let value = copyOf(storage)
    const listeners = new Set()
    const set = (next) => { value = next; keep(storage, next); listeners.forEach(listener => listener()) }

    /** One read, within the deadline: what is published and passes the check becomes the identity; nothing published is the code's. */
    async function open() {
        let timer
        const late = new Promise(resolve => { timer = setTimeout(() => resolve(null), deadlineMs) })
        const asked = Promise.resolve().then(read).catch(() => null)
        const answer = await Promise.race([asked, late])
        clearTimeout(timer)
        if (!answer) return
        if (!answer.exists) { set(codeIdentity()); return }
        const document = readIdentityDocument(answer.data)
        if (document.ok) set(document.value)
    }

    return {
        open,
        get: () => value,
        /** The Painel says what it just saved, so the app shows it at once. */
        set: (next) => { const checked = validateIdentity(next); if (checked.ok) set(checked.value) },
        subscribe: (listener) => { listeners.add(listener); return () => { listeners.delete(listener) } }
    }
}

const browserStorage = {
    getItem: (key) => window.localStorage.getItem(key),
    setItem: (key, text) => window.localStorage.setItem(key, text)
}

export const publishedIdentity = createIdentityReader({
    read: async () => (await import('../../repositories/publishedContent.js')).publishedContent.read('published', IDENTITY_ID),
    storage: browserStorage
})
