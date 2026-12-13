/**
 * The identity the owner published, on the entry page (F100; UAT-335; shared/content/identity.js): the title of the page's tab
 * in the language on screen, the icon of the tab and the image of the name he sent from the Painel. Read AFTER the page has
 * loaded, by Firestore's REST address (no Firebase SDK on this page, as the crate: publishedCrate.js), checked by the one
 * validator, and only then put on the page. Nothing published, a read that fails or is late, or a document that does not pass
 * the check leaves the page as its own HTML has it: nothing here ever throws to the page.
 *
 * NO FLASH (UAT-339): the page does not show the file's title, icon and mark and then the published ones. What the last read found is
 * kept in this browser (`albumblender:entry-identity`: the order, the titles and the two images, which the check keeps small; the
 * app's own copy, without images, is the second place to look) and put on the page at the first moment the script runs, BEFORE the
 * read answers; the read then only corrects what changed. A visitor with no copy at all (the first visit) has the mark held for
 * a moment (HOLD_MS at most) so the file's is never shown over the published one; the title and the icon of the tab are the file's
 * until the read answers: no script runs before the HTML's own title is read.
 *
 * The MENU of this page follows the published order (UAT-339; menu.js applyMenuOrder): the stops of the top bar, of the phone's bar
 * and the links of the footer take the places the owner gave them. The story keeps the page's own order (splash.js ORDER, the two
 * sides of the crate): each stop lights when ITS story is read.
 */
import { codeIdentity, readIdentityDocument, validateIdentity } from '@shared/content/identity.js'
import { BATCH_GET_URL, FIRESTORE_PROJECT, READ_TIMEOUT_MS, plainOf } from './publishedCrate.js'
import { pageStorage } from './lang.js'

export const IDENTITY_DOCUMENT = `projects/${FIRESTORE_PROJECT}/databases/(default)/documents/published/identity`

export const ENTRY_COPY_KEY = 'albumblender:entry-identity'
/** The app's copy (services/content/publishedIdentity.js): the order and the titles of the same document, never the images. */
export const APP_COPY_KEY = 'albumblender:identity'
/** The longest the mark is held, on a first visit, waiting for the read. */
export const HOLD_MS = 900

const keptIn = (storage, key) => { try { return JSON.parse(storage?.getItem(key) ?? 'null') } catch { return null } }

/**
 * The identity kept in this browser, read back through the one validator: the page's own copy, else the app's. Never throws.
 * @param {{ getItem: Function }|null} storage
 * @returns {{ identity: Object|null, known: boolean }} `known` when the page's own copy exists (a visit that read it before)
 */
export function copyOfIdentity(storage) {
    for (const [key, known] of [[ENTRY_COPY_KEY, true], [APP_COPY_KEY, false]]) {
        const kept = keptIn(storage, key)
        const checked = kept && typeof kept === 'object' ? validateIdentity({ ...codeIdentity(), ...kept }) : { ok: false }
        if (checked.ok) return { identity: checked.value, known }
    }
    return { identity: null, known: false }
}

/** Keeps what the read found (the code's identity when nothing is published: the next visit then knows there is nothing to wait for). */
export function keepIdentity(storage, identity) {
    try { storage?.setItem(ENTRY_COPY_KEY, JSON.stringify(identity)) } catch { /* a browser that refuses the storage goes on without the copy */ }
}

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
        if (!response.ok) return null
        const answer = await response.json()
        const identity = identityOfAnswer(answer)
        // nothing published is an answer too: the code's identity, so what an earlier visit kept is let go
        const nothing = Array.isArray(answer) && answer.some(item => item && item.missing) && !answer.some(item => item && item.found)
        return identity || (nothing ? codeIdentity() : null)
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
    // the file's own address is remembered before the first change, so an image the owner took back returns to it
    const put = (element, attr, own, wanted) => {
        if (!element.hasAttribute(own)) element.setAttribute(own, element.getAttribute(attr) ?? '')
        const next = wanted || element.getAttribute(own)
        if (element.getAttribute(attr) !== next) element.setAttribute(attr, next)
    }
    doc.querySelectorAll('link[rel="icon"]').forEach(link => put(link, 'href', 'data-file-href', identity.icon))
    doc.querySelectorAll('img.logo').forEach(image => put(image, 'src', 'data-file-src', identity.mark))
}

/**
 * Reads the identity as soon as the script runs (a small read that delays nothing: the page is already drawn from its own HTML and
 * the copy), puts it on the page, keeps it for the next visit and gives it to `onIdentity` (the menu's order).
 * @param {Window} win
 * @param {() => string} language - the language on screen now
 * @param {(identity: Object) => void} [onIdentity]
 * @returns {Promise<Object|null>} the identity on the page, or null
 */
export async function startPublishedIdentity(win, language, onIdentity) {
    const identity = await readPublishedIdentity(win)
    if (identity) {
        keepIdentity(pageStorage(win), identity)
        applyIdentity(win.document, identity, language())
        if (onIdentity) onIdentity(identity)
    }
    return identity
}

/**
 * The first moment: what an earlier visit kept goes on the page before anything is drawn from the read. On a visit with no copy of
 * the page's own, the mark is held (never the page) until the read ends or HOLD_MS passes.
 * @param {Window} win
 * @param {() => string} language
 * @returns {{ identity: Object|null, release: () => void }} `release` ends the hold at once
 */
export function seedIdentity(win, language) {
    const D = win.document
    const { identity, known } = copyOfIdentity(pageStorage(win))
    applyIdentity(D, identity, language())
    const H = D.documentElement
    if (known) return { identity, release: () => {} }
    H.classList.add('ident-wait')
    const release = () => H.classList.remove('ident-wait')
    win.setTimeout(release, HOLD_MS)
    return { identity, release }
}
