// UAT-354 (F80, the entry page's CSS crate): while the crate moves, the record behind the cover that comes DOWN passes over it.
// The browser proof, on a BUILT site, counted on what the browser PAINTS (not a model).
//   PW=<folder with node_modules/playwright> DIST=<built site> SIDE=<before|after> OUT=<folder> [BROWSER=webkit] node proof.mjs
// Serves the built site on 127.0.0.1; aborts Apple's and Spotify's hosts, every scheme that is not http(s)/data/blob, production Firebase and
// every other host that is not the page's fonts or the cover images (is1-ssl.mzstatic.com, GET, images). Nothing is clicked or typed.
// For each move (from one story to the next, `?nogl`, motion on) the page's own transitions are held at exact instants. At each instant the
// page is pictured three times: as it is; with the watched record in magenta, the records behind it in the row in grey, the ones in front in
// green and the front board in blue; and with the watched record alone. COVERED = the share of the watched record's pixels (alone) where a
// record that stands BEHIND it in the row is painted instead. The watched record is the cover that comes down (the one the story before
// lifted) in the «down» moves, and the cover that rises (UAT-353) in the «up» moves.
import { createRequire } from 'node:module'
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'

const require = createRequire(path.join(process.env.PW, 'package.json'))
const { chromium, webkit } = require('playwright')
const { PNG } = require('pngjs')
const BROWSER = process.env.BROWSER === 'webkit' ? 'webkit' : 'chromium'
const OUT = process.env.OUT, DIST = path.resolve(process.env.DIST), SIDE = process.env.SIDE
fs.mkdirSync(OUT, { recursive: true })
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.ico': 'image/x-icon' }
const MUSIC = /(^|\.)(apple\.com|itunes\.com|spotify\.com|scdn\.co|spotifycdn\.com)$/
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
html.jk .crate-css .sl[data-jk=watched]{content:url(${flat(255, 0, 255)})}
html.jk .crate-css .sl[data-jk=front]{content:url(${flat(0, 255, 0)})}
html.jk .crate-css .sl[data-jk=behind]{content:url(${flat(128, 128, 128)})}
html.jk .crate-css .sl{box-shadow:none!important}
html.jk .crate-css .front{background:#00f!important;box-shadow:none!important}
html.jk .crate-css .front::after{display:none!important}
html.jk .glow,html.jk .embers{visibility:hidden!important}
html.jk.alone .crate-css .sl:not([data-jk=watched]),html.jk.alone .crate-css .front,html.jk.alone .credit-tag,html.jk.alone .motion-icon{visibility:hidden!important}
`
const cls = (d, i) => {
    const r = d[i], g = d[i + 1], b = d[i + 2]
    if (r > 150 && b > 150 && g < 100) return 1 // the watched record
    if (g > 110 && r < g * 0.55 && b < g * 0.55) return 2 // a record in front of it
    if (b > 150 && r < 90 && g < 90) return 3 // the front board
    if (Math.abs(r - g) < 14 && Math.abs(g - b) < 14 && r > 70 && r < 180) return 4 // a record behind it
    return 0
}
function covered(allBuf, aloneBuf) {
    const all = PNG.sync.read(allBuf), a = PNG.sync.read(aloneBuf).data, d = all.data
    let area = 0, behind = 0
    for (let p = 0; p < all.width * all.height; p++) {
        if (cls(a, p * 4) !== 1) continue
        area++
        if (cls(d, p * 4) === 4) behind++
    }
    return area ? 100 * behind / area : -1
}

const MOVES = [
    { kind: 'down', from: 'albums', to: 'start' }, { kind: 'down', from: 'albums', to: 'blend' }, { kind: 'down', from: 'inventory', to: 'playlists' },
    { kind: 'up', from: 'start', to: 'albums' }, { kind: 'up', from: 'blend', to: 'albums' }, { kind: 'up', from: 'playlists', to: 'inventory' },
    { kind: 'up', from: 'a1', to: 'start' }, { kind: 'up', from: 'albums', to: 'blend' }, { kind: 'up', from: 'inventory', to: 'playlists' }
]
const STEPS = [30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330, 360, 400, 450, 500, 560, 620, 690, 760, 840]
const SIZES = (process.env.SIZES || '1280x800,1440x900').split(',').map(s => s.split('x').map(Number))
const KEEP = new Set((process.env.KEEP || '90,150,210').split(',').map(Number))
const lines = [], blocked = new Set()
for (const [width, height] of SIZES) {
    const browser = await (BROWSER === 'webkit' ? webkit : chromium).launch()
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: 'no-preference', locale: 'pt-BR', colorScheme: 'dark' })
    await ctx.route('**/*', (route) => {
        const req = route.request()
        let u
        try { u = new URL(req.url()) } catch { return route.abort() }
        if (u.protocol === 'data:' || u.protocol === 'blob:') return route.continue()
        if (u.protocol !== 'http:' && u.protocol !== 'https:') { blocked.add(u.protocol); return route.abort() }
        if (MUSIC.test(u.hostname)) { blocked.add(u.hostname); return route.abort() }
        if (u.hostname === '127.0.0.1' || FONTS.has(u.hostname)) return route.continue()
        if (u.hostname === 'is1-ssl.mzstatic.com' && req.method() === 'GET' && req.resourceType() === 'image') return route.continue()
        blocked.add(u.hostname); return route.abort()
    })
    const page = await ctx.newPage()
    const errs = []
    page.on('pageerror', e => errs.push(String(e)))
    await page.goto(base + '/?nogl', { waitUntil: 'load' })
    await page.waitForTimeout(4500) // the read of the published crate gives up (its host is aborted) and the fixed set stays
    await page.addStyleTag({ content: PAINT })
    const go = (id) => page.evaluate((id) => { document.getElementById(id).scrollIntoView({ block: 'start' }); dispatchEvent(new Event('scroll')) }, id)
    const paint = (on, alone) => page.evaluate(([on, alone]) => { document.documentElement.classList.toggle('jk', on); document.documentElement.classList.toggle('alone', !!alone) }, [on, alone])
    const lifted = () => page.evaluate(() => [...document.querySelectorAll('#box .sl')].findIndex(im => im.classList.contains('vis') && im.style.zIndex === '30'))
    const hold = (T) => page.evaluate((T) => { for (const a of document.getAnimations()) { if (a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('#crate-css')) { a.pause(); a.currentTime = T } } return new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))) }, T)
    for (const m of MOVES) {
        await go(m.from)
        await page.waitForTimeout(1500)
        const was = await lifted()
        await go(m.to)
        await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))))
        const watched = m.kind === 'down' ? was : await lifted()
        // who is behind the watched record in the row: on side A the records after it, on side B the ones before it
        await page.evaluate(([watched, to]) => {
            const sideB = window.__splash.TRACKS[to].side === 'B'
            document.querySelectorAll('#box .sl').forEach((im, i) => { im.dataset.jk = i === watched ? 'watched' : (sideB ? i < watched : i > watched) ? 'behind' : 'front' })
        }, [watched, m.to])
        const series = []
        let worst = 0, waits = ''
        for (const T of STEPS) {
            await hold(T)
            if (T === STEPS[0]) waits = await page.evaluate(() => [...document.querySelectorAll('#box .sl.vis')].map(im => im.style.transitionDelay.split(',')[0] || '0').join(' '))
            if (KEEP.has(T)) await page.screenshot({ path: path.join(OUT, `${SIDE}-${BROWSER}-${width}-${m.from}-to-${m.to}-${String(T).padStart(3, '0')}ms.png`), clip: await page.evaluate(() => { const r = document.getElementById('scene').getBoundingClientRect(); return { x: Math.max(0, r.left), y: Math.max(0, r.top), width: Math.min(r.width, innerWidth - Math.max(0, r.left)), height: Math.min(r.height, innerHeight - Math.max(0, r.top)) } }) })
            await paint(true, false); const all = await page.screenshot({ type: 'png' })
            await paint(true, true); const alone = await page.screenshot({ type: 'png' })
            await paint(false, false)
            const pct = covered(all, alone)
            worst = Math.max(worst, pct)
            series.push(`${T}:${pct.toFixed(1)}`)
        }
        await page.evaluate(() => { for (const a of document.getAnimations()) { if (a.playState === 'paused') a.finish() } })
        await page.waitForTimeout(300)
        lines.push(`${BROWSER} ${width}x${height} ${m.kind.toUpperCase()} ${m.from} -> ${m.to}: record ${watched}, worst ${worst.toFixed(1)}% of it behind a record of the row behind it | waits of the shown records (ms): ${waits} | ms:% ${series.join(' ')}`)
    }
    lines.push(`${BROWSER} ${width}x${height} page errors: ${errs.length ? errs.join(' | ').slice(0, 300) : 'none'}`)
    await ctx.close()
    await browser.close()
}
server.close()
lines.push(`aborted (hosts and schemes): ${[...blocked].sort().join(', ') || 'none asked'}`)
fs.writeFileSync(path.join(OUT, `held-instants-${SIDE}-${BROWSER}.txt`), lines.join('\n') + '\n')
console.log(lines.join('\n'))
