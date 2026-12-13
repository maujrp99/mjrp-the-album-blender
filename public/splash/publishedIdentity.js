/**
 * The identity the owner published, on the entry page (F100; UAT-335; shared/content/identity.js): the title of the page's tab
 * in the language on screen, the icon of the tab and the image of the name he sent from the Painel. Read AFTER the page has
 * loaded, by Firestore's REST address (no Firebase SDK on this page, as the crate: publishedCrate.js), checked by the one
 * validator, and only then put on the page. Nothing published, a read that fails or is late, or a document that does not pass
 * the check leaves the page as its own HTML has it: nothing here ever throws to the page.
 *
 * The MENU of this page follows the published order (UAT-339; menu.js applyMenuOrder): the stops of the top bar, of the phone's bar
 * and the links of the footer take the places the owner gave them. The story keeps the page's own order (splash.js ORDER, the two
 * sides of the crate): each stop lights when ITS story is read.
 */
import { readIdentityDocument } from '@shared/content/identity.js'
import { BATCH_GET_URL, FIRESTORE_PROJECT, READ_TIMEOUT_MS, plainOf } from './publishedCrate.js'

export const IDENTITY_DOCUMENT = `projects/${FIRESTORE_PROJECT}/databases/(default)/documents/published/identity`

/**
 * What the REST answer says of the identity. Pure.
 * @param {*} answer - the body of the batchGet answer
 * @returns {Object|null} the checked identity, or null (nothing published, or what is there does not pass)
 */
export function identityOfAnswer(answer) {
    const entry = Array.isArray(answer) ? answer.find(item => item && (item.found || item.missing)) : null
    if (!entry || !entry.found) return null
    const document = readIdentityDocument(plainOf({ mapValue: { fields: entry.found.fields } }))
    return document.ok ? document.value : null
}

/**
 * Reads the published identity. Never throws.
 * @param {Window} win
 * @returns {Promise<Object|null>}
 */
export async function readPublishedIdentity(win, { timeoutMs = READ_TIMEOUT_MS } = {}) {
    if (typeof win.fetch !== 'function') return null
    const controller = typeof win.AbortController === 'function' ? new win.AbortController() : null
    const timer = win.setTimeout(() => { if (controller) controller.abort() }, timeoutMs)
    try {
        const response = await win.fetch(BATCH_GET_URL, {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ documents: [IDENTITY_DOCUMENT] }),
            credentials: 'omit', signal: controller ? controller.signal : undefined
        })
        return response.ok ? identityOfAnswer(await response.json()) : null
    } catch {
        return null
    } finally {
        win.clearTimeout(timer)
    }
}

/**
 * Puts the identity on the page: the title in the language (when he wrote one), the icon and the mark (when he sent them).
 * Called again at each change of language, after the page wrote its own title.
 * @param {Document} doc
 * @param {Object|null} identity
 * @param {string} lang - `pt` or `en`
 */
export function applyIdentity(doc, identity, lang) {
    if (!identity) return
    const title = identity.entryTitle[lang === 'en' ? 'en' : 'pt']
    if (title) doc.title = title
    if (identity.icon) doc.querySelectorAll('link[rel="icon"]').forEach(link => link.setAttribute('href', identity.icon))
    if (identity.mark) doc.querySelectorAll('img.logo').forEach(image => image.setAttribute('src', identity.mark))
}

/**
 * After the load: reads the identity and puts it on the page.
 * @param {Window} win
 * @param {() => string} language - the language on screen now
 * @returns {Promise<Object|null>} the identity on the page, or null
 */
export async function startPublishedIdentity(win, language) {
    const D = win.document
    if (D.readyState !== 'complete') await new Promise(resolve => win.addEventListener('load', resolve, { once: true }))
    const identity = await readPublishedIdentity(win)
    applyIdentity(D, identity, language())
    return identity
}
