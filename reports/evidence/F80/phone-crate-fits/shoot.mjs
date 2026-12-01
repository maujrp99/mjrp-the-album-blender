// A screenshot of the entry page's scene (the crate) on the BUILT site, headless, for the side-by-side of the phone crate and the computer's 3D crate.
//
//   node shoot.mjs <dist> <out.png> [chromium|webkit] [width] [height] [mobile 1|0]
//
// SAFETY: production Firestore is never reached: the page's one database address is answered here, by a stub, with «nothing published» (the
// fixed set). Every other host but 127.0.0.1 and the static hosts the page names (Apple's image CDN, Google Fonts, the 3D library) is aborted.
import { chromium, webkit } from 'playwright'
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'

const [DIST, OUT, ENGINE = 'chromium', W = '393', H = '852', MOBILE = '1'] = process.argv.slice(2)
const ALLOWED = new Set(['127.0.0.1', 'is1-ssl.mzstatic.com', 'fonts.googleapis.com', 'fonts.gstatic.com', 'cdn.jsdelivr.net'])
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.jpg': 'image/jpeg' }
const server = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x')
    let f = path.join(DIST, decodeURIComponent(u.pathname))
    if (u.pathname === '/') f = path.join(DIST, 'index.html')
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return }
    res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' })
    fs.createReadStream(f).pipe(res)
})
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
const base = `http://127.0.0.1:${server.address().port}`
// SwiftShader gives headless Chromium the WebGL the computer's 3D crate needs
const browser = await (ENGINE === 'webkit' ? webkit : chromium).launch(ENGINE === 'webkit' ? {} : { args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] })
const mobile = MOBILE === '1'
const ctx = await browser.newContext({ viewport: { width: +W, height: +H }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 2 })
await ctx.route('**/*', async (route) => {
    const u = new URL(route.request().url())
    if (u.hostname === 'firestore.googleapis.com') {
        const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'POST' }
        if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers })
        return route.fulfill({ status: 200, headers, contentType: 'application/json', body: JSON.stringify([{ missing: 'projects/mjrp-playlist-generator/databases/(default)/documents/published/crate', readTime: 'x' }]) })
    }
    return ALLOWED.has(u.hostname) ? route.continue() : route.abort()
})
const page = await ctx.newPage()
await page.goto(`${base}/`)
await page.waitForTimeout(4500)
const info = await page.evaluate(() => ({ live3d: Boolean(document.querySelector('.stage.live')), scene: document.getElementById('scene').getBoundingClientRect().toJSON() }))
console.log(JSON.stringify(info))
const r = info.scene
await page.screenshot({ path: OUT, clip: { x: r.x, y: r.y, width: r.width, height: r.height } })
await browser.close()
server.close()
