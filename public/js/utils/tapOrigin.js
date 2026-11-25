/**
 * tapOrigin - what the person touched last, for a window to grow out of it (F94, TRN-07 of the way «C»: the album window is born from the cover that
 * was touched, and goes back to it). The album window is asked for by `import()` after the touch, so the touch is remembered here, at the start of
 * the app (app.js), and the window asks for it when it opens. Only a touch of a moment ago counts, and only while it is still on the page.
 */
const KEEP_MS = 2000
const LEVELS_UP = 5

let last = null

/** Listens, for the life of the page, to every touch (before any screen hears it). */
export function rememberTaps(doc = document, now = () => performance.now()) {
    doc.addEventListener('click', (event) => { last = { target: event.target, at: now() } }, { capture: true })
}

/**
 * The image of the last touch (a cover): the image touched, or the first one inside what was touched, a few levels up.
 * @param {number} [now]
 * @returns {HTMLImageElement|null}
 */
export function tappedImage(now = performance.now()) {
    const fresh = last && now - last.at <= KEEP_MS && last.target?.isConnected
    return fresh && last.target instanceof Element ? imageAround(last.target) : null
}

/** The image an element is, or holds, looking a few levels up. */
function imageAround(start) {
    let element = start
    for (let up = 0; element && up < LEVELS_UP; up += 1, element = element.parentElement) {
        const image = element.matches('img') ? element : element.querySelector('img')
        if (image) return image
    }
    return null
}

/** Forgets the last touch (a test). */
export function forgetTaps() {
    last = null
}
