// F110 · «Montar série» on the inventory, in a real browser, on the BUILT site of the branch: picking turns on, a tap picks an album (its place
// shows, no window opens), the bar counts, «Montar série» takes the albums to /start in the order they were picked, the dock holds them with the
// suggested name, and «Criar série» writes ONE series with those queries. On the computer (1280) and on the phone (390, from the «⋯» sheet).
// The inventory is three documents of the in-memory stand-in of Firestore, read by the app itself.
//   DIST=<built site> OUT=<folder for the captures> [ENGINES=chromium,webkit] node reports/evidence/F110/build-series-proof.mjs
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


const INV = 'artifacts/mjrp-albums/users/guest-uid/inventory'
const ITEM = (id, title, appleMusicId) => ({ title, artist: 'Pearl Jam', format: 'cd', owned: true, albumId: `pearl-jam_${id}`, albumData: { id: `pearl-jam_${id}`, title, artist: 'Pearl Jam', appleMusicId, coverUrl: '' }, addedAt: new Date(2026, 0, 1).toISOString() })
const SEED = { [`${INV}/ten`]: ITEM('ten', 'Ten', '1053135953'), [`${INV}/vs`]: ITEM('vs', 'Vs.', '1053136000'), [`${INV}/vitalogy`]: ITEM('vitalogy', 'Vitalogy', null) }

const read = () => {
  const bar = document.getElementById('inventoryPickBar')
  const marks = [...document.querySelectorAll('[data-role="pick-place"]')].map((m) => `${m.closest('[data-album-id]').dataset.albumId}:${m.textContent}`).sort()
  return { path: location.pathname, bar: bar ? bar.textContent.replace(/\s+/g, ' ').trim() : null, build: bar?.querySelector('[data-pick-action="build"]')?.disabled ?? null, marks, windowOpen: Boolean(document.querySelector('.modal-overlay')), sideways: document.documentElement.scrollWidth - window.innerWidth }
}
const readDock = () => ({ path: location.pathname, name: window.controller?.state?.name ?? null, open: window.controller?.state?.open ?? null, field: document.getElementById('seriesNameInput')?.value ?? null, titles: (window.controller?.albums?.() ?? []).map((a) => a.title) })

