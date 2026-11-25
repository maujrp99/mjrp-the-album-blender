/**
 * growFromCover - the album window is born from the cover that was touched and goes back to it (F94, TRN-07 of the way «C»: 280 ms in, 220 ms
 * out, the curves of utils/motion.js). The window is in its place from the first frame; what moves is its clip, from the rectangle of the cover to the
 * whole window, so nothing in it is stretched. With no cover to grow from (the window opened from a sheet of the phone), it grows a little in place.
 * With «reduce motion», or a browser that cannot animate, nothing moves: the window is there, as before.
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
const quietStylesheet = (panel: HTMLElement) => panel.getAnimations().forEach(animation => { if (!(animation instanceof CSSTransition)) animation.cancel() })

const moves = (panel: HTMLElement | null): panel is HTMLElement => Boolean(panel) && !lessMotion() && canAnimate(panel)

/** The window opens out of the cover. */
export function growOut(panel: HTMLElement | null, cover: Element | null): void {
    if (!moves(panel)) return
    const clip = cover ? coverClip(panel, cover) : null
    quietStylesheet(panel)
    const { in: duration, inEase: easing } = MOTION.window
    if (clip) panel.animate([{ clipPath: clip }, { clipPath: 'inset(0px 0px 0px 0px round 16px)' }], { duration, easing })
    else panel.animate([{ opacity: 0, transform: 'scale(.94)' }, { opacity: 1, transform: 'none' }], { duration, easing })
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
