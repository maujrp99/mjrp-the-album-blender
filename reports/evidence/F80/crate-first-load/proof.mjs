// UAT-358 (F80, F96): on the first load the fixed set showed, then the owner's published crate took its place («parece que fica um "cache"
// da animação anterior»). The browser proof, on the BUILT site (VITE_SPLASH_COVERS=real npx vite build), headless:
//
//   DIST=<dist> OUT=<this folder> node proof.mjs
//
// SAFETY: production Firestore is never reached: the page's one database address (firestore.googleapis.com) is answered HERE, by a stub, with a
// published crate made of the fixed set's own albums in another order (its front record is not the fixed set's), after a chosen delay. Every
// other host but 127.0.0.1 and the static hosts the page names (Apple's image CDN, Google Fonts, the 3D library) is aborted; nothing is clicked.
//
// Each frame (requestAnimationFrame, i.e. what the next paint shows) records whether the caption's album, the crate and the phone's row are visible,
// and which album they show. The defect is a frame where the fixed set's front album is visible and the published crate came later.
import { chromium, webkit } from 'playwright'
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { COVER_SETS } from '../../../../public/splash/covers.js'
import { encodeAlbum } from '../../../../shared/content/crate.js'

const DIST = process.env.DIST
const OUT = process.env.OUT
fs.mkdirSync(OUT, { recursive: true })
const ALLOWED = new Set(['127.0.0.1', 'is1-ssl.mzstatic.com', 'fonts.googleapis.com', 'fonts.gstatic.com', 'cdn.jsdelivr.net'])
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.jpg': 'image/jpeg' }

const real = COVER_SETS.real.map(r => ({ id: r.k, title: r.t, artist: r.a, year: r.y, art: r.art, href: r.href }))
const FIXED_FRONT = real[0].title
// the published crate: the fixed set's last seven on side A (its front is real[8]), its first eight on side B
const PUBLISHED = { sideA: real.slice(8), sideB: real.slice(0, 8).reverse() }
const PUBLISHED_FRONT = PUBLISHED.sideA[0].title
const wire = (value) => {
    if (typeof value === 'string') return { stringValue: value }
    if (typeof value === 'number') return { integerValue: String(value) }
    if (Array.isArray(value)) return { arrayValue: { values: value.map(wire) } }
    return { mapValue: { fields: Object.fromEntries(Object.entries(value).map(([k, v]) => [k, wire(v)])) } }
}
const CRATE_DOC = 'projects/mjrp-playlist-generator/databases/(default)/documents/published/crate'
const crateAnswer = (state) => state === 'none'
    ? [{ missing: CRATE_DOC, readTime: 'x' }]
    : [{ found: { name: CRATE_DOC, fields: wire({ _schemaVersion: 1, rev: 1, sideA: PUBLISHED.sideA.map(encodeAlbum), sideB: PUBLISHED.sideB.map(encodeAlbum) }).mapValue.fields, createTime: 'x', updateTime: 'x' }, readTime: 'x' }]

function serve(dist) {
    const server = http.createServer((req, res) => {
        const url = new URL(req.url, 'http://x')
        let file = path.join(dist, decodeURIComponent(url.pathname))
        if (url.pathname === '/' || url.pathname === '/home') file = path.join(dist, 'index.html')
        if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return }
        res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' })
        fs.createReadStream(file).pipe(res)
    })
    return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve({ server, base: `http://127.0.0.1:${server.address().port}` })))
}

