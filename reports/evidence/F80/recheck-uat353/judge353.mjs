// The independent judge's own measures for the fix of UAT-353 (F80, the entry page's CSS crate): while the crate moves, does a record of the
// row pass over the cover that is rising? And do UAT-237, UAT-351 and UAT-352 stay fixed on the settled crate?
//   PW=<folder with node_modules/playwright> DIST=<built site> SIDE=<main|branch> OUT=<folder> MODE=<held|slow|settled|reverse|3d> [ONLY=<case,case>] node judge353.mjs
// Written for this recheck; it shares no code with the fixer's proof. Serves the built site on 127.0.0.1. Aborts Apple's and Spotify's hosts,
// production Firebase and everything else that is not the page itself, its fonts, the cover images (is1-ssl.mzstatic.com, GET, images) and, for
// the 3D case only, cdn.jsdelivr.net. Nothing is clicked or typed; the page is only scrolled.
// How it measures: every record of the crate is painted in a flat colour of its OWN (so the count says WHICH record is where), the lifted one
// magenta, the front board blue. The page is pictured with everything shown (A) and with the lifted record alone (L). Counted in Node (pngjs):
//   covered  = pixels of the lifted cover (L) that are another thing in A, by what it is: a record BEHIND it in the row (the defect of UAT-353),
//              a record in FRONT of it (allowed up to 15% settled, UAT-352), the board, anything else (the scene's tag, an edge)
//   band     = in a column of A, something between two parts of the lifted cover, 3 px or more (UAT-351)
//   beside / under = pixels of a leaning record left or right of the board (below its top corner on that side), or below it (UAT-237)
//   real     = in the page's REAL colours, the share of the lifted cover's pixels where the whole page differs from the cover pictured alone
// The records keep their shadows while painted (NOSHADOW=1 takes them off): the browser sorts and cuts the planes with their shadows on, and a
// first run without them counted less of the crossing than the real colours show.
// Two ways of stopping the move, so one checks the other:
//   MODE=held  the page's own transitions are paused and set at exact instants (the same on both sides)
//   MODE=slow  the browser's animation clock runs 20 times slower (CDP Animation.setPlaybackRate) and the page is pictured as it runs
// MODE=reverse: slow, and the page goes back to the story before in the middle of the move (does the wait leave the cover hanging?).
import { createRequire } from 'node:module'
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'

const require = createRequire(path.join(process.env.PW, 'package.json'))
const { chromium } = require('playwright')
const { PNG } = require('pngjs')
const OUT = process.env.OUT, DIST = path.resolve(process.env.DIST), SIDE = process.env.SIDE, MODE = process.env.MODE || 'held'
fs.mkdirSync(OUT, { recursive: true })
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.ico': 'image/x-icon' }
const ALLOW = new Set(['fonts.googleapis.com', 'fonts.gstatic.com'])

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

