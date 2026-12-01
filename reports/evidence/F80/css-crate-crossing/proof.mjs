// UAT-353 (F80, the entry page's CSS crate): while the crate moves, the neighbour of the record being lifted passes through the rising cover.
// The browser proof, on a BUILT site. It is the judge's own script of the recheck of UAT-352 (reports/evidence/F80/recheck-uat352/judge352.mjs),
// with three changes: the browser is chosen (BROWSER=chromium|webkit), the held instants go on to 840 ms (the lift now ends at 790 ms) and a
// 1440 x 900 case with «reduce motion» is added. The measures are the judge's, untouched, and one is added at each held instant (COVERED):
// how much of the rising cover, pictured alone, has a record of the row behind it painted over it (a band, or a cut from an edge).
//   PW=<folder with node_modules/playwright> DIST=<built site> SIDE=<main|branch> OUT=<folder> [BROWSER=webkit] [ONLY=<case,case>] [MOTION=1 STEP=1 SERIES=<story,story>] node proof.mjs
// Serves the built site on 127.0.0.1; aborts Apple's and Spotify's hosts, every non-http(s) scheme, production Firebase and everything else that
// is not the page's fonts, the cover images (is1-ssl.mzstatic.com, GET, images) and, for the 3D case only, cdn.jsdelivr.net. Nothing is clicked or typed.
// The measures are NOT the fixer's and are not a model: they are counted on what the browser PAINTS. For each story the page is pictured as it
// is, then again with each part of the crate in one flat colour (the lifted record magenta, the leaning ones green, the standing ones grey, the
// front board blue), then with only the lifted record shown. The pixels are counted in Node (pngjs):
//   hidden  = the lifted cover's pixels (alone) that are not magenta when everything is shown, and what colour sits there instead
//   beside  = green pixels left or right of the board's sides, below the board's top corner on that side;  under = green below the board
//   band    = a column of the lifted cover where something that is not the cover sits between two parts of it (UAT-351)
import { createRequire } from 'node:module'
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'

const require = createRequire(path.join(process.env.PW, 'package.json'))
const { chromium, webkit } = require('playwright')
const BROWSER = process.env.BROWSER === 'webkit' ? 'webkit' : 'chromium'
const { PNG } = require('pngjs')
const OUT = process.env.OUT, DIST = path.resolve(process.env.DIST), SIDE = process.env.SIDE
fs.mkdirSync(OUT, { recursive: true })
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.ico': 'image/x-icon' }
const MUSIC = /(^|\.)(apple\.com|itunes\.com|itunes\.apple\.com|spotify\.com|scdn\.co|spotifycdn\.com)$/
const FONTS = new Set(['fonts.googleapis.com', 'fonts.gstatic.com'])

const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://x')
    let file = path.join(DIST, decodeURIComponent(url.pathname))
    if (url.pathname === '/') file = path.join(DIST, 'index.html')
    if (!file.startsWith(DIST) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' })
    fs.createReadStream(file).pipe(res)
})
await new Promise(r => server.listen(0, '127.0.0.1', r))
const base = `http://127.0.0.1:${server.address().port}`

