/**
 * screenPassage - the passage from one screen to the next, the one mechanism of the router for every screen (F94, REQ-01; the way «C» the owner
 * approved, «2.C»). The router asks it to `begin` when a route changes and tells it when the new screen `arrive`s or the passage `fail`s; app.js
 * gives it to the router (`router.setPassage`), so the router's own default stays a cut, as it always was, and its tests do not change.
 *
 *   begin     the screen being left goes on the touch: an inert copy of it (the view itself is destroyed at once, as before: nothing it did
 *             goes on) fades out in 90 ms (100 ms without the browser's view transitions), from where it is (a second touch never flashes it
 *             back); the stop of the menu lights and the fire runs to it (stores/screenPassage.js, read by the bar of the shell)
 *   150 ms    the screen has not come: its skeleton comes in where the copy was (utils/screenSkeleton.js), in 210 ms growing from 98 % (200 ms,
 *             only fading, without the view transitions), and the lit stretch of the bars moves (UAT-327)
 *   arrive    with the browser's view transitions, what is left of the screen of now fades in 90 ms and the new one comes in 210 ms growing
 *             from 98 % (the CSS is public/css/screen-motion.css); without them, the way A: out in 100 ms, in in 200 ms, only fading. A screen
 *             that comes once the copy is gone (and before the skeleton) only comes in. After a skeleton (shown at least 300 ms) the screen
 *             takes its place fading in 150 ms. The focus goes to the title of the new screen and a screen reader hears its name (not on the
 *             first screen of a visit)
 *   fail      «No connection» (or «a new version», with the bars still moving) comes in as a screen; the bars go flat
 *
 * REQ-04: no screen is held by an animation. A new begin, or a failure, finishes every animation on its way at once; the passage left behind
 * never draws. With «reduce motion» asked of the system, every change is a cut and the skeleton still shows (REQ-03); after the system's own
 * «back» animation (the iPhone's swipe), the page adds none.
 */
import { MOTION, canAnimate, lessMotion } from './motion.js'
import { skeletonHtml } from './screenSkeleton.js'
import { t } from '../i18n/t.js'
import { screenPassageStore } from '../stores/screenPassage.js'

/** The passage the router has by default: a cut, as the router always did it. */
export const instantPassage = Object.freeze({
    begin(container, path, leave) {
        leave()
        return { arrive: async (update) => update(), fail: async (update) => update(), end: () => { } }
    }
})

const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms))

/** What is on the screen now, as a copy nobody can touch, for the screen to stay in view while the next one comes. */
function heldCopy(container, doc) {
    const held = doc.createElement('div')
    held.className = 'screen-held'
    held.setAttribute('inert', '')
    held.setAttribute('aria-hidden', 'true')
    for (const child of container.childNodes) held.appendChild(child.cloneNode(true))
    return held
}

/** How much of the screen being left is still seen: 1, or less when a touch came while a copy was already fading out (0: gone). */
function seenNow(container, win) {
    const held = container.firstElementChild
    if (!held?.classList.contains('screen-held') || container.childElementCount !== 1) return 1
    const opacity = Number.parseFloat(win.getComputedStyle?.(held).opacity ?? '')
    return Number.isFinite(opacity) ? Math.min(1, Math.max(0, opacity)) : 1
}

/** Whether nobody chose where the focus is: nowhere, the page, the screen itself, or the stop of the menu that was touched. */
const focusIsFree = (active, container, doc) => !active || active === doc.body || active === container || !active.isConnected || Boolean(active.closest?.('nav.ms'))

/** Whether an element is drawn (a browser without the question: taken as drawn). */
const shown = (element) => (typeof element.checkVisibility === 'function' ? element.checkVisibility() : true)

/**
 * The title of the screen that arrived takes the focus, unless the screen (or a window it opened) put it somewhere itself. The stop of the menu that
 * was touched, which the bar draws again at the end of the passage, does not keep it.
 */
function focusTitle(container, doc) {
    if (!focusIsFree(doc.activeElement, container, doc)) return
    const titles = [...container.querySelectorAll('h1')]
    if (titles.length === 0) return
    // a screen whose title is not shown (the phone's Albums: the top bar names it) gives the focus to the screen itself
    const target = titles.find(shown) ?? container
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1')
    // no ring is drawn around a title the passage gave the focus to (public/css/screen-motion.css; UAT-325)
    if (target !== container) target.setAttribute('data-passage-focus', '')
    if (doc.activeElement !== target) target.focus({ preventScroll: true })
}

