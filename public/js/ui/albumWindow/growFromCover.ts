/**
 * growFromCover - the album window is born from the cover that was touched and goes back to it (F94, TRN-07 of the way «C»: 280 ms in, 220 ms
 * out, the curves of utils/motion.js). The window is in its place from the first frame; what moves is its clip, from the rectangle of the cover to the
 * whole window, so nothing in it is stretched. As it opens (UAT-328, as the approved prototype does): the cover flies from where it was touched to
 * its place in the window (a copy of the window's cover, over the window, while the two real covers are out of sight); the text of the window
 * comes in after the first third; and the window is as opaque as it will be from the first frame, because the shade behind it darkens the page
 * by its colour, not by fading itself with the window inside. With no cover to grow from (the window opened from a sheet of the phone), it grows
 * a little in place. With «reduce motion», or a browser that cannot animate, nothing moves: the window is there, as before.
 */
import { MOTION, canAnimate, lessMotion } from '../../utils/motion.js'

/** The clip of the window that shows only the rectangle of the cover (never past the window's own edges). */
function coverClip(panel: HTMLElement, cover: Element): string | null {
    if (!cover.isConnected) return null
    const from = cover.getBoundingClientRect()
    const to = panel.getBoundingClientRect()
    if (to.width === 0 || to.height === 0 || from.width === 0) return null
    const edge = (value: number) => `${Math.max(0, Math.round(value))}px`
    return `inset(${edge(from.top - to.top)} ${edge(to.right - from.right)} ${edge(to.bottom - from.bottom)} ${edge(from.left - to.left)} round 10px)`
}

/** The animations the stylesheet gives the window (it rose 20 px as it faded in) give way to the growth. */
const quietStylesheet = (panel: HTMLElement) => panel.getAnimations?.().forEach(animation => { if (!(animation instanceof CSSTransition)) animation.cancel() })

const moves = (panel: HTMLElement | null): panel is HTMLElement => Boolean(panel) && !lessMotion() && canAnimate(panel)

/** The part of the growth the text of the window waits out before it comes in (the prototype's own number). */
export const TEXT_AFTER = 0.35

/** The cover of the window: the first thing in its header (AlbumWindow.tsx; public/css/mobile.css sizes it by the same words). */
const WINDOW_COVER = '.modal-header > :first-child'

type Timing = { duration: number; easing: string }

/** When the animation is over, however it ended (a browser, or a test, whose animation has no end to wait for: never). */
const after = (animation: Animation, then: () => void): void => { animation.finished?.then(then, then) }

/**
 * The shade behind the window darkens the page by its colour (and blurs it) instead of fading itself in with the window inside: the window is
 * opaque from the first frame. On the phone the window fills the screen and its tracks showed over the grid of covers half way.
 */
function shadeWithoutTheWindow(panel: HTMLElement, timing: Timing): void {
    const shade = panel.closest<HTMLElement>('.modal-overlay')
    if (!shade) return
    quietStylesheet(shade)
    shade.animate([{ backgroundColor: 'rgba(0, 0, 0, 0)', backdropFilter: 'blur(0px)' }, {}], timing)
}

/** A copy of the window's cover, over the window, where the window's cover is. */
function flyingCopy(place: HTMLElement, host: HTMLElement): HTMLElement {
    const at = place.getBoundingClientRect()
    const origin = host.getBoundingClientRect()
    const copy = place.cloneNode(true) as HTMLElement
    copy.setAttribute('aria-hidden', 'true')
    Object.assign(copy.style, { position: 'absolute', left: `${at.left - origin.left}px`, top: `${at.top - origin.top}px`, width: `${at.width}px`, height: `${at.height}px`, margin: '0', zIndex: '1', pointerEvents: 'none', transformOrigin: '0 0' })
    return copy
}

/** The cover flies from where it was touched to its place in the window; the two real covers are out of sight meanwhile. */
function flyTheCover(panel: HTMLElement, cover: Element, timing: Timing): void {
    const place = panel.querySelector<HTMLElement>(WINDOW_COVER)
    const host = panel.parentElement
    if (!place || !host) return
    const to = place.getBoundingClientRect()
    const from = cover.getBoundingClientRect()
    if (to.width === 0) return
    const copy = flyingCopy(place, host)
    const touched = cover as HTMLElement
    host.appendChild(copy)
    place.style.visibility = 'hidden'
    touched.style.visibility = 'hidden'
    const land = () => { copy.remove(); place.style.visibility = ''; touched.style.visibility = '' }
    after(copy.animate([{ transform: `translate(${Math.round(from.left - to.left)}px, ${Math.round(from.top - to.top)}px) scale(${from.width / to.width})` }, { transform: 'none' }], timing), land)
}

/** What the window says: everything in it but its cover. */
function textOf(panel: HTMLElement): Element[] {
    const place = panel.querySelector(WINDOW_COVER)
    const head = place?.parentElement ?? null
    const beside = head ? [...head.children].filter(child => child !== place) : []
    return [...panel.children].filter(child => child !== head).concat(beside)
}

/** The text of the window comes in after the first third of the growth. */
function textComesLater(panel: HTMLElement, duration: number): void {
    for (const part of textOf(panel)) part.animate([{ opacity: 0 }, { opacity: 0, offset: TEXT_AFTER }, { opacity: 1 }], { duration, easing: 'linear' })
}

/** The window opens out of the cover. */
export function growOut(panel: HTMLElement | null, cover: Element | null): void {
    if (!moves(panel)) return
    const clip = cover ? coverClip(panel, cover) : null
    quietStylesheet(panel)
    const { in: duration, inEase: easing } = MOTION.window
    if (!clip || !cover) {
        panel.animate([{ opacity: 0, transform: 'scale(.94)' }, { opacity: 1, transform: 'none' }], { duration, easing })
        return
    }
    panel.animate([{ clipPath: clip }, { clipPath: 'inset(0px 0px 0px 0px round 16px)' }], { duration, easing })
    shadeWithoutTheWindow(panel, { duration, easing })
    flyTheCover(panel, cover, { duration, easing })
    textComesLater(panel, duration)
}

/** The window closes back into the cover (it leaves the page after MOTION.window.out). */
export function shrinkBack(panel: HTMLElement | null, cover: Element | null): void {
    if (!moves(panel)) return
    const clip = cover ? coverClip(panel, cover) : null
    quietStylesheet(panel)
    const { out: duration, outEase: easing } = MOTION.window
    if (clip) panel.animate([{ clipPath: 'inset(0px 0px 0px 0px round 16px)' }, { clipPath: clip }], { duration, easing, fill: 'forwards' })
    else panel.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.94)' }], { duration, easing, fill: 'forwards' })
}
