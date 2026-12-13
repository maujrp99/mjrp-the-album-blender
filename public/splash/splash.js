/**
 * The entry page alive (F80, REQ-01, REQ-04, REQ-07) — the classic script of the approved prototype
 * (design/inception/splash-crate-v2.html), soft fire, as a module.
 *
 * The record playing: the browser's own scroll decides the track (nothing is hijacked); each track
 * pulls one record from the crate, the caption names it, the menu bar of equalizer bars fills up to
 * it (menu.js: the bar is the menu, one story per item); «Vire o disco» turns the crate to side B.
 * The fire is the light from below: strong on the first screen and on the invitation, soft in
 * between. The automatic motion (fire, breathing bars) rests 10 s after load or after the last
 * scroll; the pause icon stops everything. With reduced motion nothing moves, the icon is hidden
 * and the 3D is not even fetched. The text never waits for any of this. The page's language and
 * the account (signed in: the menu and one «Inicie» button) are decided here too (UAT-240, UAT-241).
 * On the phone (F96) the crate stays on its first track, turned by the style; the albums are one row
 * at the end of the page (shelf.js), no longer a record inside each story.
 * After the page has loaded, the crate the owner published in the Painel takes the place of the fixed set, in the crate
 * and in the phone's row (publishedCrate.js; F82 REQ-11): the fixed set stays when there is none, or when it cannot be read.
 * While it is read the crate, its caption and the row stay hidden in their room, and show once (UAT-358, CRATE_CEILING_MS).
 *
 * Pure parts are exported for the tests; `startSplash(window)` wires them to the page.
 */

import { VIEWS, PAGE_VIEW, recordAt } from './framing.js'
import { t } from './copy.js'
import { chooseLanguage, readStoredLanguage, storeLanguage, pageStorage, applyLanguage } from './lang.js'
import { startMenuBar, applyAccount, threadBarStyle } from './menu.js'
import { startMenuOrder } from './menuOrder.js'
import { hasAccount } from './gate.js'
import { startAmbient } from './ambient.js'
import { startShelf } from './shelf.js'
import { applyDoor } from './visitorDoor.js'
import { startPublishedCrate, shelfItemOf, readsPublishedCrate } from './publishedCrate.js'
import { applyIdentity, seedIdentity, startPublishedIdentity } from './publishedIdentity.js'

export { threadBarStyle }

/** The soft fire, the owner's choice (2026-11-20 «fogo brando na verdade»): peak on A1 and B2, low in between. */
export const FIRE = Object.freeze({ peak: 0.72, low: 0.28 })

export const ORDER = Object.freeze(['a1', 'start', 'albums', 'blend', 'flip', 'playlists', 'inventory', 'end'])

/** Where each part stands: which side faces you, which record is pulled, how strong the fire is. The flip is a band: it pulls nothing, the crate turns while it passes. */
export const TRACKS = Object.freeze({
    a1: { side: 'A', pull: -1, face: 0, fire: FIRE.peak },
    start: { side: 'A', pull: 2, fire: FIRE.low },
    albums: { side: 'A', pull: 0, fire: FIRE.low },
    blend: { side: 'A', pull: 5, fire: FIRE.low },
    flip: { side: 'A', pull: -1, face: 0, fire: (FIRE.low + FIRE.peak) / 2 },
    playlists: { side: 'B', pull: 10, fire: FIRE.low },
    inventory: { side: 'B', pull: 12, fire: FIRE.low },
    end: { side: 'B', pull: -1, face: 13, fire: FIRE.peak }
})

/** The automatic motion rests this long after load or after the last scroll. */
export const MOTION_WINDOW_MS = 10000

/** The track being read: the last section whose top has passed 55% of the viewport. */
export function trackAt(tops, viewportHeight) {
    const mark = viewportHeight * 0.55
    let track = ORDER[0]
    tops.forEach((top, i) => { if (top < mark) track = ORDER[i] })
    return track
}

/** How far the crate has turned (0 = side A, 1 = side B), from where «Flip the record» is. */
export function flipProgress(flipTop, flipHeight, viewportHeight, track) {
    if (ORDER.indexOf(track) > ORDER.indexOf('flip')) return 1
    return Math.max(0, Math.min(1, (viewportHeight * 0.75 - flipTop) / (flipHeight + viewportHeight * 0.25)))
}

