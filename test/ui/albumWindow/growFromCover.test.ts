/**
 * F94 (REQ-02, TRN-07, ^f94-window-open-close): the album window is born from the cover that was touched (280 ms) and goes back to it (220 ms);
 * the cover is the last touch, remembered at the start of the app (utils/tapOrigin.js). With «reduce motion», nothing moves.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { growOut, shrinkBack, TEXT_AFTER } from '../../../public/js/ui/albumWindow/growFromCover'
import { rememberTaps, tappedImage, forgetTaps } from '../../../public/js/utils/tapOrigin.js'
import { MOTION } from '../../../public/js/utils/motion.js'

const rect = (left: number, top: number, width: number, height: number) => ({ left, top, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON: () => ({}) }) as DOMRect

describe('the album window grows out of the cover (F94)', () => {
    let played: { frames: Keyframe[]; options: KeyframeAnimationOptions }[]
    let panel: HTMLElement
    let cover: HTMLElement

    beforeEach(() => {
        played = []
        window.matchMedia = vi.fn(() => ({ matches: false })) as unknown as typeof window.matchMedia
        HTMLElement.prototype.animate = function (frames: Keyframe[], options: KeyframeAnimationOptions) { played.push({ frames, options }); return {} as Animation } as unknown as typeof HTMLElement.prototype.animate
        HTMLElement.prototype.getAnimations = () => []
        document.body.innerHTML = '<button id="card"><img id="cover" alt=""></button><div id="panel"></div>'
        panel = document.getElementById('panel')!
        cover = document.getElementById('cover')!
        panel.getBoundingClientRect = () => rect(100, 50, 800, 600)
        cover.getBoundingClientRect = () => rect(140, 300, 160, 160)
    })
    afterEach(() => {
        delete (HTMLElement.prototype as { animate?: unknown }).animate
        delete (HTMLElement.prototype as { getAnimations?: unknown }).getAnimations
        delete (window as { matchMedia?: unknown }).matchMedia
        document.body.innerHTML = ''
        forgetTaps()
    })

    it('opens in 280 ms from the rectangle of the cover to the whole window, with the curve of what travels', () => {
        growOut(panel, cover)
        expect(played[0].frames).toEqual([{ clipPath: 'inset(250px 600px 190px 40px round 10px)' }, { clipPath: 'inset(0px 0px 0px 0px round 16px)' }])
        expect(played[0].options).toMatchObject({ duration: MOTION.window.in, easing: MOTION.window.inEase })
    })

    it('closes back into the cover in 220 ms', () => {
        shrinkBack(panel, cover)
        expect(played[0].frames.at(-1)).toEqual({ clipPath: 'inset(250px 600px 190px 40px round 10px)' })
        expect(played[0].options).toMatchObject({ duration: MOTION.window.out, easing: MOTION.window.outEase, fill: 'forwards' })
    })

    it('with no cover (opened from a sheet) it grows a little in place', () => {
        growOut(panel, null)
        expect(played[0].frames).toEqual([{ opacity: 0, transform: 'scale(.94)' }, { opacity: 1, transform: 'none' }])
    })

    it('with «reduce motion» nothing moves (REQ-03)', () => {
        window.matchMedia = vi.fn(() => ({ matches: true })) as unknown as typeof window.matchMedia
        growOut(panel, cover)
        shrinkBack(panel, cover)
        expect(played).toHaveLength(0)
    })

    it('the cover is the image of the last touch, for a moment, and only while it is on the page', () => {
        let now = 0
        rememberTaps(document, () => now)
        document.getElementById('card')!.click()
        expect(tappedImage(now + 100)).toBe(cover)
        expect(tappedImage(now + 5000)).toBeNull()
        document.getElementById('card')!.click()
        cover.remove()
        document.getElementById('card')!.remove()
        expect(tappedImage(now + 100)).toBeNull()
    })
})

describe('as the window opens, the cover flies, the text comes later and the window is opaque (F94, UAT-328)', () => {
    interface Play { on: Element; frames: Keyframe[]; options: KeyframeAnimationOptions; end: () => void }
    let played: Play[]
    let panel: HTMLElement
    let touched: HTMLElement
    let place: HTMLElement
    const by = (pick: (play: Play) => boolean) => played.filter(pick)

    beforeEach(() => {
        played = []
        window.matchMedia = vi.fn(() => ({ matches: false })) as unknown as typeof window.matchMedia
        HTMLElement.prototype.animate = function (this: Element, frames: Keyframe[], options: KeyframeAnimationOptions) {
            let end = () => { }
            const finished = new Promise<void>(resolve => { end = resolve })
            played.push({ on: this, frames, options, end })
            return { finished } as unknown as Animation
        } as unknown as typeof HTMLElement.prototype.animate
        HTMLElement.prototype.getAnimations = () => []
        document.body.innerHTML = `<button id="card"><img id="touched" alt=""></button>
            <div class="modal-overlay" id="shade"><div id="panel">
                <div id="bar">Album</div>
                <div id="head" class="modal-header"><div id="place"><img alt=""></div><div id="details">Title</div><button id="x">x</button></div>
                <div id="tracks">tracks</div>
            </div></div>`
        panel = document.getElementById('panel')!
        touched = document.getElementById('touched')!
        place = document.getElementById('place')!
        document.getElementById('shade')!.getBoundingClientRect = () => rect(0, 0, 1000, 700)
        panel.getBoundingClientRect = () => rect(100, 50, 800, 600)
        touched.getBoundingClientRect = () => rect(140, 300, 160, 160)
        place.getBoundingClientRect = () => rect(124, 74, 128, 128)
    })
    afterEach(() => {
        delete (HTMLElement.prototype as { animate?: unknown }).animate
        delete (HTMLElement.prototype as { getAnimations?: unknown }).getAnimations
        delete (window as { matchMedia?: unknown }).matchMedia
        document.body.innerHTML = ''
    })

    it('a copy of the window\'s cover flies from the cover touched to its place, over the window, in the 280 ms of the growth; the two real covers are out of sight', async () => {
        growOut(panel, touched)
        const copy = document.querySelector<HTMLElement>('#shade > [aria-hidden="true"]')!
        expect(copy.style.left).toBe('124px')
        expect(copy.style.top).toBe('74px')
        expect(copy.style.width).toBe('128px')
        expect(copy.style.pointerEvents).toBe('none')
        const [flight] = by(play => play.on === copy)
        expect(flight.frames).toEqual([{ transform: 'translate(16px, 226px) scale(1.25)' }, { transform: 'none' }])
        expect(flight.options).toMatchObject({ duration: MOTION.window.in, easing: MOTION.window.inEase })
        expect(place.style.visibility).toBe('hidden')
        expect(touched.style.visibility).toBe('hidden')

        flight.end()
        await Promise.resolve()
        expect(document.querySelector('#shade > [aria-hidden="true"]')).toBeNull()
        expect(place.style.visibility).toBe('')
        expect(touched.style.visibility).toBe('')
    })

    it('the text of the window (all of it but the cover) comes in after the first third', () => {
        growOut(panel, touched)
        const text = by(play => 'opacity' in play.frames[0])
        expect(text.map(play => play.on.id).sort()).toEqual(['bar', 'details', 'tracks', 'x'])
        expect(text[0].frames).toEqual([{ opacity: 0 }, { opacity: 0, offset: TEXT_AFTER }, { opacity: 1 }])
        expect(TEXT_AFTER).toBeGreaterThanOrEqual(1 / 3)
        expect(text[0].options).toMatchObject({ duration: MOTION.window.in })
    })

    it('the shade darkens the page by its colour and never fades the window with it: the window is opaque from the first frame', () => {
        const shade = document.getElementById('shade')!
        const fadeIn = { cancel: vi.fn() }
        vi.stubGlobal('CSSTransition', class { })
        shade.getAnimations = () => [fadeIn as unknown as Animation]
        growOut(panel, touched)
        expect(fadeIn.cancel).toHaveBeenCalled()
        const [darkening] = by(play => play.on === shade)
        expect(darkening.frames[0]).toMatchObject({ backgroundColor: 'rgba(0, 0, 0, 0)' })
        expect(played.some(play => (play.on === shade || play.on === panel) && 'opacity' in play.frames[0])).toBe(false)
        vi.unstubAllGlobals()
    })
})

