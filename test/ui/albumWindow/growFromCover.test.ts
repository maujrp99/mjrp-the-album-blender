/**
 * F94 (REQ-02, TRN-07, ^f94-window-open-close): the album window is born from the cover that was touched (280 ms) and goes back to it (220 ms);
 * the cover is the last touch, remembered at the start of the app (utils/tapOrigin.js). With «reduce motion», nothing moves.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { growOut, shrinkBack } from '../../../public/js/ui/albumWindow/growFromCover'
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