/** The record the caption names on a track: the pulled one, or the one in front. */
export const captionIndex = (track, count = 14) => recordAt(TRACKS[track].pull >= 0 ? TRACKS[track].pull : TRACKS[track].face, count)

/** How many records of the fixed set are side B: its last seven (covers.js). A published crate says its own count. */
export const FIXED_SIDE_B = 7

/**
 * How the records in front of the pulled one lean in the CSS crate, as flipped records do: forward by `deg`, against the front wall (their feet
 * `back` px behind it, `step` px apart instead of the row's 34) and `drop` (% of the sleeve) down into the crate, so the pulled record shows over
 * them. UAT-237: the 38 degrees and the step forward of the first drawing took them past the front board, out of its side once the crate was
 * turned to the diagonal. UAT-352: the 12 degrees that fixed it left them nearly standing, over a third of the lifted cover; they lean 38 again,
 * from further back, and the front board is wider (public/splash.html, `.crate-css .front`), so what leans stays behind it.
 */
export const CSS_LEAN = Object.freeze({ deg: 38, drop: 8, step: 10, back: 60 })

/** How high the pulled record of the CSS crate is lifted, in % of the sleeve (UAT-352: 46 before; the scene's top is near on a short window). */
export const CSS_LIFT = 50

/**
 * How far the lifted record of the CSS crate comes forward of its place in the row, in px (UAT-351). It leans back and the record standing behind
 * it leans forward: at 18 px the two met just over the top of the one behind, inside its shadow, and the browser drew that record's top as a band
 * across the lifted cover.
 */
export const CSS_LIFT_FORWARD = 30

/**
 * How long the record being lifted in the CSS crate waits before it moves, in ms (UAT-353). Lifted from among the leaning ones, it left their
 * pose at the same instant as the neighbour that stands up again, and the neighbour's plane passed through the rising cover (90 to 180 ms into
 * the move). The neighbour goes first: from 30 to 150 ms of wait the two never meet; under 30 they still cross, over 150 their feet touch.
 */
export const CSS_LIFT_WAIT = 90

/**
 * How long a record that tips forward out of the standing row waits before it moves, in ms (UAT-354, the mirror of UAT-353). The cover that was
 * lifted comes down to lean in front and the record that stood behind it leans after it: leaving at the same instant, that record's plane passed
 * through the descending cover (44 to 312 ms into the move). The cover goes first: from 40 to 160 ms of wait no two records meet; under 40 they
 * still cross, over 160 the next pair does.
 */
export const CSS_TIP_WAIT = 100

/** Where each record of the CSS crate is on a track: '' (not shown), 'up' (lifted), 'lean' (in front of the lifted one) or 'row' (standing); with its place in the row. */
function cssCratePoses(track, count, sideB) {
    const s = TRACKS[track]
    // side A is every record before the last `sideB`; side B those last ones, the last in front
    const sideA = Array.from({ length: count - sideB }, (_, i) => i)
    const order = s.side === 'A' ? sideA : Array.from({ length: sideB }, (_, i) => count - 1 - i)
    const pull = s.pull >= 0 ? recordAt(s.pull, count) : -1
    const pulledPos = order.indexOf(pull)
    const out = Array.from({ length: count }, () => ({ pose: '', pos: 0 }))
    order.forEach((idx, pos) => { out[idx] = { pose: idx === pull ? 'up' : pos < pulledPos ? 'lean' : 'row', pos } })
    return out
}

/**
 * The CSS crate on a track: for each of the sleeves, whether it shows, its transform, its
 * stacking and how long it waits before it moves. The side facing you stands in a row going back; the
 * pulled record is lifted; the ones in front of it lean forward, inside the crate. `from` is the track
 * the crate shows before this one: the waits depend on where each record comes from.
 */
