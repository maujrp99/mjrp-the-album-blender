// F122 follow-up · «Dividir por CD» offered in Criar, BEFORE the series exists, in a real browser on the BUILT site of the branch.
// The box set (Apple Music id 1497229980) is picked; MusicKit is a stand-in that answers it with 4 discs. The dock shows the strip
// «"The Misfits Box Set" tem 4 CDs.» with one button «Dividir por CD»; one tap puts Disc 1 … Disc 4 in the box set's place, the strip
// goes away, and «Criar série» writes one query per disc (disc 1..4). A one-disc album gets no strip. 1280 and 390.
//   DIST=<built site> OUT=<folder> [ENGINES=chromium,webkit] node reports/evidence/F122/start-split-proof.mjs
// SAFETY: the network layer of split-by-disc-proof.mjs, unchanged; MusicKit never loads (a stand-in); headless; the server closes.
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
  if (url.pathname === '/api/musickit-token') { res.writeHead(200, { 'content-type': 'application/json' }); res.end('{"token":"proof"}'); return }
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




const BOX = '1497229980'
/** The stand-in of MusicKit: the box set with 4 discs of 3 tracks (mixed) and a one-disc album. */
const MUSICKIT = () => {
  const song = (disc, n) => ({ id: `t${disc}-${n}`, type: 'songs', attributes: { name: `Disc ${disc} Song ${n}`, trackNumber: n, discNumber: disc, durationInMillis: 120000, artistName: 'The Misfits' } })
  const mixed = []
  for (let n = 1; n <= 3; n++) for (let disc = 1; disc <= 4; disc++) mixed.push(song(disc, n))
  const art = { url: 'https://is1-ssl.mzstatic.com/x/{w}x{h}bb.jpg', width: 600, height: 600 }
  const ALBUMS = {
    1497229980: { id: '1497229980', type: 'albums', attributes: { name: 'The Misfits Box Set', artistName: 'The Misfits', releaseDate: '1996-10-01', artwork: art, trackCount: 12 }, relationships: { tracks: { data: mixed } } },
    456: { id: '456', type: 'albums', attributes: { name: 'Ramones', artistName: 'Ramones', releaseDate: '1976-04-23', artwork: art, trackCount: 2 }, relationships: { tracks: { data: [1, 2].map((n) => ({ id: `r${n}`, type: 'songs', attributes: { name: `Ramones Song ${n}`, trackNumber: n, discNumber: 1, durationInMillis: 120000, artistName: 'Ramones' } })) } } }
  }
  window.__musicAsks = []
  const api = { music: async (path) => {
    window.__musicAsks.push(path)
    const id = (/\/albums\/(\d+)/.exec(path) || [])[1]
    if (id) return { data: { data: ALBUMS[id] ? [ALBUMS[id]] : [] } }
    return { data: { results: { albums: { data: Object.values(ALBUMS) } } } }
  } }
  window.MusicKit = { configure: async () => {}, getInstance: () => ({ isAuthorized: false, api }) }
}

const strip = () => { const s = [...document.querySelectorAll('.home-discs')].find((e) => e.getClientRects().length > 0); return s ? s.innerText.replace(/\s+/g, ' ').trim() : null }

