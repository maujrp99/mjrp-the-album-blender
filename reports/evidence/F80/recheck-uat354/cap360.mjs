// The crate's caption on a narrow phone: is the album's name whole?  PW=<…> DIST=<built site> SIDE=<main|branch> OUT=<folder> node cap360.mjs
import { createRequire } from 'node:module'
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
const require = createRequire(path.join(process.env.PW, 'package.json'))
const { chromium } = require('playwright')
const OUT = process.env.OUT, DIST = path.resolve(process.env.DIST), SIDE = process.env.SIDE
fs.mkdirSync(OUT, { recursive: true })
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.jpg': 'image/jpeg' }
const server = http.createServer((req, res) => { const u = new URL(req.url, 'http://x'); let f = path.join(DIST, decodeURIComponent(u.pathname)); if (u.pathname === '/') f = path.join(DIST, 'index.html'); if (!f.startsWith(DIST) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return } res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res) })
await new Promise(r => server.listen(0, '127.0.0.1', r))
const browser = await chromium.launch()
for (const w of [320, 344, 360, 366, 367, 375, 390]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'pt-BR', colorScheme: 'dark' })
    await ctx.route('**/*', (route) => { const q = route.request(); let u; try { u = new URL(q.url()) } catch { return route.abort() } if (u.protocol === 'data:' || u.hostname === '127.0.0.1' || /^fonts\.g/.test(u.hostname) || (u.hostname === 'is1-ssl.mzstatic.com' && q.method() === 'GET' && q.resourceType() === 'image')) return route.continue(); return route.abort() })
    const page = await ctx.newPage()
    await page.goto(`http://127.0.0.1:${server.address().port}/`, { waitUntil: 'load' }); await page.waitForTimeout(2500)
    const f = await page.evaluate(() => { const c = document.getElementById('caption'); c.scrollIntoView({ block: 'center', behavior: 'instant' }); const b = c.querySelector('.who b'); const s = getComputedStyle(b); return { name: b.textContent, w: b.clientWidth, sw: b.scrollWidth, h: b.clientHeight, sh: b.scrollHeight, ws: s.whiteSpace, to: s.textOverflow, clamp: s.webkitLineClamp, pageW: document.documentElement.scrollWidth } })
    await page.waitForTimeout(400)
    console.log(`${SIDE} ${w} px: caption name «${f.name}» needs ${f.sw} px, has ${f.w} px (${f.sw > f.w + 1 ? 'CUT with «…»' : 'whole'}); height ${f.sh} in ${f.h}; page ${f.pageW} px wide`)
    if ([360, 375].includes(w)) await page.locator('#caption').screenshot({ path: path.join(OUT, `${SIDE}-caption-${w}.png`) })
    await ctx.close()
}
await browser.close(); server.close()
