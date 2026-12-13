/**
 * The order the owner published for the menu, on the entry page (F100, UAT-339, REQ-05): the stops of the bar on the computer, the bar at the
 * foot of the phone and the links of the footer take the places he gave them in «Topo e menu». The story of the page keeps ITS order (splash.js
 * ORDER): each stop lights its own stretch of the bar when ITS story is read, wherever it stands.
 *
 * A module of its own, as visitorDoor.js is: menu.js is bundled by the app too (for the look of its bar), so what only the entry page needs does
 * not go into it (the publication budget has no byte to spare).
 */
import { MENU, stopIndex } from './menu.js'

/** The app calls its first stop «home»; this page calls it «start»: the same stop. */
const STOP_OF = Object.freeze({ home: 'start' })

/**
 * The items in the order published, in the app's ids (`home albums blend playlists inventory`). Every item once, or the order of the page's story.
 * @param {unknown} order
 */
export function menuIn(order) {
    const ids = Array.isArray(order) ? order.map(id => STOP_OF[id] || id) : []
    const sorted = ids.map(id => MENU.find(item => item.id === id)).filter(Boolean)
    return sorted.length === MENU.length && new Set(sorted).size === MENU.length ? sorted : MENU
}

/**
 * Puts the stops of the bar and the links of the footer in the order. The ⟲ of the story (between Blend and Playlists) has no place when the
 * order is not the story's, so the bar says so and its style hides it.
 * @param {Document} doc
 * @param {readonly string[]|undefined} order
 * @returns {boolean} true when the order is not the story's
 */
export function applyMenuOrder(doc, order) {
    const items = menuIn(order)
    const custom = items.some((item, place) => item !== MENU[place])
    const ms = doc.getElementById('ms')
    if (ms) {
        const flip = ms.querySelector('.flipmark')
        items.forEach((item) => { const stop = ms.querySelector(`.stop[data-for="${item.id}"]`); if (stop) ms.insertBefore(stop, flip) })
        if (custom) ms.setAttribute('data-order', 'custom'); else ms.removeAttribute('data-order')
    }
    const links = [...doc.querySelectorAll('footer nav a[data-stop]')]
    if (links.length) {
        const nav = links[0].parentNode
        const end = links[links.length - 1].nextElementSibling // what comes after the stops (the link to the Painel)
        items.forEach((item) => { const link = links.find(one => one.getAttribute('data-stop') === item.id); if (link) nav.insertBefore(link, end) })
    }
    return custom
}

/** How much of a stop's own story has been read, 0 to 1, when the page has been read to `p` (0 to 1): a fifth of the page is one stop. */
export const stretchRead = (p, storyIndex) => Math.max(0, Math.min(1, p * MENU.length - storyIndex))

/** The bars lit in the place of each stop by the story of THAT stop, the stops lit and the current one marked; `p` is how far the page has been read. */
export function paintByStory(doc, p) {
    const ms = doc.getElementById('ms'), bar = doc.getElementById('eqbar')
    if (!ms || !bar) return
    const stops = [...ms.querySelectorAll('.stop')]
    const story = stops.map(stop => MENU.findIndex(item => item.id === stop.getAttribute('data-for')))
    const current = stopIndex(p)
    stops.forEach((stop, place) => {
        stop.classList.toggle('on', p > story[place] / MENU.length + 1e-6)
        stop.classList.toggle('cur', story[place] === current)
        if (story[place] === current) stop.setAttribute('aria-current', 'step'); else stop.removeAttribute('aria-current')
    })
    const bars = [...bar.children]
    const slot = bars.length / stops.length
    // the stop being read is the one whose story is the latest begun; its last bars are the ones that move
    const front = story.reduce((best, j, place) => (stretchRead(p, j) > 0 && (best < 0 || j > story[best]) ? place : best), -1)
    const end = (place) => Math.round(slot * (place + stretchRead(p, story[place])))
    bars.forEach((b, k) => {
        const place = Math.min(stops.length - 1, Math.floor(k / slot))
        const lit = k < end(place)
        b.classList.toggle('on', lit)
        b.classList.toggle('cur', lit && place === front && k >= end(front) - 4)
    })
}

/**
 * Wires the order to the page: after the bar of menu.js has painted (it paints at each scroll and each resize; the listeners here are added
 * later, so they run after it), the bars and the stops are painted again by the story of each stop.
 * @param {Window} win
 * @returns {{ set: (order: readonly string[]|undefined) => void }}
 */
export function startMenuOrder(win) {
    const D = win.document
    const progress = () => { const p = parseFloat(D.getElementById('ms')?.style.getPropertyValue('--p')) / 100; return Number.isFinite(p) ? p : 0 }
    const repaint = () => paintByStory(D, progress())
    win.addEventListener('scroll', repaint, { passive: true })
    win.addEventListener('resize', repaint)
    const narrow = win.matchMedia('(max-width:899px)')
    if (narrow.addEventListener) narrow.addEventListener('change', repaint)
    return { set(order) { applyMenuOrder(D, order); repaint() } }
}
