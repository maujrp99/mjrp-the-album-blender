// F130 · «Misturar esta série», in a real browser, on the BUILT site of the branch: the page of all the series shows a blender (Lucide
// «blender») in the head of each series, first of its icons; pressing it opens the Blend screen with that series chosen and the page
// already at step 2, the recipe. On the phone the «⋯» of a series has «Misturar esta série» first and does the same. 1280 and 390.
//   DIST=<built site> OUT=<folder> [ENGINES=chromium,webkit] node reports/evidence/F132/blend-series-proof.mjs
// SAFETY: the network layer of reports/evidence/F122/split-by-disc-proof.mjs, unchanged (Apple and Spotify hosts aborted, Firebase by an
// in-memory stand-in, a stand-in guest); MusicKit never loads (a stand-in object); headless browsers only; the server closes at the end.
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
const SERIES = {
  [`${BASE}s-heavy`]: { name: 'Heavy Blues', albumQueries: [{ artist: 'Cactus', title: 'Cactus', appleMusicId: '123', year: 1970, coverUrl: null }] },
  [`${BASE}s-punk`]: { name: 'Punk', albumQueries: [{ artist: 'Ramones', title: 'Ramones', appleMusicId: '456', year: 1976, coverUrl: null }] }
}

const MUSICKIT = () => {
  const art = { url: 'https://is1-ssl.mzstatic.com/x/{w}x{h}bb.jpg', width: 600, height: 600 }
  const album = (id, name, artist, year) => ({ id, type: 'albums', attributes: { name, artistName: artist, releaseDate: `${year}-01-01`, artwork: art, trackCount: 2 }, relationships: { tracks: { data: [1, 2].map((n) => ({ id: `${id}-${n}`, type: 'songs', attributes: { name: `${name} Song ${n}`, trackNumber: n, discNumber: 1, durationInMillis: 120000, artistName: artist } })) } } })
  const ALBUMS = { 123: album('123', 'Cactus', 'Cactus', 1970), 456: album('456', 'Ramones', 'Ramones', 1976) }
  const api = { music: async (path) => {
    const id = (/\/albums\/(\d+)/.exec(path) || [])[1]
    if (id) return { data: { data: ALBUMS[id] ? [ALBUMS[id]] : [] } }
    return { data: { results: { albums: { data: Object.values(ALBUMS) } } } }
  } }
  window.MusicKit = { configure: async () => {}, getInstance: () => ({ isAuthorized: false, api }) }
}

async function run(engine, width, height) {
  const tag = `${engine}-${width}`
  const phone = width < 600
  const browser = await ENGINES[engine].launch()
  const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', deviceScaleFactor: 1, locale: 'pt-BR', colorScheme: 'dark', serviceWorkers: 'block', ...(phone ? { hasTouch: true } : {}) })
  const stub = firestoreStub(SERIES)
  const errors = []
  await ctx.addInitScript(() => { try { localStorage.setItem('albumblender:lang', 'pt'); localStorage.setItem('albumsViewMode', 'grid') } catch {} })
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
  const shot = (state) => page.screenshot({ path: path.join(OUT, `blend-series-${tag}-${state}.jpg`), type: 'jpeg', quality: 80 }).catch((e) => console.log('shot failed', String(e).slice(0, 120)))
  try {
    await page.goto(`${SITE}/albums`, { waitUntil: 'load' })
    await page.waitForFunction(() => document.querySelectorAll('.series-group-header').length >= 2, null, { timeout: 45000 })
    await page.waitForTimeout(1500)
    await page.evaluate(() => document.fonts.ready)
    await shot('1-albums')
    const target = 's-punk'
    if (!phone) {
      const heads = await page.evaluate(() => [...document.querySelectorAll('.series-group-header')].map((h) => ({ name: h.querySelector('.series-group-header__name')?.textContent, first: h.querySelector('.series-actions button')?.getAttribute('aria-label'), id: h.querySelector('[data-action="blend-series"]')?.dataset.seriesId, path: h.querySelector('[data-action="blend-series"] svg path')?.getAttribute('d')?.slice(0, 12) })))
      say(`${tag} · each series head has «Misturar esta série» first, with the blender`, heads.length === 2 && heads.every((h) => h.first === 'Misturar esta série' && h.path === 'M8 14a2 2 0 '), JSON.stringify(heads))
      await page.click(`[data-action="blend-series"][data-series-id="${target}"]`)
    } else {
      await page.tap(`.series-more[data-series-id="${target}"]`)
      await page.waitForTimeout(500)
      await shot('2-sheet')
      const rows = await page.evaluate(() => [...document.querySelectorAll('.albums-sheet__list button')].map((b) => b.textContent.trim()))
      say(`${tag} · the «⋯» of a series has «Misturar esta série» first`, rows[0] === 'Misturar esta série', JSON.stringify(rows))
      await page.locator('.albums-sheet__list button', { hasText: 'Misturar esta série' }).first().dispatchEvent('click')
    }
    await page.waitForURL(/\/blend\?seriesId=s-punk/, { timeout: 15000 })
    say(`${tag} · it goes to the Blend screen with that series`, true, page.url().replace(SITE, ''))
    await page.waitForSelector('#blend-recipe-cards', { timeout: 20000 })
    await page.waitForTimeout(1500)
    await shot('3-recipe')
    const where = await page.evaluate(() => {
      const section = document.getElementById('blend-recipe-cards').closest('section')
      const chosen = document.querySelector('.blend-series-card[aria-pressed="true"]')?.dataset.seriesId ?? document.querySelector('.blend-phone-series, [data-chosen-series]')?.textContent?.trim() ?? null
      return { top: Math.round(section.getBoundingClientRect().top), scrollY: Math.round(window.scrollY), chosen, text: document.body.innerText.includes('Punk') }
    })
    say(`${tag} · the series comes chosen`, phone ? where.text : where.chosen === target, JSON.stringify(where))
    say(`${tag} · the page is already at step 2, the recipe (its section near the top)`, where.scrollY > 0 && where.top >= 0 && where.top < 200, JSON.stringify(where))
    say(`${tag} · no page error`, errors.length === 0, errors.join(' | '))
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
fs.writeFileSync(path.join(OUT, 'blend-series-run.txt'), results.map((r) => `${r.ok ? 'PASS' : 'FAIL'} ${r.name}${r.detail ? ' — ' + r.detail : ''}`).join('\n') + `\n${results.length - failed.length} of ${results.length} passed\n`)
console.log(`${results.length - failed.length} of ${results.length} passed`)
process.exit(failed.length ? 1 : 0)
