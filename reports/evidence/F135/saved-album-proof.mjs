// F135 · Playlists › Salvas in a real browser, on the BUILT site of the branch: an opened saved playlist says, under each track, its
// album and year («Lovehunter (Bonus Track Version) · 1979»), in the batch card and in the window of the eye. 1280.
//   DIST=<built site> OUT=<folder> [ENGINES=chromium,webkit] node reports/evidence/F135/saved-album-proof.mjs
// SAFETY: the network layer of reports/evidence/F130/blend-series-proof.mjs, unchanged; headless browsers only; the server closes at the end.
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


const BASE = 'artifacts/mjrp-albums/users/guest-uid/curator/data/series/'
const q = (artist, title, id, year) => ({ artist, title, appleMusicId: id, year, coverUrl: null })
const track = (title, artist, album, duration, rank) => ({ id: `${artist}-${title}`, title, artist, album, duration, rank, rating: 80 })
const SERIES = {
  [`${BASE}s-disc`]: { name: 'Discovery - 70s Heavy Blues & Arena Rock', albumQueries: [q('Whitesnake', 'Lovehunter', '123', 1979), q('Wishbone Ash', 'Argus', '456', 1972), q('Cactus', 'Cactus', '789', 1970)] },
  [`${BASE}s-disc/playlists/p1`]: { name: 'Álbum Completo By Rank', batchName: 'Discovery - 70s Heavy Blues & Arena Rock', order: 0, savedAt: '2026-12-20T12:00:00Z', tracks: [
    track('Walking In the Shadow of the Blues', 'Whitesnake', 'Lovehunter (Bonus Track Version)', 264, 1),
    track('Time Was', 'Wishbone Ash', 'Argus (Remastered)', 582, 1),
    track("You Can't Judge a Book By the Cover", 'Cactus', 'Cactus', 391, 1)
  ] }
}

const MUSICKIT = () => {
  const art = { url: 'https://is1-ssl.mzstatic.com/x/{w}x{h}bb.jpg', width: 600, height: 600 }
  const album = (id, name, artist, year) => ({ id, type: 'albums', attributes: { name, artistName: artist, releaseDate: `${year}-01-01`, artwork: art, trackCount: 2 }, relationships: { tracks: { data: [1, 2].map((n) => ({ id: `${id}-${n}`, type: 'songs', attributes: { name: `${name} Song ${n}`, trackNumber: n, discNumber: 1, durationInMillis: 120000, artistName: artist } })) } } })
  const ALBUMS = { 123: album('123', 'Cactus', 'Cactus', 1970), 456: album('456', 'Ramones', 'Ramones', 1976), 789: album('789', 'Restrictions', 'Cactus', 1971) }
  const api = { music: async (path) => {
    const id = (/\/albums\/(\d+)/.exec(path) || [])[1]
    if (id) return { data: { data: ALBUMS[id] ? [ALBUMS[id]] : [] } }
    return { data: { results: { albums: { data: Object.values(ALBUMS) } } } }
  } }
  window.MusicKit = { configure: async () => {}, getInstance: () => ({ isAuthorized: false, api }) }
}



const EXPECTED = ['Lovehunter (Bonus Track Version) · 1979', 'Argus (Remastered) · 1972', 'Cactus · 1970']

async function run(engine, width, height) {
  const tag = `${engine}-${width}`
  const browser = await ENGINES[engine].launch()
  const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', deviceScaleFactor: 2, locale: 'pt-BR', colorScheme: 'dark', serviceWorkers: 'block' })
  const stub = firestoreStub(SERIES)
  const errors = []
  await ctx.addInitScript(() => { try { localStorage.setItem('albumblender:lang', 'pt') } catch {} })
  await ctx.addInitScript(MUSICKIT)
  await ctx.route('**/*', async (route) => {
    const url = route.request().url()
    const u = new URL(url)
    if (!OK_SCHEMES.has(u.protocol) || /(^|\.)apple\.com$|(^|\.)spotify\.com$/.test(u.hostname)) return route.abort('blockedbyclient')
    if (u.origin === site.origin) return route.continue()
    if (u.hostname === 'firestore.googleapis.com') return stub.handle(route).catch(() => {})
    if (u.hostname === 'identitytoolkit.googleapis.com' && url.includes('accounts:signUp')) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ idToken: ANON_TOKEN, refreshToken: 'fixture', expiresIn: '3600', localId: 'guest-uid' }) })
    if (u.hostname === 'identitytoolkit.googleapis.com' && url.includes('accounts:lookup')) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ users: [{ localId: 'guest-uid', lastLoginAt: String(Date.now()), createdAt: String(Date.now()) }] }) })
    if (u.hostname === 'securetoken.googleapis.com') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: ANON_TOKEN, id_token: ANON_TOKEN, expires_in: '3600', token_type: 'Bearer', refresh_token: 'fixture', user_id: 'guest-uid', project_id: 'x' }) })
    if (STATIC.has(u.hostname)) return route.fulfill({ status: 404, body: '' })
    return route.abort('blockedbyclient')
  })
  const page = await ctx.newPage()
  page.on('pageerror', (error) => errors.push('pageerror: ' + error.message))
  const shot = (state) => page.screenshot({ path: path.join(OUT, `saved-${tag}-${state}.jpg`), type: 'jpeg', quality: 82 }).catch((e) => console.log('shot failed', String(e).slice(0, 120)))
  try {
    await page.goto(`${SITE}/saved-playlists`, { waitUntil: 'load' })
    await page.waitForSelector('.batch-header', { timeout: 45000 })
    await page.click('.batch-header')
    await page.click('.playlist-row')
    await page.waitForSelector('.track-album', { timeout: 10000 })
    await page.evaluate(() => document.fonts.ready)
    const lines = await page.$$eval('.playlist-tracks-list .track-album', (els) => els.map((el) => el.textContent))
    await page.locator('.playlist-tracks-list').scrollIntoViewIfNeeded()
    await shot('1-card')
    say(`${tag} · the opened playlist says album · year under each track`, JSON.stringify(lines) === JSON.stringify(EXPECTED), JSON.stringify(lines))
    await page.hover('.playlist-row')
    await page.click('.playlist-row-buttons button[aria-label*="Álbum Completo"] >> nth=1').catch(async () => { await page.locator('.playlist-row-buttons button').nth(1).click() })
    await page.waitForSelector('#playlist-modal .track-album, .app-modal .track-album', { timeout: 10000 })
    const inWindow = await page.$$eval('.app-modal .track-album', (els) => els.map((el) => el.textContent))
    await shot('2-window')
    say(`${tag} · the window of the eye says the same`, JSON.stringify(inWindow) === JSON.stringify(EXPECTED), JSON.stringify(inWindow))
    say(`${tag} · no page error`, errors.length === 0, errors.join(' | '))
  } catch (error) {
    say(`${tag} · the run`, false, String(error).slice(0, 400))
    await shot('error')
  } finally {
    await browser.close()
  }
}

const SIZES = (process.env.SIZES ?? '1280x900').split(',').map((s) => s.split('x').map(Number))
for (const engine of WANTED) { for (const [w, h] of SIZES) await run(engine, w, h) }
server.close()
const failed = results.filter((r) => !r.ok)
fs.writeFileSync(path.join(OUT, 'saved-album-run.txt'), results.map((r) => `${r.ok ? 'PASS' : 'FAIL'} ${r.name}${r.detail ? ' — ' + r.detail : ''}`).join('\n') + `\n${results.length - failed.length} of ${results.length} passed\n`)
