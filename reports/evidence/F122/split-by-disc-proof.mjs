// F122 · «Dividir por disco», in a real browser, on the BUILT site of the branch, with the REAL album load: the series asks for
// «Misfits - The Misfits» (the Apple Music id of the box set); MusicKit is a stand-in that answers that album with 4 discs (the track
// numbers restart on each disc, the list comes with the discs mixed). The card shows the scissors «Dividir por CD (4 CDs)», the
// list card's track table goes disc by disc, the window asks first, and confirming writes one query per disc to the series, which loads
// «The Misfits Disc 1» … «Disc 4», each with its own tracks. A one-disc album in the same series shows no scissors. 1280 and 390.
//   DIST=<built site> OUT=<folder> [ENGINES=chromium,webkit] node reports/evidence/F122/split-by-disc-proof.mjs
// SAFETY: the network layer of reports/evidence/F109/reorder-albums-proof.mjs, unchanged (Apple and Spotify hosts aborted, Firebase by an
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


const SID = 'proof-series'
const DOC = `artifacts/mjrp-albums/users/guest-uid/curator/data/series/${SID}`
const QUERIES = [{ artist: 'Misfits', title: 'The Misfits', appleMusicId: '123', year: 1996, coverUrl: null }, { artist: 'Ramones', title: 'Ramones', appleMusicId: '456', year: 1976, coverUrl: null }]