async function run(engine, width, height) {
  const tag = `${engine}-${width}`
  const phone = width < 600
  const browser = await ENGINES[engine].launch()
  const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', deviceScaleFactor: 1, locale: 'pt-BR', colorScheme: 'dark', serviceWorkers: 'block', ...(phone ? { hasTouch: true } : {}) })
  const stub = firestoreStub({})
  const aborted = []
  const errors = []
  await ctx.addInitScript(() => { try { localStorage.setItem('albumblender:lang', 'pt') } catch {} })
  await ctx.addInitScript(MUSICKIT)
  await ctx.route('**/*', async (route) => {
    const url = route.request().url()
    const u = new URL(url)
    if (!OK_SCHEMES.has(u.protocol) || /(^|\.)apple\.com$|(^|\.)spotify\.com$/.test(u.hostname)) { aborted.push(u.hostname || u.protocol); return route.abort('blockedbyclient') }
    if (u.origin === site.origin) return route.continue()
    if (u.hostname === 'firestore.googleapis.com') return stub.handle(route).catch(() => {})
    if (u.hostname === 'identitytoolkit.googleapis.com' && url.includes('accounts:signUp')) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ idToken: ANON_TOKEN, refreshToken: 'fixture', expiresIn: '3600', localId: 'guest-uid' }) })
    if (u.hostname === 'identitytoolkit.googleapis.com' && url.includes('accounts:lookup')) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ users: [{ localId: 'guest-uid', lastLoginAt: String(Date.now()), createdAt: String(Date.now()) }] }) })
    if (u.hostname === 'securetoken.googleapis.com') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: ANON_TOKEN, id_token: ANON_TOKEN, expires_in: '3600', token_type: 'Bearer', refresh_token: 'fixture', user_id: 'guest-uid', project_id: 'x' }) })
    if (STATIC.has(u.hostname)) return route.fulfill({ status: 404, body: '' })
    aborted.push(u.hostname)
    return route.abort('blockedbyclient')
  })
  const page = await ctx.newPage()
  page.on('pageerror', (error) => errors.push('pageerror: ' + error.message))
  const shot = (state) => page.screenshot({ path: path.join(OUT, `start-${tag}-${state}.jpg`), type: 'jpeg', quality: 80 }).catch((e) => console.log('shot failed', String(e).slice(0, 120)))
  const pick = (album) => page.evaluate((a) => window.controller.stagingController.addAlbum(a), album)
  try {
    await page.goto(`${SITE}/start`, { waitUntil: 'load' })
    await page.waitForFunction(() => window.controller?.stagingController, null, { timeout: 30000 })
    await page.waitForTimeout(800)
    await pick({ id: '456', title: 'Ramones', artist: 'Ramones', year: 1976, type: 'Album', appleMusicId: '456' })
    await page.waitForTimeout(2500)
    say(`${tag} · a one-disc album gets no strip`, (await page.evaluate(strip)) === null, String(await page.evaluate(strip)))
    await pick({ id: BOX, title: 'The Misfits Box Set', artist: 'The Misfits', year: 1996, type: 'Album', appleMusicId: BOX })
    await page.waitForFunction(() => [...document.querySelectorAll('.home-discs')].some((e) => e.getClientRects().length > 0), null, { timeout: 15000 })
    await page.waitForTimeout(500)
    await shot('1-offer')
    const offer = await page.evaluate(strip)
    say(`${tag} · the dock offers «"The Misfits Box Set" tem 4 CDs.» with «Dividir por CD», before the series exists`, /The Misfits Box Set.*tem 4 CDs\..*Dividir por CD/.test(offer ?? ''), offer)
    const button = page.locator('[data-dock="split-discs"]:visible').first()
    if (phone) await button.tap(); else await button.click()
    await page.waitForTimeout(800)
    await shot('2-split')
    const titles = await page.evaluate(() => window.controller.albums().map((a) => a.title))
    say(`${tag} · ONE tap puts Disc 1 to Disc 4 in the box set's place`, JSON.stringify(titles) === JSON.stringify(['Ramones', 'The Misfits Box Set Disc 1', 'The Misfits Box Set Disc 2', 'The Misfits Box Set Disc 3', 'The Misfits Box Set Disc 4']), JSON.stringify(titles))
    say(`${tag} · the strip goes away after the split`, (await page.evaluate(strip)) === null, String(await page.evaluate(strip)))
    const before = stub.log.length
    await page.evaluate(() => window.controller.createSeries())
    await page.waitForTimeout(1500)
    const queries = stub.log.slice(before).filter((e) => e.write && /\/series\//.test(e.write) && e.data?.albumQueries)[0]?.data.albumQueries ?? []
    say(`${tag} · «Criar série» writes Ramones and one query per disc (disc 1..4), all with the box set's id`, JSON.stringify(queries.map((q) => `${q.title}${q.disc ? ` #${q.disc}` : ''}@${q.appleMusicId ?? ''}`)) === JSON.stringify(['Ramones@456', ...[1, 2, 3, 4].map((n) => `The Misfits Box Set #${n}@${BOX}`)]), JSON.stringify(queries))
    say(`${tag} · no page error; Apple and Spotify never reached`, errors.length === 0 && !aborted.some((h) => /apple|spotify/.test(h)), errors.join(' | '))
  } catch (error) {
    say(`${tag} · the run`, false, String(error).slice(0, 400))
    await shot('error')
  } finally {
    await browser.close()
  }
}

for (const engine of WANTED) { for (const [w, h] of [[1280, 900], [390, 844]]) await run(engine, w, h) }
server.close()
const failed = results.filter((r) => !r.ok)
fs.writeFileSync(path.join(OUT, 'start-split-run.txt'), results.map((r) => `${r.ok ? 'PASS' : 'FAIL'} ${r.name}${r.detail ? ' — ' + r.detail : ''}`).join('\n') + `\n${results.length - failed.length} of ${results.length} passed\n`)
console.log(`${results.length - failed.length} of ${results.length} passed`)
process.exit(failed.length ? 1 : 0)
