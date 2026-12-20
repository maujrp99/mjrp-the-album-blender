// F121 · the panel «Sua série» of the Create screen (computer): each row has a grip and is dragged to another place, the arrows stay, in a real
// browser on the BUILT site of the branch. Four albums are put in the dock through the screen's own controller (no catalog is asked); the panel
// opens with «Editar ordem»; a drag by the grip moves a row, and the arrows still move one place. At 390 the sheet of the phone keeps its arrows
// and has no grip. Nothing is written.
//   DIST=<built site> OUT=<folder for the captures> [ENGINES=chromium,webkit] node reports/evidence/F121/drag-series-proof.mjs
// SAFETY (the network layer of reports/evidence/F109/reorder-albums-proof.mjs, unchanged): Apple and Spotify hosts and every non-http scheme are
// ABORTED; production Firebase is never reached (in-memory stand-ins, a stand-in guest); headless browsers only; the server closes at the end.
import { chromium, webkit } from '@playwright/test'
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { firestoreStub } from '../F109/firestoreStub.mjs'

const { DIST, OUT } = process.env
if (!DIST || !fs.existsSync(path.join(DIST, 'app.html'))) throw new Error('DIST: the folder of the built site')
fs.mkdirSync(OUT, { recursive: true })
const ENGINES = { chromium, webkit }
const WANTED = (process.env.ENGINES ?? 'chromium').split(',')
const STATIC = new Set(['is1-ssl.mzstatic.com', 'fonts.googleapis.com', 'fonts.gstatic.com'])
const OK_SCHEMES = new Set(['http:', 'https:', 'data:', 'blob:', 'about:'])

const results = []
const say = (name, ok, detail = '') => { results.push({ name, ok: Boolean(ok), detail: String(detail) }); console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' — ' + String(detail).slice(0, 700) : ''}`) }

const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.jpg': 'image/jpeg' }
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x')
  if (url.pathname.startsWith('/api/')) { res.writeHead(404, { 'content-type': 'application/json' }); res.end('{}'); return }
  let file = path.join(DIST, decodeURIComponent(url.pathname))
  if (!fs.existsSync(file) && url.pathname.startsWith('/assets/data/')) file = path.join(process.cwd(), 'public', decodeURIComponent(url.pathname))
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(DIST, url.pathname.startsWith('/assets') ? 'missing' : 'app.html')
  if (!fs.existsSync(file)) { res.writeHead(404); res.end(); return }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' })
  res.end(fs.readFileSync(file))
})
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const SITE = `http://127.0.0.1:${server.address().port}`
const site = new URL(SITE)

const b64url = (o) => Buffer.from(JSON.stringify(o)).toString('base64url')
const now = Math.floor(Date.now() / 1000)
const ANON_TOKEN = `${b64url({ alg: 'RS256', typ: 'JWT' })}.${b64url({ iss: 'https://securetoken.google.com/x', aud: 'x', auth_time: now, user_id: 'guest-uid', sub: 'guest-uid', iat: now, exp: now + 86400, firebase: { sign_in_provider: 'anonymous' } })}.sig`



const TITLES = ['Jailbreak', 'Black Rose', 'Nightlife', 'Fighting']
const ALBUMS = TITLES.map((title, i) => ({ id: `t${i}`, title, artist: 'Thin Lizzy', year: String(1976 + i), coverUrl: '' }))
const order = () => (window.controller?.albums?.() ?? []).map((a) => a.title)
const panel = () => {
  const rows = [...document.querySelectorAll('#homeSeriesPanel .home-rows li')]
  return { rows: rows.length, grips: rows.filter((r) => r.querySelector('.home-grip')).length, draggable: rows.filter((r) => r.getAttribute('draggable') === 'true').length, arrows: rows.filter((r) => r.querySelectorAll('.home-rbtn button').length === 3).length, sentence: document.querySelector('#homeSeriesPanel .home-order')?.textContent ?? null, sideways: document.documentElement.scrollWidth - window.innerWidth }
}