/** The stand-in of MusicKit: the box set with 4 discs of 3 tracks (mixed in the list, as Apple may send them) and a one-disc album. */
const MUSICKIT = () => {
  const song = (disc, n) => ({ id: `t${disc}-${n}`, type: 'songs', attributes: { name: `Disc ${disc} Song ${n}`, trackNumber: n, discNumber: disc, durationInMillis: 120000, artistName: 'Misfits' } })
  const mixed = []
  for (let n = 1; n <= 3; n++) for (let disc = 1; disc <= 4; disc++) mixed.push(song(disc, n))
  const art = { url: 'https://is1-ssl.mzstatic.com/x/{w}x{h}bb.jpg', width: 600, height: 600 }
  const ALBUMS = {
    123: { id: '123', type: 'albums', attributes: { name: 'The Misfits', artistName: 'Misfits', releaseDate: '1996-10-01', artwork: art, trackCount: 12 }, relationships: { tracks: { data: mixed } } },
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

const readCards = () => [...document.querySelectorAll('#series-grid-mount [data-id]')].filter((c) => c.offsetParent !== null && (c.querySelector('h3') || c.querySelector('.album-tile__title, .album-row__title')))
  .map((c) => ({ id: c.dataset.id, title: (c.querySelector('h3, .album-tile__title, .album-row__title')?.textContent ?? '').replace(/\(\d{4}\)/, '').trim(), split: c.querySelector('[data-action="split-by-disc"]')?.title ?? null }))
  .filter((c, i, all) => all.findIndex((o) => o.id === c.id) === i)

async function run(engine, width, height) {
  const tag = `${engine}-${width}`
  const phone = width < 600
  const browser = await ENGINES[engine].launch()
  const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', deviceScaleFactor: 1, locale: 'pt-BR', colorScheme: 'dark', serviceWorkers: 'block', ...(phone ? { hasTouch: true } : {}) })
  const stub = firestoreStub({ [DOC]: { name: 'Punk', albumQueries: QUERIES } })
  const aborted = []
  const errors = []
  await ctx.addInitScript(() => { try { localStorage.setItem('albumblender:lang', 'pt'); localStorage.setItem('albumsViewMode', 'grid') } catch {} })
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
  const shot = (state) => page.screenshot({ path: path.join(OUT, `albums-${tag}-${state}.jpg`), type: 'jpeg', quality: 80 }).catch((e) => console.log('shot failed', String(e).slice(0, 120)))
  try {
    await page.goto(`${SITE}/albums?seriesId=${SID}`, { waitUntil: 'load' })
    await page.waitForFunction(() => [...document.querySelectorAll('#series-grid-mount [data-id]')].some((c) => /The Misfits/.test(c.textContent)), null, { timeout: 45000 })
    await page.waitForTimeout(1500)
    await page.evaluate(() => document.fonts.ready)
    await shot('1-before')
    let cards = await page.evaluate(readCards)
    if (!phone) {
      const misfits = cards.find((c) => c.title === 'The Misfits')
      const ramones = cards.find((c) => c.title === 'Ramones')
      say(`${tag} · the box set's card has the scissors «Dividir por CD (4 CDs)»`, misfits?.split === 'Dividir por CD (4 CDs)', JSON.stringify(misfits))
      say(`${tag} · the one-disc album has no scissors`, ramones && ramones.split === null, JSON.stringify(ramones))
      const order = await page.evaluate(() => { const a = window.albumsStore.getAlbums().find((x) => x.title === 'The Misfits'); return a ? a.tracksOriginalOrder.map((t) => t.title) : null })
      say(`${tag} · the box set's own order goes disc by disc`, JSON.stringify(order?.slice(0, 4)) === JSON.stringify(['Disc 1 Song 1', 'Disc 1 Song 2', 'Disc 1 Song 3', 'Disc 2 Song 1']) && order?.length === 12, JSON.stringify(order))
      await page.click(`[data-id="${misfits.id}"] [data-action="split-by-disc"] >> nth=0`)
    } else {
      await page.tap(`.album-more[data-id="${cards.find((c) => c.title === 'The Misfits').id}"]`)
      await page.waitForTimeout(500)
      await shot('2-sheet')
      const rows = await page.evaluate(() => [...document.querySelectorAll('.albums-sheet__list button')].map((b) => b.textContent.trim()))
      say(`${tag} · the phone's sheet has «Dividir por CD (4 CDs)»`, rows.includes('Dividir por CD (4 CDs)'), JSON.stringify(rows))
      await page.locator('.albums-sheet__list button', { hasText: 'Dividir por CD' }).first().dispatchEvent('click')
    }
    await page.waitForSelector('text=Dividir por CD?', { timeout: 8000 })
    await page.waitForTimeout(400)
    await shot('3-question')
    const question = await page.evaluate(() => document.body.innerText.match(/"The Misfits" tem 4 CDs[^\n]*/)?.[0] ?? null)
    say(`${tag} · the window asks first, naming Disc 1 to Disc 4`, /Disc 1.*Disc 4/.test(question ?? ''), question)
    const confirm = page.getByRole('button', { name: 'Dividir', exact: true })
    if (phone) await confirm.tap(); else await confirm.click()
    await page.waitForFunction(() => [...document.querySelectorAll('#series-grid-mount [data-id]')].filter((c) => /The Misfits Disc \d/.test(c.textContent)).length >= 4, null, { timeout: 30000 })
    await page.waitForTimeout(1500)
    await shot('4-after')
    cards = await page.evaluate(readCards)
    say(`${tag} · the series shows Disc 1 to Disc 4 in the box set's place, then Ramones`, JSON.stringify(cards.map((c) => c.title)) === JSON.stringify(['The Misfits Disc 1', 'The Misfits Disc 2', 'The Misfits Disc 3', 'The Misfits Disc 4', 'Ramones']), JSON.stringify(cards.map((c) => c.title)))
    say(`${tag} · no disc has the scissors`, cards.every((c) => c.split === null))
    const discTracks = await page.evaluate(() => window.albumsStore.getAlbums().filter((a) => /Disc \d$/.test(a.title)).map((a) => `${a.title}: ${a.tracksOriginalOrder.map((t) => t.title.replace('Disc ', 'D').replace(' Song ', 'S')).join(',')}`))
    say(`${tag} · each disc holds its own tracks, in order`, discTracks.length === 4 && discTracks.every((line) => { const n = line.match(/Disc (\d):/)[1]; return line.endsWith(`D${n}S1,D${n}S2,D${n}S3`) }), discTracks.join(' | '))
    const saved = stub.log.filter((entry) => entry.write === DOC && Array.isArray(entry.data?.albumQueries)).at(-1)?.data.albumQueries
    say(`${tag} · the series was saved with one query per disc (disc 1..4) and Ramones`, JSON.stringify(saved?.map((q) => `${q.title}${q.disc ? ` #${q.disc}` : ''}`)) === JSON.stringify(['The Misfits #1', 'The Misfits #2', 'The Misfits #3', 'The Misfits #4', 'Ramones']), JSON.stringify(saved))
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
fs.writeFileSync(path.join(OUT, 'split-by-disc-run.txt'), results.map((r) => `${r.ok ? 'PASS' : 'FAIL'} ${r.name}${r.detail ? ' — ' + r.detail : ''}`).join('\n') + `\n${results.length - failed.length} of ${results.length} passed\n`)
console.log(`${results.length - failed.length} of ${results.length} passed`)
process.exit(failed.length ? 1 : 0)
