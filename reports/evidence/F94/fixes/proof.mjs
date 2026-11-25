// F94 · the proof of the fixes of UAT-325, 326, 328 and 329, on the built site:   node reports/evidence/F94/fixes/proof.mjs dist
// Only http to 127.0.0.1 goes through; every other host and scheme (Apple, Spotify, Firebase) is aborted. No account, no key.
import { chromium, webkit } from '@playwright/test'
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'

const [dist] = process.argv.slice(2)
const HERE = path.dirname(new URL(import.meta.url).pathname)
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png' }
const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://x')
    let file = path.join(dist, decodeURIComponent(url.pathname))
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(dist, url.pathname.startsWith('/assets') ? 'missing' : 'app.html')
    if (!fs.existsSync(file)) { res.writeHead(404); res.end(); return }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' }); res.end(fs.readFileSync(file))
})
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
const base = `http://127.0.0.1:${server.address().port}`
// the albums world (the seam of F83 wave 6c), put in the page's own stores
const WORLD = `(async () => {
  const names = ['Speak to Me', 'Breathe', 'On the Run', 'Time', 'The Great Gig in the Sky', 'Money']
  const tracks = () => names.map((t, i) => ({ title: t, position: i + 1, duration: 60 + 31 * i, rank: i + 1 }))
  const make = (sid, j, artist, title) => ({ id: sid + '-' + j, title, artist, year: String(1970 + j), releaseDate: (1970 + j) + '-01-01', type: 'Album',
    coverUrl: 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300"><rect width="300" height="300" fill="hsl(' + (j * 40) + ',55%,40%)"/></svg>'),
    tracks: tracks(), seriesIds: [sid], getTracks: () => tracks() })
  const series = [{ id: 's0', name: 'Floyd', createdAt: new Date(2026, 0, 10), albumQueries: Array.from({ length: 6 }, (_, j) => ({ artist: 'Pink Floyd', title: 'Album ' + j })) }]
  window.albumLoadService.load = () => {}
  window.albumLoadService.refreshSource = () => {}
  window.albumSeriesStore.setSeries(series)
  window.albumLoadStore.setSeriesOrder(['s0'])
  const all = series[0].albumQueries.map((q, j) => make('s0', j, q.artist, q.title))
  window.albumLoadStore.setSeriesEntries('s0', series[0].albumQueries.map((q, j) => ({ key: (q.artist + ' - ' + q.title).toLowerCase(), seriesId: 's0', query: q, status: 'found', error: null, album: all[j], enrichment: { acclaim: 'done', popularity: 'done', userRanking: 'not-connected' } })))
  window.albumsStore.setAlbumsBySeries({ ALL_SERIES_VIEW: all })
  window.albumLoadStore.flush()
})()`

