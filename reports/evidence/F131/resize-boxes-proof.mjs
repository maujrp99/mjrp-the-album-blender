// F131 · «Editar série»: the bar under «Álbuns da série» (computer) and the bar under the album cards (computer and phone) make each box
// taller or shorter, by a drag of the mouse or the finger, by the keyboard, and the size is kept when the window opens again; a double click
// goes back. In a real browser, on the BUILT site of the branch, with the network layer of reports/evidence/F109/reorder-albums-proof.mjs
// (Apple and Spotify ABORTED, production Firebase never reached, headless only). Nothing is written.
//   DIST=<built site> OUT=<folder for the captures> [ENGINES=chromium,webkit] node reports/evidence/F131/resize-boxes-proof.mjs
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

const SID = 'proof-series'
const DOC = `artifacts/mjrp-albums/users/guest-uid/curator/data/series/${SID}`
const LONG = 'Live and Dangerous: The Complete Recordings of the Hammersmith Odeon and Toronto Nights (Super Deluxe Edition)'
const TITLES = ['Jailbreak', 'Black Rose: A Rock Legend', LONG, 'Nightlife', 'Fighting', 'Johnny the Fox', 'Bad Reputation', 'Chinatown', 'Renegade', 'Thunder and Lightning', 'Vagabonds of the Western World', 'Shades of a Blue Orphanage', 'Thin Lizzy']
const QUERIES = TITLES.map((title) => ({ artist: 'Thin Lizzy', title }))
const shown = (titles) => titles.map((title) => `Thin Lizzy - ${title}`)

/** The series and its albums in the stores, as a load leaves them; the load itself is off (it would ask the catalog). */
const WORLD = ({ sid, queries }) => {
  const series = [{ id: sid, name: 'Thin Lizzy', createdAt: new Date(2026, 0, 10), albumQueries: queries }]
  window.albumLoadService.load = () => {}
  window.albumLoadService.refreshSource = () => {}
  window.albumSeriesStore.setSeries(series)
  window.albumLoadStore.setSeriesOrder([sid])
  const albums = queries.map((q, j) => ({ id: `${sid}-${j}`, title: q.title, artist: q.artist, year: String(1976 + j), releaseDate: `${1976 + j}-01-01`, type: 'Album', coverUrl: '', tracks: [], seriesIds: [sid], getTracks: () => [] }))
  window.albumLoadStore.setSeriesEntries(sid, queries.map((q, j) => ({ key: `${q.artist} - ${q.title}`.toLowerCase(), seriesId: sid, query: q, status: 'found', error: null, album: albums[j], enrichment: { acclaim: 'empty', popularity: 'empty', userRanking: 'not-connected' } })))
  window.albumsStore.setAlbumsBySeries({ ALL_SERIES_VIEW: albums })
  window.albumLoadStore.flush()
}

/** What the window shows and measures, read in the page. */
const readWindow = () => {
  const box = (el) => { const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), right: Math.round(r.right) } }
  const win = document.getElementById('edit-series-modal')
  if (!win) return null
  const active = document.activeElement
  const rows = [...win.querySelectorAll('[data-album-row]')].map((row) => {
    const up = row.querySelector('[data-action="move-up"]')
    const down = row.querySelector('[data-action="move-down"]')
    const remove = row.querySelector('[data-action="remove-album"]')
    const grip = row.querySelector('.series-grip')
    return {
      text: row.querySelector(':scope > span').textContent, pos: row.querySelector('.series-pos')?.textContent ?? null, draggable: row.getAttribute('draggable'), moved: row.getAttribute('data-moved'),
      row: box(row), grip: grip ? box(grip) : null, up: up ? { ...box(up), off: up.disabled, name: up.getAttribute('aria-label') } : null, down: down ? { ...box(down), off: down.disabled, name: down.getAttribute('aria-label') } : null, remove: box(remove),
      downTurned: down ? getComputedStyle(down.querySelector('svg')).transform !== 'none' : null,
    }
  })
  const said = win.querySelector('[data-series-said]')
  const panel = win.querySelector('.app-modal__panel') ?? win
  return {
    rows, order: rows.map((r) => r.text),
    said: said ? { text: said.textContent, live: said.getAttribute('aria-live'), seen: said.getBoundingClientRect().width > 2 } : null,
    focus: active && active !== document.body ? `${active.getAttribute('data-action') ?? active.tagName.toLowerCase()} · ${active.getAttribute('aria-label') ?? ''} · row ${[...win.querySelectorAll('[data-album-row]')].indexOf(active.closest('[data-album-row]'))}` : 'the page',
    spill: [...win.querySelectorAll('[data-album-row], [data-album-row] *')].filter((el) => { const r = el.getBoundingClientRect(); const p = panel.getBoundingClientRect(); return r.width > 1 && (r.right > Math.min(window.innerWidth, p.right) + 1 || r.left < Math.max(0, p.left) - 1) }).slice(0, 6).map((el) => `${el.tagName.toLowerCase()}.${String(el.className.baseVal ?? el.className).split(' ')[0]} ${Math.round(el.getBoundingClientRect().right)}`),
    sideways: document.documentElement.scrollWidth - window.innerWidth,
  }
}

