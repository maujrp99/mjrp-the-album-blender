// @vitest-environment node
/**
 * F94: the numbers of the way «C» are written in utils/motion.js and, for what the browser styles in CSS (the view transitions, the sheets of
 * the phone), once more in the stylesheets. This keeps them equal, and keeps «reduce motion» in the stylesheet (REQ-03).
 */
import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { MOTION } from '../../public/js/utils/motion.js'

const css = (file) => fs.readFileSync(path.resolve('public/css', file), 'utf8').replace(/\s+/g, ' ')
const motion = css('screen-motion.css')
const phone = css('mobile.css')

describe('the stylesheets move with the numbers of utils/motion.js (F94)', () => {
    it('the screen of now fades out in 90 ms, accelerating; the new one comes in 210 ms after it, from 98 %', () => {
        expect(motion).toContain(`::view-transition-old(app-screen) { animation: screen-out ${MOTION.screen.out}ms ${MOTION.screen.outEase} both;`)
        expect(motion).toContain(`::view-transition-new(app-screen) { animation: screen-in ${MOTION.screen.in}ms ${MOTION.screen.inEase} ${MOTION.screen.out}ms both;`)
        expect(motion).toContain(`transform: scale(${String(MOTION.screen.scaleFrom).replace(/^0/, '')})`)
    })

    it('a touch goes through a view transition to the page (REQ-04)', () => {
        expect(motion).toContain('::view-transition { pointer-events: none; }')
    })

    it('the sheets of the phone rise in 280 ms and fall in 200 ms, with the curves of the screens', () => {
        expect(phone).toContain(`--phone-rise: ${MOTION.sheet.in}ms;`)
        expect(phone).toContain(`--phone-slide: ${MOTION.sheet.out}ms;`)
        expect(phone).toContain(`--phone-ease-rise: ${MOTION.sheet.inEase.replace(/,/g, ', ')};`)
        expect(phone).toContain(`--phone-ease-fall: ${MOTION.sheet.outEase.replace(/,/g, ', ')};`)
    })

    it('with «reduce motion», the bars that wait stay still and the view transitions do not move (REQ-03)', () => {
        const reduced = motion.slice(motion.indexOf('@media (prefers-reduced-motion: reduce)'))
        expect(reduced).toContain('.eqbar.waiting i.on { animation: none; }')
        expect(reduced).toContain('::view-transition-old(app-screen), ::view-transition-new(app-screen) { animation: none; }')
    })

    it('UAT-325: no ring is drawn around the title the passage gave the focus to, whatever the browser takes that focus for', () => {
        expect(motion).toContain('#app [data-passage-focus]:focus, #app [data-passage-focus]:focus-visible { outline: none; }')
    })

    it('the orange line at the top is gone from the stylesheets too', () => {
        expect(css('animations.css')).not.toContain('progress-indeterminate')
    })
})