const lines = []
for (const [name, type, width] of [['chromium', chromium, 1280], ['webkit', webkit, 1280], ['webkit', webkit, 390], ['chromium', chromium, 390]]) {
    const browser = await type.launch()
    const phone = width === 390
    const context = await browser.newContext({ viewport: phone ? { width: 390, height: 844 } : { width: 1280, height: 800 }, ...(phone ? { hasTouch: true } : {}), locale: 'pt-BR', serviceWorkers: 'block' })
    await context.route(() => true, (route) => { const u = new URL(route.request().url()); return u.protocol === 'http:' && u.hostname === '127.0.0.1' ? route.continue() : route.abort() })
    await context.addInitScript(() => { try { localStorage.setItem('albumblender:lang', 'pt') } catch { /* none */ } })
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', error => errors.push(String(error)))
    await page.goto(base + '/albums', { waitUntil: 'load' })
    await page.waitForFunction(() => window.router && document.querySelector('#app h1'), null, { timeout: 40000 })
    await page.waitForTimeout(2500)
    const bar = phone ? '#phone-tabbar' : '#top-menu-bar'
    const tag = `${name}-${width}`

    // UAT-325: a real touch (or click) on «Mistura»; the title takes the focus and no ring is drawn
    const stop = page.locator(`${bar} a.stop[href="/blend"]`)
    if (phone) await stop.tap(); else await stop.click()
    await page.waitForTimeout(900)
    const focus = await page.evaluate(() => { const a = document.activeElement; const s = getComputedStyle(a); return { tag: a.tagName, marked: a.hasAttribute('data-passage-focus'), focusVisible: a.matches(':focus-visible'), outline: `${s.outlineStyle} ${s.outlineWidth}` } })
    await page.screenshot({ path: path.join(HERE, `${tag}-01-blend-title.jpg`), type: 'jpeg', quality: 60, clip: { x: 0, y: 0, width, height: 300 } })
    lines.push(`${tag}: UAT-325 focus on ${focus.tag} (marked ${focus.marked}, :focus-visible ${focus.focusVisible}); outline: ${focus.outline}`)
    await page.locator(`${bar} a.stop[href="/albums"]`).click()
    await page.waitForTimeout(900)

    // UAT-326, UAT-329: Álbuns → Acervo with the screen 1.2 s late; every start of a travelling fire is counted from the touch
    await page.evaluate(() => { const r = window.router.routes.get('/inventory'); const real = r.viewFactory; r.viewFactory = async () => { await new Promise(res => setTimeout(res, 1200)); return real() } })
    const run = page.evaluate((bar) => new Promise((resolve) => {
        const t0 = performance.now()
        const seen = new Map()
        let subRowWhileWaiting = null
        let arrivedAt = 0
        let waited = false
        const loop = () => {
            const now = performance.now() - t0
            for (const a of document.getAnimations()) {
                if (!a.effect?.target?.classList?.contains('eqtravel') || !a.effect.target.closest(bar)) continue
                const frames = a.effect.getKeyframes().map(k => k.clipPath).join(' → ')
                const startedAt = Math.round(now - (a.currentTime ?? 0))
                const key = frames + ' @' + Math.round(startedAt / 60)
                if (!seen.has(key)) seen.set(key, { frames, startedAt })
            }
            const skeleton = document.querySelector('#app .screen-skeleton')
            if (skeleton) { waited = true; subRowWhileWaiting = document.querySelector('#top-menu-sub')?.textContent ?? null }
            if (waited && !skeleton && !arrivedAt) arrivedAt = now
            if (arrivedAt && now - arrivedAt > 600) resolve({ arrivedAt: Math.round(arrivedAt), runs: [...seen.values()], subRowWhileWaiting })
            else requestAnimationFrame(loop)
        }
        requestAnimationFrame(loop)
        document.querySelector(bar + ' a.stop[href="/inventory"]').click()
    }), bar)
    await page.waitForTimeout(800)
    await page.screenshot({ path: path.join(HERE, `${tag}-02-waiting.jpg`), type: 'jpeg', quality: 60, clip: { x: 0, y: phone ? 700 : 0, width, height: phone ? 144 : 260 } })
    const slow = await run
    lines.push(`${tag}: UAT-326 the screen arrived at ${slow.arrivedAt} ms; runs of the fire (start ms): ${slow.runs.map(r => `${r.startedAt} [${r.frames}]`).join(' | ')}`)
    if (!phone) lines.push(`${tag}: UAT-329 the line under the menu while waiting: «${slow.subRowWhileWaiting}»`)

    // UAT-328: the album window, stopped at 90 ms of its growth (when the visit has a cover to touch)
    await page.locator(`${bar} a.stop[href="/albums"]`).click()
    await page.waitForTimeout(1500)
    await page.evaluate(WORLD)
    await page.waitForSelector('[data-action="view-modal"]', { timeout: 15000 }).catch(() => null)
    const cover = page.locator('[data-action="view-modal"]').first()
    if (await cover.count()) {
        const at = await page.evaluate(() => new Promise(resolve => { document.querySelector('[data-action="view-modal"]').click(); requestAnimationFrame(() => requestAnimationFrame(() => {
            const all = document.getAnimations()
            all.forEach(a => { try { a.pause(); a.currentTime = 90 } catch { /* none */ } })
            const overlay = document.querySelector('.modal-overlay.album-window')
            const panel = overlay?.querySelector('.modal-container')
            resolve(overlay ? { window: true, shadeOpacity: getComputedStyle(overlay).opacity, shadeColour: getComputedStyle(overlay).backgroundColor, windowColour: getComputedStyle(panel).backgroundColor, flyingCopy: Boolean(overlay.querySelector(':scope > [aria-hidden="true"]')), textOpacity: getComputedStyle(panel.querySelector('.modal-content')).opacity, animations: all.length } : { window: false })
        })) }))
        await page.screenshot({ path: path.join(HERE, `${tag}-03-window-at-090ms.jpg`), type: 'jpeg', quality: 60 })
        lines.push(`${tag}: UAT-328 ${JSON.stringify(at)}`)
    } else lines.push(`${tag}: UAT-328 no cover on the albums screen of a visit with no data: not seen here`)
    lines.push(`${tag}: page errors: ${errors.length ? errors.join(' ; ') : 'none'}`)
    await browser.close()
}
fs.writeFileSync(path.join(HERE, 'proof.txt'), lines.join('\n') + '\n')
console.log(lines.join('\n'))
server.close()
