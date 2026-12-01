// UAT-237 (F80): on the entry page's CSS crate (no WebGL, or «reduce motion») the records leaning in front of the pulled one stick out of the crate.
// The browser proof, on a BUILT site.
//
//   PW=<folder with node_modules/playwright> DIST=<built site> SIDE=<main|branch> OUT=<folder> node proof.mjs
//
// The build is publication-shaped (`node scripts/publication-budget.mjs --out <dist>`: stand-in keys, the real covers). This script serves it on
// 127.0.0.1 and closes the server at the end. Requests: every scheme that is not http(s) is aborted; Apple's and Spotify's hosts are aborted by name
// (apple.com, itunes, spotify, in any subdomain); the only hosts answered besides 127.0.0.1 are the page's fonts and the image CDN of the covers
// (is1-ssl.mzstatic.com, images only, GET only). Everything else (production Firebase among it) is aborted. Nothing is typed, nothing is clicked.
//
// The rule checked (the issue's «o que deveria acontecer»): once settled, every record leaning in front of the pulled one keeps inside the crate:
// no point of it shows beside the front board (left of its left edge or right of its right edge, lower than the board's top corner on that side)
// nor under the board. A track that pulls nothing, or pulls the front record, has no leaning record: it passes with «0 leaning».
// The corners are computed from the page's own computed styles (perspective, the box's turn, each record's transform), not from the pixels.
import { createRequire } from 'node:module'
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'

const require = createRequire(path.join(process.env.PW, 'package.json'))
const { chromium } = require('playwright')
const OUT = process.env.OUT, DIST = process.env.DIST, SIDE = process.env.SIDE || 'branch'
fs.mkdirSync(OUT, { recursive: true })
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.ico': 'image/x-icon' }
const MUSIC = /(^|\.)(apple\.com|itunes\.com|spotify\.com|scdn\.co|spotifycdn\.com)$/
const STATIC = new Set(['fonts.googleapis.com', 'fonts.gstatic.com'])
const COVERS = 'is1-ssl.mzstatic.com'

function serve(dist) {
    const server = http.createServer((req, res) => {
        const url = new URL(req.url, 'http://x')
        let file = path.join(dist, decodeURIComponent(url.pathname))
        if (url.pathname === '/') file = path.join(dist, 'index.html')
        if (!file.startsWith(dist) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return }
        res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' })
        fs.createReadStream(file).pipe(res)
    })
    return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve({ server, base: `http://127.0.0.1:${server.address().port}` })))
}

