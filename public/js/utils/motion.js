/**
 * motion - the one family of motion of the site (F94, the way «C · Transformar» the owner approved on 2026-11-24, «2.C»): the screens, the fire of
 * the menu bar, the album window and the sheets of the phone move with the same curves. The numbers are the prototype's own
 * (design/proposals/f94-transitions/prototype-v1.html, `M.c` and `SPEC.c`); docs/specs/design-system.md § Movimento entre as telas says them in words.
 *
 * Plain data and two questions to the browser; nothing here draws. Who moves something reads the numbers here, so a duration is written once.
 */

/** Accelerates: what leaves. */
export const EASE_OUT_OF_VIEW = 'cubic-bezier(.4,0,1,1)'
/** Decelerates: what arrives. */
export const EASE_INTO_VIEW = 'cubic-bezier(0,0,.2,1)'
/** Emphasis: what travels (the fire of the bar, a window out of its cover, a sheet that rises). */
export const EASE_TRAVEL = 'cubic-bezier(.3,0,0,1)'

export const MOTION = Object.freeze({
    /** A screen: the one being left fades in 90 ms; the new one comes in 210 ms, growing from 98 % to 100 %, once the old one is gone. */
    screen: Object.freeze({ out: 90, in: 210, scaleFrom: 0.98, outEase: EASE_OUT_OF_VIEW, inEase: EASE_INTO_VIEW }),
    /** The browser without view transitions: the way A, only fading (100 ms out, 200 ms in). */
    plainScreen: Object.freeze({ out: 100, in: 200, outEase: EASE_OUT_OF_VIEW, inEase: EASE_INTO_VIEW }),
    /** The fire of the menu bar runs from the stop of now to the new one. */
    fire: Object.freeze({ ms: 280, ease: EASE_TRAVEL }),
    /** A screen that is slow to come: after this its skeleton shows; it stays at least `atLeast`; the screen takes its place fading in `replace`. */
    wait: Object.freeze({ after: 150, atLeast: 300, replace: 150 }),
    /** The album window grows out of the cover that was touched and goes back to it. */
    window: Object.freeze({ in: 280, out: 220, inEase: EASE_TRAVEL, outEase: 'cubic-bezier(.3,0,.8,.15)' }),
    /** The sheets of the phone rise and fall (public/css/mobile.css says the same: --phone-rise, --phone-slide). */
    sheet: Object.freeze({ in: 280, out: 200, inEase: EASE_TRAVEL, outEase: 'cubic-bezier(.3,0,1,1)' })
})

/** Whether the person asked the system for less motion: then everything changes at once. Asked at each move, never kept. */
export function lessMotion(win = globalThis.window) {
    return Boolean(win?.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
}

/** Whether this browser can animate an element (the Web Animations API); without it a move is a cut. */
export function canAnimate(element) {
    return typeof element?.animate === 'function'
}
