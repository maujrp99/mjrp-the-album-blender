// F107 REQ-01 · the album and its year under each track of the playlists screen, in a real browser, on the BUILT site of the branch:
// «Jailbreak · 1976» under the title (12 px, italic, the muted grey), the badges at the right of that second line; only the album without a
// known year; a long name cut with an ellipsis; nothing spills at 1280 and at 390. The playlists on screen are a draft kept in the browser
// (what a generation leaves before it is saved) and the albums of the series are put in the albums store as the load leaves them:
// nothing is generated, nothing is saved, nothing is asked of the network for the line.
//   DIST=<built site> OUT=<folder for the captures> [ENGINES=chromium,webkit] node reports/evidence/F107/album-under-track-proof.mjs
// SAFETY (the network layer of reports/evidence/F106/followups/regenerate-panel-proof.mjs, unchanged): Apple and Spotify hosts and every non-http
// scheme are ABORTED; production Firebase is never reached (in-memory stand-ins, a stand-in guest); headless browsers only; the server closes at the end.
import { chromium, webkit } from '@playwright/test'
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { firestoreStub } from '../F92/panel/firestoreStub.mjs'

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

const SERIES = { name: 'Thin Lizzy', albumQueries: [] }
const LONG = 'Live and Dangerous: The Complete Recordings of the Hammersmith Odeon and Toronto Nights (Super Deluxe Edition)'
const ALBUMS = [{ id: 'a-jailbreak', title: 'Jailbreak', artist: 'Thin Lizzy', year: 1976, tracks: [] }, { id: 'a-live', title: LONG, artist: 'Thin Lizzy', year: 1978, tracks: [] }, { id: 'a-nightlife', title: 'Nightlife', artist: 'Thin Lizzy', tracks: [] }]
const track = (title, album, duration, extra = {}) => ({ id: `t-${title}`, title, artist: 'Thin Lizzy', album, duration, ...extra })
const META = { algorithmId: 'mjrp-balanced-cascade', rankingId: 'balanced' }
const DRAFT = {
  userId: 'guest-uid', seriesId: 'proof-series', config: {}, batchName: '', defaultBatchName: 'Thin Lizzy', isDirty: false, timestamp: Date.now(),
  playlists: [
    { id: 'p1', name: 'Playlist 1', batchName: '', _meta: META, tracks: [
      track('The Boys Are Back in Town', 'Jailbreak', 267, { originAlbumId: 'a-jailbreak', rank: 1, rating: 94, spotifyRank: 2, userRank: 1 }),
      track('She Knows', 'Nightlife', 313, { originAlbumId: 'a-nightlife', rank: 4 }),
      track('Still in Love with You', LONG, 460, { originAlbumId: 'a-live', rank: 2, rating: 91, spotifyRank: 5, userRank: 3 }),
      track('Cowboy Song', 'Jailbreak', 316),
    ] },
    { id: 'p2', name: 'Playlist 2', batchName: '', _meta: META, tracks: [track('Emerald', 'Jailbreak', 243, { originAlbumId: 'a-jailbreak', spotifyPopularity: 61 })] },
  ],
}

/** What each row says and measures, read in the page. */
const readRows = () => {
  const cs = (el) => getComputedStyle(el)
  const box = (el) => { const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y + scrollY), w: Math.round(r.width), h: Math.round(r.height), right: Math.round(r.right) } }
  const seen = (el) => { const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1 && cs(el).visibility !== 'hidden' && cs(el).display !== 'none' }
  const rows = [...document.querySelectorAll('.track-row')].filter(seen).map((row) => {
    const line = row.querySelector('.track-album, .phone-track__album')
    const title = row.querySelector('.phone-track__title, .font-medium')
    const time = row.querySelector('.phone-track__time, .font-mono')
    const badges = [...row.querySelectorAll('.track-album ~ span [title]')].filter((el) => !el.querySelector('[title]'))
    const cut = line ? (line.closest('.phone-track__sub') ?? line) : null
    return {
      title: title?.textContent.trim(), line: line?.textContent ?? null,
      font: line ? `${cs(line).fontSize} ${cs(line).fontStyle} ${cs(line).color}` : null,
      row: box(row), titleBox: title ? box(title) : null, lineBox: line ? box(line) : null, cutBox: cut ? box(cut) : null, timeBox: time ? box(time) : null,
      cut: cut ? cut.scrollWidth > cut.clientWidth : false, ellipsis: cut ? cs(cut).textOverflow : null,
      badges: badges.map((b) => ({ text: b.textContent.trim(), ...box(b) })),
    }
  })
  return {
    rows,
    spill: [...document.querySelectorAll('.track-row, .track-row *')].filter(seen).filter((el) => { const clip = el.closest('.phone-track__sub') ?? el; const r = clip.getBoundingClientRect(); return r.right > window.innerWidth + 1 || r.left < -1 }).slice(0, 6).map((el) => `${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]} ${Math.round(el.getBoundingClientRect().right)}`),
    sideways: document.documentElement.scrollWidth - window.innerWidth,
  }
}