/** Runs in the page: where the front board and every shown record land on the screen, and what of each record shows outside the crate. */
const readCrate = () => {
    const crate = document.getElementById('crate-css'), box = document.getElementById('box'), front = crate.querySelector('.front')
    const cs = getComputedStyle(crate)
    const cr = crate.getBoundingClientRect()
    const P = parseFloat(cs.perspective)
    const [ox, oy] = cs.perspectiveOrigin.split(' ').map(parseFloat)
    const persp = new DOMMatrix().translate(ox, oy).multiply(new DOMMatrix([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, -1 / P, 0, 0, 0, 1])).translate(-ox, -oy)
    // an element's own matrix about its transform-origin, at its layout place inside `crate` (offsets are layout, before transforms)
    const own = (el, left, top) => {
        const s = getComputedStyle(el)
        const [tx, ty] = s.transformOrigin.split(' ').map(parseFloat)
        const m = s.transform === 'none' ? new DOMMatrix() : new DOMMatrix(s.transform)
        return new DOMMatrix().translate(left + tx, top + ty).multiply(m).translate(-tx, -ty)
    }
    const at = (m, x, y) => { const p = m.transformPoint(new DOMPoint(x, y, 0, 1)); return [cr.left + p.x / p.w, cr.top + p.y / p.w, p.z / p.w] }
    const mFront = persp.multiply(own(front, front.offsetLeft, front.offsetTop))
    const fw = front.offsetWidth, fh = front.offsetHeight
    const F = { tl: at(mFront, 0, 0), tr: at(mFront, fw, 0), bl: at(mFront, 0, fh), br: at(mFront, fw, fh) }
    // how far a point is to the right of the walk from a to b, on the screen (y grows down), in px
    const side = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])
    const dist = (a, b, p) => side(a, b, p) / Math.hypot(b[0] - a[0], b[1] - a[1])
    const mBox = persp.multiply(own(box, box.offsetLeft, box.offsetTop))
    const N = 24
    const sleeves = [...box.querySelectorAll('.sl')].map((im, i) => ({ im, i })).filter(({ im }) => im.classList.contains('vis')).map(({ im, i }) => {
        const m = mBox.multiply(own(im, im.offsetLeft, im.offsetTop))
        const w = im.offsetWidth, h = im.offsetHeight
        let beside = 0, under = 0
        for (let a = 0; a <= N; a++) for (let b = 0; b <= N; b++) {
            const p = at(m, (w * b) / N, (h * a) / N)
            if (dist(F.tl, F.tr, p) <= 0) continue // over the line of the board's top edge: it shows above the crate, as a standing record does
            // beside the board: left of its left edge and lower than its top left corner, or right of its right edge and lower than its top right corner
            if (p[1] > F.tl[1]) beside = Math.max(beside, dist(F.tl, F.bl, p))
            if (p[1] > F.tr[1]) beside = Math.max(beside, -dist(F.tr, F.br, p))
            under = Math.max(under, dist(F.bl, F.br, p)) // under the board's bottom edge
        }
        const q = [at(m, 0, 0), at(m, w, 0), at(m, w, h), at(m, 0, h)].map(([x, y]) => [Math.round(x), Math.round(y)])
        return { i, lifted: im.style.zIndex === '30', transform: im.style.transform, beside: Math.round(beside * 10) / 10, under: Math.round(under * 10) / 10, quad: q }
    })
    const s = globalThis.__splash && globalThis.__splash.state
    return { track: s && s.track, live: document.getElementById('stage').classList.contains('live'), yaw: cs.getPropertyValue('--yaw').trim(), front: Object.fromEntries(Object.entries(F).map(([k, v]) => [k, v.slice(0, 2).map(Math.round)])), sleeves }
}

const CASES = [
    { name: 'nogl-1280', width: 1280, height: 800, query: '?nogl', reduce: false },
    { name: 'reduce-1280', width: 1280, height: 800, query: '', reduce: true },
    { name: 'nogl-1440', width: 1440, height: 900, query: '?nogl', reduce: false },
    { name: 'nogl-1920', width: 1920, height: 1080, query: '?nogl', reduce: false },
    { name: 'nogl-1280x640', width: 1280, height: 640, query: '?nogl', reduce: false },
    { name: 'nogl-900', width: 900, height: 700, query: '?nogl', reduce: false },
    { name: 'nogl-reduce-390', width: 390, height: 844, query: '?nogl', reduce: true, phone: true }
]
const TRACKS = ['a1', 'start', 'albums', 'blend', 'flip', 'playlists', 'inventory', 'end']
const TOL = 2 // px: the board's rounded corners
const STANDING = 'rotateX(-6deg)' // a record standing in the row (splash.js, cssCrateLayout)

