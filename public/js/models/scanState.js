/**
 * scanState
 *
 * The rules of the state of an artist scan, as pure functions (F67). A scan has exactly one state
 * at any time, held by one owner (`ui/albumPicker/pickerController.ts`, the one
 * album picker of the Home and of the series edit - F57) and drawn through the picker's view port.
 * Every answer carries the generation of the scan that asked: an answer of an older scan, or one
 * that comes after its scan already ended, changes nothing.
 */

/** How long the catalog may take to answer a scan (artist lookup and all the pages of albums). */
export const CATALOG_DEADLINE_MS = 15000
export const CATALOG_DEADLINE_SECONDS = CATALOG_DEADLINE_MS / 1000

/** Where the scan is. */
export const ScanStatus = Object.freeze({
    IDLE: 'idle',           // nothing asked yet
    SCANNING: 'scanning',   // the catalog is being asked
    RESULTS: 'results',     // albums on screen; the AI list may still be on its way (`classifying`)
    EMPTY: 'empty',         // the catalog answered: no album for this text
    FAILED: 'failed'        // the catalog did not answer, or answered with a failure - see `failure`
})

/** What the text of a scan names: an artist (their discography) or an album (the albums with that name, of any artist; F115). */
export const SearchKind = Object.freeze({
    ARTIST: 'artist',
    ALBUM: 'album'
})

/** Why a scan failed. "Failed" is never the same as "no results". */
export const ScanFailure = Object.freeze({
    TIMEOUT: 'timeout',
    ERROR: 'error'
})

/** @returns {Object} the state before any scan */
export function idleScan() {
    return { status: ScanStatus.IDLE, generation: 0, query: '', kind: SearchKind.ARTIST, artist: null, albums: [], classifying: false, failure: null }
}

/** True when a scan of this text may start: there is text and no scan is running. */
export function canStartScan(state, query) {
    return state.status !== ScanStatus.SCANNING && String(query || '').trim().length > 0
}

/**
 * A new scan: a new generation. While one is running, or with no text, nothing changes.
 * @param {string} [kind] - one of SearchKind: what the text names (an artist when not said)
 */
export function startScan(state, query, kind = SearchKind.ARTIST) {
    if (!canStartScan(state, query)) return state
    const named = kind === SearchKind.ALBUM ? SearchKind.ALBUM : SearchKind.ARTIST
    return { ...idleScan(), status: ScanStatus.SCANNING, generation: state.generation + 1, query: String(query).trim(), kind: named }
}

/** True when the answer belongs to the scan that is still waiting for it. */
function isAwaited(state, generation) {
    return state.generation === generation && state.status === ScanStatus.SCANNING
}

/**
 * The catalog answered.
 * @param {Object} state
 * @param {number} generation - of the scan that asked
 * @param {{ albums: Array, classifying?: boolean }} answer - `classifying`: the AI list is still to come
 */
export function scanFound(state, generation, { albums = [], classifying = false } = {}) {
    if (!isAwaited(state, generation)) return state
    if (albums.length === 0) return { ...state, status: ScanStatus.EMPTY }
    return { ...state, status: ScanStatus.RESULTS, albums, artist: albums[0].artist || state.query, classifying }
}

/** The catalog answered that it has no album for this text. */
export function scanEmpty(state, generation) {
    if (!isAwaited(state, generation)) return state
    return { ...state, status: ScanStatus.EMPTY }
}

/** The catalog did not answer in time, or failed. */
/** @param {string} [failure] one of ScanFailure */
export function scanFailed(state, generation, failure = ScanFailure.ERROR) {
    if (!isAwaited(state, generation)) return state
    return { ...state, status: ScanStatus.FAILED, failure }
}

/**
 * The AI list arrived (or will not arrive) for the albums on screen.
 * @param {Array|null} albums - the albums classified again, or null to keep the ones shown
 */
export function scanReclassified(state, generation, albums) {
    const awaited = state.generation === generation && state.status === ScanStatus.RESULTS && state.classifying
    if (!awaited) return state
    return { ...state, classifying: false, albums: albums && albums.length > 0 ? albums : state.albums }
}
