// F133 REQ-04..06 · the inventory on the computer, in a real browser, on the BUILT site of the branch (1280 × 800): the notes of «Valor» and of
// «Gênero» are icons whose text opens in a balloon; a genre of the side panel brings its subgenre cards above the covers, and a card filters
// further; the album window shows the value, the stores and the genres in one strip of one line each, with the tracks right below.
// The inventory is 40 documents of the in-memory stand-in of Firestore, read by the app itself.
//   DIST=<built site> OUT=<folder for the captures> [ENGINES=chromium,webkit] node reports/evidence/F133/strip-proof.mjs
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
const ARTISTS = ['ABBA', 'Blur', 'Caetano Veloso', 'Gilberto Gil', 'Jorge Ben', 'Led Zeppelin', 'Pearl Jam', 'Queen', 'Radiohead', 'Rush']
const GENRES = [['Rock'], ['MPB'], ['Jazz'], ['Rock'], ['Pop']]
const cover = (i) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" fill="hsl(${(i * 37) % 360} 55% 42%)"/><circle cx="48" cy="48" r="26" fill="hsl(${(i * 37 + 180) % 360} 45% 22%)"/><text x="48" y="54" font-size="18" text-anchor="middle" fill="#fff" font-family="sans-serif">${i}</text></svg>`)}`
const SEED = Object.fromEntries(Array.from({ length: 40 }, (_, i) => {
  const id = `a${String(i).padStart(2, '0')}`
  const artist = ARTISTS[i % ARTISTS.length]
  const title = `Disco ${i}`
  const owned = i % 3 === 0 ? null : (i % 3 === 1 ? true : false)
  return [`${INV}/${id}`, { title, artist, year: 1970 + i, format: i % 2 ? 'vinyl' : 'cd', owned, albumId: id, genresWritten: GENRES[i % GENRES.length], albumData: { id, title, artist, coverUrl: cover(i), tracks: Array.from({ length: 9 }, (_, n) => ({ id: `${id}-t${n}`, title: `Faixa ${n + 1}`, position: n + 1, duration: 200000 + n * 1000 })) }, addedToInventory: new Date(2026, 0, 1 + i).toISOString() }]
}))

