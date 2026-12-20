// F134 · the bar and the series heads of Album Series on the phone, in a real browser, on the BUILT site of the branch: the search field
// draws one box (the input has no box of its own inside it), the funnel draws its icon at full size, and the fold arrow of a series sits
// on the line of its name. 390 and 1280.
//   DIST=<built site> OUT=<folder> [ENGINES=chromium,webkit] [VIEW=grid|list] node reports/evidence/F134/albums-phone-proof.mjs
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
const SERIES = {
  [`${BASE}s-disc`]: { name: 'Discovery - 70s Heavy Blues & Arena Rock', albumQueries: [q('Cactus', 'Cactus', '123', 1970), q('Ramones', 'Ramones', '456', 1976), q('Cactus', 'Restrictions', '789', 1971)] },
  [`${BASE}s-vol5`]: { name: '70s Heavy Blues & Arena Rock Vol.5 - Transatlantic Arena & Boogie', albumQueries: [q('Ramones', 'Ramones', '456', 1976), q('Cactus', 'Cactus', '123', 1970)] },
  [`${BASE}s-punk`]: { name: 'Punk', albumQueries: [q('Ramones', 'Ramones', '456', 1976)] }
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


async function run(engine, width, height) {
  const tag = `${engine}-${width}`
  const phone = width < 600
  const browser = await ENGINES[engine].launch()
  const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', deviceScaleFactor: 2, locale: 'pt-BR', colorScheme: 'dark', serviceWorkers: 'block', ...(phone ? { hasTouch: true, isMobile: true } : {}) })
  const stub = firestoreStub(SERIES)
  const errors = []
  await ctx.addInitScript((mode) => { try { localStorage.setItem('albumblender:lang', 'pt'); localStorage.setItem('albumsViewMode', mode) } catch {} }, process.env.VIEW || 'compact')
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
  const shot = (state) => page.screenshot({ path: path.join(OUT, `albums-${tag}-${state}.jpg`), type: 'jpeg', quality: 82 }).catch((e) => console.log('shot failed', String(e).slice(0, 120)))
  try {
    await page.goto(`${SITE}/albums`, { waitUntil: 'load' })
    await page.waitForFunction(() => document.querySelectorAll('.series-group-header').length >= 3, null, { timeout: 45000 })
    await page.waitForTimeout(1500)
    await page.evaluate(() => document.fonts.ready)
    await shot('1-open')
    const bar = await page.evaluate(() => {
      const box = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)] }
      const field = document.querySelector('.fbar__field'); const input = document.getElementById('genericSearch')
      const funnel = document.getElementById('filtersButton'); const icon = funnel?.querySelector('svg')
      const cs = input ? getComputedStyle(input) : null
      return { field: box(field), input: box(input), inputBg: cs?.backgroundColor, inputRadius: cs?.borderTopLeftRadius, funnel: box(funnel), funnelIcon: box(icon) }
    })
    say(`${tag} · the search: the input lies inside its field, no box of its own`, bar.input && bar.field && bar.input[1] >= bar.field[1] && bar.input[1] + bar.input[3] <= bar.field[1] + bar.field[3] && /rgba\(0, 0, 0, 0\)|transparent/.test(bar.inputBg), JSON.stringify(bar))
    say(`${tag} · the funnel draws its icon at 16 px or more`, bar.funnelIcon && bar.funnelIcon[2] >= 16, JSON.stringify(bar))
    const shelf = await page.evaluate(() => {
      const g = document.querySelector('.series-group[data-series-id="s-disc"]')
      const track = g?.querySelector('.series-shelf__track')
      const tops = track ? [...track.children].map((c) => Math.round(c.getBoundingClientRect().top)) : []
      return { stack: g?.querySelectorAll('.series-stack__cover').length ?? 0, years: g?.querySelector('.series-group-header__years')?.textContent ?? null, cards: tops.length, oneRow: tops.length > 0 && tops.every((t) => t === tops[0]), slides: track ? track.scrollWidth > track.clientWidth : false, blend: Boolean(g?.querySelector(document.documentElement.clientWidth < 900 ? '.series-blend-phone' : '[data-action="blend-series"]')) }
    })
    say(`${tag} · a series row shows its covers stacked, the albums and the years, and the blender`, shelf.stack === 3 && shelf.years === ' · 1970–1976' && shelf.blend, JSON.stringify(shelf))
    say(`${tag} · an open series is a shelf: one row of covers that slides sideways`, shelf.cards === 3 && shelf.oneRow && (shelf.slides || !phone), JSON.stringify(shelf))
    // the bar answers the finger: nothing lies over its controls, and the funnel opens its sheet
    const hits = await page.evaluate(() => ['genericSearch', 'filtersButton', 'seriesFoldAll'].map((id) => {
      const el = document.getElementById(id); if (!el || !el.offsetParent) return [id, 'hidden']
      const r = el.getBoundingClientRect(); const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
      return [id, el === hit || el.contains(hit) ? 'ok' : (hit ? hit.tagName + '.' + hit.className : 'none')]
    }))
    say(`${tag} · nothing lies over the controls of the bar`, hits.every(([, v]) => v === 'ok' || v === 'hidden'), JSON.stringify(hits))
    const press = async (sel) => { const b = await page.locator(sel).boundingBox(); if (phone) await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); else await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await page.waitForTimeout(600) }
    await press('#filtersButton')
    const sheet = await page.evaluate(() => Boolean([...document.querySelectorAll('.sheet__panel, .fbar__panel, [role=dialog]')].find((e) => e.offsetParent && e.getBoundingClientRect().height > 40)))
    say(`${tag} · a tap on the funnel opens the filters`, sheet, String(sheet))
    await page.keyboard.press('Escape'); await page.waitForTimeout(600)
    if (phone) {
      const at = async () => { const b = await page.locator('.series-group[data-series-id="s-punk"] .series-group-header h2').boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await page.waitForTimeout(400) }
      await at()
      const turned = await page.evaluate(() => document.querySelector('.series-group[data-series-id="s-punk"]')?.classList.contains('is-folded'))
      say(`${tag} · a tap on the name of a series folds it`, turned === true, String(turned))
      await at()
    }
    // the fold, as a person uses it: «Collapse all», one series opened by its row, «Collapse all» again, one series turned twice
    const state = () => page.evaluate(() => Object.fromEntries([...document.querySelectorAll('.series-group[data-series-id]')].map((g) => [g.dataset.seriesId, g.classList.contains('is-folded')])))
    const allBtn = () => page.evaluate(() => { const b = document.getElementById('seriesFoldAll'); return { label: b?.getAttribute('aria-label'), pressed: b?.getAttribute('aria-pressed') } })
    const tapRow = async (id) => {
      const b = await page.locator(`.series-group[data-series-id="${id}"] .series-group-header h2`).boundingBox()
      if (phone) await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); else await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2)
      await page.waitForTimeout(400)
    }
    await press('#seriesFoldAll')
    const s1 = await state(); const b1 = await allBtn()
    say(`${tag} · «Collapse all» folds every series and turns into «Expand all»`, Object.values(s1).every(Boolean) && b1.pressed === 'true', JSON.stringify({ s1, b1 }))
    await page.evaluate(() => window.scrollTo(0, 0)); await shot('2-folded')
    await tapRow('s-punk')
    const s2 = await state(); const b2 = await allBtn()
    say(`${tag} · a row opens its own series only`, s2['s-punk'] === false && s2['s-disc'] === true && s2['s-vol5'] === true, JSON.stringify({ s2, b2 }))
    await press('#seriesFoldAll')
    const s3 = await state(); const b3 = await allBtn()
    say(`${tag} · with one open, the bar's button folds them all again`, Object.values(s3).every(Boolean), JSON.stringify({ s3, b3 }))
    await press('#seriesFoldAll')
    const s4 = await state()
    say(`${tag} · «Expand all» opens every series`, Object.values(s4).every((v) => v === false), JSON.stringify(s4))
    await tapRow('s-disc'); const s5 = await state(); await tapRow('s-disc'); const s6 = await state()
    say(`${tag} · one row folds and opens its series again`, s5['s-disc'] === true && s6['s-disc'] === false && s5['s-punk'] === false, JSON.stringify({ s5, s6 }))
    await press('#seriesFoldAll')
    const heads = await page.evaluate(() => [...document.querySelectorAll('.series-group-header')].slice(0, 3).map((h) => {
      const r = (el) => el ? el.getBoundingClientRect() : null
      const a = r(h.querySelector('.series-fold, [data-action="fold-series"], .series-group-header__title button')); const n = r(h.querySelector('h2'))
      return a && n ? { arrowTop: Math.round(a.top), arrowBottom: Math.round(a.bottom), nameTop: Math.round(n.top), sameLine: a.bottom > n.top && a.top < n.bottom } : null
    }))
    say(`${tag} · the arrow of each series sits on the line of its name`, heads.length > 0 && heads.every((h) => h && h.sameLine), JSON.stringify(heads))
    say(`${tag} · no page error`, errors.length === 0, errors.join(' | '))
  } catch (error) {
    say(`${tag} · the run`, false, String(error).slice(0, 400))
    await shot('error')
  } finally {
    await browser.close()
  }
}

const SIZES = (process.env.SIZES ?? '390x844,1280x900').split(',').map((s) => s.split('x').map(Number))
for (const engine of WANTED) { for (const [w, h] of SIZES) await run(engine, w, h) }
server.close()
const failed = results.filter((r) => !r.ok)
fs.writeFileSync(path.join(OUT, 'albums-phone-run.txt'), results.map((r) => `${r.ok ? 'PASS' : 'FAIL'} ${r.name}${r.detail ? ' — ' + r.detail : ''}`).join('\n') + `\n${results.length - failed.length} of ${results.length} passed\n`)
console.log(`${results.length - failed.length} of ${results.length} passed`)
process.exit(failed.length ? 1 : 0)
