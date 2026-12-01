// F109 REQ-01 · «Editar série»: each album of the list «Álbuns da série» moves up and down, in a real browser, on the BUILT site of the
// branch. On the computer (1280): the grip, the place and the two arrows of each row, the keyboard (Enter on an arrow, the focus stays on the
// album that moved, the region a screen reader hears), a drag with the mouse, «Cancelar» (nothing written, the order of before when the
// window opens again) and «Salvar alterações» (ONE write of the series, with the new order). On the phone (390): the arrows by a tap, each
// at least 44 by 44 px, no grip, nothing spilling sideways.
// The series is a document of the in-memory stand-in of Firestore and the albums on the screen are put in the stores as a load leaves them
// (the load itself is switched off: it would ask the catalog). The save is the app's own: its write lands in the stand-in, where it is read.
// The app may write the series on its own while the window is open (what it learned of each album, kept in the series; it carries no name
// and the order the series has): the writes of the WINDOW are the ones that carry the name of the series, and those are the ones counted.
//   DIST=<built site> OUT=<folder for the captures> [ENGINES=chromium,webkit] node reports/evidence/F109/reorder-albums-proof.mjs
// SAFETY (the network layer of reports/evidence/F107/album-under-track-proof.mjs, unchanged): Apple and Spotify hosts and every non-http
// scheme are ABORTED; production Firebase is never reached (in-memory stand-ins, a stand-in guest); headless browsers only; the server closes at the end.
import { chromium, webkit } from '@playwright/test'
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { firestoreStub } from './firestoreStub.mjs'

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
const TITLES = ['Jailbreak', 'Black Rose: A Rock Legend', LONG, 'Nightlife']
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
  const shot = (state) => page.screenshot({ path: path.join(OUT, `edit-series-${tag}-${state}.jpg`), type: 'jpeg', quality: 80 }).catch((e) => console.log('shot failed', String(e).slice(0, 120)))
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

    // ---- the window as it opens
    await openWindow()
    const opened = await read('opened')
    await shot('opened')
    say(`${tag} · the window opens with the albums in the order of the series`, JSON.stringify(opened.order) === JSON.stringify(shown(TITLES)), opened.order.map((t) => t.slice(0, 30)).join(' | '))
    say(`${tag} · every album has its two arrows, each with a name`, opened.rows.every((r) => r.up && r.down && r.up.name === `Subir ${r.text.replace('Thin Lizzy - ', '')}` && r.down.name === `Descer ${r.text.replace('Thin Lizzy - ', '')}`), opened.rows.map((r) => `${r.up?.name?.slice(0, 22)} / ${r.down?.name?.slice(0, 22)}`).join(' · '))
    say(`${tag} · the first cannot go up and the last cannot go down`, opened.rows.map((r) => `${r.up.off}${r.down.off}`).join(' ') === 'truefalse falsefalse falsefalse falsetrue', opened.rows.map((r) => `${r.up.off}/${r.down.off}`).join(' '))
    say(`${tag} · the arrow that goes down points down`, opened.rows.every((r) => r.downTurned), '')
    if (phone) {
      say(`${tag} · on the phone every button of a row is at least 44 by 44 px`, opened.rows.every((r) => [r.up, r.down, r.remove].every((b) => b.w >= 44 && b.h >= 44)), opened.rows.map((r) => [r.up, r.down, r.remove].map((b) => `${b.w}x${b.h}`).join(',')).join(' · '))
      say(`${tag} · on the phone the row has no grip and is not dragged`, opened.rows.every((r) => !r.grip && r.draggable === null && r.pos === null), '')
    } else {
      say(`${tag} · on the computer every row has a grip, its place and can be dragged`, opened.rows.every((r, i) => r.grip && r.grip.w >= 16 && r.pos === String(i + 1) && r.draggable === 'true'), opened.rows.map((r) => `${r.pos}:${r.grip?.w}x${r.grip?.h}`).join(' '))
      say(`${tag} · on the computer the arrows are 32 by 32 px, side by side, before the ×`, opened.rows.every((r) => r.up.w === 32 && r.up.h === 32 && r.down.w === 32 && r.down.x >= r.up.right && r.remove.x >= r.down.right && Math.abs(r.up.y - r.down.y) <= 1), opened.rows.map((r) => `${r.up.x},${r.down.x},${r.remove.x}`).join(' '))
    }
    say(`${tag} · the buttons do not sit one on another and stay inside their row`, opened.rows.every((r) => r.up.right <= r.down.x + 1 && r.down.right <= r.remove.x + 1 && r.remove.right <= r.row.right + 1 && r.up.y >= r.row.y - 1 && r.up.y + r.up.h <= r.row.y + r.row.h + 1), opened.rows.map((r) => `row ${r.row.w}x${r.row.h}`).join(' '))
    say(`${tag} · nothing spills sideways`, opened.sideways <= 0 && opened.spill.length === 0, `${opened.sideways} ${opened.spill.join(',')}`)
    say(`${tag} · the region a screen reader hears is on the page, silent and out of sight`, opened.said && opened.said.live === 'polite' && opened.said.text === '' && !opened.said.seen, JSON.stringify(opened.said))

    // ---- one place down, one place up
    if (phone) await page.tap(BTN('move-down', 0))
    else { await page.focus(BTN('move-down', 0)); await page.keyboard.press('Enter') }
    const down = await read('moved-down')
    await shot('moved-down')
    say(`${tag} · ${phone ? 'a tap on' : 'Enter on'} the arrow moves the first album one place down`, JSON.stringify(down.order) === JSON.stringify(shown([TITLES[1], TITLES[0], TITLES[2], TITLES[3]])), down.order.map((t) => t.slice(13, 30)).join(' | '))
    say(`${tag} · the focus stays on the album that moved, on the same arrow`, down.focus === 'move-down · Descer Jailbreak · row 1', down.focus)
    say(`${tag} · a screen reader hears the album and its new place`, down.said.text === 'Jailbreak: posição 2 de 4', down.said.text)
    say(`${tag} · the album that moved is marked`, down.rows.map((r) => r.moved).join(',') === ',true,,', down.rows.map((r) => r.moved).join(','))
    if (!phone) {
      await page.keyboard.press('Space')
      await page.keyboard.press('Enter')
      const end = await read('keyboard-to-the-end')
      say(`${tag} · the keyboard alone takes the album to the end; there the focus goes to its other arrow`, JSON.stringify(end.order) === JSON.stringify(shown([TITLES[1], TITLES[2], TITLES[3], TITLES[0]])) && end.focus === 'move-up · Subir Jailbreak · row 3', `${end.order.map((t) => t.slice(13, 24)).join(' | ')} · ${end.focus}`)
      await page.keyboard.press('Enter'); await page.keyboard.press('Enter')
      const back = await read()
      say(`${tag} · and back up with the same key`, JSON.stringify(back.order) === JSON.stringify(shown([TITLES[1], TITLES[0], TITLES[2], TITLES[3]])) && back.focus === 'move-up · Subir Jailbreak · row 1', `${back.order.map((t) => t.slice(13, 24)).join(' | ')} · ${back.focus}`)
    }
    await press(BTN('move-up', 3))
    const up = await read('moved-up')
    say(`${tag} · the arrow up moves the last album one place up`, JSON.stringify(up.order) === JSON.stringify(shown([TITLES[1], TITLES[0], TITLES[3], TITLES[2]])) && up.said.text === 'Nightlife: posição 3 de 4', `${up.order.map((t) => t.slice(13, 24)).join(' | ')} · ${up.said.text}`)

    // ---- the drag (the computer)
    if (!phone) {
      await page.locator(ROW(3)).locator('.series-grip').dragTo(page.locator(ROW(0)).locator('.series-grip'))
      const dragged = await read('dragged')
      await shot('dragged')
      say(`${tag} · a drag by the grip puts the last album at the top, the others keep their order`, JSON.stringify(dragged.order) === JSON.stringify(shown([TITLES[2], TITLES[1], TITLES[0], TITLES[3]])) && dragged.said.text.endsWith('posição 1 de 4'), `${dragged.order.map((t) => t.slice(13, 24)).join(' | ')} · ${dragged.said.text.slice(-16)}`)
      say(`${tag} · the places are counted again after the drag`, dragged.rows.map((r) => r.pos).join('') === '1234', dragged.rows.map((r) => r.pos).join(''))
    }
    say(`${tag} · the window wrote nothing while the order changed`, seriesWrites().length === 0, String(seriesWrites().length))

    // ---- «Cancelar» discards
    await press('#edit-series-modal [data-action="close-modal"] >> nth=-1')
    await page.waitForSelector('#edit-series-modal', { state: 'detached', timeout: 5000 })
    await openWindow()
    const again = await read('after-cancel')
    say(`${tag} · «Cancelar» discards: nothing written, and the window opens again in the order of the series`, seriesWrites().length === 0 && JSON.stringify(again.order) === JSON.stringify(shown(TITLES)) && JSON.stringify(stub.get(DOC).albumQueries.map((q) => q.title)) === JSON.stringify(TITLES), `${seriesWrites().length} writes · ${again.order.map((t) => t.slice(13, 24)).join(' | ')}`)

    // ---- «Salvar alterações» keeps the order
    await press(BTN('move-down', 0))
    await press(BTN('move-up', 3))
    const wanted = [TITLES[1], TITLES[0], TITLES[3], TITLES[2]]
    const before = await read('before-save')
    await shot('before-save')
    await press('#edit-series-modal [data-action="save-series"]')
    await page.waitForSelector('#edit-series-modal', { state: 'detached', timeout: 10000 })
    await page.waitForTimeout(800)
    const writes = seriesWrites()
    const written = (writes[0]?.data.albumQueries ?? []).map((q) => q.title)
    say(`${tag} · «Salvar alterações» makes ONE write of the series, with the albums in the new order`, JSON.stringify(before.order) === JSON.stringify(shown(wanted)) && writes.length === 1 && JSON.stringify(written) === JSON.stringify(wanted), `${writes.length} write(s) · ${written.map((t) => t.slice(0, 11)).join(' | ')}`)
    const kept = await page.evaluate((sid) => window.albumSeriesStore.getSeries().find((s) => s.id === sid).albumQueries.map((q) => q.title), SID)
    say(`${tag} · the series in the app has the new order`, JSON.stringify(kept) === JSON.stringify(wanted), kept.map((t) => t.slice(0, 11)).join(' | '))
    await openWindow()
    const saved = await read('after-save')
    await shot('after-save')
    say(`${tag} · the window opens again in the saved order`, JSON.stringify(saved.order) === JSON.stringify(shown(wanted)), saved.order.map((t) => t.slice(13, 24)).join(' | '))
    say(`${tag} · no error of the page; Apple and Spotify never reached`, errors.length === 0 && !aborted.some((host) => /apple|spotify/.test(host)), `${errors.join(' | ')} aborted: ${[...new Set(aborted)].join(',')}`)
  } catch (error) {
    say(`${tag} · the run`, false, String(error).slice(0, 400))
    await shot('failed')
  } finally { await browser.close() }
}

for (const engine of WANTED) { await run(engine, 1280, 900); await run(engine, 390, 844) }
server.close()
fs.writeFileSync(path.join(OUT, 'reorder-albums-facts.json'), JSON.stringify(facts, null, 1))
const failed = results.filter((r) => !r.ok)
fs.writeFileSync(path.join(OUT, 'reorder-albums-run.txt'), results.map((r) => `${r.ok ? 'PASS' : 'FAIL'} ${r.name}${r.detail ? ' — ' + r.detail : ''}`).join('\n') + `\n\n${results.length - failed.length} of ${results.length} passed\n`)
console.log(`${results.length - failed.length} of ${results.length} passed`)
process.exit(failed.length ? 1 : 0)
