// UAT-359 (F80, F96): on the phone the CSS crate did not fit its scene: the far records were cut at the top by the scene's straight edge (its
// `overflow:hidden`) and ran to the screen's right edge, under the pause icon. The owner then asked the phone's crate to look like the computer's
// 3D crate (records standing at the same height inside a wooden box). The browser proof, on the BUILT site (VITE_SPLASH_COVERS=real npx vite build):
//
//   DIST=<dist> OUT=<folder> ENGINE=chromium|webkit node proof.mjs
//   BEFORE=<dist of main> AFTER=<dist of this branch> OUT=<folder> node proof.mjs --computer     (the computer, before against after)
//
// SAFETY: production Firestore is never reached: the page's one database address (firestore.googleapis.com) is answered HERE, by a stub (nothing
// published: the fixed set; or a published crate of 20 records, the most a crate takes). Every other host but 127.0.0.1 and the static hosts the
// page names (Apple's image CDN, Google Fonts, the 3D library) is aborted; nothing is clicked.
//
// THE PHONE: at 360×780, 375×812, 393×852 (iPhone 15 Pro) and 430×932, every visible record and every wall of the crate is measured (its box on
// the screen, after its 3D transform) against #scene and #motion: during the first 4 s (the fade-in, every frame) and then on every track of the
// page's animation (cssCrateLayout's poses: rest, the lifted record, the records tipping forward, both sides), applied as the page applies them.
// PASS: top ≥ 8 px below the scene's top, right ≥ 8 px from its right edge, left ≥ 0, bottom inside, ≥ 4 px clear of the pause icon. The scene's
// height, the caption and the title are measured too (they must not move: compare before and after).
// THE COMPUTER: at 1280×800 the crate's region is pixel-compared before/after with less motion (the CSS crate; the embers hidden, they are random),
// and with motion the CSS crate's every element keeps its place and its style.
import { chromium, webkit } from 'playwright'
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { COVER_SETS } from '../../../../public/splash/covers.js'
import { encodeAlbum } from '../../../../shared/content/crate.js'
import { register } from 'node:module'

// splash.js reaches shared/ by the build's alias (@shared); here a resolve hook gives Node the same path, then the page's own layout is imported
const SHARED = new URL('../../../../shared/', import.meta.url).href
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(spec, ctx, next) { return spec.startsWith('@shared/') ? next(${JSON.stringify(SHARED)} + spec.slice(8), ctx) : next(spec, ctx) }`))
const { cssCrateLayout, ORDER, FIXED_SIDE_B } = await import('../../../../public/splash/splash.js')

const OUT = process.env.OUT
fs.mkdirSync(OUT, { recursive: true })
const ALLOWED = new Set(['127.0.0.1', 'is1-ssl.mzstatic.com', 'fonts.googleapis.com', 'fonts.gstatic.com', 'cdn.jsdelivr.net'])
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.jpg': 'image/jpeg' }
const MARGIN_TOP = 8, MARGIN_RIGHT = 8, CLEAR_PAUSE = 4

const real = COVER_SETS.real.map(r => ({ id: r.k, title: r.t, artist: r.a, year: r.y, art: r.art, href: r.href }))
// the published crate with the most records a crate takes (10 + 10): the fixed set's 15 and five again, other ids
const twenty = [...real, ...real.slice(0, 5).map(a => ({ ...a, id: `${a.id}-again` }))]
const PUBLISHED = { sideA: twenty.slice(0, 10), sideB: twenty.slice(10) }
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

async function open(browser, base, { width, height, mobile, state = 'none', reduce = false, recorder = false }) {
    const context = await browser.newContext({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 2, reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await context.route('**/*', async (route) => {
        const url = new URL(route.request().url())
        if (url.hostname === 'firestore.googleapis.com') {
            const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'POST' }
            if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers })
            const asksCrate = (route.request().postData() || '').includes('published/crate')
            await new Promise(resolve => setTimeout(resolve, 300))
            return route.fulfill({ status: 200, headers, contentType: 'application/json', body: JSON.stringify(asksCrate ? crateAnswer(state) : [{ missing: 'x', readTime: 'x' }]) })
        }
        return ALLOWED.has(url.hostname) ? route.continue() : route.abort()
    })
    if (recorder) { await context.addInitScript({ content: `window.__measure = ${MEASURE.toString()}` }); await context.addInitScript(RECORDER) }
    const page = await context.newPage()
    await page.goto(`${base}/`, { waitUntil: 'commit' })
    return { context, page }
}

// what the crate occupies on the screen, from the page: every shown record and every wall, against the scene and the pause icon
const MEASURE = () => {
    const box = (el) => el.getBoundingClientRect()
    const seen = (el) => { const s = getComputedStyle(el); return s.display !== 'none' && s.visibility !== 'hidden' && Number(s.opacity) > 0 }
    const crate = document.getElementById('crate-css')
    if (!crate || !seen(crate)) return null
    const parts = [...crate.querySelectorAll('.sl, .walls i, .front')].filter(seen).map(el => ({ el: el.className, r: box(el) }))
    const scene = box(document.getElementById('scene'))
    const motionEl = document.getElementById('motion')
    const motion = motionEl && !motionEl.hidden ? box(motionEl) : null
    const gap = (r) => {
        if (!motion) return Infinity
        const dx = Math.max(motion.left - r.right, r.left - motion.right, 0), dy = Math.max(motion.top - r.bottom, r.top - motion.bottom, 0)
        if (dx === 0 && dy === 0) return -Math.min(r.right - motion.left, motion.right - r.left, r.bottom - motion.top, motion.bottom - r.top) // overlap: negative
        return Math.hypot(dx, dy)
    }
    let top = Infinity, right = Infinity, left = Infinity, bottom = Infinity, pause = Infinity, worst = {}
    for (const { el, r } of parts) {
        if (r.top - scene.top < top) { top = r.top - scene.top; worst.top = el }
        if (scene.right - r.right < right) { right = scene.right - r.right; worst.right = el }
        left = Math.min(left, r.left - scene.left); bottom = Math.min(bottom, scene.bottom - r.bottom)
        const g = gap(r); if (g < pause) { pause = g; worst.pause = el }
    }
    return { top, right, left, bottom, pause, worst, count: parts.length, sleeves: parts.filter(p => p.el.startsWith('sl')).length }
}

// the first 4 s, every frame: the fade-in and the published crate taking the fixed set's place
const RECORDER = () => {
    const t0 = performance.now()
    window.__worst = null
    const tick = () => {
        const m = window.__measure ? window.__measure() : null
        if (m) {
            const w = window.__worst || { top: Infinity, right: Infinity, left: Infinity, bottom: Infinity, pause: Infinity, frames: 0 }
            for (const k of ['top', 'right', 'left', 'bottom', 'pause']) if (m[k] < w[k]) { w[k] = m[k]; w[`${k}At`] = `${Math.round(performance.now() - t0)}ms ${m.worst[k] || ''}` }
            w.frames++
            window.__worst = w
        }
        if (performance.now() - t0 < 4000) requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
}

const results = []
const note = (what, ok, detail = '') => { results.push({ what, ok, detail: String(detail) }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${what}${detail ? '  ' + String(detail).slice(0, 300) : ''}`) }
const r1 = (n) => (Number.isFinite(n) ? Math.round(n * 10) / 10 : n)

