/**
 * screenSkeleton - what a screen that is slow to come shows in its place (F94, TRN-04; the state ^f94-screen-waiting of docs/specs/info-arch.md):
 * its real title, «Loading…» and grey blocks that do not move, in the shape of the screen (covers for the albums and Create, a strip and rows for the
 * collection, rows for the rest). It takes the place of the orange line at the top, which left (the owner, 2026-11-22). No shimmer: the moving bars
 * of the menu already say «waiting», and the words say it too, with less motion asked for as well.
 *
 * Pure: a string of HTML, every text escaped; the passage between the screens (utils/screenPassage.js) puts it in #app.
 */
import { escapeHtml } from './stringUtils.js'
import { t } from '../i18n/t.js'

/** The title each screen has today, by the beginning of its address; another address uses the name of the screen in the menu. */
const TITLES = Object.freeze([
    ['/albums', 'albums.title.all'],
    ['/blend', 'blend.title'],
    ['/saved-playlists', 'savedPlaylists.title'],
    ['/playlist-series', 'savedPlaylists.title'],
    ['/inventory', 'inventory.title']
])

/** The shape of the blocks, by the beginning of the address. */
const SHAPES = Object.freeze([
    ['/albums', 'covers'],
    ['/start', 'covers'],
    ['/inventory', 'collection']
])

const begins = (path, start) => path === start || path.startsWith(start + '/')
const found = (list, path) => list.find(([start]) => begins(path, start))?.[1] ?? null

/** The title the skeleton shows: the screen's own, or the name it has in the menu. */
export function skeletonTitle(path, nameOf = () => '') {
    const key = found(TITLES, path)
    return key ? t(key) : nameOf(path)
}

const blocks = (kind, count) => `<span class="screen-skeleton__${kind}"></span>`.repeat(count)

function shapeHtml(shape) {
    if (shape === 'covers') return `<span class="screen-skeleton__line"></span><div class="screen-skeleton__covers">${blocks('cover', 6)}</div>`
    if (shape === 'collection') return `<span class="screen-skeleton__strip"></span><div class="screen-skeleton__pairs">${blocks('row', 8)}</div>`
    return `<div class="screen-skeleton__rows">${blocks('row', 5)}</div>`
}

/**
 * @param {string} path - the address the screen is on its way to (no query)
 * @param {(path: string) => string} [nameOf] - the name of the screen in the menu, for an address with no title of its own
 * @returns {string} HTML
 */
export function skeletonHtml(path, nameOf) {
    const shape = found(SHAPES, path) ?? 'rows'
    return `<div class="screen-skeleton screen-skeleton--${shape}" aria-busy="true">`
        + `<h1 class="screen-skeleton__title" tabindex="-1">${escapeHtml(skeletonTitle(path, nameOf))}</h1>`
        + `<p class="screen-skeleton__wait">${escapeHtml(t('notices.router.loading'))}</p>`
        + `<div class="screen-skeleton__blocks" aria-hidden="true">${shapeHtml(shape)}</div></div>`
}