/** How long a screen that draws its title late, or draws it again (it read what it shows first), keeps being given the focus on its title. */
const TITLE_WATCH_MS = 1500

/** The focus goes to the title now and, while the screen settles, to the title it draws again; the watch ends with the next passage. */
function watchTitle(container, doc) {
    focusTitle(container, doc)
    if (typeof MutationObserver !== 'function') return () => { }
    const observer = new MutationObserver(() => focusTitle(container, doc))
    observer.observe(container, { childList: true, subtree: true })
    const timer = setTimeout(() => observer.disconnect(), TITLE_WATCH_MS)
    return () => { clearTimeout(timer); observer.disconnect() }
}

/**
 * @param {Object} [options]
 * @param {Document} [options.doc]
 * @param {Window} [options.win]
 * @param {{ set: Function }} [options.store] - where the bars read the phase
 * @param {(path: string) => string} [options.nameOf] - the name of the screen at an address (the menu's)
 * @param {typeof MOTION} [options.timing]
 */
export function createScreenPassage({ doc = document, win = window, store = screenPassageStore, nameOf = () => '', timing = MOTION } = {}) {
    const running = new Set()
    let current = null
    let arrivals = 0
    let systemMoved = false
    let announcer = null
    let lastTransition = null
    let stopWatchingTitle = () => { }
    // The system's own «back» animation (Safari's swipe): heard before the router hears the same event
    win.addEventListener?.('popstate', (event) => { systemMoved = Boolean(event.hasUAVisualTransition) }, { capture: true })

    const track = (animation) => {
        running.add(animation)
        const forget = () => running.delete(animation)
        animation.finished?.then(forget, forget)
        return animation
    }
    /** REQ-04: every animation on its way ends now, at its last frame. */
    const finishAll = () => {
        for (const animation of [...running]) {
            try { animation.skipTransition ? animation.skipTransition() : animation.finish() } catch { animation.cancel?.() }
        }
        running.clear()
    }

    function announce(text) {
        if (!text) return
        if (!announcer) {
            announcer = doc.createElement('div')
            announcer.className = 'sr-only'
            announcer.setAttribute('aria-live', 'polite')
            announcer.id = 'screen-announcer'
            doc.body.appendChild(announcer)
        }
        announcer.textContent = ''
        setTimeout(() => { announcer.textContent = text }, 30)
    }

    const hasViewTransitions = () => typeof doc.startViewTransition === 'function'

    async function viaViewTransition(update, live, gone) {
        const root = doc.documentElement
        root.classList.add('screen-passage')
        // nothing is left to fade out: the new screen comes in at once (public/css/screen-motion.css)
        root.classList.toggle('screen-passage-enter', gone)
        let result = false
        const transition = track(doc.startViewTransition(() => { if (live()) result = update(); return result }))
        lastTransition = transition
        // a skipped transition rejects `ready`: that is the skip asked for (REQ-04), not a failure
        transition.ready?.catch(() => { })
        transition.finished.finally(() => { if (lastTransition === transition) root.classList.remove('screen-passage', 'screen-passage-enter') })
        await transition.updateCallbackDone
        return result
    }

    async function viaFade(container, update, live, gone) {
        const plain = timing.plainScreen
        if (gone) {
            const result = await update()
            track(container.animate([{ opacity: 0 }, { opacity: 1 }], { duration: plain.in, easing: plain.inEase }))
            return result
        }
        const out = track(container.animate([{ opacity: 1 }, { opacity: 0 }], { duration: plain.out, easing: plain.outEase, fill: 'forwards' }))
        await out.finished.catch(() => { })
        out.cancel()
        if (!live()) return false
        const result = await update()
        track(container.animate([{ opacity: 0 }, { opacity: 1 }], { duration: plain.in, easing: plain.inEase }))
        return result
    }

    /** The change of what #app shows, with the motion this browser and this person allow. */
    function swap(container, update, moving, live, gone = false) {
        if (!moving || !container.isConnected) return live() ? update() : false
        if (hasViewTransitions()) return viaViewTransition(update, live, gone)
        if (canAnimate(container)) return viaFade(container, update, live, gone)
        return live() ? update() : false
    }

    /**
     * The screen being left goes on the touch (UAT-327): its copy fades out from where it is and stays out.
     * @returns {Animation|null} the fade, or null when nothing moves (less motion, a browser that does not animate, a copy already gone)
     */
    function fadeOut(held, from, moving) {
        if (!moving || !canAnimate(held)) return null
        if (from <= 0) { held.style.opacity = '0'; return null }
        const out = hasViewTransitions() ? timing.screen : timing.plainScreen
        return track(held.animate([{ opacity: from }, { opacity: 0 }], { duration: Math.round(out.out * from), easing: out.outEase, fill: 'forwards' }))
    }

    /** The skeleton comes in where the screen was: growing from 98 % with the view transitions' browsers, only fading in the others. */
    function fadeIn(skeleton, moving) {
        if (!moving || !skeleton || !canAnimate(skeleton)) return
        const grows = hasViewTransitions()
        const into = grows ? timing.screen : timing.plainScreen
        const from = grows ? { opacity: 0, transform: `scale(${into.scaleFrom})` } : { opacity: 0 }
        const to = grows ? { opacity: 1, transform: 'none' } : { opacity: 1 }
        track(skeleton.animate([from, to], { duration: into.in, easing: into.inEase }))
    }

    function begin(container, path, leave) {
        stopWatchingTitle()
        const seen = seenNow(container, win)
        finishAll()
        current?.end()
        const moving = !lessMotion(win) && !systemMoved
        systemMoved = false
        const held = heldCopy(container, doc)
        leave()
        container.replaceChildren(held)
        const exit = fadeOut(held, seen, moving)
        store.set('leaving', path)
        const passage = new Passage({ container, path, moving, exit, gone: moving && seen <= 0 })
        current = passage
        return passage
    }

    class Passage {
        constructor({ container, path, moving, exit, gone }) {
            // `gone`: the copy of the screen being left has faded out, so what comes next only comes in
            Object.assign(this, { container, path, moving, gone, exit, alive: true, arriving: false, skeletonAt: null })
            this.live = () => this.alive
            exit?.finished?.then(() => { this.gone = true }, () => { })
            this.timer = setTimeout(() => this.showSkeleton(), timing.wait.after)
        }

        showSkeleton() {
            // the skeleton is drawn only while nothing has arrived
            if (!this.alive || this.arriving) return
            this.skeletonAt = performance.now()
            store.set('waiting')
            this.container.innerHTML = skeletonHtml(this.path, nameOf)
            fadeIn(this.container.firstElementChild, this.moving)
            if (arrivals > 0) announce(t('notices.router.loadingScreen', { screen: nameOf(this.path) }))
        }

        async arrive(update) {
            clearTimeout(this.timer)
            if (!this.alive) return false
            this.arriving = true
            const result = this.skeletonAt === null ? await swap(this.container, update, this.moving, this.live, this.gone) : await this.replaceSkeleton(update)
            if (!this.alive) return result
            this.alive = false
            if (arrivals++ > 0) {
                stopWatchingTitle = watchTitle(this.container, doc)
                announce(nameOf(this.path))
            }
            store.set('idle')
            return result
        }

        async replaceSkeleton(update) {
            const rest = timing.wait.atLeast - (performance.now() - this.skeletonAt)
            if (this.moving && rest > 0) await delay(rest)
            if (!this.alive) return false
            const result = await update()
            if (this.moving && canAnimate(this.container)) {
                track(this.container.animate([{ opacity: 0 }, { opacity: 1 }], { duration: timing.wait.replace, easing: timing.screen.inEase }))
            }
            return result
        }

        async fail(update, { renewing = false } = {}) {
            clearTimeout(this.timer)
            if (!this.alive) return
            this.arriving = true
            // finishing every animation ended the fade of the copy too: before a skeleton, the failure only comes in
            finishAll()
            await swap(this.container, update, this.moving, this.live, this.skeletonAt === null && (this.gone || Boolean(this.exit)))
            this.alive = false
            arrivals++
            store.set(renewing ? 'waiting' : 'failed')
        }

        /** The route went elsewhere without a screen (a redirect, the entry page): nothing more is drawn by this passage. */
        end() {
            clearTimeout(this.timer)
            if (this.alive && current === this) store.set('idle')
            this.alive = false
        }
    }

    return { begin, finishAll }
}