const flat = (r, g, b) => { const p = new PNG({ width: 2, height: 2 }); for (let i = 0; i < 4; i++) { p.data[i * 4] = r; p.data[i * 4 + 1] = g; p.data[i * 4 + 2] = b; p.data[i * 4 + 3] = 255 } return 'data:image/png;base64,' + PNG.sync.write(p).toString('base64') }
const PAINT = `
html.jk .crate-css .sl[data-jk=lift]{content:url(${flat(255, 0, 255)})}
html.jk .crate-css .sl[data-jk=lean]{content:url(${flat(0, 255, 0)})}
html.jk .crate-css .sl[data-jk=stand]{content:url(${flat(128, 128, 128)})}
html.jk .crate-css .sl{box-shadow:none!important}
html.jk .crate-css .front{background:#00f!important;box-shadow:none!important}
html.jk .crate-css .front::after{display:none!important}
html.jk .glow,html.jk .embers{visibility:hidden!important}
html.jk.alone .crate-css .sl:not([data-jk=lift]),html.jk.alone .crate-css .front,html.jk.alone .credit-tag,html.jk.alone .motion-icon{visibility:hidden!important}
`
/** In the page: name each shown record by what it does now (from the place the page's own script gave it). */
const tag = () => {
    const box = document.getElementById('box'); if (!box) return 0
    let n = 0
    for (const im of box.querySelectorAll('.sl')) {
        if (!im.classList.contains('vis')) { delete im.dataset.jk; continue }
        const t = im.style.transform
        im.dataset.jk = im.style.zIndex === '30' ? 'lift' : t.includes('rotateX(-6deg)') ? 'stand' : 'lean'
        n++
    }
    return n
}
const read = () => {
    const crate = document.getElementById('crate-css'), box = document.getElementById('box'), scene = document.getElementById('scene'), stage = document.getElementById('stage')
    const live = !!(stage && stage.classList.contains('live'))
    const R = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { l: +r.left.toFixed(1), t: +r.top.toFixed(1), r: +r.right.toFixed(1), b: +r.bottom.toFixed(1) } }
    const s = globalThis.__splash && globalThis.__splash.state
    if (!crate || !box) return { live, none: true }
    const sleeves = [...box.querySelectorAll('.sl')].map((im, i) => ({ i, vis: im.classList.contains('vis'), z: im.style.zIndex, transform: im.style.transform, box: R(im) })).filter(x => x.vis)
    return { live, track: s && s.track, yaw: getComputedStyle(crate).getPropertyValue('--yaw').trim(), scene: R(scene), front: R(crate.querySelector('.front')), boxRect: R(box), tag: R(document.querySelector('.credit-tag')), caption: (document.getElementById('caption') || {}).innerText, sleeves, scrollW: document.documentElement.scrollWidth, innerW: innerWidth, innerH: innerHeight }
}

const cls = (d, i) => {
    const r = d[i], g = d[i + 1], b = d[i + 2]
    if (r > 150 && b > 150 && g < 100) return 1 // the lifted cover
    if (g > 110 && r < g * 0.55 && b < g * 0.55) return 2 // a leaning record
    if (b > 150 && r < 90 && g < 90) return 3 // the front board
    if (Math.abs(r - g) < 14 && Math.abs(g - b) < 14 && r > 70 && r < 180) return 4 // a standing record
    return 0
}
/** What is painted: the board's sides, the leaning records beside or under it, and gaps in the lifted cover. */
function paintFacts(buf, aloneBuf) {
    const png = PNG.sync.read(buf), W = png.width, H = png.height, d = png.data
    const c = new Uint8Array(W * H)
    for (let p = 0; p < W * H; p++) c[p] = cls(d, p * 4)
    let bl = W, br = -1
    const colTop = new Int32Array(W).fill(-1), colBot = new Int32Array(W).fill(-1)
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (c[y * W + x] === 3) { if (x < bl) bl = x; if (x > br) br = x; if (colTop[x] < 0) colTop[x] = y; colBot[x] = y }
    const out = { board: null, leanPx: 0, besideLeft: 0, besideRight: 0, under: 0, worstBesidePx: 0, overhangLeftPx: 0, overhangRightPx: 0, band: 0, bandBy: {} }
    if (br >= 0) {
        const rimL = colTop[Math.min(bl + 3, br)], rimR = colTop[Math.max(br - 3, bl)]
        out.board = { left: bl, right: br, width: br - bl + 1, rimLeftY: rimL, rimRightY: rimR, bottomLeftY: colBot[Math.min(bl + 3, br)], bottomRightY: colBot[Math.max(br - 3, bl)] }
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
            if (c[y * W + x] !== 2) continue
            out.leanPx++
            if (x < bl - 1) { if (y > rimL + 1) { out.besideLeft++; out.worstBesidePx = Math.max(out.worstBesidePx, bl - x) } else out.overhangLeftPx = Math.max(out.overhangLeftPx, bl - x) }
            else if (x > br + 1) { if (y > rimR + 1) { out.besideRight++; out.worstBesidePx = Math.max(out.worstBesidePx, x - br) } else out.overhangRightPx = Math.max(out.overhangRightPx, x - br) }
            else if (colBot[x] >= 0 && y > colBot[x] + 1) out.under++
        }
    }
    // a band: per column, something else between two runs of the lifted cover (3 px or more of it)
    for (let x = 0; x < W; x++) {
        let seen = false, gap = 0, by = {}
        for (let y = 0; y < H; y++) {
            const k = c[y * W + x]
            if (k === 1) { if (seen && gap >= 3) { out.band += gap; for (const q in by) out.bandBy[q] = (out.bandBy[q] || 0) + by[q] } seen = true; gap = 0; by = {} }
            else if (seen) { gap++; by[k] = (by[k] || 0) + 1 }
        }
    }
    if (aloneBuf) {
        const a = PNG.sync.read(aloneBuf).data
        let area = 0, hidden = 0, top = H, bot = -1, left = W, right = -1
        const by = { lean: 0, board: 0, stand: 0, other: 0 }, rowAll = new Int32Array(H), rowHid = new Int32Array(H)
        let firstLeanOver = -1
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
            if (cls(a, (y * W + x) * 4) !== 1) continue
            area++; rowAll[y]++
            if (y < top) top = y; if (y > bot) bot = y; if (x < left) left = x; if (x > right) right = x
            const k = c[y * W + x]
            if (k === 1) continue
            hidden++; rowHid[y]++
            by[k === 2 ? 'lean' : k === 3 ? 'board' : k === 4 ? 'stand' : 'other']++
            if ((k === 2 || k === 3) && firstLeanOver < 0) firstLeanOver = y
        }
        let rowsMostly = 0, rowsAny = 0
        for (let y = top; y <= bot; y++) { if (rowHid[y] > rowAll[y] / 2) rowsMostly++; if (rowHid[y] > 2) rowsAny++ }
        const h = bot - top + 1
        out.lifted = area ? { area, box: { left, top, right, bottom: bot }, hiddenAreaPct: +(100 * hidden / area).toFixed(1), hiddenBy: by, heightBelowFirstCoverPct: firstLeanOver < 0 ? 0 : +(100 * (bot - firstLeanOver + 1) / h).toFixed(1), rowsMostlyHiddenPct: +(100 * rowsMostly / h).toFixed(1), rowsTouchedPct: +(100 * rowsAny / h).toFixed(1) } : null
    }
    return out
}