async function phone(browser, base, engine, { width, height }, state) {
    const label = `${engine}-${width}x${height}-${state}`
    const { context, page } = await open(browser, base, { width, height, mobile: true, state, recorder: true })
    await page.waitForTimeout(4300)
    const loading = await page.evaluate(() => window.__worst)
    const layout = await page.evaluate(() => {
        const r = (sel) => { const el = document.querySelector(sel); return el ? el.getBoundingClientRect().toJSON() : null }
        return { scene: r('#scene'), caption: r('#caption'), title: r('h1'), motion: r('#motion') }
    })
    await page.screenshot({ path: path.join(OUT, `${label}.png`), clip: { x: 0, y: Math.max(0, layout.scene.y - 40), width, height: layout.scene.height + 160 } })
    // every pose of the animation, as the page writes it on the sleeves (inline transform, `vis`), the move's transition off to read the end pose
    const count = await page.evaluate(() => document.querySelectorAll('#box .sl').length)
    const sideB = state === 'none' ? FIXED_SIDE_B : PUBLISHED.sideB.length
    const poses = {}
    for (const track of ORDER) {
        const places = cssCrateLayout(track, count, sideB, 'a1')
        poses[track] = await page.evaluate(([places, measure]) => {
            const imgs = [...document.querySelectorAll('#box .sl')]
            imgs.forEach((im, i) => {
                const p = places[i]
                im.style.transition = 'none'
                im.classList.toggle('vis', p.visible)
                if (p.visible) { im.style.transform = p.transform; im.style.zIndex = p.zIndex }
            })
            void document.body.offsetHeight
            return (0, eval)(`(${measure})`)()
        }, [places, MEASURE.toString()])
    }
    await context.close()
    const all = [loading, ...Object.values(poses)].filter(Boolean)
    const worst = Object.fromEntries(['top', 'right', 'left', 'bottom', 'pause'].map(k => [k, Math.min(...all.map(m => m[k]))]))
    const atRest = poses.a1
    const row = { label, engine, width, height, state, scene: { top: r1(layout.scene.top), height: r1(layout.scene.height) }, caption: { top: r1(layout.caption.top), height: r1(layout.caption.height) }, titleTop: r1(layout.title?.top), atRest: { top: r1(atRest.top), right: r1(atRest.right), pause: r1(atRest.pause), sleeves: atRest.sleeves, worstPart: atRest.worst }, worst: Object.fromEntries(Object.entries(worst).map(([k, v]) => [k, r1(v)])), loadingFrames: loading?.frames, loading }
    note(`${label}: every record and wall ≥ ${MARGIN_TOP}px below the scene's top (rest, every track, the fade-in)`, worst.top >= MARGIN_TOP, `top ${r1(worst.top)}px (rest ${r1(atRest.top)}, ${atRest.worst.top})`)
    note(`${label}: ≥ ${MARGIN_RIGHT}px from the right edge, nothing past the left or the bottom`, worst.right >= MARGIN_RIGHT && worst.left >= 0 && worst.bottom >= 0, `right ${r1(worst.right)} left ${r1(worst.left)} bottom ${r1(worst.bottom)}`)
    note(`${label}: ≥ ${CLEAR_PAUSE}px clear of the pause icon`, worst.pause >= CLEAR_PAUSE, `gap ${r1(worst.pause)}px (rest ${r1(atRest.pause)}, ${atRest.worst.pause})`)
    return row
}

