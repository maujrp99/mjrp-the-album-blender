// The independent judge's measures for the fix of UAT-354 (F80, the entry page's CSS crate): while the crate moves, does ANY record that stands
// further back in the row pass over a record that is in front of it (the cover that comes down, UAT-354; the cover that rises, UAT-353)?
// And is the settled crate the same as main's (UAT-237, UAT-351, UAT-352), «reduce motion» untouched, the 3D crate untouched (UAT-289)?
//   PW=<folder with node_modules/playwright> DIST=<built site> SIDE=<main|branch> OUT=<folder> MODE=<held|slow|settled|3d> [ONLY=<case,case>] [GRID=ms,ms] node judge354.mjs
// Written for this recheck. It takes from the judge of UAT-353 the idea of painting every record in a flat colour of its own WITH its shadow on
// (the browser sorts and cuts the planes with the shadows), and measures something else: not only the lifted cover, but every record that moves.
// For each moving record T: the page is pictured with every record painted (A) and with T alone (S). Of T's own pixels in S, how many are in A
//   behind = a record whose place in the row is FURTHER BACK than T's (the defect: a record behind never covers one in front)
//   front  = a record nearer than T (allowed) · board = the crate's front board · other = a shadow, an edge, the scene's tag
// The row's order is read from the page's markup alone (side A: the first records, the first in front; side B: the last ones, the last in front).
// Stopping the move, two ways: MODE=held pauses the page's own transitions and sets them at exact instants; MODE=slow runs the browser's
// animation clock 20 times slower and pictures the page as it runs.
// Serves the built site on 127.0.0.1; aborts everything that is not the page, its fonts, the cover images (is1-ssl.mzstatic.com, GET, image)
// and, for the 3D case only, cdn.jsdelivr.net: so Apple's and Spotify's hosts and production Firebase never answer. Only scrolls.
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
const colourOf = (i) => [250 - 15 * i, 30 + 14 * i, 220]
const BOARD = [0, 255, 0]
const flat = ([r, g, b]) => { const p = new PNG({ width: 2, height: 2 }); for (let i = 0; i < 4; i++) { p.data[i * 4] = r; p.data[i * 4 + 1] = g; p.data[i * 4 + 2] = b; p.data[i * 4 + 3] = 255 } return 'data:image/png;base64,' + PNG.sync.write(p).toString('base64') }
const PAINT = Array.from({ length: N }, (_, i) => `html.jk #box .sl[data-ji="${i}"]{content:url(${flat(colourOf(i))})}`).join('\n') + `
html.jk .crate-css .front{background:rgb(0,255,0)!important;box-shadow:none!important}
html.jk .crate-css .front::after{display:none!important}
html.jk .glow,html.jk .embers,html.rk .glow,html.rk .embers{visibility:hidden!important}
html.solo #box .sl:not([data-solo]),html.solo .crate-css .front,html.solo .credit-tag,html.solo .motion-icon{visibility:hidden!important}
`
const tagAll = () => {
    const box = document.getElementById('box'); if (!box) return null
    const sl = [...box.querySelectorAll('.sl')], n = sl.length
    const vis = sl.map(im => im.classList.contains('vis'))
    const sideA = vis[0] || !vis[n - 1]
    const moving = new Set(document.getAnimations().filter(a => a.transitionProperty === 'transform' && a.effect && sl.includes(a.effect.target)).map(a => sl.indexOf(a.effect.target)))
    const recs = sl.map((im, i) => {
        im.dataset.ji = String(i)
        const r = im.getBoundingClientRect()
        return { i, vis: vis[i], pos: sideA ? i : n - 1 - i, z: im.style.zIndex, t: im.style.transform, delay: im.style.transitionDelay, moving: moving.has(i), rect: [r.left, r.top, r.right, r.bottom].map(v => +v.toFixed(1)) }
    })
    const s = globalThis.__splash && globalThis.__splash.state, stage = document.getElementById('stage')
    return { track: s && s.track, live: !!(stage && stage.classList.contains('live')), n, recs, anims: document.getAnimations().filter(a => a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('#crate-css')).length, scrollW: document.documentElement.scrollWidth, innerW: innerWidth }
}
const is = (d, p, c) => Math.abs(d[p] - c[0]) <= 5 && Math.abs(d[p + 1] - c[1]) <= 5 && Math.abs(d[p + 2] - c[2]) <= 5
const kind = (d, p) => {
    if (is(d, p, BOARD)) return 101
    if (Math.abs(d[p + 2] - 220) <= 5) { const i = Math.round((250 - d[p]) / 15); if (i >= 0 && i < N && is(d, p, colourOf(i))) return i }
    return -1
}
/** Of record T's own pixels (pictured alone), what is there when every record shows. */
function cover(allPng, soloBuf, T, posOf) {
    const a = allPng.data, s = PNG.sync.read(soloBuf).data, c = colourOf(T)
    const out = { area: 0, behind: 0, front: 0, board: 0, other: 0, who: {} }
    for (let p = 0; p < s.length; p += 4) {
        if (!is(s, p, c)) continue
        out.area++
        const q = kind(a, p)
        if (q === T) continue
        if (q === 101) out.board++
        else if (q < 0) out.other++
        else { const rel = posOf[q] > posOf[T] ? 'behind' : 'front'; out[rel]++; out.who[`${rel}#${q}`] = (out.who[`${rel}#${q}`] || 0) + 1 }
    }
    const pct = (n) => out.area ? +(100 * n / out.area).toFixed(2) : 0
    return { area: out.area, behindPct: pct(out.behind), behindPx: out.behind, frontPct: pct(out.front), boardPct: pct(out.board), otherPct: pct(out.other), who: out.who }
}