const facts = {}
async function run(engine, width, height) {
  const tag = `${engine}-${width}`
  const phone = width < 600
  const browser = await ENGINES[engine].launch()
  const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', deviceScaleFactor: 1, locale: 'pt-BR', colorScheme: 'dark', serviceWorkers: 'block', ...(phone ? { hasTouch: true } : {}) })
  const stub = firestoreStub({ 'artifacts/mjrp-albums/users/guest-uid/curator/data/series/proof-series': SERIES })
  const aborted = []
  const errors = []
  const asked = []
  await ctx.addInitScript((draft) => { try { localStorage.setItem('albumblender:lang', 'pt'); localStorage.setItem('mjrp_current_playlists', JSON.stringify(draft)) } catch {} }, DRAFT)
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
  // what the page asks beyond its own built files (the site loads the files of other screens in the background)
  page.on('request', (request) => { const u = new URL(request.url()); if (u.origin !== site.origin || u.pathname.startsWith('/api/')) asked.push(u.hostname + u.pathname) })
  page.on('dialog', (dialog) => (dialog.type() === 'beforeunload' ? dialog.accept() : dialog.dismiss()).catch(() => {}))
  const take = async (state) => {
    await page.waitForTimeout(300)
    const f = await page.evaluate(readRows)
    facts[tag] = { ...(facts[tag] ?? {}), [state]: f }
    const first = await page.locator(phone ? '.phone-pl' : '.playlist-grid').boundingBox()
    const top = Math.max(0, first.y - 8)
    await page.screenshot({ path: path.join(OUT, `playlists-${tag}-${state}.jpg`), type: 'jpeg', quality: 80, clip: { x: 0, y: top, width, height: Math.min(first.height + 16, height - top) } }).catch((e) => console.log('shot failed', String(e).slice(0, 120)))
    return f
  }
  try {
    await page.goto(SITE + '/start', { waitUntil: 'load' })
    await page.waitForFunction(() => document.getElementById('app')?.children.length > 0 && window.albumSeriesStore && window.albumsStore && window.router, null, { timeout: 40000 })
    await page.evaluate(() => window.router.navigate('/playlists?seriesId=proof-series'))
    await page.waitForSelector('.track-row', { state: 'attached', timeout: 20000 })
    await page.waitForTimeout(800)
    await page.evaluate(() => document.fonts.ready)
    await page.evaluate(() => document.querySelector('.playlist-grid, .phone-pl')?.scrollIntoView({ block: 'start' }))

    // the albums of the series not loaded: only the album
    const bare = await take('no-year')
    say(`${tag} · without the albums loaded every track says only its album`, bare.rows.length >= 4 && bare.rows[0].line === 'Jailbreak' && bare.rows.every((r) => r.line && !/· \d{4}$/.test(r.line)), bare.rows.map((r) => r.line).join(' | '))

    // the albums of the series, as the load leaves them in the store; the line asks nothing of the network
    const before = asked.length
    await page.evaluate((albums) => { window.albumsStore.setActiveAlbumSeriesId('proof-series'); window.albumsStore.setAlbumsBySeries({ 'proof-series': albums }) }, ALBUMS)
    const full = await take('with-year')
    const [boys, knows, live] = full.rows
    say(`${tag} · «Jailbreak · 1976» under the title of the first track`, boys.line === 'Jailbreak · 1976' && boys.lineBox.y >= boys.titleBox.y + boys.titleBox.h - 2, `${boys.line} · title y ${boys.titleBox.y}+${boys.titleBox.h}, line y ${boys.lineBox.y}`)
    say(`${tag} · an album without a year says only its name`, knows.line === 'Nightlife', knows.line)
    say(`${tag} · the line is italic and grey${phone ? '' : ', 12 px'}`, full.rows.every((r) => r.font.includes('italic') && /rgb\(16[08], 16[08], 1(68|76)\)/.test(r.font)) && (phone || full.rows.every((r) => r.font.startsWith('12px'))), [...new Set(full.rows.map((r) => r.font))].join(' | '))
    say(`${tag} · the line is in the column of the title`, full.rows.every((r) => phone ? r.lineBox.x >= r.titleBox.x : Math.abs(r.lineBox.x - r.titleBox.x) <= 1), full.rows.map((r) => `${r.titleBox.x}/${r.lineBox.x}`).join(' '))
    if (!phone) say(`${tag} · the badges are on the second line, at the right of the album, none squeezed`, boys.badges.length === 4 && [boys, live].every((r) => r.badges.every((b) => b.x >= r.lineBox.right && Math.abs((b.y + b.h / 2) - (r.lineBox.y + r.lineBox.h / 2)) <= 4 && b.w >= 14)), `${boys.badges.map((b) => `${b.text}@${b.x},${b.y} ${b.w}w`).join(' ')} · line ${boys.lineBox.x}-${boys.lineBox.right},${boys.lineBox.y} · long: line ends ${live.lineBox.right}, badges from ${live.badges[0]?.x}`)
    say(`${tag} · a long album name stays on one line, cut with an ellipsis, inside its row`, live.line.endsWith('· 1978') && live.cut && live.ellipsis === 'ellipsis' && live.cutBox.h <= 20 && live.cutBox.right <= live.row.right && live.cutBox.right <= live.timeBox.x, `${live.cutBox.w}x${live.cutBox.h}, ends ${live.cutBox.right} of ${live.row.right}, the duration at ${live.timeBox.x}`)
    say(`${tag} · the duration stays on the row, at the right`, full.rows.every((r) => r.timeBox && r.timeBox.right <= r.row.right && r.timeBox.x >= r.titleBox.x), full.rows.map((r) => `${r.timeBox.x},${r.timeBox.y}`).join(' '))
    say(`${tag} · nothing spills sideways`, [bare, full].every((f) => f.sideways <= 0 && f.spill.length === 0), [bare, full].map((f) => `${f.sideways} ${f.spill.join(',')}`).join(' · '))
    say(`${tag} · the line asked nothing of the network`, asked.length === before, asked.slice(before).join(' | '))
    say(`${tag} · no error of the page; Apple and Spotify never reached`, errors.length === 0, `${errors.join(' | ')} aborted: ${[...new Set(aborted)].join(',')}`)
  } catch (error) {
    say(`${tag} · the run`, false, String(error).slice(0, 400))
    await page.screenshot({ path: path.join(OUT, `playlists-${tag}-failed.jpg`), type: 'jpeg', quality: 60 }).catch(() => {})
  } finally { await browser.close() }
}

for (const engine of WANTED) { await run(engine, 1280, 900); await run(engine, 390, 844) }
server.close()
fs.writeFileSync(path.join(OUT, 'album-under-track-facts.json'), JSON.stringify(facts, null, 1))
const failed = results.filter((r) => !r.ok)
fs.writeFileSync(path.join(OUT, 'album-under-track-run.txt'), results.map((r) => `${r.ok ? 'PASS' : 'FAIL'} ${r.name}${r.detail ? ' — ' + r.detail : ''}`).join('\n') + `\n\n${results.length - failed.length} of ${results.length} passed\n`)
console.log(`${results.length - failed.length} of ${results.length} passed`)
process.exit(failed.length ? 1 : 0)
