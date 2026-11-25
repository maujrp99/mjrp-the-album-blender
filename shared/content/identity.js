/**
 * The identity of the app the owner publishes from the Painel (F100, REQ-02, REQ-03, REQ-05; UAT-335): `published/identity`.
 *
 *   order        the five stops of the menu, in the order the bars show them (every stop, once)
 *   entryTitle   the title of the tab of the entry page, by language ('' = the one of the code)
 *   panelTitle   the title of the tab of the Painel, by language ('' = the app's own title)
 *   icon         the icon of the tab the owner sent, a PNG as a data: address ('' = the file of the site)
 *   mark         the image of the name the owner sent, PNG, JPEG or WebP as a data: address ('' = the file of the site)
 *
 * One validator for everybody: the Painel before saving, the repository before writing, the app and the entry page on reading
 * (the Firestore rule, `validIdentity`, says the same about the shape and the sizes). An image is a data: address of a closed list
 * of types, so nothing published here is ever an address somebody else controls. Pure: no browser, no storage.
 */
export const IDENTITY_SCHEMA_VERSION = 1
export const IDENTITY_ID = 'identity'
/** The stops of the menu, in the order of the code (public/js/shell/phoneTabs.ts keeps the same ids). */
export const STOPS = Object.freeze(['home', 'albums', 'blend', 'playlists', 'inventory'])
export const LANGUAGES = Object.freeze(['en', 'pt'])
export const TITLE_MAX = 120
/** The largest image, in characters of its data: address (the rule holds the same numbers). */
export const ICON_MAX = 100000
export const MARK_MAX = 200000

const ICON = /^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/
const MARK = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/
// eslint-disable-next-line no-control-regex -- a title is one line of text: no control character
const CONTROL = /[\u0000-\u001f\u007f]/

/** The identity of the code: the order of the code, no title and no image of the owner's. */
export const codeIdentity = () => ({ order: [...STOPS], entryTitle: { en: '', pt: '' }, panelTitle: { en: '', pt: '' }, icon: '', mark: '' })

const isOrder = (order) => Array.isArray(order) && order.length === STOPS.length && STOPS.every(stop => order.includes(stop))
const isTitle = (text) => typeof text === 'string' && text.length <= TITLE_MAX && !CONTROL.test(text)
const isTitles = (pair) => Boolean(pair) && typeof pair === 'object' && Object.keys(pair).length === LANGUAGES.length && LANGUAGES.every(language => isTitle(pair[language]))
const isImage = (image, pattern, max) => image === '' || (typeof image === 'string' && image.length <= max && pattern.test(image))

const CHECKS = Object.freeze([
    ['order', value => isOrder(value.order)],
    ['entryTitle', value => isTitles(value.entryTitle)],
    ['panelTitle', value => isTitles(value.panelTitle)],
    ['icon', value => isImage(value.icon, ICON, ICON_MAX)],
    ['mark', value => isImage(value.mark, MARK, MARK_MAX)]
])

/**
 * Checks an identity, whole: one field that does not pass refuses it all (the site then keeps the code's).
 * @param {unknown} value
 * @returns {{ ok: true, value: ReturnType<typeof codeIdentity> } | { ok: false, reason: string }} the reason is the field's name
 */
export function validateIdentity(value) {
    if (!value || typeof value !== 'object') return { ok: false, reason: 'not_an_identity' }
    const failed = CHECKS.find(([, passes]) => !passes(value))
    if (failed) return { ok: false, reason: failed[0] }
    return {
        ok: true,
        value: {
            order: [...value.order],
            entryTitle: { en: value.entryTitle.en.trim(), pt: value.entryTitle.pt.trim() },
            panelTitle: { en: value.panelTitle.en.trim(), pt: value.panelTitle.pt.trim() },
            icon: value.icon,
            mark: value.mark
        }
    }
}

/**
 * Reads the stored document.
 * @param {unknown} data
 * @returns {{ ok: true, rev: number, value: ReturnType<typeof codeIdentity> } | { ok: false, reason: string }}
 */
export function readIdentityDocument(data) {
    if (!data || typeof data !== 'object') return { ok: false, reason: 'not_a_document' }
    if (data._schemaVersion !== IDENTITY_SCHEMA_VERSION) return { ok: false, reason: 'schema_version' }
    const checked = validateIdentity(data)
    if (!checked.ok) return checked
    return { ok: true, rev: Number.isInteger(data.rev) ? data.rev : 0, value: checked.value }
}

const FIELDS = Object.freeze(['order', 'entryTitle', 'panelTitle', 'icon', 'mark'])
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)

/** The fields in which two identities differ. */
export const changedFields = (before, after) => FIELDS.filter(field => !same(before[field], after[field]))
export const sameIdentity = (a, b) => changedFields(a, b).length === 0

/**
 * The document of a save over the live one: the next rev, and which fields changed (kept in cmsWork with who saved; an earlier
 * image is NOT kept there: the work document stays small).
 * @param {Object|null} live the stored document, or null
 * @param {ReturnType<typeof codeIdentity>} value a checked identity
 */
export function buildIdentitySave(live, value) {
    const read = readIdentityDocument(live)
    const before = read.ok ? read.value : codeIdentity()
    const rev = (Number.isInteger(live?.rev) ? live.rev : 0) + 1
    return { data: { _schemaVersion: IDENTITY_SCHEMA_VERSION, rev, ...value }, changed: changedFields(before, value) }
}