const ALL = [
    { name: 'nogl-1280', width: 1280, height: 800, query: '?nogl' },
    { name: 'nogl-1440', width: 1440, height: 900, query: '?nogl' },
    { name: 'reduce-1280', width: 1280, height: 800, query: '', reduce: true },
    { name: 'reduce-1440', width: 1440, height: 900, query: '', reduce: true },
    { name: '3d-1280', width: 1280, height: 800, query: '', gl: true }
]
const DEFAULT = { held: 'nogl-1280,nogl-1440', slow: 'nogl-1280,nogl-1440', chain: 'nogl-1280', settled: 'nogl-1280,nogl-1440,reduce-1280,reduce-1440', '3d': '3d-1280' }[MODE]
const CASES = ALL.filter(c => (process.env.ONLY || DEFAULT).split(',').includes(c.name))
const STORIES = ['a1', 'start', 'albums', 'blend', 'flip', 'playlists', 'inventory', 'end']
const PASSES_ALL = [...STORIES.slice(1).map((t, i) => [STORIES[i], t]), ...STORIES.slice(0, -1).reverse().map((t, i) => [STORIES[STORIES.length - 1 - i], t])]
const PASSES = process.env.PASSES ? PASSES_ALL.filter(([f, t]) => process.env.PASSES.split(',').includes(`${f}>${t}`)) : PASSES_ALL
const GRID = process.env.GRID ? process.env.GRID.split(',').map(Number) : [0, 15, 30, 45, 60, 75, 90, 100, 110, 125, 140, 155, 170, 185, 200, 220, 240, 260, 280, 300, 320, 350, 380, 420, 460, 520, 580, 640, 700, 750, 800, 860]
const REAL_AT = new Set([0, 45, 90, 110, 140, 170, 200, 240, 280, 320, 380, 460, 580, 700, 800])
const REAL_PASSES = new Set(['albums>start', 'albums>blend', 'inventory>playlists', 'start>albums', 'blend>albums', 'playlists>inventory', 'a1>start'])
const lines = [], blocked = new Set(), facts = {}
const say = (s) => { lines.push(s); console.log(s) }