async function run(engine, width, height) {
  const tag = `${engine}-${width}`
  const phone = width < 600
  const browser = await ENGINES[engine].launch()
  const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', deviceScaleFactor: 1, locale: 'pt-BR', colorScheme: 'dark', serviceWorkers: 'block', ...(phone ? { hasTouch: true } : {}) })
  const stub = firestoreStub({})
  const aborted = []
  const errors = []
  await ctx.addInitScript(() => { try { localStorage.setItem('albumblender:lang', 'pt') } catch {} })
  await ctx.addInitScript(() => { window.MusicKit = { configure: async () => {}, getInstance: () => ({ isAuthorized: false, api: { music: async () => ({ data: { data: [] } }) } }) } })
  await ctx.route('**/*', async (route) => {
    const url = route.request().url()
    const u = new URL(url)
    if (!OK_SCHEMES.has(u.protocol) || /(^|\.)apple\.com$|(^|\.)spotify\.com$/.test(u.hostname)) { aborted.push(u.hostname || u.protocol); return route.abort('blockedbyclient') }
    if (u.origin === site.origin) return route.continue()
    if (u.hostname === 'firestore.googleapis.com') return stub.handle(route).catch(() => {})
    if (u.hostname === 'identitytoolkit.googleapis.com' && url.includes('accounts:signUp')) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ idToken: ANON_TOKEN, refreshToken: 'fixture', expiresIn: '3600', localId: 'guest-uid' }) })
    if (u.hostname === 'identitytoolkit.googleapis.com' && url.includes('accounts:lookup')) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ users: [{ localId: 'guest-uid', lastLoginAt: String(Date.now()), createdAt: String(Date.now()) }] }) })
    if (u.hostname === 'securetoken.googleapis.com') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: ANON_TOKEN, id_token: ANON_TOKEN, expires_in: '3600', token_type: 'Bearer', refresh_token: 'fixture', user_id: 'guest-uid', project_id: 'x' }) })
    if (STATIC.has(u.hostname)) return route.continue()
    aborted.push(u.hostname)
    return route.abort('blockedbyclient')
  })
  const page = await ctx.newPage()
  page.on('pageerror', (error) => errors.push('pageerror: ' + error.message))
  const shot = (state) => page.screenshot({ path: path.join(OUT, `drag-series-${tag}-${state}.jpg`), type: 'jpeg', quality: 80 }).catch((e) => console.log('shot failed', String(e).slice(0, 120)))
  const ROW = (n) => `#homeSeriesPanel .home-rows li >> nth=${n}`
  try {
    await page.goto(SITE + '/start', { waitUntil: 'load' })
    await page.waitForFunction(() => window.controller?.stagingController, null, { timeout: 40000 })
    await page.waitForTimeout(1000)
    await page.evaluate((albums) => window.controller.stagingController.addMany(albums), ALBUMS)
    await page.waitForTimeout(500)
    if (phone) {
      await page.tap('.home-dock__open')
      await page.waitForTimeout(800)
      await shot('sheet')
      const sheet = await page.evaluate(() => { const rows = [...document.querySelectorAll('.home-sheet__rows .home-rows li')]; return { rows: rows.length, grips: rows.filter((r) => r.querySelector('.home-grip')).length, draggable: rows.filter((r) => r.hasAttribute('draggable')).length, arrows: rows.filter((r) => r.querySelectorAll('.home-rbtn button').length === 3).length } })
      say(`${tag} · the phone's sheet keeps the arrows and has no grip and no drag`, sheet.rows === 4 && sheet.grips === 0 && sheet.draggable === 0 && sheet.arrows === 4, JSON.stringify(sheet))
    } else {
      await page.click('#btnEditOrder')
      await page.waitForSelector('#homeSeriesPanel .home-rows li', { timeout: 5000 })
      await page.waitForTimeout(400)
      const opened = await page.evaluate(panel)
      await shot('opened')
      say(`${tag} · every row has a grip, can be dragged and keeps ↑ ↓ ✕; the sentence names the drag`, opened.rows === 4 && opened.grips === 4 && opened.draggable === 4 && opened.arrows === 4 && opened.sentence?.includes('Arraste pela alça ou use ↑ ↓'), JSON.stringify(opened))
      await page.locator(ROW(0)).locator('.home-grip').dragTo(page.locator(ROW(2)).locator('.home-grip'))
      await page.waitForTimeout(400)
      const down = await page.evaluate(order)
      await shot('dragged-down')
      say(`${tag} · a drag by the grip takes the first album to the third place, the others keep their order`, JSON.stringify(down) === JSON.stringify(['Black Rose', 'Nightlife', 'Jailbreak', 'Fighting']), down.join(' | '))
      await page.locator(ROW(3)).locator('.home-grip').dragTo(page.locator(ROW(0)).locator('.home-grip'))
      await page.waitForTimeout(400)
      const up = await page.evaluate(order)
      await shot('dragged-up')
      say(`${tag} · a drag up puts the last album at the top`, JSON.stringify(up) === JSON.stringify(['Fighting', 'Black Rose', 'Nightlife', 'Jailbreak']), up.join(' | '))
      await page.click(`${ROW(0)} >> [data-dock="down"]`)
      await page.waitForTimeout(300)
      const arrow = await page.evaluate(order)
      say(`${tag} · the arrows still move one place`, JSON.stringify(arrow) === JSON.stringify(['Black Rose', 'Fighting', 'Nightlife', 'Jailbreak']), arrow.join(' | '))
      say(`${tag} · nothing spills sideways`, opened.sideways <= 0, String(opened.sideways))
    }
    const writes = stub.log.filter((e) => e.write && /\/series\//.test(e.write))
    say(`${tag} · nothing was written; no error of the page; Apple and Spotify never reached`, writes.length === 0 && errors.length === 0 && !aborted.some((host) => /apple|spotify/.test(host)), `${writes.length} writes ${errors.join(' | ')} aborted: ${[...new Set(aborted)].join(',')}`)
  } catch (error) {
    say(`${tag} · the run`, false, String(error).slice(0, 400))
    await shot('failed')
  } finally { await browser.close() }
}

for (const engine of WANTED) { await run(engine, 1280, 900); await run(engine, 390, 844) }
server.close()
const failed = results.filter((r) => !r.ok)
fs.writeFileSync(path.join(OUT, 'drag-series-run.txt'), results.map((r) => `${r.ok ? 'PASS' : 'FAIL'} ${r.name}${r.detail ? ' — ' + r.detail : ''}`).join('\n') + `\n\n${results.length - failed.length} of ${results.length} passed\n`)
console.log(`${results.length - failed.length} of ${results.length} passed`)
process.exit(failed.length ? 1 : 0)