// what the next paint shows, every frame, from the first one
const RECORDER = () => {
    const t0 = performance.now()
    const frames = []
    window.__frames = frames
    const seen = (el) => { if (!el) return false; const s = getComputedStyle(el); return s.visibility === 'visible' && Number(s.opacity) > 0 && s.display !== 'none' }
    const tick = () => {
        const who = document.querySelector('#who b')
        const crate = document.getElementById('crate-css')
        const front = document.querySelector('#box .sl.vis')
        const row = document.querySelector('#shelf .shelf')
        const rowFirst = document.querySelector('#shelf .shelf .al b')
        frames.push({
            t: Math.round(performance.now() - t0),
            name: who ? who.textContent : null, nameSeen: seen(who) && seen(document.getElementById('who')),
            crateSeen: seen(crate) && Boolean(front) && seen(front), front: front ? front.dataset.t : null,
            rowSeen: seen(row), rowFirst: rowFirst ? rowFirst.textContent : null,
            ready: document.documentElement.classList.contains('crate-ready'),
            live: Boolean(document.querySelector('.stage.live'))
        })
        if (performance.now() - t0 < 6000) requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
    addEventListener('load', () => { window.__loadAt = Math.round(performance.now() - t0) })
}

const results = []
const note = (what, ok, detail = '') => { results.push({ what, ok, detail: String(detail) }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${what}${detail ? '  ' + String(detail).slice(0, 400) : ''}`) }

async function run(browser, base, { label, width, height, mobile, delay, state = 'published', reduce = false, js = true }) {
    const context = await browser.newContext({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: mobile ? 2 : 1, reducedMotion: reduce ? 'reduce' : 'no-preference', javaScriptEnabled: js })
    await context.route('**/*', async (route) => {
        const url = new URL(route.request().url())
        if (url.hostname === 'firestore.googleapis.com') {
            const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'POST' }
            if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers })
            const asksCrate = (route.request().postData() || '').includes('published/crate')
            await new Promise(resolve => setTimeout(resolve, delay))
            return route.fulfill({ status: 200, headers, contentType: 'application/json', body: JSON.stringify(asksCrate ? crateAnswer(state) : [{ missing: 'x', readTime: 'x' }]) })
        }
        return ALLOWED.has(url.hostname) ? route.continue() : route.abort()
    })
    if (js) await context.addInitScript(RECORDER)
    const page = await context.newPage()
    await page.goto(`${base}/`, { waitUntil: 'commit' })
    await page.waitForTimeout(js ? 6500 : 3000)
    await page.screenshot({ path: path.join(OUT, `${label}.png`) })
    if (!js) {
        const shown = await page.evaluate(() => ({
            name: document.querySelector('#who b').textContent,
            whoOpacity: getComputedStyle(document.getElementById('who')).opacity, whoVis: getComputedStyle(document.getElementById('who')).visibility,
            crateOpacity: getComputedStyle(document.getElementById('crate-css')).opacity,
            sleevesShown: [...document.querySelectorAll('#box .sl')].filter(s => getComputedStyle(s).opacity === '1').length
        }))
        await context.close()
        return { label, shown }
    }
    const frames = await page.evaluate(() => window.__frames)
    const loadAt = await page.evaluate(() => window.__loadAt)
    const transition = await page.evaluate(() => getComputedStyle(document.getElementById('who')).transitionDuration)
    await context.close()
    const readyAt = frames.find(f => f.ready)?.t
    const firstName = frames.find(f => f.nameSeen)
    const firstCrate = frames.find(f => f.crateSeen)
    const firstRow = frames.find(f => f.rowSeen)
    const names = [...new Set(frames.filter(f => f.nameSeen).map(f => f.name))]
    const fronts = [...new Set(frames.filter(f => f.crateSeen).map(f => f.front))]
    const rows = [...new Set(frames.filter(f => f.rowSeen).map(f => f.rowFirst))]
    const liveAt = frames.find(f => f.live)?.t
    const frontAtLive = frames.find(f => f.live)?.front
    fs.writeFileSync(path.join(OUT, `${label}.frames.json`), JSON.stringify({ loadAt, readyAt, liveAt, transition, frames }, null, 1))
    return { label, loadAt, readyAt, liveAt, frontAtLive, transition, firstName: firstName && `${firstName.t}ms ${firstName.name}`, firstCrate: firstCrate && `${firstCrate.t}ms ${firstCrate.front}`, firstRow: firstRow && `${firstRow.t}ms ${firstRow.rowFirst}`, names, fronts, rows, frameCount: frames.length }
}

const { server, base } = await serve(DIST)
const browser = await (process.env.ENGINE === 'webkit' ? webkit : chromium).launch() // ENGINE=webkit for Safari's engine
const PHONE = { width: 375, height: 812, mobile: true }
const COMPUTER = { width: 1280, height: 800, mobile: false }
const summary = []
try {
    for (const [where, size] of [['phone-375', PHONE], ['computer-1280', COMPUTER]]) {
        // the usual case: the database answers in 300 ms
        const usual = await run(browser, base, { label: `${where}-published-300ms`, ...size, delay: 300 })
        summary.push(usual)
        note(`${where}: the caption names only the published crate's front album, once`, usual.names.length === 1 && usual.names[0] === PUBLISHED_FRONT, JSON.stringify(usual.names))
        note(`${where}: the crate shows only the published front record`, usual.fronts.length === 1 && usual.fronts[0] === PUBLISHED_FRONT, JSON.stringify(usual.fronts))
        if (size.mobile) note(`${where}: the row shows only the published albums`, usual.rows.length === 1 && usual.rows[0] === PUBLISHED_FRONT, JSON.stringify(usual.rows))
        note(`${where}: shown when the read ended, before the ceiling`, usual.readyAt !== undefined && usual.readyAt < 1500 + 400, `readyAt ${usual.readyAt}ms, load ${usual.loadAt}ms`)
        if (!size.mobile && usual.liveAt !== undefined) note(`${where}: the 3D crate starts from what the CSS crate shows`, usual.liveAt >= usual.readyAt && usual.frontAtLive === PUBLISHED_FRONT, `live ${usual.liveAt}ms, front ${usual.frontAtLive}`)
        // nothing published: the fixed set, once
        const none = await run(browser, base, { label: `${where}-none`, ...size, delay: 300, state: 'none' })
        summary.push(none)
        note(`${where}: nothing published shows the fixed set, once`, none.names.length === 1 && none.names[0] === FIXED_FRONT && none.fronts.length === 1, `${JSON.stringify(none.names)} ready ${none.readyAt}ms`)
        // the rare slow case: the answer after the ceiling; the fixed set shows at the ceiling, then the published crate takes its place
        const slow = await run(browser, base, { label: `${where}-published-3000ms-slow`, ...size, delay: 2600 })
        summary.push(slow)
        note(`${where}: a read slower than the ceiling shows the fixed set at about 1.5 s and swaps later (the accepted slow case)`, slow.readyAt !== undefined && slow.readyAt >= 1400 && slow.readyAt < 2400 && slow.names.at(-1) === PUBLISHED_FRONT, `ready ${slow.readyAt}ms, names ${JSON.stringify(slow.names)}`)
        // less motion: no fade
        const reduce = await run(browser, base, { label: `${where}-reduced-motion`, ...size, delay: 300, reduce: true })
        summary.push(reduce)
        note(`${where}: with less motion it shows without a fade`, reduce.transition === '0s' && reduce.names.length === 1 && reduce.names[0] === PUBLISHED_FRONT, `${reduce.transition} ${JSON.stringify(reduce.names)}`)
        // no script: the fixed set as today
        const noscript = await run(browser, base, { label: `${where}-noscript`, ...size, delay: 0, js: false })
        summary.push(noscript)
        note(`${where}: without script the fixed set shows as before (the fan of seven, the caption)`, noscript.shown.name === FIXED_FRONT && noscript.shown.whoOpacity === '1' && noscript.shown.whoVis === 'visible' && noscript.shown.crateOpacity === '1' && noscript.shown.sleevesShown === 7, JSON.stringify(noscript.shown))
    }
} finally {
    await browser.close()
    server.close()
}
fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify({ published: PUBLISHED_FRONT, fixed: FIXED_FRONT, results, summary }, null, 1))
const failed = results.filter(r => !r.ok).length
console.log(`\n${results.length - failed} pass, ${failed} fail`)
console.log(JSON.stringify(summary.map(({ label, loadAt, readyAt, liveAt, firstName, firstCrate, firstRow }) => ({ label, loadAt, readyAt, liveAt, firstName, firstCrate, firstRow })), null, 1))
process.exit(failed ? 1 : 0)
