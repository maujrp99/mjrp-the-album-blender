// F128 · the inventory on the phone, «Transformar», in a real browser, on the BUILT site of the branch: someone who never chose a view sees the
// wall of covers (four a row, many on the first screen), one line on top and the views «Álbuns · Gêneros · Subgêneros · Valor» (Capas until 2026-12-20); a tap on a cover opens the
// sheet of the album, which changes the status; «Gêneros» shows sections; «Valor» shows the totals and the downloads; the computer is unchanged.
// The inventory is 40 documents of the in-memory stand-in of Firestore, read by the app itself.
//   DIST=<built site> OUT=<folder for the captures> [ENGINES=chromium,webkit] node reports/evidence/F128/wall-proof.mjs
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
  return [`${INV}/${id}`, { title, artist, year: 1970 + i, format: i % 2 ? 'vinyl' : 'cd', owned, albumId: id, genresWritten: GENRES[i % GENRES.length], albumData: { id, title, artist, coverUrl: cover(i) }, addedToInventory: new Date(2026, 0, 1 + i).toISOString() }]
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
  const shot = (state) => page.screenshot({ path: path.join(OUT, `wall-${tag}-${state}.jpg`), type: 'jpeg', quality: 80 }).catch((e) => console.log('shot failed', String(e).slice(0, 120)))
  try {
    await page.goto(SITE + '/inventory', { waitUntil: 'load' })
    await page.waitForSelector('[data-album-id="a39"]', { timeout: 40000 })
    await page.waitForTimeout(1500)
    if (!phone) {
      const computer = await page.evaluate(() => ({ wall: Boolean(document.querySelector('.inv-wall')), views: Boolean(document.querySelector('[data-wall-view]')), segments: document.querySelectorAll('[data-status-count]').length }))
      say(`${tag} · the computer keeps its screen: no wall, no views, the status segments`, !computer.wall && !computer.views && computer.segments >= 3, JSON.stringify(computer))
      await shot('computer')
    } else {
      const first = await page.evaluate(() => {
        const items = [...document.querySelectorAll('.inv-wall .inv-wall__item')]
        const seen = items.filter((item) => { const r = item.getBoundingClientRect(); return r.top >= 0 && r.bottom <= window.innerHeight })
        const row = new Set(items.slice(0, 8).map((item) => Math.round(item.getBoundingClientRect().top)))
        return { items: items.length, seen: seen.length, perRow: items.filter((item) => Math.round(item.getBoundingClientRect().top) === Math.round(items[0].getBoundingClientRect().top)).length, rows: row.size, views: [...document.querySelectorAll('[data-wall-view]')].map((b) => `${b.textContent.trim()}:${b.getAttribute('aria-pressed')}`), hero: document.querySelector('[data-role="inventory-hero"]')?.textContent.trim(), oneRow: !document.querySelector('#inventorySearch') && Boolean(document.querySelector('[data-role="inventory-hero"] [data-phone-action="actions"]')) && Boolean(document.querySelector('.inv-bar__row--views [data-phone-action="filters"]')) }
      })
      say(`${tag} · never chose: the wall of 40 covers, four a row, at least 16 whole on the first screen`, first.items === 40 && first.perRow === 4 && first.seen >= 16, JSON.stringify(first))
      say(`${tag} · as the prototype: «Acervo · N» with «⋯» beside it, one row of «Álbuns · Gêneros · Subgêneros · Valor» and Filtros, no search row`, first.views.join('|') === 'Álbuns:true|Gêneros:false|Subgêneros:false|Valor:null' && /^Acervo/.test(first.hero ?? '') && first.oneRow, `${first.views.join('|')} · ${first.hero}`)
      await shot('wall')
      await press('[data-album-id="a01"] .inv-wall__open')
      await page.waitForTimeout(600)
      const statusRow = page.locator('.sheet:not(.sheet--closing) .inv-action', { hasText: 'Situação' })
      say(`${tag} · a tap on a cover opens its sheet, with the status row`, await statusRow.count() === 1, await page.evaluate(() => document.querySelector('.sheet:not(.sheet--closing) .sheet__title')?.textContent))
      await shot('sheet')
      await statusRow.first().tap()
      await page.waitForTimeout(600)
      await shot('status')
      const wish = page.locator('.sheet:not(.sheet--closing) .inv-choices button', { hasText: 'Desejos' })
      if (await wish.count()) await wish.first().tap()
      await page.waitForTimeout(900)
      const mark = await page.evaluate(() => document.querySelector('[data-album-id="a01"]')?.dataset.status)
      say(`${tag} · the status changes from the sheet (Tenho → Desejo) and the cover shows it`, mark === 'wishlist', mark)
      await press('[data-wall-view="genre"]')
      await page.waitForTimeout(700)
      const genres = await page.evaluate(() => ({ cards: [...document.querySelectorAll('[data-genre-card]')].map((c) => c.dataset.genreCard), mosaic: document.querySelectorAll('[data-genre-card] .inv-genre-card__cover').length, covers: document.querySelectorAll('.inv-wall__item').length, slides: (() => { const row = document.querySelector('.inv-genre-cards'); return row ? row.scrollWidth > row.clientWidth : false })() }))
      say(`${tag} · «Gêneros»: a row of genre cards with mosaics that slides sideways, the wall under it`, genres.cards.length >= 3 && genres.mosaic >= 8 && genres.covers === 40 && genres.slides, JSON.stringify(genres))
      await press('[data-genre-card="pop"]')
      await page.waitForTimeout(600)
      const mpb = await page.evaluate(() => ({ covers: document.querySelectorAll('.inv-wall__item').length, pressed: document.querySelector('[data-genre-card="pop"]')?.getAttribute('aria-pressed'), card: parseInt(document.querySelector('[data-genre-card="pop"] .inv-genre-card__count')?.textContent ?? '0', 10) }))
      say(`${tag} · a tap on «Pop» filters the covers under it to Pop`, mpb.covers === mpb.card && mpb.covers > 0 && mpb.covers < 40 && mpb.pressed === 'true', JSON.stringify(mpb))
      await shot('genres')
      await shot('genre-pop')
      const sheetHasGenre = async () => {
        await press('[data-phone-action="filters"]')
        await page.waitForTimeout(600)
        const has = await page.evaluate(() => [...document.querySelectorAll('.sheet:not(.sheet--closing) .inv-sheet__heading')].some((h) => h.textContent.trim() === 'Gênero'))
        await page.keyboard.press('Escape')
        await page.waitForTimeout(600)
        return has
      }
      const onGenres = await sheetHasGenre()
      await press('[data-wall-view="subgenre"]')
      await page.waitForTimeout(700)
      const sub = await page.evaluate(() => ({ cards: [...document.querySelectorAll('[data-subgenre-card]')].map((c) => c.querySelector('.inv-genre-card__name')?.textContent), covers: document.querySelectorAll('.inv-wall__item').length, first: document.querySelector('[data-subgenre-card]')?.dataset.subgenreCard, count: parseInt(document.querySelector('[data-subgenre-card] .inv-genre-card__count')?.textContent ?? '0', 10) }))
      await press(`[data-subgenre-card="${sub.first}"]`)
      await page.waitForTimeout(600)
      const subCovers = await page.evaluate(() => document.querySelectorAll('.inv-wall__item').length)
      await shot('subgenre')
      say(`${tag} · «Subgêneros»: cards per subgenre; a tap filters the covers to its count`, sub.cards.length >= 2 && sub.covers === 40 && subCovers === sub.count && subCovers > 0, `${JSON.stringify(sub)} → ${subCovers}`)
      const onSub = await sheetHasGenre()
      await press('[data-wall-view="grid"]')
      await page.waitForTimeout(600)
      const onWall = await sheetHasGenre()
      say(`${tag} · «Filtros» has no Gênero group on Gêneros and Subgêneros, and has it on Álbuns`, !onGenres && !onSub && onWall, `genres ${onGenres}, subgenres ${onSub}, albums ${onWall}`)
      await press('[data-wall-view="value"]')
      await page.waitForTimeout(700)
      const value = await page.evaluate(() => { const panel = document.querySelector('.sheet:not(.sheet--closing) [data-role="value-panel"]'); return { sheet: document.querySelector('.sheet:not(.sheet--closing) .sheet__title')?.textContent, totals: Boolean(panel?.querySelector('#inventoryTotals')), downloads: ['downloadXlsxBtn', 'downloadCsvBtn'].filter((id) => panel?.querySelector('#' + id)).length, info: Boolean(panel?.querySelector('.inv-note--info svg')), covers: document.querySelectorAll('.inv-wall__item').length } })
      say(`${tag} · «Valor» opens a sheet over the wall: the totals, the two downloads and a note with the ℹ icon`, value.sheet === 'Valor do acervo' && value.totals && value.downloads === 2 && value.info && value.covers > 0, JSON.stringify(value))
      await shot('value')
      const [download] = await Promise.all([page.waitForEvent('download', { timeout: 10000 }), press('.sheet:not(.sheet--closing) [data-role="value-panel"] #downloadCsvBtn')])
      const file = path.join(OUT, `wall-${tag}.csv`)
      await download.saveAs(file)
      const lines = fs.readFileSync(file, 'utf8').split('\r\n').filter(Boolean)
      say(`${tag} · «Baixar CSV» from «Valor» gives the 40 albums`, lines.length === 41, `${download.suggestedFilename()} ${lines.length - 1} albums`)
      fs.rmSync(file)
    }
    say(`${tag} · no error of the page; Apple and Spotify never reached`, errors.length === 0 && !aborted.some((host) => /apple|spotify/.test(host)), `${errors.join(' | ')} aborted: ${[...new Set(aborted)].join(',')}`)
  } catch (error) {
    say(`${tag} · the run`, false, String(error).slice(0, 400))
    await shot('failed')
  } finally { await browser.close() }
}

for (const engine of WANTED) { await run(engine, 1280, 900); await run(engine, 390, 844) }
server.close()
const failed = results.filter((r) => !r.ok)
fs.writeFileSync(path.join(OUT, 'wall-run.txt'), results.map((r) => `${r.ok ? 'PASS' : 'FAIL'} ${r.name}${r.detail ? ' — ' + r.detail : ''}`).join('\n') + `\n\n${results.length - failed.length} of ${results.length} passed\n`)
console.log(`${results.length - failed.length} of ${results.length} passed`)
process.exit(failed.length ? 1 : 0)