async function run(engine, width, height) {
  const tag = `${engine}-${width}`
  const phone = width < 600
  const browser = await ENGINES[engine].launch()
  const ctx = await browser.newContext({ acceptDownloads: true, viewport: { width, height }, reducedMotion: 'reduce', deviceScaleFactor: 2, locale: 'pt-BR', colorScheme: 'dark', serviceWorkers: 'block', ...(phone ? { hasTouch: true, isMobile: true } : {}) })
  const stub = firestoreStub(SEED)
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
  const press = (selector) => (phone ? page.tap(selector) : page.click(selector))
  const shot = (state) => page.screenshot({ path: path.join(OUT, `strip-${tag}-${state}.jpg`), type: 'jpeg', quality: 80 }).catch((e) => console.log('shot failed', String(e).slice(0, 120)))
  try {
    await page.goto(SITE + '/inventory', { waitUntil: 'load' })
    await page.waitForSelector('[data-album-id="a39"]', { timeout: 40000 })
    await page.waitForTimeout(1500)
    {
      // ℹ / ⚠: the notes of «Valor» and «Gênero» are icons; the text is in the balloon
      const notes = await page.evaluate(() => ({
        tips: [...document.querySelectorAll('.inv-side .inv-tip')].map((tip) => ({ kind: tip.classList.contains('inv-tip--warn') ? 'warn' : 'info', label: tip.querySelector('.inv-tip__icon')?.getAttribute('aria-label'), hidden: getComputedStyle(tip.querySelector('.inv-tip__bubble')).visibility === 'hidden' })),
        genreChip: document.querySelector('.inv-side [data-role="genre-run"] .inv-tip__chip')?.textContent ?? null
      }))
      say(`${tag} · Valor and Gênero: the notes are icons (ℹ/⚠), their text hidden in a balloon`, notes.tips.length >= 2 && notes.tips.every((tip) => tip.hidden && tip.label), JSON.stringify(notes))
      await shot('icons')
      await page.hover('.inv-side [data-side-box="value"] .inv-tip__icon >> nth=0', { timeout: 8000 })
      await page.waitForTimeout(300)
      const balloon = await page.evaluate(() => getComputedStyle(document.querySelector('.inv-side [data-side-box="value"] .inv-tip__bubble')).visibility)
      say(`${tag} · hovering an icon opens its balloon`, balloon === 'visible', balloon)
      await shot('balloon')
      await page.mouse.move(900, 10)
      // a genre of the panel: its subgenre cards above the covers; a card filters further
      const count = () => page.evaluate(() => document.querySelectorAll('.inventory-card-wrapper').length)
      await press('.inv-side [data-side-genre="rock"]')
      await page.waitForTimeout(600)
      const inRock = await count()
      const cards = await page.evaluate(() => [...document.querySelectorAll('.inv-main .inv-genre-card')].map((card) => ({ key: card.getAttribute('data-subgenre-card') ?? '', text: card.textContent.trim(), top: Math.round(card.getBoundingClientRect().top) })))
      const gridTop = await page.evaluate(() => Math.round(document.querySelector('#inventory-grid-container').getBoundingClientRect().top))
      say(`${tag} · «Rock» in the panel brings its subgenre cards above the covers`, cards.length > 0 && cards.every((card) => card.top < gridTop), JSON.stringify({ inRock, cards, gridTop }))
      await shot('subgenres')
      if (cards.length > 0) {
        await page.click('.inv-main .inv-genre-card >> nth=0')
        await page.waitForTimeout(600)
        const inSub = await count()
        say(`${tag} · a subgenre card filters the Rock covers further`, inSub > 0 && inSub < inRock, `${inSub} of ${inRock}`)
        await shot('subgenre-chosen')
      }
      await press('.inv-side [data-side-genre="rock"]')
      await page.waitForTimeout(600)
      say(`${tag} · pressing Rock again shows every cover, no subgenre cards`, (await count()) === 40 && (await page.locator('.inv-main .inv-genre-card').count()) === 0, String(await count()))
      // the album window: the strip, then the tracks
      await page.click('[data-album-id="a01"] .aspect-square')
      await page.waitForSelector('.album-window [data-role="album-strip"]', { timeout: 15000 })
      await page.waitForTimeout(1200)
      const win = await page.evaluate(() => {
        const strip = document.querySelector('.album-window [data-role="album-strip"]')
        const tracks = document.querySelector('.album-window #modal-ranking-container')
        const r = strip.getBoundingClientRect()
        return { parts: [...strip.children].map((c) => c.dataset.role), stripHeight: Math.round(r.height), tracksTop: Math.round(tracks.getBoundingClientRect().top), screen: window.innerHeight, rows: document.querySelectorAll('.album-window #modal-ranking-container tr, .album-window #modal-ranking-container [data-track-row], .album-window #modal-ranking-container li').length }
      })
      say(`${tag} · the album window: value, stores and genres in one strip of one line each, the tracks right below on the first screen`, win.parts.join('|') === 'value-fold|where-to-buy|genre-fold' && win.stripHeight < 130 && win.tracksTop < win.screen * 0.6, JSON.stringify(win))
      await shot('window')
      await page.click('.album-window [data-role="value-fold"] .value-fold__toggle')
      await page.waitForTimeout(400)
      const opened = await page.evaluate(() => { const panel = document.querySelector('.album-window #albumWindowValueDetails'); return { hidden: panel.hidden, width: Math.round(panel.getBoundingClientRect().width), strip: Math.round(document.querySelector('.album-window [data-role="album-strip"]').getBoundingClientRect().width) } })
      say(`${tag} · a press on the value opens it across the strip`, !opened.hidden && opened.width > opened.strip * 0.9, JSON.stringify(opened))
      await shot('window-value-open')
    }
    say(`${tag} · no error of the page; Apple and Spotify never reached`, errors.length === 0 && !aborted.some((host) => /apple|spotify/.test(host)), `${errors.join(' | ')} aborted: ${[...new Set(aborted)].join(',')}`)
  } catch (error) {
    say(`${tag} · the run`, false, String(error).slice(0, 400))
    await shot('failed')
  } finally { await browser.close() }
}

for (const engine of WANTED) await run(engine, 1280, 800)
server.close()
const failed = results.filter((r) => !r.ok)
fs.writeFileSync(path.join(OUT, 'strip-run.txt'), results.map((r) => `${r.ok ? 'PASS' : 'FAIL'} ${r.name}${r.detail ? ' — ' + r.detail : ''}`).join('\n') + `\n\n${results.length - failed.length} of ${results.length} passed\n`)
console.log(`${results.length - failed.length} of ${results.length} passed`)
process.exit(failed.length ? 1 : 0)
