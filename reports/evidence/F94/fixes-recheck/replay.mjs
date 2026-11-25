// F94 · the judge: the fire of the menu runs a second time when a slow screen arrives (UAT-326). Álbuns → Acervo with the screen 1.2 s late:
// a picture during the wait (the fire already at Acervo, the skeleton) and one the frame the screen arrives, every travelling animation paused
// right there (the fire back at Álbuns, running again).   node reports/evidence/F94/recheck/replay.mjs <dist>
// Only http to 127.0.0.1 goes through; every other host and scheme is aborted. No account, no key.
import { chromium, webkit } from '@playwright/test'
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'

const [dist] = process.argv.slice(2)
const HERE = path.dirname(new URL(import.meta.url).pathname)
const OUT = path.join(HERE, 'frames')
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
const lines = []
for (const [name, type, width] of [['chromium', chromium, 1280], ['webkit', webkit, 390]]) {
    const browser = await type.launch()
    const phone = width === 390
    const context = await browser.newContext({ viewport: phone ? { width: 390, height: 844 } : { width: 1280, height: 800 }, ...(phone ? { hasTouch: true } : {}), locale: 'pt-BR', serviceWorkers: 'block' })
    await context.route(() => true, (route) => { const u = new URL(route.request().url()); return u.protocol === 'http:' && u.hostname === '127.0.0.1' ? route.continue() : route.abort() })
    await context.addInitScript(() => { try { localStorage.setItem('albumblender:lang', 'pt') } catch { /* none */ } })
    const page = await context.newPage()
    await page.goto(base + '/albums', { waitUntil: 'load' })
    await page.waitForFunction(() => window.router && document.querySelector('#app h1'), null, { timeout: 40000 })
    await page.waitForTimeout(2500)
    const bar = phone ? '#phone-tabbar' : '#top-menu-bar'
    await page.evaluate(() => { const r = window.router.routes.get('/inventory'); const real = r.viewFactory; r.viewFactory = async () => { await new Promise(res => setTimeout(res, 1200)); return real() } })
    const arrival = page.evaluate((bar) => new Promise((resolve) => {
        const t0 = performance.now()
        let waited = false
        const loop = () => {
            const skeleton = document.querySelector('#app .screen-skeleton')
            if (skeleton) waited = true
            if (waited && !skeleton && !window.__arrivedAt) window.__arrivedAt = performance.now()
            const fresh = window.__arrivedAt && [...document.getAnimations()].some(a => a.effect?.target?.classList?.contains('eqtravel'))
            if (window.__arrivedAt && (fresh || performance.now() - window.__arrivedAt > 300)) {
                const travel = [...document.getAnimations()].filter(a => a.effect?.target?.classList?.contains('eqtravel'))
                travel.forEach(a => a.pause())
                const row = document.querySelector(bar + ' .eqbar.eqtravel')
                resolve({ t: Math.round(window.__arrivedAt - t0), fireSeenAfterArrivalMs: Math.round(performance.now() - window.__arrivedAt), travelling: travel.length, clip: row ? getComputedStyle(row).clipPath : null })
            } else requestAnimationFrame(loop)
        }
        requestAnimationFrame(loop)
        document.querySelector(bar + ' a.stop[href="/inventory"]').click()
    }), bar)
    await page.waitForTimeout(800)
    await page.screenshot({ path: path.join(OUT, `${name}-${width}-10-slow-waiting.jpg`), type: 'jpeg', quality: 60, clip: { x: 0, y: phone ? 700 : 0, width, height: phone ? 144 : 260 } })
    const at = await arrival
    await page.screenshot({ path: path.join(OUT, `${name}-${width}-11-slow-arrived-fire-again.jpg`), type: 'jpeg', quality: 60, clip: { x: 0, y: phone ? 700 : 0, width, height: phone ? 144 : 260 } })
    lines.push(`${name}-${width}: the screen arrived at ${at.t} ms; travelling fire animations then: ${at.travelling}; the fire's clip: ${at.clip}`)
    await browser.close()
}
fs.writeFileSync(path.join(HERE, 'raw', 'replay.txt'), lines.join('\n') + '\n')
console.log(lines.join('\n'))
server.close()