const ALL = [
    { name: 'nogl-900', width: 900, height: 800, query: '?nogl' },
    { name: 'nogl-1024', width: 1024, height: 768, query: '?nogl' },
    { name: 'nogl-1100', width: 1100, height: 800, query: '?nogl' },
    { name: 'nogl-1280', width: 1280, height: 800, query: '?nogl' },
    { name: 'nogl-1280x640', width: 1280, height: 640, query: '?nogl' },
    { name: 'nogl-1366', width: 1366, height: 768, query: '?nogl' },
    { name: 'nogl-1440', width: 1440, height: 900, query: '?nogl' },
    { name: 'nogl-1920', width: 1920, height: 1080, query: '?nogl' },
    { name: 'reduce-900', width: 900, height: 800, query: '', reduce: true },
    { name: 'reduce-1280', width: 1280, height: 800, query: '', reduce: true },
    { name: 'reduce-1366', width: 1366, height: 768, query: '', reduce: true },
    { name: 'reduce-1440', width: 1440, height: 900, query: '', reduce: true },
    { name: 'reduce-1920', width: 1920, height: 1080, query: '', reduce: true },
    { name: 'nogl-390', width: 390, height: 844, query: '?nogl', phone: true },
    { name: 'reduce-390', width: 390, height: 844, query: '', reduce: true, phone: true },
    { name: '3d-1280', width: 1280, height: 800, query: '', gl: true }
]
const CASES = ALL.filter(c => process.env.ONLY ? process.env.ONLY.split(',').includes(c.name) : !c.gl)
const TRACKS = (process.env.TRACKS || 'a1,start,albums,blend,flip,playlists,inventory,end').split(',')
const facts = {}, blocked = new Set(), lines = []
const launch = (gl) => BROWSER === 'webkit' ? webkit.launch() : chromium.launch(gl ? { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] } : {})
for (const c of CASES) {
    const browser = await launch(c.gl)
    const ctx = await browser.newContext({ viewport: { width: c.width, height: c.height }, deviceScaleFactor: 1, reducedMotion: c.reduce ? 'reduce' : 'no-preference', isMobile: !!c.phone, hasTouch: !!c.phone, locale: 'pt-BR', colorScheme: 'dark' })
    await ctx.route('**/*', (route) => {
        const req = route.request()
        let u
        try { u = new URL(req.url()) } catch { return route.abort() }
        if (u.protocol === 'data:' || u.protocol === 'blob:') return route.continue()
        if (u.protocol !== 'http:' && u.protocol !== 'https:') { blocked.add(u.protocol); return route.abort() }
        if (MUSIC.test(u.hostname)) { blocked.add(u.hostname); return route.abort() }
        if (u.hostname === '127.0.0.1' || FONTS.has(u.hostname)) return route.continue()
        if (u.hostname === 'is1-ssl.mzstatic.com' && req.method() === 'GET' && req.resourceType() === 'image') return route.continue()
        if (c.gl && u.hostname === 'cdn.jsdelivr.net' && req.method() === 'GET') return route.continue()
        blocked.add(u.hostname); return route.abort()
    })
    const page = await ctx.newPage()
    const errs = []
    page.on('pageerror', e => errs.push(String(e)))
    await page.goto(base + '/' + c.query, { waitUntil: 'load' })
    await page.waitForTimeout(c.gl ? 5000 : 2500)
    if (!c.gl) await page.addStyleTag({ content: PAINT })
    facts[c.name] = {}
    const go = (id) => page.evaluate((id) => { const el = document.getElementById(id); if (!el) return false; el.scrollIntoView({ block: 'start' }); dispatchEvent(new Event('scroll')); return true }, id)
    const paint = (on, alone) => page.evaluate(([on, alone]) => { document.documentElement.classList.toggle('jk', on); document.documentElement.classList.toggle('alone', !!alone) }, [on, alone])
    const motion = process.env.MOTION && !c.reduce && !c.gl && !c.phone
    const order = motion ? [...TRACKS, ...TRACKS.slice(0, -1).reverse()] : TRACKS
    let pass = 0
    for (const t of order) {
        pass++
        const key = motion && pass > TRACKS.length ? t + '<back' : t
        if (motion) {
            // with motion on: what is painted while the crate moves from the story before to this one (the records named again on every frame)
            await page.evaluate(`(() => { const tag = ${tag.toString()}; const loop = () => { tag(); if (window.__jkLoop) requestAnimationFrame(loop) }; window.__jkLoop = true; loop() })()`)
            await paint(!process.env.REAL, false)
            if (!(await go(t))) { lines.push(`MISSING ${c.name} ${t}`); continue }
            const t0 = Date.now(); let worst = { beside: 0, under: 0, band: 0, px: 0, frames: 0, at: -1 }
            // STEP=1: the page's own transitions are held and put at exact instants (the same on both sides), instead of pictured as they run
            const steps = process.env.STEP ? [30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330, 360, 400, 450, 500, 560, 620, 690, 760, 840] : null
            if (steps) await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))))
            let si = 0
            while (steps ? si < steps.length : Date.now() - t0 < 1100) {
                if (steps) await page.evaluate((T) => { for (const a of document.getAnimations()) { if (a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('#crate-css')) { a.pause(); a.currentTime = T } } return new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))) }, steps[si])
                const buf = await page.screenshot({ type: 'png' })
                let alone = null
                if (steps) { await paint(true, true); alone = await page.screenshot({ type: 'png' }); await paint(!process.env.REAL, false) }
                const ms = steps ? steps[si++] : Date.now() - t0, f = paintFacts(buf, alone)
                if (alone) { const L = f.lifted; (worst.cover = worst.cover || []).push(`${ms}ms:${L ? (100 * L.hiddenBy.stand / L.area).toFixed(1) : '-'}`); worst.coverMax = Math.max(worst.coverMax || 0, L ? 100 * L.hiddenBy.stand / L.area : 0) }
                worst.frames++
                if (process.env.SERIES) { (worst.series = worst.series || []).push(`${ms}ms:${f.bandBy[4] || 0}`); if (process.env.SERIES.split(',').includes(key)) fs.writeFileSync(path.join(OUT, `${SIDE}-${c.name}-${key.replace('<', '-')}-frame-${String(ms).padStart(4, '0')}.png`), buf) }
                const bad = f.besideLeft + f.besideRight + f.under
                if (bad > worst.beside + worst.under || f.band > worst.band) { worst = { ...worst, beside: f.besideLeft + f.besideRight, under: f.under, band: Math.max(worst.band, f.band), bandBy: f.bandBy, px: f.worstBesidePx, at: ms }; fs.writeFileSync(path.join(OUT, `${SIDE}-${c.name}-${key.replace('<', '-')}-moving-worst.png`), buf) }
            }
            await page.evaluate(() => { window.__jkLoop = false; for (const a of document.getAnimations()) { if (a.playState === 'paused') a.finish() } })
            await paint(false, false)
            facts[c.name][key + '@moving'] = worst
            if (worst.cover) lines.push(`${c.name} ${key} COVERED (ms: % of the rising cover's area behind a record that stands behind it in the row; worst ${worst.coverMax.toFixed(1)}%): ${worst.cover.join(' ')}`)
            if (worst.series) lines.push(`${c.name} ${key} SERIES (ms: px of a standing record between two parts of the lifted cover): ${worst.series.join(' ')}`)
            lines.push(`${c.name} ${key} MOVING: frames=${worst.frames} leaning-beside-board=${worst.beside}px² under=${worst.under}px² (worst ${worst.px}px out, at ${worst.at}ms) band-in-lifted=${worst.band} ${JSON.stringify(worst.bandBy || {})}`)
            if (pass > TRACKS.length) continue
        } else if (!(await go(t))) { lines.push(`MISSING ${c.name} ${t}`); continue }
        await page.waitForTimeout(c.gl ? 2600 : c.reduce ? 700 : 1500)
        const f = await page.evaluate(read)
        await page.screenshot({ path: path.join(OUT, `${SIDE}-${c.name}-${t}.png`) })
        if (!c.gl && !f.none) {
            await page.evaluate(tag)
            await paint(true, false); const all = await page.screenshot({ type: 'png' })
            await paint(true, true); const alone = await page.screenshot({ type: 'png' })
            await paint(false, false)
            f.paint = paintFacts(all, alone)
            if (process.env.VALIDATE) {
                const moved = await page.evaluate(() => { const im = document.querySelector('#box .sl[data-jk=lean]'); if (!im) return false; im.dataset.was = im.style.transform; im.style.transition = 'none'; im.style.transform = 'translate3d(0,8%,30px) rotateX(-38deg)'; return true })
                if (moved) {
                    await paint(true, false); const v = paintFacts(await page.screenshot({ type: 'png' })); await paint(false, false)
                    await page.evaluate(() => { const im = document.querySelector('#box .sl[data-was]'); im.style.transform = im.dataset.was; delete im.dataset.was; im.style.transition = '' })
                    lines.push(`${c.name} ${t} DETECTOR CHECK (one leaning record put back where the first drawing had it, 38 degrees and 30 px forward): beside=${v.besideLeft + v.besideRight}px² under=${v.under}px² worst ${v.worstBesidePx}px out`)
                }
            }
            if (process.env.KEEP_PAINT) fs.writeFileSync(path.join(OUT, `${SIDE}-${c.name}-${t}-painted.png`), all)
            const lifted = f.sleeves.find(s => s.z === '30')
            f.cutByScenePx = lifted && f.scene ? Math.max(0, +(f.scene.t - lifted.box.t).toFixed(1)) : 0
            f.liftedTopToSceneTop = lifted && f.scene ? +(lifted.box.t - f.scene.t).toFixed(1) : null
            f.liftedOverTag = lifted && f.tag ? (lifted.box.t < f.tag.b && lifted.box.l < f.tag.r) : false
        }
        facts[c.name][t] = f
        const p = f.paint, L = p && p.lifted
        lines.push(`${c.name} ${t}: track=${f.track} live3d=${f.live} yaw=${f.yaw || '-'} shown=${f.sleeves ? f.sleeves.length : '-'}`
            + (p ? ` board=${p.board ? p.board.width : '-'}px leaning-beside-board=${p.besideLeft + p.besideRight}px² under=${p.under}px² overhang-above-rim L${p.overhangLeftPx}/R${p.overhangRightPx}px band=${p.band}${p.band ? JSON.stringify(p.bandBy) : ''}` : '')
            + (L ? ` | LIFTED hidden-area=${L.hiddenAreaPct}% by=${JSON.stringify(L.hiddenBy)} height-below-first-cover=${L.heightBelowFirstCoverPct}% rows-mostly-hidden=${L.rowsMostlyHiddenPct}% cut-by-scene-top=${f.cutByScenePx}px top-to-scene-top=${f.liftedTopToSceneTop}px` : '')
            + ` hscroll=${f.scrollW > f.innerW}`)
    }
    lines.push(`${BROWSER} ${c.name} page errors: ${errs.length ? errs.join(' | ').slice(0, 300) : 'none'}`)
    await ctx.close()
    await browser.close()
}
server.close()
lines.push(`aborted (hosts and schemes): ${[...blocked].sort().join(', ') || 'none asked'}`)
const suffix = (BROWSER === 'webkit' ? '-webkit' : '') + (process.env.SUFFIX ? process.env.SUFFIX : process.env.MOTION ? '-motion' : process.env.ONLY && process.env.ONLY.includes('3d') ? '-3d' : '')
fs.writeFileSync(path.join(OUT, `facts-${SIDE}${suffix}.json`), JSON.stringify(facts, null, 1))
fs.writeFileSync(path.join(OUT, `run-${SIDE}${suffix}.txt`), lines.join('\n') + '\n')
console.log(lines.join('\n'))