const N = 16
const colourOf = (i) => [20 + 14 * i, 200, 40]
const LIFT = [255, 0, 255], BOARD = [0, 0, 255]
const flat = ([r, g, b]) => { const p = new PNG({ width: 2, height: 2 }); for (let i = 0; i < 4; i++) { p.data[i * 4] = r; p.data[i * 4 + 1] = g; p.data[i * 4 + 2] = b; p.data[i * 4 + 3] = 255 } return 'data:image/png;base64,' + PNG.sync.write(p).toString('base64') }
const PAINT = Array.from({ length: N }, (_, i) => `html.jk #box .sl[data-ji="${i}"]{content:url(${flat(colourOf(i))})}`).join('\n') + `
html.jk #box .sl[data-jr=lift]{content:url(${flat(LIFT)})}
${process.env.NOSHADOW ? 'html.jk #box .sl{box-shadow:none!important}' : ''}
html.jk .crate-css .front{background:rgb(0,0,255)!important;box-shadow:none!important}
html.jk .crate-css .front::after{display:none!important}
html.jk .glow,html.jk .embers{visibility:hidden!important}
html.alone #box .sl:not([data-jr=lift]),html.alone .crate-css .front,html.alone .credit-tag,html.alone .motion-icon{visibility:hidden!important}
html.rk .glow,html.rk .embers{visibility:hidden!important}
`
/** In the page: number every record, and name what it is doing now, from the place the page's own script gave it. */
const tagAll = () => {
    const box = document.getElementById('box'); if (!box) return null
    const out = []
    box.querySelectorAll('.sl').forEach((im, i) => {
        im.dataset.ji = String(i)
        const vis = im.classList.contains('vis'), t = im.style.transform, z = im.style.zIndex
        const m = /translate3d\(([^,]+),\s*([^,]+),\s*([-\d.]+)px\)\s*rotateX\(([-\d.]+)deg\)/.exec(t)
        let role = 'hidden', pos = null
        if (vis && m) {
            const tz = parseFloat(m[3]), rx = parseFloat(m[4])
            if (z === '30') { role = 'lift'; pos = Math.round((30 - tz) / 34) } else if (rx === -6) { role = 'stand'; pos = Math.round(-tz / 34) } else { role = 'lean'; pos = Math.round((-tz - 60) / 10) }
        }
        im.dataset.jr = role
        const r = im.getBoundingClientRect()
        out.push({ i, role, pos, z, t, delay: im.style.transitionDelay, rect: [r.left, r.top, r.right, r.bottom].map(v => +v.toFixed(1)) })
    })
    const s = globalThis.__splash && globalThis.__splash.state, stage = document.getElementById('stage')
    return { track: s && s.track, live: !!(stage && stage.classList.contains('live')), recs: out, anims: document.getAnimations().filter(a => a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('#crate-css')).length, scrollW: document.documentElement.scrollWidth, innerW: innerWidth }
}
const near = (d, p, c) => Math.abs(d[p] - c[0]) <= 6 && Math.abs(d[p + 1] - c[1]) <= 6 && Math.abs(d[p + 2] - c[2]) <= 6
/** What a pixel is: 100 the lifted cover, 101 the board, 0..N-1 a record by its number, -1 anything else. */
const kind = (d, p) => {
    if (near(d, p, LIFT)) return 100
    if (near(d, p, BOARD)) return 101
    if (Math.abs(d[p + 1] - 200) <= 6 && Math.abs(d[p + 2] - 40) <= 6) { const i = Math.round((d[p] - 20) / 14); if (i >= 0 && i < N && Math.abs(d[p] - (20 + 14 * i)) <= 5) return i }
    return -1
}
/** In the page's real colours: the share of the lifted cover (its pixels in L) where the page with everything shown is not the cover alone. */
function realDiff(aloneMaskBuf, realAllBuf, realAloneBuf) {
    const m = PNG.sync.read(aloneMaskBuf).data, a = PNG.sync.read(realAllBuf).data, b = PNG.sync.read(realAloneBuf).data
    let area = 0, diff = 0
    for (let i = 0; i < m.length; i += 4) { if (!near(m, i, LIFT)) continue; area++; if (Math.abs(a[i] - b[i]) > 24 || Math.abs(a[i + 1] - b[i + 1]) > 24 || Math.abs(a[i + 2] - b[i + 2]) > 24) diff++ }
    return area ? +(100 * diff / area).toFixed(2) : 0
}
function measure(allBuf, aloneBuf, tagged) {
    const A = PNG.sync.read(allBuf), W = A.width, H = A.height, a = A.data
    const k = new Int16Array(W * H)
    for (let p = 0; p < W * H; p++) k[p] = kind(a, p * 4)
    const lift = tagged.recs.find(r => r.role === 'lift')
    const roleOf = {}, posOf = {}
    for (const r of tagged.recs) { roleOf[r.i] = r.role; posOf[r.i] = r.pos }
    const rel = (i) => !lift || posOf[i] == null ? 'row' : posOf[i] > lift.pos ? 'behind' : 'front'
    const out = { lift: lift ? lift.i : -1, board: null, beside: 0, under: 0, besideWorstPx: 0, band: 0, bandBy: {}, leanPx: 0 }
    // the board, and the leaning records around it
    let bl = W, br = -1
    const colTop = new Int32Array(W).fill(-1), colBot = new Int32Array(W).fill(-1)
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (k[y * W + x] === 101) { if (x < bl) bl = x; if (x > br) br = x; if (colTop[x] < 0) colTop[x] = y; colBot[x] = y }
    if (br >= 0) {
        const rimL = colTop[Math.min(bl + 3, br)], rimR = colTop[Math.max(br - 3, bl)]
        out.board = { left: bl, right: br, width: br - bl + 1 }
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
            const q = k[y * W + x]
            if (q < 0 || q >= 100 || roleOf[q] !== 'lean') continue
            out.leanPx++
            if (x < bl - 1) { if (y > rimL + 1) { out.beside++; out.besideWorstPx = Math.max(out.besideWorstPx, bl - x) } }
            else if (x > br + 1) { if (y > rimR + 1) { out.beside++; out.besideWorstPx = Math.max(out.besideWorstPx, x - br) } }
            else if (colBot[x] >= 0 && y > colBot[x] + 1) out.under++
        }
    }
    // a band across the lifted cover
    for (let x = 0; x < W; x++) {
        let seen = false, gap = 0, by = {}
        for (let y = 0; y < H; y++) {
            const q = k[y * W + x]
            if (q === 100) { if (seen && gap >= 3) { out.band += gap; for (const n in by) out.bandBy[n] = (out.bandBy[n] || 0) + by[n] } seen = true; gap = 0; by = {} }
            else if (seen) { gap++; const n = q === 101 ? 'board' : q < 0 ? 'other' : `${rel(q)}#${q}`; by[n] = (by[n] || 0) + 1 }
        }
    }
    // how much of the lifted cover is behind something
    if (aloneBuf && lift) {
        const l = PNG.sync.read(aloneBuf).data
        let area = 0, top = H, bot = -1
        const by = { behind: 0, front: 0, board: 0, other: 0 }, who = {}
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
            const p = y * W + x
            if (!near(l, p * 4, LIFT)) continue
            area++; if (y < top) top = y; if (y > bot) bot = y
            const q = k[p]
            if (q === 100) continue
            if (q === 101) by.board++
            else if (q < 0) by.other++
            else { by[rel(q) === 'behind' ? 'behind' : 'front']++; who[`${rel(q)}#${q}`] = (who[`${rel(q)}#${q}`] || 0) + 1 }
        }
        const pct = (n) => area ? +(100 * n / area).toFixed(2) : 0
        out.cover = { area, top, bottom: bot, behindPct: pct(by.behind), frontPct: pct(by.front), boardPct: pct(by.board), otherPct: pct(by.other), hiddenPct: pct(by.behind + by.front + by.board + by.other), behindPx: by.behind, who }
    }
    return out
}

