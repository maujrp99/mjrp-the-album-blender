// F94 · the judge: the approved prototype's frames at the same fixed ms as the product's (judge.mjs), and the side-by-side pairs.
//   ENGINE=chromium|webkit node reports/evidence/F94/fixes-recheck/proto-frames.mjs
// The prototype (design/proposals/f94-transitions/prototype-v1.html, #way=c&bare=1) plays its scenario by itself 700 ms after it loads; every
// animation it starts is paused at t ms of its own clock (the same method as the product's), then a picture. Then, for each frame the product
// has (frames/<engine>-<width>-full-<name>.jpg), a pair: prototype left, product right (pairs/). Only 127.0.0.1 is reached.
import { chromium, webkit } from '@playwright/test'
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'

const HERE = path.dirname(new URL(import.meta.url).pathname)
const ROOT = path.resolve(HERE, '../../../..')
const ENGINE_NAME = process.env.ENGINE === 'webkit' ? 'webkit' : 'chromium'
const PROTO = path.join(HERE, 'proto-frames')
const PAIRS = path.join(HERE, 'pairs')
fs.mkdirSync(PROTO, { recursive: true })
fs.mkdirSync(PAIRS, { recursive: true })

const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://x')
    const file = url.pathname.startsWith('/frames/') || url.pathname.startsWith('/proto-frames/') ? path.join(HERE, decodeURIComponent(url.pathname)) : path.join(ROOT, 'design/proposals', decodeURIComponent(url.pathname))
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return }
    res.writeHead(200, { 'content-type': file.endsWith('.html') ? 'text/html' : file.endsWith('.jpg') ? 'image/jpeg' : 'application/octet-stream' })
    res.end(fs.readFileSync(file))
})
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
const base = `http://127.0.0.1:${server.address().port}`

const browser = await (ENGINE_NAME === 'webkit' ? webkit : chromium).launch()
const FREEZE = (at) => `new Promise((resolve) => {
  const done = new WeakSet(); const t0 = performance.now(); let paused = 0
  const loop = () => { for (const a of document.getAnimations()) if (!done.has(a)) { a.pause(); a.currentTime = ${at}; done.add(a); paused += 1 }
    if (performance.now() - t0 < 650) requestAnimationFrame(loop); else resolve(paused) }
  requestAnimationFrame(loop) })`
// the scenario's own start: what it does at 700 ms (nav, window, sheet) — the freeze begins a little before it
const CASES = [
    { s: 'nav', name: '02-change-at', times: [0, 45, 90, 150, 200, 300] },
    { s: 'window', name: '07-window-at', times: [0, 90, 180, 280] },
    { s: 'sheet', name: '09-sheet-at', times: [0, 140, 280], phoneOnly: true }
]
const made = []
for (const width of [1280, 390]) {
    for (const c of CASES) {
        if (c.phoneOnly && width !== 390) continue
        for (const at of c.times) {
            const context = await browser.newContext({ viewport: width === 390 ? { width: 390, height: 844 } : { width: 1280, height: 800 }, reducedMotion: 'no-preference' })
            await context.route(() => true, (route) => (new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort()))
            const page = await context.newPage()
            await page.goto(`${base}/f94-transitions/prototype-v1.html#way=c&s=${c.s}&w=${width}&bare=1`)
            await page.waitForTimeout(640)
            // wait for the touch of the scenario: the first animation it starts
            await page.waitForFunction(() => document.getAnimations().length > 0, null, { timeout: 4000, polling: 'raf' }).catch(() => null)
            await page.evaluate(FREEZE(at))
            const file = `${ENGINE_NAME}-${width}-${c.name}-${String(at).padStart(3, '0')}ms.jpg`
            await page.screenshot({ path: path.join(PROTO, file), type: 'jpeg', quality: 55 })
            made.push({ width, file })
            await context.close()
        }
    }
}
// the pairs: prototype left, product right, drawn by the browser
const context = await browser.newContext({ viewport: { width: 1600, height: 900 } })
await context.route(() => true, (route) => (new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort()))
const page = await context.newPage()
for (const { width, file } of made) {
    const product = file.replace(`${ENGINE_NAME}-${width}-`, `${ENGINE_NAME}-${width}-full-`)
    if (!fs.existsSync(path.join(HERE, 'frames', product))) continue
    const w = width === 390 ? 360 : 780
    await page.setContent(`<body style="margin:0;background:#888;font:600 14px system-ui;color:#111;display:flex;gap:16px;padding:12px">
      <div><div>PROTÓTIPO (C) · ${file}</div><img src="${base}/proto-frames/${file}" style="width:${w}px"></div>
      <div><div>PRODUTO · ${product}</div><img src="${base}/frames/${product}" style="width:${w}px"></div></body>`)
    await page.waitForLoadState('load')
    await page.waitForTimeout(150)
    await page.screenshot({ path: path.join(PAIRS, file.replace('.jpg', '.pair.jpg')), type: 'jpeg', quality: 60, fullPage: true })
}
console.log(`proto frames: ${made.length}; pairs in ${PAIRS}`)
await browser.close()
server.close()
