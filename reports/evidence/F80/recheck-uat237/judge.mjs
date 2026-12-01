// The independent judge's own captures for UAT-237 / UAT-351 (F80, the entry page's CSS crate).
//   PW=<folder with node_modules/playwright> DIST=<built site> SIDE=<main|branch> OUT=<folder> node judge.mjs
// Serves the built site on 127.0.0.1; aborts Apple's and Spotify's hosts, every non-http(s) scheme, production Firebase and everything else that
// is not the page's fonts, the cover images (is1-ssl.mzstatic.com, GET, images) and, for the 3D case only, cdn.jsdelivr.net. Nothing is clicked or typed.
// The measures are NOT the fixer's: the screen boxes come from getBoundingClientRect and what is drawn on top from elementFromPoint.
import { createRequire } from 'node:module'
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'

const require = createRequire(path.join(process.env.PW, 'package.json'))
const { chromium } = require('playwright')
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

/** In the page: the screen boxes of the front board and each shown record, and what is drawn on top over the lifted record's box. */
const read = () => {
    const crate = document.getElementById('crate-css'), box = document.getElementById('box')
    const stage = document.getElementById('stage')
    const live = !!(stage && stage.classList.contains('live'))
    if (!crate || !box) return { live, none: true }
    const front = crate.querySelector('.front')
    const R = (el) => { const r = el.getBoundingClientRect(); return { l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom) } }
    const F = R(front)
    const all = [...box.querySelectorAll('.sl')]
    const shown = all.map((im, i) => ({ im, i })).filter(({ im }) => im.classList.contains('vis'))
    const sleeves = shown.map(({ im, i }) => ({ i, z: im.style.zIndex, transform: im.style.transform, box: R(im), lifted: im.style.zIndex === '30', standing: im.style.transform.includes('rotateX(-6deg)') }))
    const lifted = shown.find(({ im }) => im.style.zIndex === '30')
    let top = null
    if (lifted) {
        const r = lifted.im.getBoundingClientRect()
        const N = 40, hits = {}
        const rows = []
        for (let a = 0; a < N; a++) {
            let row = ''
            for (let b = 0; b < N; b++) {
                const x = r.left + (r.width * (b + 0.5)) / N, y = r.top + (r.height * (a + 0.5)) / N
                const el = document.elementFromPoint(x, y)
                let k = 'other'
                if (el === lifted.im) k = 'L'
                else if (el && el.classList && el.classList.contains('sl')) k = 's' + all.indexOf(el)
                else if (el && (el === front || front.contains(el))) k = 'front'
                else if (el && crate.contains(el)) k = 'crate'
                hits[k] = (hits[k] || 0) + 1
                row += k === 'L' ? '#' : k === 'front' ? 'F' : k.startsWith('s') ? String.fromCharCode(97 + Number(k.slice(1))) : k === 'crate' ? 'c' : '.'
            }
            rows.push(row)
        }
        top = { index: lifted.i, hits, rows }
    }
    const s = globalThis.__splash && globalThis.__splash.state
    return { live, track: s && s.track, yaw: getComputedStyle(crate).getPropertyValue('--yaw').trim(), front: F, sleeves, top, scrollW: document.documentElement.scrollWidth, innerW: innerWidth }
}

const CASES = [
    { name: 'nogl-1280', width: 1280, height: 800, query: '?nogl', reduce: false },
    { name: 'reduce-1280', width: 1280, height: 800, query: '', reduce: true },
    { name: 'nogl-390', width: 390, height: 844, query: '?nogl', reduce: false, phone: true },
    { name: 'reduce-390', width: 390, height: 844, query: '', reduce: true, phone: true },
    { name: 'plain-390', width: 390, height: 844, query: '', reduce: false, phone: true },
    { name: '3d-1280', width: 1280, height: 800, query: '', reduce: false, gl: true }
].filter(c => !process.env.ONLY || process.env.ONLY.split(',').includes(c.name))
const TRACKS = (process.env.TRACKS || 'a1,start,albums,blend,flip,playlists,inventory,end').split(',')
const facts = {}, blocked = new Set(), lines = []
const browser = await chromium.launch(process.env.PLAIN ? {} : { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
for (const c of CASES) {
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
    facts[c.name] = {}
    const go = (id) => page.evaluate(([id, process_block]) => { const el = document.getElementById(id); if (!el) return false; el.scrollIntoView({ block: process_block }); dispatchEvent(new Event('scroll')); return true }, [id, process.env.BLOCK || 'start'])
    for (const t of TRACKS) {
        if (!(await go(t))) { lines.push(`MISSING ${c.name} ${t}`); continue }
        // the transition, with motion on: frames while the crate moves from the story before to this one
        if (c.name === 'nogl-1280' && ['start', 'albums', 'blend', 'playlists', 'inventory'].includes(t)) {
            for (const ms of [120, 300, 520]) {
                await page.waitForTimeout(ms === 120 ? 120 : ms === 300 ? 180 : 220)
                await page.screenshot({ path: path.join(OUT, `${SIDE}-${c.name}-${t}-moving-${ms}.jpg`), type: 'jpeg', quality: 80 })
                if (ms === 300) facts[c.name][t + '@300ms'] = await page.evaluate(read)
            }
        }
        await page.waitForTimeout(c.gl ? 2600 : 1700)
        const f = await page.evaluate(read)
        facts[c.name][t] = f
        await page.screenshot({ path: path.join(OUT, `${SIDE}-${c.name}-${t}.png`) })
        lines.push(`${c.name} ${t}: live3d=${f.live} track=${f.track} yaw=${f.yaw || '-'} shown=${f.sleeves ? f.sleeves.length : '-'} lifted=${f.top ? f.top.index : '-'} top-over-lifted=${f.top ? JSON.stringify(f.top.hits) : '-'} hscroll=${f.scrollW > f.innerW}`)
    }
    lines.push(`${c.name} page errors: ${errs.length ? errs.join(' | ').slice(0, 300) : 'none'}`)
    await ctx.close()
}
await browser.close()
server.close()
lines.push(`aborted (hosts and schemes): ${[...blocked].sort().join(', ') || 'none asked'}`)
fs.writeFileSync(path.join(OUT, `facts-${SIDE}.json`), JSON.stringify(facts, null, 1))
fs.writeFileSync(path.join(OUT, `run-${SIDE}.txt`), lines.join('\n') + '\n')
console.log(lines.join('\n'))