const ALL = [
    { name: 'nogl-1280', width: 1280, height: 800, query: '?nogl' },
    { name: 'nogl-1440', width: 1440, height: 900, query: '?nogl' },
    { name: 'reduce-1280', width: 1280, height: 800, query: '', reduce: true },
    { name: 'reduce-1440', width: 1440, height: 900, query: '', reduce: true },
    { name: 'nogl-390', width: 390, height: 844, query: '?nogl', phone: true },
    { name: 'reduce-390', width: 390, height: 844, query: '', reduce: true, phone: true },
    { name: '3d-1280', width: 1280, height: 800, query: '', gl: true }
]
const DEFAULT = { held: 'nogl-1280,nogl-1440,nogl-390', slow: 'nogl-1280,nogl-1440', reverse: 'nogl-1280', settled: 'nogl-1280,nogl-1440,reduce-1280,reduce-1440,nogl-390,reduce-390', '3d': '3d-1280' }[MODE]
const CASES = ALL.filter(c => (process.env.ONLY || DEFAULT).split(',').includes(c.name))
const STORIES = ['a1', 'start', 'albums', 'blend', 'flip', 'playlists', 'inventory', 'end']
const PASSES_ALL = [...STORIES.slice(1).map((t, i) => [STORIES[i], t]), ...STORIES.slice(0, -1).reverse().map((t, i) => [STORIES[STORIES.length - 1 - i], t])]
const PASSES = process.env.UPTO ? PASSES_ALL.slice(0, +process.env.UPTO) : PASSES_ALL
const GRID = process.env.GRID ? process.env.GRID.split(',').map(Number) : [0, 15, 30, 45, 60, 75, 90, 105, 120, 135, 150, 165, 180, 195, 210, 225, 240, 270, 300, 340, 380, 430, 480, 540, 600, 660, 700, 730, 760, 790, 850]
const REAL_AT = new Set([0, 45, 90, 120, 150, 180, 240, 340, 480, 700, 790])
const REAL_PASSES = new Set(['start>albums', 'blend>albums', 'playlists>inventory', 'albums>start', 'a1>start'])
const lines = [], blocked = new Set(), facts = {}
const say = (s) => { lines.push(s); console.log(s) }
const raf2 = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))