export function cssCrateLayout(track, count = 14, sideB = FIXED_SIDE_B, from = track) {
    const was = cssCratePoses(from, count, sideB)
    return cssCratePoses(track, count, sideB).map(({ pose, pos }, idx) => {
        if (!pose) return { visible: false, transform: '', zIndex: '', wait: 0 }
        const z = -pos * 34
        if (pose === 'up') return { visible: true, transform: `translate3d(0,-${CSS_LIFT}%,${z + CSS_LIFT_FORWARD}px) rotateX(3deg)`, zIndex: '30', wait: CSS_LIFT_WAIT }
        const transform = pose === 'lean'
            ? `translate3d(0,${CSS_LEAN.drop}%,${-CSS_LEAN.back - pos * CSS_LEAN.step}px) rotateX(-${CSS_LEAN.deg}deg)`
            : `translate3d(0,${-pos * 6.5}%,${z}px) rotateX(-6deg)`
        return { visible: true, transform, zIndex: String(20 - pos), wait: pose === 'lean' && was[idx].pose === 'row' ? CSS_TIP_WAIT : 0 }
    })
}

/**
 * How long the crate, its caption and the phone's row wait hidden for the owner's published crate before the fixed set shows, in ms (UAT-358).
 * They show once, when the read ends in any way, or at this ceiling: the fixed set never shows to be swapped a second later (it read as a
 * stale «previous animation»). A crate that arrives after the ceiling still takes its place (the rare slow case).
 */
export const CRATE_CEILING_MS = 1500

/** The 3D crate comes only to a computer, with WebGL, without a request for less motion. */
export const shouldLoad3d = ({ reduce, phone, webgl, nogl }) => !reduce && !phone && !nogl && webgl

/** The record as the page knows it, from the data the build wrote on each sleeve. */
export const albumOf = (img) => ({
    t: img.dataset.t || '', a: img.dataset.a || '', y: img.dataset.y || '', href: img.dataset.href || ''
})

/** The line under the title in the caption: the year, or "fictional album" (in the page's language). */
export const captionLine = (album, lang = 'pt') => (album.y ? `${album.y}` : t('c.fictional', lang)) // UAT-290: the album's name and the year, no artist (the button's name still says the artist)

function hasWebGL(D) {
    try {
        return Boolean(D.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true }))
    } catch {
        return false
    }
}

/** The ember bed: a quiet Brasa, low in the scene, never behind text. */
function embers(win, cv, getLevel, page) {
    const D = win.document
    const x = cv.getContext && cv.getContext('2d')
    if (!x) return
    const P = []
    const N = page.phone ? 26 : 46
    let w = 0, h = 0, raf = 0, vis = true, last = 0
    const size = () => {
        const r = cv.getBoundingClientRect(), d = Math.min(win.devicePixelRatio || 1, 2)
        w = r.width; h = r.height; cv.width = Math.round(w * d); cv.height = Math.round(h * d); x.setTransform(d, 0, 0, d, 0, 0)
    }
    const spawn = (p, init) => {
        p.x = w * (0.15 + 0.7 * Math.random()); p.y = init ? h * Math.random() : h + 4; p.r = 1 + Math.random() * 2.4
        p.v = 12 + Math.random() * 30; p.l = 0; p.L = 1.6 + Math.random() * 2.2
        p.c = Math.random() < 0.5 ? '249,115,22' : (Math.random() < 0.5 ? '220,38,38' : '251,191,36'); p.s = Math.random() * 6
    }
    const frame = (dt) => {
        const lv = getLevel()
        x.clearRect(0, 0, w, h)
        const g = x.createLinearGradient(0, h, 0, h * 0.2)
        g.addColorStop(0, `rgba(249,115,22,${0.30 * lv})`); g.addColorStop(0.5, `rgba(220,38,38,${0.10 * lv})`); g.addColorStop(1, 'rgba(220,38,38,0)')
        x.fillStyle = g; x.fillRect(0, 0, w, h)
        x.globalCompositeOperation = 'lighter'
        for (let i = 0; i < P.length; i++) {
            const p = P[i]
            if (dt) { p.l += dt; p.y -= p.v * dt; p.x += Math.sin(p.l * 2 + p.s) * 8 * dt }
            if (p.l > p.L || p.y < -4) spawn(p, false)
            const a = (1 - p.l / p.L) * 0.85 * lv * (i < P.length * lv + 4 ? 1 : 0)
            if (a <= 0) continue
            x.fillStyle = `rgba(${p.c},${a.toFixed(3)})`; x.beginPath(); x.arc(p.x, p.y, p.r, 0, 7); x.fill()
        }
        x.globalCompositeOperation = 'source-over'
    }
    const loop = (ts) => {
        raf = 0
        if (!vis || D.hidden) return
        const dt = last ? Math.min((ts - last) / 1000, 0.05) : 0
        last = ts; frame(dt)
        if (page.moving()) raf = win.requestAnimationFrame(loop); else last = 0
    }
    const kick = () => { if (!raf && !page.reduce && vis) raf = win.requestAnimationFrame(loop) }
    size()
    for (let i = 0; i < N; i++) { const p = {}; spawn(p, true); P.push(p) }
    frame(0)
    if ('ResizeObserver' in win) new win.ResizeObserver(() => { size(); frame(0) }).observe(cv)
    if ('IntersectionObserver' in win) new win.IntersectionObserver((e) => { vis = e[0].isIntersecting; if (vis) kick() }).observe(cv)
    D.addEventListener('motionchange', () => { if (page.moving()) kick(); else frame(0) })
    D.addEventListener('trackchange', () => { frame(0); kick() })
    kick()
}