for (const c of CASES) {
    const browser = await chromium.launch(c.gl ? { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] } : {})
    const ctx = await browser.newContext({ viewport: { width: c.width, height: c.height }, deviceScaleFactor: 1, reducedMotion: c.reduce ? 'reduce' : 'no-preference', locale: 'pt-BR', colorScheme: 'dark' })
    await ctx.route('**/*', (route) => {
        const req = route.request()
        let u
        try { u = new URL(req.url()) } catch { return route.abort() }
        if (u.protocol === 'data:' || u.protocol === 'blob:') return route.continue()
        if (u.protocol !== 'http:' && u.protocol !== 'https:') { blocked.add(u.protocol); return route.abort() }
        if (u.hostname === '127.0.0.1' || u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') return route.continue()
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
    const cls = (o) => page.evaluate((o) => { for (const k in o) document.documentElement.classList.toggle(k, !!o[k]) }, o)
    const solo = (i) => page.evaluate((i) => { document.querySelectorAll('#box .sl').forEach((im, n) => { if (n === i) im.dataset.solo = '1'; else delete im.dataset.solo }) }, i)
    const clipOf = () => page.evaluate(() => { const r = (document.getElementById('stage') || document.getElementById('scene')).getBoundingClientRect(); return { x: Math.max(0, Math.floor(r.left)), y: Math.max(0, Math.floor(r.top)), width: Math.floor(Math.min(innerWidth, r.right) - Math.max(0, r.left)), height: Math.floor(Math.min(innerHeight, r.bottom) - Math.max(0, r.top)) } })
    const MID = !!process.env.MID
    await page.evaluate((mid) => { globalThis.__jump = (id) => { const el = document.getElementById(id); if (!el) return false; if (mid) scrollTo({ top: el.getBoundingClientRect().top + scrollY - innerHeight * 0.5, behavior: 'instant' }); else el.scrollIntoView({ block: 'start', behavior: 'instant' }); dispatchEvent(new Event('scroll')); return true } }, MID)
    const jump = (id) => page.evaluate((id) => globalThis.__jump(id), id)
    /** Every target record pictured alone against the page with all of them: what covers it. */
    const pairs = async (tagged, targets, clip) => {
        const posOf = Object.fromEntries(tagged.recs.map(r => [r.i, r.pos]))
        await cls({ jk: true, solo: false })
        const all = PNG.sync.read(await page.screenshot({ type: 'png', clip }))
        const out = {}
        await cls({ solo: true })
        for (const T of targets) { await solo(T); out[T] = cover(all, await page.screenshot({ type: 'png', clip }), T, posOf) }
        await cls({ jk: false, solo: false }); await solo(-1)
        return out
    }
    const liftedOf = (tagged) => { const r = tagged.recs.find(r => r.vis && r.z === '30'); return r ? r.i : -1 }

    if (MODE === 'settled' || MODE === '3d') {
        for (const t of (MODE === '3d' ? ['a1', 'start', 'blend', 'playlists', 'inventory'] : STORIES)) {
            await jump(t)
            let reduceNote = ''
            if (c.reduce) {
                await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))))
                const now = await page.evaluate(tagAll)
                await page.waitForTimeout(900)
                const later = await page.evaluate(tagAll)
                const same = JSON.stringify(now.recs.map(r => r.rect)) === JSON.stringify(later.recs.map(r => r.rect))
                const delays = await page.evaluate(() => [...new Set([...document.querySelectorAll('#box .sl')].map(im => getComputedStyle(im).transitionDuration + '/' + getComputedStyle(im).transitionDelay))])
                reduceNote = ` REDUCE: transitions running two frames after the scroll=${now.anims} · every record already where it stays=${same} · computed duration/delay of the records=${JSON.stringify(delays)}`
            } else await page.waitForTimeout(c.gl ? 2600 : 1700)
            const tagged = await page.evaluate(tagAll)
            const clip = await clipOf()
            if (c.gl) { await page.screenshot({ path: path.join(OUT, `${SIDE}-${c.name}-${t}.png`), clip }); say(`${c.name} ${t}: track=${tagged.track} live3d=${tagged.live} hscroll=${tagged.scrollW > tagged.innerW}`); F[t] = { track: tagged.track, live: tagged.live }; continue }
            const vis = tagged.recs.filter(r => r.vis).map(r => r.i)
            const m = await pairs(tagged, vis, clip)
            await cls({ jk: true }); fs.writeFileSync(path.join(OUT, `${SIDE}-${c.name}-${t}-painted.png`), await page.screenshot({ type: 'png', clip })); await cls({ jk: false })
            await cls({ rk: true }); fs.writeFileSync(path.join(OUT, `${SIDE}-${c.name}-${t}-real.png`), await page.screenshot({ type: 'png', clip })); await cls({ rk: false })
            const lift = liftedOf(tagged)
            const worstBehind = Math.max(0, ...vis.map(i => m[i].behindPct))
            F[t] = { recs: tagged.recs.map(r => ({ i: r.i, vis: r.vis, z: r.z, t: r.t, rect: r.rect })), m }
            say(`${c.name} ${t} SETTLED: track=${tagged.track} shown=${vis.length} lifted=#${lift} · any record behind a record further back, worst ${worstBehind}%` + (lift >= 0 ? ` · lifted cover: front ${m[lift].frontPct}% · behind ${m[lift].behindPct}% · board ${m[lift].boardPct}% · other ${m[lift].otherPct}%` : '') + ` · hscroll=${tagged.scrollW > tagged.innerW}${reduceNote}`)
        }
    }

    if (MODE === 'held') {
        await jump('a1'); await page.waitForTimeout(1700)
        let prev = await page.evaluate(tagAll)
        for (const [from, to] of PASSES) {
            const key = `${from}>${to}`
            if (prev.track !== from) { await jump(from); await page.waitForTimeout(1700); prev = await page.evaluate(tagAll) }
            if (prev.track !== from) say(`${c.name} ${key}: the page is on «${prev.track}», not on «${from}»`)
            const wasLift = liftedOf(prev)
            const born = await page.evaluate(async (id) => {
                globalThis.__jump(id)
                const mine = () => document.getAnimations().filter(a => a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('#crate-css'))
                for (let n = 0; n < 40; n++) { await new Promise(r => requestAnimationFrame(r)); const as = mine(); if (as.length) { as.forEach(a => a.pause()); return { n: as.length, frames: n + 1 } } }
                return { n: 0 }
            }, to)
            const first = await page.evaluate(tagAll)
            const nowLift = liftedOf(first)
            const targets = [...new Set([...first.recs.filter(r => r.moving && r.vis).map(r => r.i), ...(wasLift >= 0 && first.recs[wasLift].vis ? [wasLift] : []), ...(nowLift >= 0 ? [nowLift] : [])])].sort((a, b) => a - b)
            const clip = await clipOf()
            const worst = Object.fromEntries(targets.map(i => [i, { pct: 0, at: -1, px: 0, front: 0 }]))
            const downSeries = [], upSeries = [], tops = []
            if (born.n) for (const T of GRID) {
                await page.evaluate(async (T) => { for (const a of document.getAnimations()) { if (a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('#crate-css')) { a.pause(); a.currentTime = T } } await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))) }, T)
                const tagged = await page.evaluate(tagAll)
                const m = await pairs(tagged, targets, clip)
                for (const i of targets) { if (m[i].behindPct > worst[i].pct) worst[i] = { pct: m[i].behindPct, at: T, px: m[i].behindPx, who: m[i].who, front: worst[i].front }; worst[i].front = Math.max(worst[i].front, m[i].frontPct) }
                if (wasLift >= 0 && m[wasLift]) downSeries.push(`${T}:${m[wasLift].behindPct}`)
                if (nowLift >= 0 && m[nowLift]) upSeries.push(`${T}:${m[nowLift].behindPct}`)
                tops.push(`${T}:` + targets.map(i => `#${i}=${tagged.recs[i].rect[1]}`).join(','))
                if (REAL_PASSES.has(key) && REAL_AT.has(T)) { await cls({ rk: true }); await page.screenshot({ path: path.join(OUT, `${SIDE}-${c.name}-${from}-${to}-real-${String(T).padStart(3, '0')}.png`), clip }); await cls({ rk: false }) }
            }
            await page.evaluate(async () => { for (const a of document.getAnimations()) { try { a.finish() } catch { } } await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))) })
            await page.waitForTimeout(250)
            prev = await page.evaluate(tagAll)
            const worstAll = targets.reduce((w, i) => worst[i].pct > w.pct ? { ...worst[i], i } : w, { pct: 0, at: -1, i: -1, px: 0 })
            F[key] = { born, wasLift, nowLift, targets, worst, delays: Object.fromEntries(first.recs.filter(r => r.delay).map(r => [r.i, r.delay])) }
            say(`${c.name} ${key} HELD (${born.n} transitions, ${GRID.length} instants; moving records ${targets.map(i => '#' + i).join(' ')}; came down #${wasLift}, rises #${nowLift}; waits ${JSON.stringify(F[key].delays)}): a record of the row BEHIND over a moving record, worst ${worstAll.pct}% (${worstAll.px} px) of #${worstAll.i} at ${worstAll.at} ms${worstAll.who ? ' by ' + JSON.stringify(worstAll.who) : ''} · the cover that comes down, worst ${wasLift >= 0 && worst[wasLift] ? worst[wasLift].pct + '% at ' + worst[wasLift].at + ' ms' : '-'} · the cover that rises, worst ${nowLift >= 0 && worst[nowLift] ? worst[nowLift].pct + '% at ' + worst[nowLift].at + ' ms' : '-'}`)
            say(`${c.name} ${key} EACH (record: worst % behind a record further back @ms): ${targets.map(i => `#${i}:${worst[i].pct}@${worst[i].at}`).join(' ')}`)
            if (downSeries.length) say(`${c.name} ${key} DOWN (ms:% of the cover that comes down behind a record further back): ${downSeries.join(' ')}`)
            if (upSeries.length) say(`${c.name} ${key} UP (ms:% of the cover that rises behind a record further back): ${upSeries.join(' ')}`)
            if (process.env.TOPS) say(`${c.name} ${key} TOPS (ms: top edge of each moving record, px): ${tops.join(' | ')}`)
        }
    }

    if (MODE === 'slow') {
        const RATE = +(process.env.RATE || 0.05)
        const cdp = await ctx.newCDPSession(page)
        await cdp.send('Animation.enable')
        const animTime = () => page.evaluate(() => { const as = document.getAnimations().filter(a => a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('#box') && a.transitionProperty === 'transform'); return as.length ? Math.max(...as.map(a => a.currentTime || 0)) : null })
        await jump('a1'); await page.waitForTimeout(1700)
        let prev = await page.evaluate(tagAll)
        for (const [from, to] of PASSES) {
            const key = `${from}>${to}`
            if (prev.track !== from) { await jump(from); await page.waitForTimeout(1700); prev = await page.evaluate(tagAll) }
            if (prev.track !== from) say(`${c.name} ${key}: the page is on «${prev.track}», not on «${from}»`)
            const wasLift = liftedOf(prev)
            await cdp.send('Animation.setPlaybackRate', { playbackRate: RATE })
            await jump(to)
            const t0 = Date.now(), clip = await clipOf()
            let frames = 0, worst = { pct: 0, at: -1, i: -1 }
            const series = []
            while (Date.now() - t0 < 1000 / RATE) {
                const tagged = await page.evaluate(tagAll)
                const ms = await animTime()
                if (ms == null && frames > 3) break
                const nowLift = liftedOf(tagged)
                const targets = [...new Set([...(wasLift >= 0 && tagged.recs[wasLift].vis ? [wasLift] : []), ...(nowLift >= 0 ? [nowLift] : [])])]
                if (!targets.length) { frames++; await page.waitForTimeout(100); continue }
                const m = await pairs(tagged, targets, clip)
                frames++
                series.push(`${ms == null ? '?' : Math.round(ms)}:${targets.map(i => m[i].behindPct).join('/')}`)
                for (const i of targets) if (m[i].behindPct > worst.pct) worst = { pct: m[i].behindPct, at: Math.round(ms || 0), i }
            }
            await cdp.send('Animation.setPlaybackRate', { playbackRate: 1 })
            await page.evaluate(async () => { for (const a of document.getAnimations()) { try { a.finish() } catch { } } await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))) })
            await page.waitForTimeout(300)
            prev = await page.evaluate(tagAll)
            F[key] = { worst, frames }
            say(`${c.name} ${key} SLOW (clock at ${RATE}x, ${frames} instants pictured as it runs): the cover that comes down (#${wasLift}) or rises behind a record further back, worst ${worst.pct}% of #${worst.i} at ${worst.at} ms`)
            say(`${c.name} ${key} SLOW SERIES (ms of the move:% down/up): ${series.join(' ')}`)
        }
    }

    if (MODE === 'chain') {
        // a fast scroll through several stories: the next move starts while the one before is still running
        const RATE = 0.05
        const cdp = await ctx.newCDPSession(page)
        await cdp.send('Animation.enable')
        const CHAINS = [[['a1', 'start', 'albums', 'blend', 'albums', 'start', 'a1'], 160], [['a1', 'start', 'albums', 'blend', 'albums', 'start', 'a1'], 320], [['start', 'albums', 'start', 'albums', 'blend'], 80], [['playlists', 'inventory', 'end', 'inventory', 'playlists'], 160], [['playlists', 'inventory', 'playlists', 'inventory'], 320], [['albums', 'blend', 'albums', 'blend'], 240]]
        for (const [seq, every] of CHAINS) {
            await cdp.send('Animation.setPlaybackRate', { playbackRate: 1 })
            await jump(seq[0]); await page.waitForTimeout(1700)
            await cdp.send('Animation.setPlaybackRate', { playbackRate: RATE })
            const clip = await clipOf(), t0 = Date.now()
            let step = 0, frames = 0, worst = { pct: 0, at: -1, i: -1, who: null, px: 0 }, sum = 0
            const series = []
            const end = (seq.length - 1) * every + 900
            while ((Date.now() - t0) * RATE < end) {
                const now = (Date.now() - t0) * RATE
                while (step < seq.length - 1 && now >= step * every) { step++; await jump(seq[step]) }
                const tagged = await page.evaluate(tagAll)
                const targets = tagged.recs.filter(r => r.vis).map(r => r.i)
                const m = await pairs(tagged, targets, clip)
                frames++
                let w = 0
                for (const i of targets) { if (m[i].behindPct > w) w = m[i].behindPct; if (m[i].behindPct > worst.pct) worst = { pct: m[i].behindPct, at: Math.round(now), i, who: m[i].who, px: m[i].behindPx } }
                sum += targets.reduce((n, i) => n + m[i].behindPx, 0)
                series.push(`${Math.round(now)}:${w}`)
            }
            await cdp.send('Animation.setPlaybackRate', { playbackRate: 1 })
            await page.evaluate(async () => { for (const a of document.getAnimations()) { try { a.finish() } catch { } } await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))) })
            await page.waitForTimeout(300)
            const key = `${seq.join('>')} every ${every} ms`
            F[key] = { worst, frames, sum }
            say(`${c.name} CHAIN ${key} (clock at ${RATE}x, ${frames} instants, every record shown measured): a record behind a record further back, worst ${worst.pct}% (${worst.px} px) of #${worst.i} at ${worst.at} ms${worst.who ? ' by ' + JSON.stringify(worst.who) : ''} · instants with any crossing over 1%: ${series.filter(x => +x.split(':')[1] > 1).length} of ${frames} · px behind, summed over the instants: ${sum}`)
            say(`${c.name} CHAIN ${key} SERIES (ms since the first scroll:worst %): ${series.join(' ')}`)
        }
    }
    say(`${c.name} page errors: ${errs.length ? errs.join(' | ').slice(0, 300) : 'none'}`)
    await ctx.close()
    await browser.close()
}
server.close()
say(`aborted (hosts and schemes): ${[...blocked].sort().join(', ') || 'none asked'}`)
fs.writeFileSync(path.join(OUT, `facts-${SIDE}-${MODE}${process.env.TAG || ''}.json`), JSON.stringify(facts))
fs.writeFileSync(path.join(OUT, `run-${SIDE}-${MODE}${process.env.TAG || ''}.txt`), lines.join('\n') + '\n')