for (const c of CASES) {
    const browser = await chromium.launch(c.gl ? { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] } : {})
    const ctx = await browser.newContext({ viewport: { width: c.width, height: c.height }, deviceScaleFactor: 1, reducedMotion: c.reduce ? 'reduce' : 'no-preference', isMobile: !!c.phone, hasTouch: !!c.phone, locale: 'pt-BR', colorScheme: 'dark' })
    await ctx.route('**/*', (route) => {
        const req = route.request()
        let u
        try { u = new URL(req.url()) } catch { return route.abort() }
        if (u.protocol === 'data:' || u.protocol === 'blob:') return route.continue()
        if (u.protocol !== 'http:' && u.protocol !== 'https:') { blocked.add(u.protocol); return route.abort() }
        if (u.hostname === '127.0.0.1' || ALLOW.has(u.hostname)) return route.continue()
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
    const F = facts[c.name] = {}
    const paint = (on, alone) => page.evaluate(([on, alone]) => { document.documentElement.classList.toggle('jk', on); document.documentElement.classList.toggle('alone', !!alone) }, [on, alone])
    const stageClip = async () => page.evaluate(() => { const r = (document.getElementById('stage') || document.getElementById('scene')).getBoundingClientRect(); return { x: Math.max(0, Math.floor(r.left)), y: Math.max(0, Math.floor(r.top)), width: Math.floor(Math.min(innerWidth, r.right) - Math.max(0, r.left)), height: Math.floor(Math.min(innerHeight, r.bottom) - Math.max(0, r.top)) } })
    const jump = (id) => page.evaluate((id) => { const el = document.getElementById(id); if (!el) return false; el.scrollIntoView({ block: 'start', behavior: 'instant' }); dispatchEvent(new Event('scroll')); return true }, id)
    const real = (on, alone) => page.evaluate(([on, alone]) => { document.documentElement.classList.toggle('rk', on); document.documentElement.classList.toggle('alone', !!alone) }, [on, alone])
    const shots = async (tagged, withReal) => {
        await paint(true, false); const all = await page.screenshot({ type: 'png' }); await paint(true, true); const alone = await page.screenshot({ type: 'png' }); await paint(false, false)
        const m = measure(all, alone, tagged)
        if (withReal && m.cover) { await real(true, false); const ra = await page.screenshot({ type: 'png' }); await real(true, true); const rb = await page.screenshot({ type: 'png' }); await real(false, false); m.cover.realPct = realDiff(alone, ra, rb); if (process.env.DUMP && process.env.DUMP === withReal) { fs.writeFileSync(path.join(OUT, `dump-${SIDE}-all.png`), ra); fs.writeFileSync(path.join(OUT, `dump-${SIDE}-alone.png`), rb); fs.writeFileSync(path.join(OUT, `dump-${SIDE}-painted.png`), all) } }
        return m
    }
    const settledLine = (t, tagged, m) => `${c.name} ${t} SETTLED: track=${tagged.track} live3d=${tagged.live} lifted=#${m.lift} board=${m.board ? m.board.width : '-'}px beside=${m.beside}px² under=${m.under}px² band=${m.band}${m.band ? JSON.stringify(m.bandBy) : ''}` + (m.cover ? ` | lifted cover hidden=${m.cover.hiddenPct}% (front ${m.cover.frontPct}% · behind ${m.cover.behindPct}% · board ${m.cover.boardPct}% · other ${m.cover.otherPct}%)` : '') + ` hscroll=${tagged.scrollW > tagged.innerW}`

    if (MODE === 'settled' || MODE === '3d') {
        for (const t of (MODE === '3d' ? ['a1', 'start', 'blend', 'playlists', 'inventory'] : STORIES)) {
            await jump(t)
            if (c.reduce) {
                // with «reduce motion» nothing may wait: two frames after the scroll the lifted record is already where it stays
                await page.evaluate(raf2)
                const now = await page.evaluate(tagAll)
                await page.waitForTimeout(700)
                const later = await page.evaluate(tagAll)
                const a = now.recs.find(r => r.role === 'lift'), b = later.recs.find(r => r.role === 'lift')
                say(`${c.name} ${t} REDUCE: animations running two frames after the scroll=${now.anims} · lifted record there at once=${a && b ? JSON.stringify(a.rect) === JSON.stringify(b.rect) : 'no lifted record'} · its transition-delay as written="${a ? a.delay : ''}" as computed="${a ? await page.evaluate((i) => getComputedStyle(document.querySelectorAll('#box .sl')[i]).transitionDelay, a.i) : ''}"`)
            } else await page.waitForTimeout(c.gl ? 2600 : 1600)
            const tagged = await page.evaluate(tagAll)
            await page.screenshot({ path: path.join(OUT, `${SIDE}-${c.name}-${t}.png`) })
            if (c.gl) { say(`${c.name} ${t}: track=${tagged.track} live3d=${tagged.live} hscroll=${tagged.scrollW > tagged.innerW}`); F[t] = { track: tagged.track, live: tagged.live }; continue }
            const m = await shots(tagged)
            await paint(true, false); fs.writeFileSync(path.join(OUT, `${SIDE}-${c.name}-${t}-painted.png`), await page.screenshot({ type: 'png' })); await paint(false, false)
            F[t] = { tagged, m }
            say(settledLine(t, tagged, m))
        }
    }

    if (MODE === 'held') {
        await jump('a1'); await page.waitForTimeout(1600)
        for (const [from, to] of PASSES) {
            const key = `${from}>${to}`
            // jump, and stop the page's own transitions in the frame they are born
            const born = await page.evaluate(async (id) => {
                const el = document.getElementById(id); el.scrollIntoView({ block: 'start', behavior: 'instant' }); dispatchEvent(new Event('scroll'))
                const mine = () => document.getAnimations().filter(a => a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('#crate-css'))
                for (let n = 0; n < 40; n++) { await new Promise(r => requestAnimationFrame(r)); const as = mine(); if (as.length) { as.forEach(a => a.pause()); return { n: as.length, frames: n + 1, late: Math.max(...as.map(a => a.currentTime || 0)) } } }
                return { n: 0 }
            }, to)
            const row = { born, at: {} }
            let worstBehind = 0, worstAt = -1, worstBand = 0, worstBeside = 0, worstUnder = 0, worstFront = 0
            const series = [], realSeries = [], otherSeries = [], frontSeries = []
            if (born.n) for (const T of GRID) {
                await page.evaluate(async (T) => { for (const a of document.getAnimations()) { if (a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('#crate-css')) { a.pause(); a.currentTime = T } } await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))) }, T)
                const tagged = await page.evaluate(tagAll)
                const m = await shots(tagged, `${c.name}:${key}@${T}`)
                const lift = tagged.recs.find(r => r.role === 'lift')
                row.at[T] = { cover: m.cover, band: m.band, bandBy: m.bandBy, beside: m.beside, under: m.under, liftTop: lift ? lift.rect[1] : null, tops: Object.fromEntries(tagged.recs.filter(r => r.role !== 'hidden').map(r => [r.i, r.rect[1]])) }
                const behind = m.cover ? m.cover.behindPct : 0
                series.push(`${T}:${m.cover ? behind : '-'}`)
                realSeries.push(`${T}:${m.cover ? m.cover.realPct : '-'}`); otherSeries.push(`${T}:${m.cover ? m.cover.otherPct : '-'}`); frontSeries.push(`${T}:${m.cover ? m.cover.frontPct : '-'}`)
                if (behind > worstBehind) { worstBehind = behind; worstAt = T }
                worstBand = Math.max(worstBand, Object.entries(m.bandBy).filter(([n]) => n.startsWith('behind')).reduce((s, [, v]) => s + v, 0)); worstBeside = Math.max(worstBeside, m.beside); worstUnder = Math.max(worstUnder, m.under); if (m.cover) worstFront = Math.max(worstFront, m.cover.frontPct)
                if (REAL_PASSES.has(key) && REAL_AT.has(T)) await page.screenshot({ path: path.join(OUT, `${SIDE}-${c.name}-${from}-${to}-real-${String(T).padStart(3, '0')}.png`), clip: await stageClip() })
                if (REAL_PASSES.has(key) && REAL_AT.has(T) && process.env.KEEP_PAINT) { await paint(true, false); await page.screenshot({ path: path.join(OUT, `${SIDE}-${c.name}-${from}-${to}-painted-${String(T).padStart(3, '0')}.png`), clip: await stageClip() }); await paint(false, false) }
            }
            await page.evaluate(async () => { for (const a of document.getAnimations()) { try { a.finish() } catch { } } await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))) })
            await page.waitForTimeout(250)
            const tagged = await page.evaluate(tagAll)
            const m = await shots(tagged)
            row.settled = { tagged, m }
            F[key] = row
            say(`${c.name} ${key} HELD (${born.n} transitions, ${GRID.length} instants): rising cover behind a record of the row BEHIND it, worst ${worstBehind}% at ${worstAt} ms · band by a record behind, worst ${worstBand} px · in front of it, worst ${worstFront}% · leaning beside the board worst ${worstBeside}px² under ${worstUnder}px²`)
            say(`${c.name} ${key} SERIES (ms:% behind a record of the row behind): ${series.join(' ')}`)
            say(`${c.name} ${key} FRONT (ms:% behind a record in front of it): ${frontSeries.join(' ')}`)
            say(`${c.name} ${key} OTHER (ms:% that is neither the cover nor a flat colour: a shadow on it, an edge, the tag): ${otherSeries.join(' ')}`)
            say(`${c.name} ${key} REAL (ms:% of the cover that, in the page's real colours, is not the cover alone): ${realSeries.join(' ')}`)
            say(settledLine(to, tagged, m))
        }
    }

    if (MODE === 'slow' || MODE === 'reverse') {
        const RATE = 0.05
        const cdp = await ctx.newCDPSession(page)
        await cdp.send('Animation.enable')
        const animTime = () => page.evaluate(() => { const as = document.getAnimations().filter(a => a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('#box') && a.transitionProperty === 'transform'); return as.length ? Math.max(...as.map(a => a.currentTime || 0)) : null })
        const run = async (key, to, turnBackTo, turnAt) => {
            await cdp.send('Animation.setPlaybackRate', { playbackRate: RATE })
            await jump(to)
            const t0 = Date.now()
            let worstBehind = 0, worstAt = -1, worstBand = 0, frames = 0, turned = false, turnedAt = null
            const series = [], tops = []
            const limit = (turnBackTo ? 1900 : 950) / RATE
            while (Date.now() - t0 < limit) {
                const tagged = await page.evaluate(tagAll)
                const ms = await animTime()
                if (ms == null && frames > 3) break
                const m = await shots(tagged)
                const real = Math.round((Date.now() - t0) * RATE)
                frames++
                const lift = tagged.recs.find(r => r.role === 'lift')
                const behind = m.cover ? m.cover.behindPct : 0
                const band = Object.entries(m.bandBy).filter(([n]) => n.startsWith('behind')).reduce((s, [, v]) => s + v, 0)
                series.push(`${ms == null ? '?' : Math.round(ms)}:${m.cover ? behind : '-'}`)
                tops.push(`${real}:${lift ? lift.rect[1] : '-'}`)
                if (behind > worstBehind) { worstBehind = behind; worstAt = Math.round(ms || 0); await paint(true, false); await page.screenshot({ path: path.join(OUT, `${SIDE}-${c.name}-${key.replace('>', '-')}-${MODE}-worst-painted.png`), clip: await stageClip() }); await paint(false, false); await page.screenshot({ path: path.join(OUT, `${SIDE}-${c.name}-${key.replace('>', '-')}-${MODE}-worst-real.png`), clip: await stageClip() }) }
                worstBand = Math.max(worstBand, band)
                if (turnBackTo && !turned && ms != null && ms >= turnAt) { await jump(turnBackTo); turned = true; turnedAt = Math.round(ms) }
            }
            await cdp.send('Animation.setPlaybackRate', { playbackRate: 1 })
            await page.evaluate(async () => { for (const a of document.getAnimations()) { try { a.finish() } catch { } } await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))) })
            await page.waitForTimeout(300)
            F[key] = { worstBehind, worstAt, worstBand, frames, series, tops, turnedAt }
            say(`${c.name} ${key} ${MODE.toUpperCase()} (clock at ${RATE}x, ${frames} pictures as it runs${turned ? `, turned back at ${turnedAt} ms` : ''}): cover behind a record of the row BEHIND it, worst ${worstBehind}% at ${worstAt} ms · band by a record behind, worst ${worstBand} px`)
            say(`${c.name} ${key} ${MODE.toUpperCase()} SERIES (ms of the move:% behind): ${series.join(' ')}`)
            if (turnBackTo) say(`${c.name} ${key} ${MODE.toUpperCase()} TOP OF THE LIFTED RECORD (ms since the first scroll:px): ${tops.join(' ')}`)
        }
        await jump('a1'); await page.waitForTimeout(1600)
        if (MODE === 'slow') for (const [from, to] of PASSES) await run(`${from}>${to}`, to)
        else {
            for (const [from, to, at] of [['start', 'albums', 150], ['start', 'albums', 320], ['playlists', 'inventory', 150], ['albums', 'start', 150], ['blend', 'albums', 60]]) {
                await jump(from); await page.waitForTimeout(1600)
                await run(`${from}>${to}>${from}@${at}`, to, from, at)
            }
        }
    }
    say(`${c.name} page errors: ${errs.length ? errs.join(' | ').slice(0, 300) : 'none'}`)
    await ctx.close()
    await browser.close()
}
server.close()
say(`aborted (hosts and schemes): ${[...blocked].sort().join(', ') || 'none asked'}`)
fs.writeFileSync(path.join(OUT, `facts-${SIDE}-${MODE}.json`), JSON.stringify(facts))
fs.writeFileSync(path.join(OUT, `run-${SIDE}-${MODE}.txt`), lines.join('\n') + '\n')