/** The stage on a diagonal (UAT-235): the camera's view and the CSS crate turned the same way, half as far (it has no side walls: at the full turn the leaning records stick out past its front); on a computer the stage reaches the window's right edge, past its column («Palco largo»). */
function setupStage(win, page, scene) {
    const D = win.document
    page.view = VIEWS[PAGE_VIEW]
    if (page.phone) return
    const crateCss = D.getElementById('crate-css')
    if (crateCss && page.view.azimuth) crateCss.style.setProperty('--yaw', `${-page.view.azimuth / 2}deg`)
    if (!page.view.bleed) return
    const bleed = () => {
        scene.style.marginRight = '0px'
        const st = D.getElementById('stage').getBoundingClientRect()
        scene.style.marginRight = `${-Math.max(0, D.documentElement.clientWidth - st.right)}px`
    }
    bleed(); win.addEventListener('resize', bleed)
}

/** The motion window: the automatic motion runs 10 s after load or after the last scroll, then rests. Returns `wake`. */
function motionWindow(win, reduce) {
    const D = win.document
    let restTimer = 0
    return () => {
        if (reduce) return
        D.documentElement.classList.add('moving')
        win.clearTimeout(restTimer)
        restTimer = win.setTimeout(() => { D.documentElement.classList.remove('moving'); D.dispatchEvent(new win.Event('motionchange')) }, MOTION_WINDOW_MS)
        D.dispatchEvent(new win.Event('motionchange'))
    }
}

/** The pause icon: shown unless the system already asks for less motion; its label is the dictionary's. */
function pauseIcon(win, reduce, wake) {
    const D = win.document
    const H = D.documentElement
    const mb = D.getElementById('motion')
    if (!mb) return
    mb.hidden = reduce
    mb.onclick = () => {
        const paused = H.classList.toggle('paused')
        const key = paused ? 'play' : 'pause'
        const label = t(key, H.lang === 'en' ? 'en' : 'pt')
        mb.setAttribute('aria-pressed', paused ? 'true' : 'false')
        mb.setAttribute('data-i18n-aria', key)
        mb.setAttribute('data-i18n-title', key)
        mb.setAttribute('aria-label', label)
        mb.title = label
        if (!paused) wake()
        D.dispatchEvent(new win.Event('motionchange'))
    }
}

/** The accessible name of an album's button: what it does, the album and the artist, and that it opens a new tab. */
const listenLabel = (album, lang) => `${t('c.listen', lang)}: ${album.t}, ${album.a}${t('c.newtab', lang)}`

/**
 * The CSS crate and the caption of the front record; `caption` is drawn again when the language changes.
 * `crate` is what the page shows now (`imgs`, `albums`, `sideB`): the published crate replaces its three fields.
 */