const results = []
const note = (ok, what, detail = '') => { results.push(`${ok ? 'PASS' : 'FAIL'}  ${what}${detail ? '  ' + detail : ''}`); console.log(results[results.length - 1]) }
const { server, base } = await serve(path.resolve(DIST))
const browser = await chromium.launch()
const facts = {}, blocked = new Set()
let failed = 0
for (const c of CASES) {
    const ctx = await browser.newContext({ viewport: { width: c.width, height: c.height }, deviceScaleFactor: 1, reducedMotion: c.reduce ? 'reduce' : 'no-preference', isMobile: !!c.phone, hasTouch: !!c.phone, locale: 'pt-BR', colorScheme: 'dark' })
    await ctx.route('**/*', (route) => {
        const req = route.request()
        let u
        try { u = new URL(req.url()) } catch { return route.abort() }
        if (u.protocol === 'data:' || u.protocol === 'blob:') return route.continue()
        if (u.protocol !== 'http:' && u.protocol !== 'https:') { blocked.add(u.protocol); return route.abort() }
        if (MUSIC.test(u.hostname)) { blocked.add(u.hostname); return route.abort() }
        if (u.hostname === '127.0.0.1' || STATIC.has(u.hostname)) return route.continue()
        if (u.hostname === COVERS && req.method() === 'GET' && req.resourceType() === 'image') return route.continue()
        blocked.add(u.hostname); return route.abort()
    })
    const page = await ctx.newPage()
    const errs = []
    page.on('pageerror', e => errs.push(String(e)))
    await page.goto(base + '/' + c.query, { waitUntil: 'load' })
    await page.waitForTimeout(2500)
    facts[c.name] = {}
    for (const t of TRACKS) {
        const there = await page.evaluate((id) => { const el = document.getElementById(id); if (!el) return false; el.scrollIntoView({ block: 'start' }); dispatchEvent(new Event('scroll')); return true }, t)
        if (!there) { note(false, `${c.name} ${t}`, 'no such section'); failed++; continue }
        await page.waitForTimeout(1600)
        const f = await page.evaluate(readCrate)
        facts[c.name][t] = f
        // the records this issue is about: the ones leaning in front of the pulled one. The standing row is read too and only written down: it is
        // the page as approved (on the phone and at 900 its far end shows a few px beside the board's right corner, on main as well)
        const leaning = f.sleeves.filter(s => !s.lifted && !s.transform.includes(STANDING))
        const standing = f.sleeves.filter(s => !s.lifted && s.transform.includes(STANDING))
        const worstOf = (list) => list.reduce((m, s) => Math.max(m, s.beside, s.under), 0)
        const worst = worstOf(leaning)
        const who = leaning.filter(s => s.beside > TOL || s.under > TOL).map(s => `#${s.i} beside ${s.beside} under ${s.under}`).join('; ')
        const ok = !f.live && worst <= TOL
        if (!ok) failed++
        note(ok, `${c.name} ${t} (track ${f.track}, yaw ${f.yaw || 'none'}, ${f.sleeves.length} shown, ${leaning.length} leaning${f.live ? ', 3D LIVE: not the CSS crate' : ''})`, (ok ? `leaning worst ${worst}px` : who) + `; standing row worst ${worstOf(standing)}px`)
        const sc = await page.evaluate(() => { const r = document.getElementById('scene').getBoundingClientRect(); const x = Math.max(0, r.left), y = Math.max(0, r.top); return { x, y, width: Math.min(innerWidth, r.right) - x, height: Math.min(innerHeight, r.bottom) - y } })
        if (sc.width > 0 && sc.height > 0) await page.screenshot({ path: path.join(OUT, `${SIDE}-${c.name}-${t}.png`), clip: sc })
        if (process.env.FULL) await page.screenshot({ path: path.join(OUT, `${SIDE}-${c.name}-${t}-page.png`) })
    }
    note(errs.length === 0, `${c.name} no page error`, errs.join(' | ').slice(0, 300))
    if (errs.length) failed++
    await ctx.close()
}
await browser.close()
server.close()
results.push(`INFO  aborted (hosts and schemes): ${[...blocked].sort().join(', ') || 'none asked'}`)
results.push(`${failed ? 'FAILED' : 'PASSED'}: ${failed} failing check(s)`)
console.log(results.slice(-2).join('\n'))
fs.writeFileSync(path.join(OUT, `results-${SIDE}.txt`), results.join('\n') + '\n')
fs.writeFileSync(path.join(OUT, `measures-${SIDE}.json`), JSON.stringify(facts, null, 1))
process.exit(failed ? 1 : 0)
