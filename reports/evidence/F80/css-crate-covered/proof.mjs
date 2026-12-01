// UAT-352 (F80): on the entry page's CSS crate (no WebGL, or «reduce motion») the records leaning in front of the pulled one hide the foot of the
// lifted cover (36% to 44% of its height after the fix of UAT-237). The browser proof, on a BUILT site.
//
//   PW=<folder with node_modules/playwright> DIST=<built site> SIDE=<main|branch> OUT=<folder> node proof.mjs
//
// The build is publication-shaped (`node scripts/publication-budget.mjs --out <dist>`: stand-in keys, the real covers). This script serves it on
// 127.0.0.1 and closes the server at the end. Requests: every scheme that is not http(s) is aborted; Apple's and Spotify's hosts are aborted by name
// (apple.com, itunes, spotify, in any subdomain); the only hosts answered besides 127.0.0.1 are the page's fonts and the image CDN of the covers
// (is1-ssl.mzstatic.com, images only, GET only). Everything else (production Firebase among it) is aborted. Nothing is typed, nothing is clicked.
//
// The rules checked, once the crate has settled on each story:
//   1. UAT-352: of the lifted cover, at most 15% is behind the records leaning in front of it or behind the front board («hidden», by area: the
//      share of 3600 points of the cover that fall inside one of those shapes on the screen). The judge's own measure is written beside it and not
//      judged («height»: how much of the cover's box on the screen lies below the top of the leaning records' boxes; a box is wider than the shape).
//   2. UAT-237 (must stay fixed): no point of a leaning record shows beside the front board (left of its left edge or right of its right edge,
//      lower than the board's top corner on that side) nor under it.
//   3. The phone at 390 keeps the crate of before: no record lifted, none leaning; its board and its records are written to `phone-<side>.json`,
//      to be compared between the two sides (`diff`).
// The shapes are computed from the page's own computed styles (perspective, the box's turn, each record's transform), not from the pixels; the
// pictures are there for the eye (UAT-351: no band across the lifted cover).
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

/** Runs in the page: where the front board and every shown record land on the screen; what of the lifted cover is hidden; what leans out of the crate. */
const readCrate = () => {
    const crate = document.getElementById('crate-css'), box = document.getElementById('box'), front = crate.querySelector('.front'), scene = document.getElementById('scene')
    const cs = getComputedStyle(crate)
    const cr = crate.getBoundingClientRect(), sr = scene.getBoundingClientRect()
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
    const at = (m, x, y) => { const p = m.transformPoint(new DOMPoint(x, y, 0, 1)); return [cr.left + p.x / p.w, cr.top + p.y / p.w] }
    const mFront = persp.multiply(own(front, front.offsetLeft, front.offsetTop))
    const fw = front.offsetWidth, fh = front.offsetHeight
    const F = { tl: at(mFront, 0, 0), tr: at(mFront, fw, 0), bl: at(mFront, 0, fh), br: at(mFront, fw, fh) }
    // how far a point is to the right of the walk from a to b, on the screen (y grows down), in px
    const side = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])
    const dist = (a, b, p) => side(a, b, p) / Math.hypot(b[0] - a[0], b[1] - a[1])
    const inside = (quad, p) => { const s = quad.map((q, i) => side(q, quad[(i + 1) % 4], p)); return s.every(v => v >= 0) || s.every(v => v <= 0) }
    const mBox = persp.multiply(own(box, box.offsetLeft, box.offsetTop))
    const N = 24
    const sleeves = [...box.querySelectorAll('.sl')].map((im, i) => ({ im, i })).filter(({ im }) => getComputedStyle(im).opacity !== '0').map(({ im, i }) => {
        const m = mBox.multiply(own(im, im.offsetLeft, im.offsetTop))
        const w = im.offsetWidth, h = im.offsetHeight
        let beside = 0, under = 0
        for (let a = 0; a <= N; a++) for (let b = 0; b <= N; b++) {
            const p = at(m, (w * b) / N, (h * a) / N)
            if (dist(F.tl, F.tr, p) <= 0) continue // over the line of the board's top edge: it shows above the crate, as a standing record does
            if (p[1] > F.tl[1]) beside = Math.max(beside, dist(F.tl, F.bl, p))
            if (p[1] > F.tr[1]) beside = Math.max(beside, -dist(F.tr, F.br, p))
            under = Math.max(under, dist(F.bl, F.br, p))
        }
        const r = im.getBoundingClientRect()
        const transform = im.style.transform || getComputedStyle(im).transform
        return { i, m, w, h, r, lifted: im.style.zIndex === '30', transform, beside: Math.round(beside * 10) / 10, under: Math.round(under * 10) / 10, quad: [at(m, 0, 0), at(m, w, 0), at(m, w, h), at(m, 0, h)] }
    })
    const STANDING = 'rotateX(-6deg)'
    const lifted = sleeves.find(s => s.lifted), leaning = sleeves.filter(s => !s.lifted && s.transform.startsWith('translate3d') && !s.transform.includes(STANDING))
    let hidden = null, height = null, clipped = null
    if (lifted && leaning.length) {
        const over = [...leaning.map(s => s.quad), [F.tl, F.tr, F.br, F.bl]], M = 60
        let n = 0
        for (let a = 0; a < M; a++) for (let b = 0; b < M; b++) if (over.some(q => inside(q, at(lifted.m, lifted.w * (b + 0.5) / M, lifted.h * (a + 0.5) / M)))) n++
        hidden = Math.round(1000 * n / (M * M)) / 10
        height = Math.round(1000 * (lifted.r.bottom - Math.min(...leaning.map(s => s.r.top))) / lifted.r.height) / 10
    }
    if (lifted) clipped = Math.max(0, Math.round(sr.top - lifted.r.top)) // px of the lifted cover's box over the scene's top edge (the scene cuts it)
    const s = globalThis.__splash && globalThis.__splash.state
    const round = (q) => q.map(([x, y]) => [Math.round(x), Math.round(y)])
    return {
        track: s && s.track, live: document.getElementById('stage').classList.contains('live'), yaw: cs.getPropertyValue('--yaw').trim(),
        scene: [Math.round(sr.width), Math.round(sr.height)], front: round([F.tl, F.tr, F.br, F.bl]), frontWidth: fw, hidden, height, clipped,
        hscroll: document.documentElement.scrollWidth > innerWidth,
        sleeves: sleeves.map(s => ({ i: s.i, lifted: s.lifted, leaning: leaning.includes(s), transform: s.transform, beside: s.beside, under: s.under, quad: round(s.quad) }))
    }
}

