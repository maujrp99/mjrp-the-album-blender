/**
 * F94 (REQ-01, REQ-03, REQ-04): the passage from one screen to the next, the one mechanism the router is given (utils/screenPassage.js), on the
 * way «C» the owner approved («2.C»). What the browser offers is faked here: the view transitions (`document.startViewTransition`), the Web
 * Animations (`element.animate`) and «reduce motion» (`matchMedia`); jsdom has none of them, which is also the case «a cut».
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { createScreenPassage, instantPassage } from '../../public/js/utils/screenPassage.js'
import { createScreenPassageStore } from '../../public/js/stores/screenPassage.js'
import { MOTION } from '../../public/js/utils/motion.js'

const names = { '/albums': 'Albums', '/blend': 'Blend', '/inventory': 'Collection', '/start': 'Create' }
const nameOf = (path) => names[path] ?? ''

/** An animation of the Web Animations API that ends when its time is up, or at once when finished. */
function fakeAnimation(duration, log) {
    let end
    const animation = { duration, finished: new Promise(resolve => { end = resolve }), finish: vi.fn(() => end(animation)), cancel: vi.fn(() => end(animation)) }
    setTimeout(() => end(animation), duration)
    log.push(animation)
    return animation
}

/** The browser's view transitions: the update runs in a microtask, the animation takes 300 ms or ends when skipped. */
function fakeViewTransitions(log) {
    document.startViewTransition = vi.fn((update) => {
        let end
        const finished = new Promise(resolve => { end = resolve })
        const transition = { updateCallbackDone: Promise.resolve().then(update).then(() => undefined), finished, skipTransition: vi.fn(() => end()) }
        setTimeout(() => end(), 300)
        log.push(transition)
        return transition
    })
}

const reduceMotion = (on) => { window.matchMedia = vi.fn(query => ({ matches: on && query.includes('reduce'), addEventListener() { }, removeEventListener() { } })) }