async function run(engine, width, height) {
  const tag = `${engine}-${width}`
  const phone = width < 600
  const browser = await ENGINES[engine].launch()
  const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', deviceScaleFactor: 1, locale: 'pt-BR', colorScheme: 'dark', serviceWorkers: 'block', ...(phone ? { hasTouch: true } : {}) })
  const stub = firestoreStub(SEED)
  const aborted = []
  const errors = []
  await ctx.addInitScript(() => { try { localStorage.setItem('albumblender:lang', 'pt'); localStorage.setItem('mjrp_inventory_view_mode', 'grid') } catch {} })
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
  const press = (selector) => (phone ? page.tap(selector) : page.click(selector))
  const shot = (state) => page.screenshot({ path: path.join(OUT, `build-series-${tag}-${state}.jpg`), type: 'jpeg', quality: 80 }).catch((e) => console.log('shot failed', String(e).slice(0, 120)))
  const tap = (id) => press(phone ? `li[data-album-id="${id}"] > button[data-action="view-modal"]` : `[data-pick-toggle="${id}"]`)
  try {
    await page.goto(SITE + '/inventory', { waitUntil: 'load' })
    await page.waitForSelector('[data-album-id="vitalogy"]', { timeout: 40000 })
    await page.waitForTimeout(1200)
    await page.evaluate(() => document.fonts.ready)
    await shot('opened')

    if (phone) { await page.tap('[data-phone-action="actions"]'); await page.waitForTimeout(600); await shot('sheet') }
    await press('#buildSeriesBtn')
    await page.waitForTimeout(800)
    await page.waitForSelector('#inventoryPickBar', { timeout: 5000 })
    let f = await page.evaluate(read)
    say(`${tag} · «Montar série» turns picking on: the bar asks for albums and «Montar série» waits`, f.bar?.startsWith('Toque nos álbuns da série') && f.build === true, f.bar)

    await tap('vitalogy'); await tap('ten'); await page.waitForTimeout(300)
    f = await page.evaluate(read)
    await shot('picked')
    say(`${tag} · a tap picks an album and shows its place; no window opens`, JSON.stringify(f.marks) === JSON.stringify(['ten:2', 'vitalogy:1']) && !f.windowOpen, f.marks.join(' '))
    say(`${tag} · the bar counts the albums`, f.bar?.startsWith('2 álbuns escolhidos') && f.build === false, f.bar)
    say(`${tag} · nothing spills sideways`, f.sideways <= 0, String(f.sideways))
    if (phone) {
      const box = await page.locator('#inventoryPickBar').boundingBox()
      const tab = await page.locator('#phone-tabbar').boundingBox().catch(() => null)
      say(`${tag} · the bar sits above the bottom menu, its buttons at least 44 px high`, box && (!tab || box.y + box.height <= tab.y + 1) && (await page.locator('#inventoryPickBar button').evaluateAll((bs) => bs.every((b) => b.getBoundingClientRect().height >= 44))), JSON.stringify({ box, tab }))
    }
    await tap('ten'); await page.waitForTimeout(200)
    f = await page.evaluate(read)
    say(`${tag} · a second tap lets the album go`, JSON.stringify(f.marks) === JSON.stringify(['vitalogy:1']) && f.bar?.startsWith('1 álbum escolhido'), `${f.marks.join(' ')} · ${f.bar}`)
    await tap('ten'); await page.waitForTimeout(200)

    await press('#inventoryPickBar [data-pick-action="build"]')
    await page.waitForFunction(() => location.pathname === '/start' && window.controller?.albums?.().length, null, { timeout: 15000 })
    await page.waitForTimeout(1500)
    const dock = await page.evaluate(readDock)
    await shot('start')
    say(`${tag} · «Montar série» takes the albums to Criar, in the order they were picked, with the suggested name`, JSON.stringify(dock.titles) === JSON.stringify(['Vitalogy', 'Ten']) && dock.name === 'Seleção de Pearl Jam' && (!phone || dock.open), JSON.stringify(dock))

    const before = stub.log.length
    await page.evaluate(() => window.controller.createSeries())
    await page.waitForTimeout(1500)
    const writes = stub.log.slice(before).filter((e) => e.write && /\/series\//.test(e.write) && e.data?.albumQueries)
    const queries = writes[0]?.data.albumQueries ?? []
    await shot('created')
    say(`${tag} · «Criar série» writes ONE series with the two queries, in order (Vitalogy by name, Ten with its Apple Music id)`, writes.length === 1 && JSON.stringify(queries.map((q) => [q.title, q.appleMusicId ?? null])) === JSON.stringify([['Vitalogy', null], ['Ten', '1053135953']]), JSON.stringify(queries))
    say(`${tag} · no error of the page; Apple and Spotify never reached`, errors.length === 0 && !aborted.some((host) => /apple|spotify/.test(host)), `${errors.join(' | ')} aborted: ${[...new Set(aborted)].join(',')}`)
  } catch (error) {
    say(`${tag} · the run`, false, String(error).slice(0, 400))
    await shot('failed')
  } finally { await browser.close() }
}

for (const engine of WANTED) { await run(engine, 1280, 900); await run(engine, 390, 844) }
server.close()
const failed = results.filter((r) => !r.ok)
fs.writeFileSync(path.join(OUT, 'build-series-run.txt'), results.map((r) => `${r.ok ? 'PASS' : 'FAIL'} ${r.name}${r.detail ? ' — ' + r.detail : ''}`).join('\n') + `\n\n${results.length - failed.length} of ${results.length} passed\n`)
console.log(`${results.length - failed.length} of ${results.length} passed`)
process.exit(failed.length ? 1 : 0)