function crateView(win, crate, langOf) {
    const D = win.document
    let shown // the track the crate shows now: the waits of the next move depend on it
    return {
        layoutCss(track) {
            // the phone's crate spreads its records over the row's length whatever their count (UAT-359, public/splash.html `--n`)
            crate.imgs[0]?.parentElement?.style.setProperty('--n', String(crate.imgs.length))
            cssCrateLayout(track, crate.imgs.length, crate.sideB, shown).forEach((place, i) => {
                const im = crate.imgs[i]
                im.classList.toggle('vis', place.visible)
                if (!place.visible) return
                im.style.transitionDelay = place.wait ? `${place.wait}ms,0s` : '' // the wait is the move's; the fade has none
                im.style.transform = place.transform; im.style.zIndex = place.zIndex
            })
            shown = track
        },
        caption(track) {
            const album = crate.albums[captionIndex(track, crate.albums.length)]
            if (!album) return
            const lang = langOf()
            const b = D.createElement('b')
            b.textContent = album.t
            D.getElementById('who').replaceChildren(b, D.createTextNode(captionLine(album, lang)))
            const am = D.getElementById('am')
            if (am && album.href) {
                am.href = album.href
                am.setAttribute('aria-label', listenLabel(album, lang))
            }
        }
    }
}

/**
 * The caption keeps the room it has when the albums change under it: its height, and as many lines for the album's name as
 * the name it shows now takes (on the phone the name wraps; a shorter or a longer one would move the page under it).
 */
function holdCaption(win) {
    const D = win.document
    const caption = D.getElementById('caption')
    const name = D.querySelector('#who b')
    if (!caption || !name) return
    const line = parseFloat(win.getComputedStyle(name).lineHeight) || name.offsetHeight || 1
    caption.style.minHeight = `${caption.offsetHeight}px`
    caption.style.setProperty('--name-lines', String(Math.max(1, Math.round(name.offsetHeight / line))))
    caption.classList.add('held')
}

/**
 * The published crate takes the place of the one on the page: the sleeves of the crate, the albums the caption names and
 * the phone's row, in one go (their images have already arrived). The sleeves keep their place and their size and the row
 * keeps its height, so nothing on the page moves. The 3D crate is not there yet: it comes after this (startSplash).
 */
function swapCrate(win, page, crate, view, langOf, next) {
    const D = win.document
    holdCaption(win)
    D.getElementById('box').replaceChildren(...next.imgs)
    crate.imgs = next.imgs
    crate.albums = next.imgs.map(albumOf)
    crate.sideB = next.sideB
    page.albums = crate.albums
    const track = page.phone ? 'a1' : page.state.track
    view.layoutCss(track); view.caption(track)
    const row = D.querySelector('#shelf .shelf')
    if (row) row.replaceChildren(...next.row.map(album => shelfItemOf(D, album, langOf())))
    D.dispatchEvent(new win.CustomEvent('cratechange'))
}

/** The record playing: the browser's scroll decides the track. Returns the scroll handler. */
function watchTracks(win, page, scene, view) {
    const D = win.document
    const sections = ORDER.map(id => D.getElementById(id))
    let current = ''
    return () => {
        const vh = win.innerHeight
        const track = trackAt(sections.map(s => s.getBoundingClientRect().top), vh)
        const fr = D.getElementById('flip').getBoundingClientRect()
        page.state.flip = flipProgress(fr.top, fr.height, vh, track)
        page.state.track = track
        if (track !== current) {
            current = track
            scene.style.setProperty('--fire', TRACKS[track].fire)
            if (!page.phone) { view.layoutCss(track); view.caption(track) }
            D.dispatchEvent(new win.CustomEvent('trackchange', { detail: track }))
        }
        D.dispatchEvent(new win.Event('scrollstate'))
    }
}

/** The language: the remembered choice, else Portuguese; the switch (PT · EN) changes and remembers it. */
function languageControl(win, onChange) {
    const D = win.document
    const storage = pageStorage(win)
    let lang = chooseLanguage({ stored: readStoredLanguage(storage) })
    const set = (next, remember) => {
        lang = next
        applyLanguage(D, lang)
        if (remember) storeLanguage(storage, lang)
        onChange(lang)
    }
    D.querySelectorAll('[data-lang]').forEach(b => b.addEventListener('click', () => set(b.getAttribute('data-lang'), true)))
    return { current: () => lang, start: () => { if (lang !== 'pt') set(lang, false) } }
}

/** The real 3D crate: after the page has loaded, when it fits. */
function load3d(win, page) {
    const D = win.document
    const nogl = new URLSearchParams(win.location.search).has('nogl')
    const { reduce, phone } = page
    if (!shouldLoad3d({ reduce, phone, nogl, webgl: !reduce && !phone && !nogl && hasWebGL(D) })) return
    const go = () => {
        const run = () => import('./crate3d.js').then(m => m.startCrate3d(win, page)).catch(() => { /* the CSS crate stays */ })
        if ('requestIdleCallback' in win) win.requestIdleCallback(run, { timeout: 1500 }); else win.setTimeout(run, 200)
    }
    if (D.readyState === 'complete') go(); else win.addEventListener('load', go, { once: true })
}