async function computer(browser) {
    const shots = {}
    const places = {}
    for (const [which, dist] of [['before', process.env.BEFORE], ['after', process.env.AFTER]]) {
        const { server, base } = await serve(dist)
        // less motion: the CSS crate on a computer; the embers and the glow hidden (random), the same frame twice
        const { context, page } = await open(browser, base, { width: 1280, height: 800, mobile: false, reduce: true })
        await page.waitForTimeout(3000)
        await page.addStyleTag({ content: '.embers,#embers,.glow{visibility:hidden!important}' })
        const scene = await page.evaluate(() => document.getElementById('scene').getBoundingClientRect().toJSON())
        shots[which] = await page.screenshot({ clip: { x: scene.x, y: scene.y, width: scene.width, height: scene.height } })
        fs.writeFileSync(path.join(OUT, `computer-1280-reduced-${which}.png`), shots[which])
        await context.close()
        // with motion: where every element of the CSS crate is and how it is drawn (the 3D crate covers it once it arrives)
        const live = await open(browser, base, { width: 1280, height: 800, mobile: false })
        await live.page.waitForTimeout(3000)
        places[which] = await live.page.evaluate(() => [...document.querySelectorAll('#crate-css, #crate-css .box, #crate-css .sl, #crate-css .front, #scene, #caption, h1')].map(el => {
            const s = getComputedStyle(el)
            return { el: el.className || el.id || el.tagName, r: el.getBoundingClientRect().toJSON(), transform: s.transform, opacity: s.opacity, display: s.display, shadow: s.boxShadow, perspective: s.perspective }
        }))
        await live.context.close()
        server.close()
    }
    const same = Buffer.compare(shots.before, shots.after) === 0
    note('computer-1280: the crate region is pixel-identical before and after (less motion, the CSS crate)', same, `${shots.before.length} vs ${shots.after.length} bytes`)
    const samePlaces = JSON.stringify(places.before) === JSON.stringify(places.after)
    note('computer-1280: every element of the CSS crate keeps its place and style (with motion)', samePlaces, `${places.before.length} elements`)
}

const browser = await (process.env.ENGINE === 'webkit' ? webkit : chromium).launch()
const engine = process.env.ENGINE === 'webkit' ? 'webkit' : 'chromium'
const rows = []
try {
    if (process.argv.includes('--computer')) await computer(browser)
    else {
        const { server, base } = await serve(process.env.DIST)
        for (const size of [{ width: 360, height: 780 }, { width: 375, height: 812 }, { width: 393, height: 852 }, { width: 430, height: 932 }]) {
            for (const state of ['none', 'published20']) rows.push(await phone(browser, base, engine, size, state))
        }
        server.close()
    }
} finally {
    await browser.close()
}
const name = process.argv.includes('--computer') ? 'results-computer.json' : `results-${engine}.json`
fs.writeFileSync(path.join(OUT, name), JSON.stringify({ results, rows }, null, 1))
const failed = results.filter(r => !r.ok).length
console.log(`\n${results.length - failed} pass, ${failed} fail`)
for (const r of rows) console.log(`${r.label}: rest top ${r.atRest.top} right ${r.atRest.right} pause ${r.atRest.pause} (${r.atRest.sleeves} sleeves) | worst top ${r.worst.top} right ${r.worst.right} pause ${r.worst.pause} | scene ${r.scene.top}+${r.scene.height} caption ${r.caption.top} h1 ${r.titleTop}`)
process.exit(failed ? 1 : 0)