const CASES = [
    { name: 'nogl-1280', width: 1280, height: 800, query: '?nogl', reduce: false },
    { name: 'reduce-1280', width: 1280, height: 800, query: '', reduce: true },
    { name: 'nogl-1440', width: 1440, height: 900, query: '?nogl', reduce: false },
    { name: 'nogl-1920', width: 1920, height: 1080, query: '?nogl', reduce: false },
    { name: 'reduce-1920', width: 1920, height: 1080, query: '', reduce: true },
    { name: 'nogl-1280x640', width: 1280, height: 640, query: '?nogl', reduce: false },
    { name: 'nogl-1100', width: 1100, height: 760, query: '?nogl', reduce: false },
    { name: 'nogl-900', width: 900, height: 700, query: '?nogl', reduce: false },
    { name: 'reduce-900', width: 900, height: 700, query: '', reduce: true },
    { name: 'nogl-390', width: 390, height: 844, query: '?nogl', reduce: false, phone: true },
    { name: 'reduce-390', width: 390, height: 844, query: '', reduce: true, phone: true }
].filter(c => !process.env.ONLY || process.env.ONLY.split(',').includes(c.name))
const TRACKS = ['a1', 'start', 'albums', 'blend', 'flip', 'playlists', 'inventory', 'end']
const TOL = 2 // px: the board's rounded corners
const MOST = 15 // % of the lifted cover that may be hidden

const results = []
const note = (ok, what, detail = '') => { results.push(`${ok ? 'PASS' : 'FAIL'}  ${what}${detail ? '  ' + detail : ''}`); console.log(results[results.length - 1]) }
const { server, base } = await serve(path.resolve(DIST))
const browser = await chromium.launch()
const facts = {}, phone = {}, blocked = new Set()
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
    if (c.phone) phone[c.name] = {}
    for (const t of TRACKS) {
        const there = await page.evaluate((id) => { const el = document.getElementById(id); if (!el) return false; el.scrollIntoView({ block: 'start' }); dispatchEvent(new Event('scroll')); return true }, t)
        if (!there) { note(false, `${c.name} ${t}`, 'no such section'); failed++; continue }
        await page.waitForTimeout(1600)
        const f = await page.evaluate(readCrate)
        facts[c.name][t] = f
        const leaning = f.sleeves.filter(s => s.leaning), lifted = f.sleeves.find(s => s.lifted)
        const worst = leaning.reduce((m, s) => Math.max(m, s.beside, s.under), 0)
        const who = leaning.filter(s => s.beside > TOL || s.under > TOL).map(s => `#${s.i} beside ${s.beside} under ${s.under}`).join('; ')
        let ok, detail
        if (c.phone) {
            // the phone's crate is the one of before: nothing lifted, nothing leaning (F96: it stays on its first track)
            ok = !f.live && !lifted && leaning.length === 0 && !f.hscroll
            detail = `the phone's crate: ${f.sleeves.length} shown, lifted ${lifted ? 'YES' : 'none'}, leaning ${leaning.length}, board ${f.frontWidth}px wide`
            phone[c.name][t] = { frontWidth: f.frontWidth, front: f.front, yaw: f.yaw, sleeves: f.sleeves.map(s => ({ i: s.i, transform: s.transform, quad: s.quad })) }
        } else {
            const covered = f.hidden === null || f.hidden <= MOST
            ok = !f.live && worst <= TOL && covered && !f.hscroll
            detail = (f.hidden === null ? 'no record lifted over leaning ones' : `hidden ${f.hidden}% of the lifted cover (height measure ${f.height}%)`)
                + `; leaning ${leaning.length}, worst outside the crate ${worst}px${who ? ' (' + who + ')' : ''}`
                + (lifted ? `; cut by the scene's top ${f.clipped}px` : '') + `; board ${f.frontWidth}px, scene ${f.scene.join('x')}` + (f.live ? '; 3D LIVE: not the CSS crate' : '') + (f.hscroll ? '; SIDEWAYS SCROLL' : '')
        }
        if (!ok) failed++
        note(ok, `${c.name} ${t} (track ${f.track}, yaw ${f.yaw || 'none'})`, detail)
        const sc = await page.evaluate(() => { const r = document.getElementById('scene').getBoundingClientRect(); const x = Math.max(0, r.left), y = Math.max(0, r.top); return { x, y, width: Math.min(innerWidth, r.right) - x, height: Math.min(innerHeight, r.bottom) - y } })
        if (sc.width > 0 && sc.height > 0) await page.screenshot({ path: path.join(OUT, `${SIDE}-${c.name}-${t}.png`), clip: sc })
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
fs.writeFileSync(path.join(OUT, `phone-${SIDE}.json`), JSON.stringify(phone, null, 1))
process.exit(failed ? 1 : 0)