/**
 * Wire the page. Returns the page's state (for the 3D crate and for checks in the browser).
 * @param {Window} win
 */
export function startSplash(win) {
    const D = win.document
    const H = D.documentElement
    H.classList.add('js')
    const reduce = win.matchMedia('(prefers-reduced-motion: reduce)').matches
    const phone = win.matchMedia('(max-width:899px)').matches
    const imgs = [...D.querySelectorAll('#box .sl')]
    const crate = { imgs, albums: imgs.map(albumOf), sideB: FIXED_SIDE_B }
    const scene = D.getElementById('scene')
    const page = {
        TRACKS, ORDER, albums: crate.albums, reduce, phone,
        state: { track: 'a1', flip: 0 },
        moving: () => H.classList.contains('moving') && !H.classList.contains('paused')
    }
    win.__splash = page
    setupStage(win, page, scene)
    const wake = motionWindow(win, reduce)
    pauseIcon(win, reduce, wake)

    let lang = 'pt'
    const view = crateView(win, crate, () => lang)
    // the page writes its own title at each change of language; the title the owner published (F100) comes back over it
    const language = languageControl(win, (next) => { lang = next; view.caption(phone ? 'a1' : page.state.track); applyIdentity(D, page.identity, lang) })
    lang = language.current()
    // what an earlier visit kept of the owner's identity goes on the page now, before the read answers: no flash of the file's own (UAT-339)
    const seed = seedIdentity(win, () => lang)
    page.identity = seed.identity
    const onScroll = watchTracks(win, page, scene, view)
    win.addEventListener('scroll', () => { onScroll(); wake() }, { passive: true })
    win.addEventListener('resize', onScroll)
    view.layoutCss('a1'); view.caption('a1'); onScroll(); wake()
    language.start()
    applyIdentity(D, page.identity, lang)

    startMenuBar(win)
    const menuOrder = startMenuOrder(win)
    menuOrder.set(page.identity?.order)
    startAmbient(win)
    startShelf(win)
    // the account: a visitor until the browser says otherwise; on the phone the visitor's «Criar» opens the app from the first moment (F96)
    const narrow = win.matchMedia('(max-width:899px)')
    let signedIn = false
    const account = () => { applyAccount(D, signedIn); applyDoor(D, signedIn, narrow.matches) }
    account()
    if (narrow.addEventListener) narrow.addEventListener('change', account)
    hasAccount(win).then((answer) => { signedIn = answer; account() })

    const fireLevel = () => Number(win.getComputedStyle(scene).getPropertyValue('--fire')) || FIRE.peak
    embers(win, D.getElementById('embers'), fireLevel, page)
    if (phone) embers(win, D.getElementById('embers-b2'), () => FIRE.peak, page)
    // the owner's crate, after the load: it never delays the page, and the fixed set stays when it does not come
    const waits = readsPublishedCrate(win, crate.imgs)
    // the title of the tab, the icon and the mark the owner published (F100), after the load too; a page that does not ask the database
    // for the crate (the fictional albums, a browser with no fetch) does not ask for this either
    if (waits) {
        startPublishedIdentity(win, () => lang, (identity) => { page.identity = identity; menuOrder.set(identity.order) })
            .then(seed.release, seed.release)
    } else seed.release()
    page.published = startPublishedCrate(win, crate, (next) => swapCrate(win, page, crate, view, () => lang, next)).catch(() => 'failed')
    // the crate, its caption and the phone's row show once (UAT-358): when the read has ended, or at the ceiling; at once when nothing is read
    const show = () => H.classList.add('crate-ready')
    // the 3D crate stands the sleeves it finds on the page, once: on a page that reads the owner's crate it comes after that read
    // (3 s at most, then the covers), so it is never built for the fixed set and built again
    if (waits) {
        const ceiling = win.setTimeout(show, CRATE_CEILING_MS)
        page.published.then(() => { win.clearTimeout(ceiling); show(); load3d(win, page) })
    } else { show(); load3d(win, page) }
    return page
}