describe('the passage between the screens (F94)', () => {
    let app, store, passage, animations, transitions

    const screen = (html) => () => { app.innerHTML = html; return true }
    /** The Web Animations of the page, faked: each one keeps what it moves, its frames, its options and when (ms after the test began) it started. */
    let began
    const animateFake = () => {
        HTMLElement.prototype.animate = function (frames, options) {
            const target = this.id ? `#${this.id}` : `.${this.classList[0]}`
            return Object.assign(fakeAnimation(options.duration, animations), { target, frames, options, at: Date.now() - began })
        }
    }
    const on = (target) => animations.filter(a => a.target === target)

    beforeEach(() => {
        vi.useFakeTimers()
        began = Date.now()
        app = document.createElement('div')
        app.id = 'app'
        app.innerHTML = '<h1>Albums</h1><button id="old">a cover</button>'
        document.body.appendChild(app)
        store = createScreenPassageStore()
        passage = createScreenPassage({ store, nameOf })
        animations = []
        transitions = []
        reduceMotion(false)
    })

    afterEach(() => {
        vi.useRealTimers()
        document.body.innerHTML = ''
        delete document.startViewTransition
        delete window.matchMedia
        delete HTMLElement.prototype.animate
        document.documentElement.className = ''
    })

    it('the router’s own passage is a cut: the view of now is left, the new one drawn when it arrives', async () => {
        const leave = vi.fn()
        const one = instantPassage.begin(app, '/blend', leave)
        expect(leave).toHaveBeenCalledTimes(1)
        expect(await one.arrive(() => 'drawn')).toBe('drawn')
    })

    it('the screen being left stays in view as a copy nobody can touch, and the stop lights at once (phase «leaving»)', () => {
        const leave = vi.fn(() => { app.innerHTML = '' }) // a React screen empties #app when it is destroyed
        passage.begin(app, '/blend', leave)
        expect(leave).toHaveBeenCalledTimes(1)
        const held = app.querySelector('.screen-held')
        expect(held.hasAttribute('inert')).toBe(true)
        expect(held.getAttribute('aria-hidden')).toBe('true')
        expect(held.querySelector('#old').textContent).toBe('a cover')
        expect(store.getState()).toEqual({ phase: 'leaving', to: '/blend' })
    })

    it('a screen that comes at once: no skeleton, the screen in place, the bars at rest (no motion in this browser: a cut)', async () => {
        const one = passage.begin(app, '/blend', () => { })
        await vi.advanceTimersByTimeAsync(40)
        await one.arrive(screen('<h1>The Blending Menu</h1>'))
        expect(app.innerHTML).toBe('<h1>The Blending Menu</h1>')
        await vi.advanceTimersByTimeAsync(500)
        expect(app.querySelector('.screen-skeleton')).toBeNull()
        expect(store.getState().phase).toBe('idle')
    })

    it('after 150 ms the skeleton of the screen: its real title, «Loading…», still blocks; the lit stretch of the bars moves (phase «waiting»)', async () => {
        passage.begin(app, '/inventory', () => { })
        await vi.advanceTimersByTimeAsync(149)
        expect(app.querySelector('.screen-skeleton')).toBeNull()
        await vi.advanceTimersByTimeAsync(1)
        expect(app.querySelector('.screen-skeleton__title').textContent).toBe('My Collection')
        expect(app.querySelector('.screen-skeleton__wait').textContent).toBe('Loading…')
        expect(app.querySelector('.screen-skeleton--collection .screen-skeleton__strip')).not.toBeNull()
        expect(store.getState().phase).toBe('waiting')
    })

    it('with motion, the skeleton stays at least 300 ms and the screen takes its place fading in 150 ms', async () => {
        HTMLElement.prototype.animate = function (frames, options) { return fakeAnimation(options.duration, animations) }
        const one = passage.begin(app, '/albums', () => { })
        await vi.advanceTimersByTimeAsync(150 + 100 + 10) // the skeleton came in through the fade of the way A
        expect(app.querySelector('.screen-skeleton')).not.toBeNull()
        const arriving = one.arrive(screen('<h1>All Albums Series</h1>'))
        await vi.advanceTimersByTimeAsync(100)
        expect(app.querySelector('.screen-skeleton')).not.toBeNull() // shown 110 ms: not yet
        await vi.advanceTimersByTimeAsync(200)
        await arriving
        expect(app.querySelector('h1').textContent).toBe('All Albums Series')
        expect(animations.at(-1).duration).toBe(MOTION.wait.replace)
    })

    it('with the browser’s view transitions, the screen changes inside one, and #app is named for it while it runs', async () => {
        fakeViewTransitions(transitions)
        const one = passage.begin(app, '/blend', () => { })
        const arriving = one.arrive(screen('<h1>The Blending Menu</h1>'))
        expect(document.documentElement.classList.contains('screen-passage')).toBe(true)
        expect(await arriving).toBe(true)
        expect(transitions).toHaveLength(1)
        expect(app.textContent).toBe('The Blending Menu')
        await vi.advanceTimersByTimeAsync(300)
        expect(document.documentElement.classList.contains('screen-passage')).toBe(false)
    })

    it('without them, the way A: the screen of now fades out in 100 ms, the new one fades in in 200 ms', async () => {
        animateFake()
        const one = passage.begin(app, '/blend', () => { })
        const arriving = one.arrive(screen('<h1>The Blending Menu</h1>'))
        await vi.advanceTimersByTimeAsync(99)
        expect(app.textContent).not.toContain('Blending') // still fading out
        await vi.advanceTimersByTimeAsync(1)
        await arriving
        expect(app.textContent).toBe('The Blending Menu')
        expect(on('#app').map(a => a.duration)).toEqual([MOTION.plainScreen.out, MOTION.plainScreen.in])
    })

    describe('UAT-327: the screen of now leaves on the touch, the skeleton comes in at 150 ms', () => {
        it('on the touch, the copy of the screen being left fades out in 90 ms, accelerating, and stays out', () => {
            fakeViewTransitions(transitions)
            animateFake()
            passage.begin(app, '/inventory', () => { })
            expect(on('.screen-held')).toHaveLength(1)
            const [exit] = on('.screen-held')
            expect(exit.at).toBe(0)
            expect(exit.frames).toEqual([{ opacity: 1 }, { opacity: 0 }])
            expect(exit.options).toEqual({ duration: MOTION.screen.out, easing: MOTION.screen.outEase, fill: 'forwards' })
            expect(transitions).toHaveLength(0) // no view transition is asked for to leave
        })

        it('without the view transitions the copy leaves in 100 ms (the way A)', () => {
            animateFake()
            passage.begin(app, '/inventory', () => { })
            expect(on('.screen-held')[0].options.duration).toBe(MOTION.plainScreen.out)
        })

        it('at 150 ms the skeleton is in #app and comes in for 210 ms growing from 98 %: no view transition, no fade-out before it', async () => {
            fakeViewTransitions(transitions)
            animateFake()
            passage.begin(app, '/inventory', () => { })
            await vi.advanceTimersByTimeAsync(149)
            expect(app.querySelector('.screen-skeleton')).toBeNull()
            expect(on('.screen-skeleton')).toHaveLength(0)
            await vi.advanceTimersByTimeAsync(1)
            expect(app.querySelector('.screen-skeleton__title').textContent).toBe('My Collection')
            expect(app.querySelector('.screen-held')).toBeNull()
            const [enter] = on('.screen-skeleton')
            expect(enter.at).toBe(MOTION.wait.after)
            expect(enter.frames).toEqual([{ opacity: 0, transform: `scale(${MOTION.screen.scaleFrom})` }, { opacity: 1, transform: 'none' }])
            expect(enter.options).toEqual({ duration: MOTION.screen.in, easing: MOTION.screen.inEase })
            expect(transitions).toHaveLength(0)
            expect(on('#app')).toHaveLength(0)
        })

        it('without the view transitions the skeleton only fades in, in 200 ms, at 150 ms', async () => {
            animateFake()
            passage.begin(app, '/inventory', () => { })
            await vi.advanceTimersByTimeAsync(150)
            const [enter] = on('.screen-skeleton')
            expect(enter.at).toBe(MOTION.wait.after)
            expect(enter.frames).toEqual([{ opacity: 0 }, { opacity: 1 }])
            expect(enter.options.duration).toBe(MOTION.plainScreen.in)
            expect(on('#app')).toHaveLength(0)
        })

        it('a screen that comes at once changes as before: one view transition, the whole passage (out, then in), no skeleton', async () => {
            fakeViewTransitions(transitions)
            animateFake()
            const one = passage.begin(app, '/blend', () => { })
            await vi.advanceTimersByTimeAsync(20)
            expect(await one.arrive(screen('<h1>The Blending Menu</h1>'))).toBe(true)
            expect(transitions).toHaveLength(1)
            expect(document.documentElement.classList.contains('screen-passage')).toBe(true)
            expect(document.documentElement.classList.contains('screen-passage-enter')).toBe(false)
            await vi.advanceTimersByTimeAsync(500)
            expect(app.querySelector('.screen-skeleton')).toBeNull()
            expect(on('.screen-skeleton')).toHaveLength(0)
            expect(on('#app')).toHaveLength(0)
        })

        it('a screen that comes once the copy is gone, before the skeleton, only comes in (nothing is left to fade out)', async () => {
            fakeViewTransitions(transitions)
            animateFake()
            const one = passage.begin(app, '/blend', () => { })
            await vi.advanceTimersByTimeAsync(120)
            await one.arrive(screen('<h1>The Blending Menu</h1>'))
            expect(transitions).toHaveLength(1)
            expect(document.documentElement.classList.contains('screen-passage-enter')).toBe(true)
            await vi.advanceTimersByTimeAsync(300)
            expect(document.documentElement.classList.contains('screen-passage-enter')).toBe(false)
            expect(app.querySelector('.screen-skeleton')).toBeNull()
        })

        it('the same in the way A: the screen fades in in 200 ms, with no 100 ms of nothing before it', async () => {
            animateFake()
            const one = passage.begin(app, '/blend', () => { })
            await vi.advanceTimersByTimeAsync(120)
            await one.arrive(screen('<h1>The Blending Menu</h1>'))
            expect(app.textContent).toBe('The Blending Menu')
            expect(on('#app').map(a => a.duration)).toEqual([MOTION.plainScreen.in])
        })

        it('a second touch while the copy fades never flashes it back: the new copy goes on from where the first was', () => {
            animateFake()
            passage.begin(app, '/blend', () => { })
            const seen = vi.spyOn(window, 'getComputedStyle').mockReturnValue({ opacity: '0.5' })
            passage.begin(app, '/inventory', () => { })
            seen.mockRestore()
            const second = on('.screen-held')[1]
            expect(second.frames).toEqual([{ opacity: 0.5 }, { opacity: 0 }])
            expect(second.options.duration).toBe(MOTION.plainScreen.out / 2)
        })

        it('REQ-03: with «reduce motion» nothing fades: the screen of now stays until the skeleton cuts in at 150 ms', async () => {
            reduceMotion(true)
            animateFake()
            passage.begin(app, '/inventory', () => { })
            expect(app.querySelector('.screen-held #old')).not.toBeNull()
            await vi.advanceTimersByTimeAsync(150)
            expect(app.querySelector('.screen-skeleton')).not.toBeNull()
            expect(animations).toHaveLength(0)
        })
    })

    it('REQ-03: with «reduce motion», a cut even with view transitions; the skeleton still shows, and the screen replaces it at once', async () => {
        reduceMotion(true)
        fakeViewTransitions(transitions)
        HTMLElement.prototype.animate = function (frames, options) { return fakeAnimation(options.duration, animations) }
        const one = passage.begin(app, '/albums', () => { })
        await vi.advanceTimersByTimeAsync(150)
        expect(app.querySelector('.screen-skeleton')).not.toBeNull()
        await one.arrive(screen('<h1>All Albums Series</h1>'))
        expect(app.textContent).toBe('All Albums Series')
        expect(transitions).toHaveLength(0)
        expect(animations).toHaveLength(0)
    })

    it('REQ-04: a new touch finishes at once the transition on its way, and the passage left behind never draws', async () => {
        fakeViewTransitions(transitions)
        const first = passage.begin(app, '/blend', () => { })
        await first.arrive(screen('<h1>The Blending Menu</h1>'))
        const second = passage.begin(app, '/inventory', () => { })
        expect(transitions[0].skipTransition).toHaveBeenCalledTimes(1)
        expect(await first.arrive(screen('<h1>late</h1>'))).toBe(false)
        await second.arrive(screen('<h1>My Collection</h1>'))
        expect(app.textContent).toBe('My Collection')
    })

    it('REQ-04: a touch during the fade of the way A ends the fade and the first screen is never drawn', async () => {
        animateFake()
        const first = passage.begin(app, '/blend', () => { })
        const late = first.arrive(screen('<h1>late</h1>'))
        await vi.advanceTimersByTimeAsync(40)
        passage.begin(app, '/inventory', () => { })
        expect(on('#app')[0].finish).toHaveBeenCalled()
        expect(await late).toBe(false)
        expect(app.textContent).not.toContain('late')
    })

    it('REQ-04: a failure finishes what moves and comes in as a screen; «no connection» lays the bars flat, «a new version» keeps them moving', async () => {
        fakeViewTransitions(transitions)
        animateFake()
        const one = passage.begin(app, '/blend', () => { })
        await vi.advanceTimersByTimeAsync(150)
        await one.fail(screen('<div role="alert">No connection</div>'))
        expect(on('.screen-skeleton')[0].finish).toHaveBeenCalled() // the skeleton on its way in is not waited for
        expect(transitions).toHaveLength(1) // the failure comes in as a screen
        expect(app.textContent).toBe('No connection')
        expect(store.getState().phase).toBe('failed')

        const two = passage.begin(app, '/blend', () => { })
        await two.fail(screen('<div role="status">A new version</div>'), { renewing: true })
        expect(store.getState().phase).toBe('waiting')
    })

    it('the focus goes to the title of the new screen and a screen reader hears its name (not on the first screen of the visit)', async () => {
        await passage.begin(app, '/albums', () => { }).arrive(screen('<h1>All Albums Series</h1>'))
        expect(document.activeElement).toBe(document.body)
        expect(document.getElementById('screen-announcer')).toBeNull()

        await passage.begin(app, '/blend', () => { }).arrive(screen('<h1>The Blending Menu</h1>'))
        expect(document.activeElement).toBe(app.querySelector('h1'))
        // UAT-325: the title the passage gave the focus to is marked, so the stylesheet draws no ring around it (Safari drew its blue one)
        expect(app.querySelector('h1').hasAttribute('data-passage-focus')).toBe(true)
        await vi.advanceTimersByTimeAsync(40)
        const announcer = document.getElementById('screen-announcer')
        expect(announcer.getAttribute('aria-live')).toBe('polite')
        expect(announcer.textContent).toBe('Blend')
    })

    it('a screen whose title is not shown (the phone\'s Albums: the top bar names it) takes the focus itself', async () => {
        await passage.begin(app, '/albums', () => { }).arrive(screen('<h1>All Albums Series</h1>'))
        await passage.begin(app, '/blend', () => { }).arrive(() => { app.innerHTML = '<h1 hidden>Blend</h1>'; app.querySelector('h1').checkVisibility = () => false; return true })
        expect(document.activeElement).toBe(app)
        expect(app.hasAttribute('data-passage-focus')).toBe(false)
    })

    it('a title drawn after the screen arrived (the screen read what it shows first) takes the focus from the screen', async () => {
        vi.useRealTimers()
        await passage.begin(app, '/albums', () => { }).arrive(screen('<h1>All Albums Series</h1>'))
        await passage.begin(app, '/inventory', () => { }).arrive(screen('<p>reading…</p>'))
        app.insertAdjacentHTML('beforeend', '<h1>My Collection</h1>')
        await new Promise(resolve => setTimeout(resolve, 0))
        expect(document.activeElement).toBe(app.querySelector('h1'))
    })

    it('the stop of the menu that was touched does not keep the focus: the title takes it', async () => {
        document.body.insertAdjacentHTML('beforeend', '<nav class="ms"><a href="/blend" id="stop">Blend</a></nav>')
        await passage.begin(app, '/albums', () => { }).arrive(screen('<h1>All Albums Series</h1>'))
        document.getElementById('stop').focus()
        await passage.begin(app, '/blend', () => { }).arrive(screen('<h1>The Blending Menu</h1>'))
        expect(document.activeElement).toBe(app.querySelector('h1'))
    })

    it('a screen that put the focus somewhere itself keeps it', async () => {
        await passage.begin(app, '/albums', () => { }).arrive(screen('<h1>All Albums Series</h1>'))
        await passage.begin(app, '/start', () => { }).arrive(() => { app.innerHTML = '<h1>Create</h1><input id="field">'; app.querySelector('#field').focus(); return true })
        expect(document.activeElement.id).toBe('field')
    })

    it('the skeleton is announced as «Loading <screen>» once the visit has a screen', async () => {
        await passage.begin(app, '/albums', () => { }).arrive(screen('<h1>All Albums Series</h1>'))
        passage.begin(app, '/inventory', () => { })
        await vi.advanceTimersByTimeAsync(150 + 40)
        expect(document.getElementById('screen-announcer').textContent).toBe('Loading Collection')
    })

    it('a passage that ends without a screen (a redirect) draws nothing more and lets the bars rest', async () => {
        const one = passage.begin(app, '/series', () => { })
        one.end()
        await vi.advanceTimersByTimeAsync(500)
        expect(app.querySelector('.screen-skeleton')).toBeNull()
        expect(store.getState().phase).toBe('idle')
    })
})