const facts = {}
async function run(engine, width, height) {
  const tag = `${engine}-${width}`
  const phone = width < 600
  const browser = await ENGINES[engine].launch()
  const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', deviceScaleFactor: 1, locale: 'pt-BR', colorScheme: 'dark', serviceWorkers: 'block', ...(phone ? { hasTouch: true } : {}) })
  const stub = firestoreStub({ [DOC]: { name: 'Thin Lizzy', albumQueries: QUERIES } })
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
  page.on('dialog', (dialog) => (dialog.type() === 'beforeunload' ? dialog.accept() : dialog.dismiss()).catch(() => {}))
  const press = (selector) => (phone ? page.tap(selector) : page.click(selector))
  const read = async (state) => { await page.waitForTimeout(250); const f = await page.evaluate(readWindow); if (state) facts[tag] = { ...(facts[tag] ?? {}), [state]: f }; return f }
  const shot = (state) => page.screenshot({ path: path.join(OUT, `resize-${tag}-${state}.jpg`), type: 'jpeg', quality: 80 }).catch((e) => console.log('shot failed', String(e).slice(0, 120)))
  const seriesWrites = () => stub.log.filter((entry) => entry.write === DOC && 'name' in entry.data)
  const openWindow = async () => {
    if (phone) { await page.tap(`.series-more[data-series-id="${SID}"]`); await page.waitForTimeout(500); await page.tap('.sheet button:has-text("Editar série")') }
    else await page.click(`[data-action="edit-series"][data-series-id="${SID}"]`)
    await page.waitForSelector('#edit-series-modal [data-album-row]', { timeout: 10000 })
    await page.waitForTimeout(500)
  }
  const ROW = (n) => `#edit-series-modal [data-album-row] >> nth=${n}`
  const BTN = (action, n) => `#edit-series-modal [data-action="${action}"] >> nth=${n}`
  try {
    await page.goto(SITE + '/albums', { waitUntil: 'load' })
    await page.waitForFunction(() => window.albumLoadService && window.albumLoadStore && window.albumSeriesStore && window.albumsStore && document.querySelector('#series-grid-mount'), null, { timeout: 40000 })
    await page.waitForTimeout(1500)
    await page.evaluate(WORLD, { sid: SID, queries: QUERIES })
    await page.waitForTimeout(2000)
    await page.evaluate(() => document.fonts.ready)

    const heights = () => page.evaluate(() => {
      const h = (s) => { const el = document.querySelector(s); return el ? Math.round(el.getBoundingClientRect().height) : null }
      return { albums: h('#edit-series-modal [data-series-albums]'), grid: h('#edit-series-modal [data-picker-grid]'), albumsBar: Boolean(document.querySelector('[data-resize-handle="series-albums"]')), gridBar: Boolean(document.querySelector('[data-resize-handle="picker-grid"]')), sideways: document.documentElement.scrollWidth - window.innerWidth }
    })
    const dragBar = async (name, dy) => {
      const bar = page.locator(`[data-resize-handle="${name}"]`)
      await bar.scrollIntoViewIfNeeded()
      const b = await bar.boundingBox()
      const x = b.x + b.width / 2, y = b.y + b.height / 2
      if (phone) {
        const cdp = await ctx.newCDPSession(page)
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
        for (let i = 1; i <= 8; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y + (dy * i) / 8 }] })
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      } else {
        await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x, y + dy, { steps: 8 }); await page.mouse.up()
      }
      await page.waitForTimeout(300)
    }

    await openWindow()
    const opened = await heights()
    await shot('opened')
    if (phone) say(`${tag} · the phone: the album list flows in the sheet (no bar), the cards have their bar`, !opened.albumsBar && opened.gridBar, JSON.stringify(opened))
    else say(`${tag} · the window opens at the sizes of before (list 200 px, cards up to 320 px) with the two bars`, opened.albums === 200 && opened.albumsBar && opened.gridBar, JSON.stringify(opened))

    if (!phone) {
      await dragBar('series-albums', 220)
      const taller = await heights()
      await shot('albums-taller')
      say(`${tag} · dragging the bar of the list 220 px down makes the list 220 px taller`, Math.abs(taller.albums - 420) <= 4, JSON.stringify(taller))
      await page.focus('[data-resize-handle="series-albums"]')
      await page.keyboard.press('ArrowUp')
      await page.waitForTimeout(200)
      const key = await heights()
      say(`${tag} · ↑ on the bar makes the list 40 px shorter`, Math.abs(key.albums - (taller.albums - 40)) <= 2, JSON.stringify(key))
    }
    await dragBar('picker-grid', 260)
    const grid = await heights()
    await shot('cards-taller')
    say(`${tag} · dragging the bar of the cards down makes their area taller (it is at least 160 px and holds what was dragged)`, grid.grid >= 160 + 200, JSON.stringify(grid))
    say(`${tag} · nothing spills sideways`, grid.sideways <= 0, String(grid.sideways))

    const cancel = page.locator('#edit-series-modal .app-modal__footer [data-action="close-modal"]')
    if (phone) await cancel.tap(); else await cancel.click()
    await page.waitForSelector('#edit-series-modal', { state: 'detached', timeout: 5000 })
    await openWindow()
    const again = await heights()
    await shot('opened-again')
    say(`${tag} · the window opens again at the sizes the person left`, Math.abs(again.grid - grid.grid) <= 2 && (phone || Math.abs(again.albums - grid.albums) <= 2), JSON.stringify(again))
    if (!phone) {
      await page.dblclick('[data-resize-handle="series-albums"]')
      await page.waitForTimeout(200)
      const back = await heights()
      say(`${tag} · a double click on the bar takes the list back to its own size`, back.albums === 200, JSON.stringify(back))
    }
    const writes = seriesWrites()
    say(`${tag} · nothing was written; no error of the page; Apple and Spotify never reached`, writes.length === 0 && errors.length === 0 && !aborted.some((host) => /apple|spotify/.test(host)), `${writes.length} writes ${errors.join(' | ')} aborted: ${[...new Set(aborted)].join(',')}`)
  } catch (error) {
    say(`${tag} · the run`, false, String(error).slice(0, 400))
    await shot('failed')
  } finally { await browser.close() }
}

for (const engine of WANTED) { await run(engine, 1280, 900); await run(engine, 390, 844) }
server.close()
const failed = results.filter((r) => !r.ok)
fs.writeFileSync(path.join(OUT, 'resize-boxes-run.txt'), results.map((r) => `${r.ok ? 'PASS' : 'FAIL'} ${r.name}${r.detail ? ' — ' + r.detail : ''}`).join('\n') + `\n\n${results.length - failed.length} of ${results.length} passed\n`)
console.log(`${results.length - failed.length} of ${results.length} passed`)
process.exit(failed.length ? 1 : 0)
