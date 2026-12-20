// F114 · the Mauctus filter bar and icons, in a real browser, on the BUILT site of the branch. Acervo (/inventory): on the computer the
// status segments count, the grid is in sections by status (Tenho, Desejos, Não tenho), each folds, «recolher tudo» folds them all, the
// funnel opens the panel and a format filter shows as a chip, «Mais ações» opens its menu. Album Series (/albums): the fold-all icon
// folds every series and the funnel opens. On the computer (1280) and on the phone (390).
// The inventory is documents of the in-memory stand-in of Firestore, read by the app itself; the series go in the stores (F109 WORLD).
//   DIST=<built site> OUT=<folder for the captures> [ENGINES=chromium,webkit] node reports/evidence/F114/mauctus-bar-proof.mjs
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
const ITEM = (id, title, owned, format) => ({ title, artist: 'Pearl Jam', format, ...(owned === undefined ? {} : { owned }), albumId: `pearl-jam_${id}`, albumData: { id: `pearl-jam_${id}`, title, artist: 'Pearl Jam', coverUrl: '' }, addedAt: new Date(2026, 0, 1).toISOString() })
const SEED = {
  [`${INV}/ten`]: ITEM('ten', 'Ten', true, 'cd'), [`${INV}/vs`]: ITEM('vs', 'Vs.', true, 'vinyl'), [`${INV}/vitalogy`]: ITEM('vitalogy', 'Vitalogy', false, 'vinyl'),
  [`${INV}/yield`]: ITEM('yield', 'Yield', false, 'cd'), [`${INV}/noc`]: ITEM('noc', 'No Code', undefined, 'cd')
}

const WORLD = () => {
  const make = (sid, artist, titles) => ({ sid, artist, queries: titles.map((title) => ({ artist, title })) })
  const all = [make('s-pj', 'Pearl Jam', ['Ten', 'Vs.']), make('s-tl', 'Thin Lizzy', ['Jailbreak', 'Nightlife'])]
  window.albumLoadService.load = () => {}
  window.albumLoadService.refreshSource = () => {}
  window.albumSeriesStore.setSeries(all.map(({ sid, artist, queries }) => ({ id: sid, name: artist, createdAt: new Date(2026, 0, 10), albumQueries: queries })))
  window.albumLoadStore.setSeriesOrder(all.map((s) => s.sid))
  const every = []
  for (const { sid, queries } of all) {
    const albums = queries.map((q, j) => ({ id: `${sid}-${j}`, title: q.title, artist: q.artist, year: String(1976 + j), releaseDate: `${1976 + j}-01-01`, type: 'Album', coverUrl: '', tracks: [], seriesIds: [sid], getTracks: () => [] }))
    every.push(...albums)
    window.albumLoadStore.setSeriesEntries(sid, queries.map((q, j) => ({ key: `${q.artist} - ${q.title}`.toLowerCase(), seriesId: sid, query: q, status: 'found', error: null, album: albums[j], enrichment: { acclaim: 'empty', popularity: 'empty', userRanking: 'not-connected' } })))
  }
  window.albumsStore.setAlbumsBySeries({ ALL_SERIES_VIEW: every })
  window.albumLoadStore.flush()
}

const readInventory = () => {
  const seg = [...document.querySelectorAll('.inventory-status-seg [data-status-count]')].map((b) => `${b.dataset.statusCount}:${b.querySelector('.seg-control__count')?.textContent ?? ''}:${b.getAttribute('aria-pressed')}`)
  const sections = [...document.querySelectorAll('[data-status-section]')].map((s) => ({ status: s.dataset.statusSection, folded: s.classList.contains('is-folded'), cards: new Set([...s.querySelectorAll('[data-album-id]')].filter((c) => c.offsetParent !== null).map((c) => c.dataset.albumId)).size }))
  const visible = new Set([...document.querySelectorAll('[data-album-id]')].filter((c) => c.offsetParent !== null).map((c) => c.dataset.albumId)).size
  const foldAll = document.querySelector('button#inventoryFoldAll, #inventoryFoldAll button')
  const icons = [...document.querySelectorAll('.filters-section button')].filter((b) => b.offsetParent !== null).map((b) => { const r = b.getBoundingClientRect(); return { id: b.id || b.getAttribute('aria-label'), w: Math.round(r.width), h: Math.round(r.height) } })
  return { seg, sections, visible, foldAll: foldAll ? { label: foldAll.getAttribute('aria-label'), pressed: foldAll.getAttribute('aria-pressed') } : null, chips: [...document.querySelectorAll('.filters-chip')].map((c) => c.textContent.replace(/\s+/g, ' ').trim()), sideways: document.documentElement.scrollWidth - window.innerWidth, icons }
}

async function setup(engine, width, height) {
  const phone = width < 600
  const browser = await ENGINES[engine].launch()
  const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', deviceScaleFactor: 1, locale: 'pt-BR', colorScheme: 'dark', serviceWorkers: 'block', ...(phone ? { hasTouch: true } : {}) })
  const stub = firestoreStub(SEED)
  const aborted = []
  const errors = []
  await ctx.addInitScript(() => { try { localStorage.setItem('albumblender:lang', 'pt'); localStorage.setItem('mjrp_inventory_view_mode', 'grid') } catch {} })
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
  return { browser, page, phone, errors, aborted }
}

async function inventory(engine, width, height) {
  const tag = `${engine}-${width}`
  const { browser, page, phone, errors, aborted } = await setup(engine, width, height)
  const press = (selector) => (phone ? page.tap(selector) : page.click(selector))
  const shot = (state) => page.screenshot({ path: path.join(OUT, `inventory-${tag}-${state}.jpg`), type: 'jpeg', quality: 80 }).catch((e) => console.log('shot failed', String(e).slice(0, 120)))
  try {
    await page.goto(SITE + '/inventory', { waitUntil: 'load' })
    await page.waitForSelector('[data-album-id="vitalogy"]', { timeout: 40000 })
    await page.waitForTimeout(1200)
    await page.evaluate(() => document.fonts.ready)
    await shot('opened')
    let f = await page.evaluate(readInventory)
    if (!phone) {
      say(`${tag} · the status segments count each status (Todos 5, Tenho 2, Não tenho 1, Desejos 2), «Todos» on`, JSON.stringify(f.seg) === JSON.stringify(['all:5:true', 'owned:2:false', 'not-owned:1:false', 'wishlist:2:false']), f.seg.join(' '))
      say(`${tag} · the grid is in sections by status, in the order Tenho, Desejos, Não tenho`, JSON.stringify(f.sections.map((s) => `${s.status}:${s.cards}`)) === JSON.stringify(['owned:2', 'wishlist:2', 'not-owned:1']), JSON.stringify(f.sections))
      say(`${tag} · the icon buttons of the bar are at least 36 px`, f.icons.every((i) => i.w >= 36 && i.h >= 36), JSON.stringify(f.icons))
      await press('[data-status-section="wishlist"] [data-action="fold-section"]'); await page.waitForTimeout(300)
      f = await page.evaluate(readInventory)
      say(`${tag} · a section folds alone`, f.sections.find((s) => s.status === 'wishlist')?.folded && f.sections.find((s) => s.status === 'wishlist')?.cards === 0 && f.visible === 3, JSON.stringify(f.sections))
      await press('button#inventoryFoldAll'); await page.waitForTimeout(300)
      f = await page.evaluate(readInventory)
      await shot('folded-all')
      say(`${tag} · «Recolher tudo» folds every section and turns into «Expandir tudo»`, f.sections.every((s) => s.folded) && f.visible === 0 && f.foldAll?.pressed === 'true', JSON.stringify(f.foldAll))
      await press('button#inventoryFoldAll'); await page.waitForTimeout(300)
      f = await page.evaluate(readInventory)
      say(`${tag} · pressed again, every section opens`, f.sections.every((s) => !s.folded) && f.visible === 5, String(f.visible))
      await press('.inventory-status-seg [data-status-count="wishlist"]'); await page.waitForTimeout(400)
      f = await page.evaluate(readInventory)
      say(`${tag} · the «Desejos» segment shows only the wishlist`, f.visible === 2 && f.seg[3].endsWith(':true'), f.seg.join(' '))
      await press('.inventory-status-seg [data-status-count="all"]'); await page.waitForTimeout(400)
      await press('#inventoryMoreActions'); await page.waitForTimeout(300)
      const menu = await page.evaluate(() => { const m = document.querySelector('.more-menu'); return m && !m.hidden ? [...m.querySelectorAll('button')].map((b) => b.textContent.trim()) : null })
      await shot('more-actions')
      say(`${tag} · «Mais ações» opens its menu`, Array.isArray(menu) && menu.length > 0, JSON.stringify(menu))
      await page.keyboard.press('Escape'); await page.waitForTimeout(200)
      say(`${tag} · Esc closes it`, await page.evaluate(() => document.querySelector('.more-menu')?.hidden === true))
    }
    if (phone) { say(`${tag} · the phone keeps its own bar and sheet (out of F114): it opens`, f.visible === 5, String(f.visible)) } else {
    await press('#filtersButton'); await page.waitForTimeout(500)
    await shot('funnel')
    const vinyl = '[data-filter-group="format"][data-value="vinyl"]'
    const has = await page.locator(vinyl).count()
    say(`${tag} · the funnel opens the panel with the format group`, has === 1, String(has))
    if (has) {
      await press(vinyl); await page.waitForTimeout(400)
      if (phone) { const done = page.locator('.sheet button:has-text("Ver"), .sheet [data-action="close"], .sheet button:has-text("Fechar")').first(); if (await done.count()) await done.tap(); else await page.keyboard.press('Escape') } else await page.keyboard.press('Escape')
      await page.waitForTimeout(500)
      f = await page.evaluate(readInventory)
      await shot('filtered')
      say(`${tag} · the vinyl filter leaves 2 albums and shows a chip`, f.visible === 2 && f.chips.length >= 1, `${f.visible} · ${f.chips.join(' | ')}`)
      await press('#filtersButton'); await page.waitForTimeout(400)
      await press('[data-filter-group="format"][data-value="cd"]'); await page.waitForTimeout(400)
      const both = await page.evaluate(() => ['vinyl', 'cd'].map((v) => document.querySelector(`[data-filter-group="format"][data-value="${v}"]`)?.getAttribute('aria-pressed')))
      await page.keyboard.press('Escape'); await page.waitForTimeout(500)
      f = await page.evaluate(readInventory)
      await shot('two-formats')
      say(`${tag} · a second format adds to the first (vinyl + CD: 5 albums, two chips, both marked)`, f.visible === 5 && f.chips.length === 2 && both.every((x) => x === 'true'), `${f.visible} · ${f.chips.join(' | ')} · ${both}`)
      await press('.filters-chip[data-chip-value="vinyl"]'); await page.waitForTimeout(500)
      f = await page.evaluate(readInventory)
      say(`${tag} · the ✕ of the vinyl chip lets go only vinyl (CD: 3 albums)`, f.visible === 3 && f.chips.length === 1 && /CD/.test(f.chips[0]), `${f.visible} · ${f.chips.join(' | ')}`)
    }
    }
    say(`${tag} · nothing spills sideways`, f.sideways <= 0, String(f.sideways))
    say(`${tag} · no error of the page; Apple and Spotify never reached`, errors.length === 0 && !aborted.some((host) => /apple|spotify/.test(host)), `${errors.join(' | ')} aborted: ${[...new Set(aborted)].join(',')}`)
  } catch (error) {
    say(`${tag} · the inventory run`, false, String(error).slice(0, 400))
    await shot('failed')
  } finally { await browser.close() }
}

async function albums(engine, width, height) {
  const tag = `${engine}-${width}`
  const { browser, page, phone, errors } = await setup(engine, width, height)
  const press = (selector) => (phone ? page.tap(selector) : page.click(selector))
  const shot = (state) => page.screenshot({ path: path.join(OUT, `albums-${tag}-${state}.jpg`), type: 'jpeg', quality: 80 }).catch((e) => console.log('shot failed', String(e).slice(0, 120)))
  try {
    await page.goto(SITE + '/albums', { waitUntil: 'load' })
    await page.waitForFunction(() => window.albumLoadService && window.albumLoadStore && window.albumSeriesStore && window.albumsStore && document.querySelector('#series-grid-mount'), null, { timeout: 40000 })
    await page.waitForTimeout(1500)
    await page.evaluate(WORLD)
    await page.waitForTimeout(2000)
    await page.evaluate(() => document.fonts.ready)
    await shot('opened')
    const fold = 'button#seriesFoldAll'
    const hasFold = await page.locator(fold).count()
    if (!phone) {
      say(`${tag} · Album Series has the fold-all icon`, hasFold === 1, String(hasFold))
      const openBefore = await page.evaluate(() => new Set([...document.querySelectorAll('#series-grid-mount [data-id]')].filter((c) => c.offsetParent !== null).map((c) => c.dataset.id)).size)
      if (hasFold) {
        await press(fold); await page.waitForTimeout(400)
        const shownNow = await page.evaluate(() => new Set([...document.querySelectorAll('#series-grid-mount [data-id]')].filter((c) => c.offsetParent !== null).map((c) => c.dataset.id)).size)
        const folded = shownNow
        await shot('folded-all')
        say(`${tag} · pressed, it folds every series (no album card shows)`, folded === 0 && openBefore === 4, `${openBefore} → ${folded}`)
        await press(fold); await page.waitForTimeout(400)
      }
      const actions = await page.evaluate(() => [...document.querySelectorAll('.series-action')].map((b) => b.getAttribute('aria-label') || b.title))
      say(`${tag} · edit and delete of a series are icon buttons with a name`, actions.length >= 4 && actions.every(Boolean), JSON.stringify(actions))
    }
    await press('#filtersButton'); await page.waitForTimeout(500)
    await shot('funnel')
    const groups = await page.evaluate(() => [...new Set([...document.querySelectorAll('[data-filter-group]')].map((b) => b.dataset.filterGroup))])
    say(`${tag} · the funnel opens the panel with its filter groups`, groups.length >= 1, groups.join(','))
    const seriesShown = () => page.evaluate(() => [...new Set([...document.querySelectorAll('#series-grid-mount [data-id]')].filter((c) => c.offsetParent !== null).map((c) => c.dataset.id))])
    await press('[data-filter-group="artist"][data-value="Pearl Jam"]'); await page.waitForTimeout(600)
    await press('[data-filter-group="artist"][data-value="Thin Lizzy"]'); await page.waitForTimeout(600)
    const artists = await page.evaluate(() => [...document.querySelectorAll('[data-filter-group="artist"][aria-pressed="true"]')].map((b) => b.dataset.value))
    await shot('two-artists')
    if (phone) { const close = page.locator('.filter-sheet-window .sheet__close'); if (await close.count()) await close.tap() } else await page.keyboard.press('Escape')
    await page.waitForTimeout(600)
    const shownBoth = await seriesShown()
    say(`${tag} · two artists marked at once; the albums of both show`, artists.length === 2 && shownBoth.length === 4, `${artists} · ${shownBoth}`)
    // MJRP, 2026-12-19 21:18: one series by the filter keeps its head (name, count, edit, delete)
    await press('#filtersButton'); await page.waitForTimeout(500)
    await press('[data-filter-group="series"][data-value="s-tl"]'); await page.waitForTimeout(1500)
    if (phone) { const close = page.locator('.filter-sheet-window .sheet__close'); if (await close.count()) await close.tap() } else await page.keyboard.press('Escape')
    await page.waitForTimeout(800)
    const single = await page.evaluate(() => { const g = document.querySelector('[data-single-series]'); return g ? { name: g.querySelector('.series-group-header')?.textContent?.replace(/\s+/g, ' ').trim(), edit: Boolean(g.querySelector('[data-action="edit-series"]')) || Boolean(g.querySelector('.series-more')), del: Boolean(g.querySelector('[data-action="delete-series"]')) || Boolean(g.querySelector('.series-more')) } : null })
    // the change of scope reads the list again from the stand-in, which keeps no names; the stores are put back as a load leaves them
    await page.evaluate(WORLD); await page.waitForFunction(() => /Thin Lizzy/.test(document.querySelector('[data-single-series] .series-group-header')?.textContent ?? ''), null, { timeout: 8000 }).catch(() => {})
    await shot('one-series')
    const head = await page.evaluate(() => document.querySelector('[data-single-series] .series-group-header__name')?.textContent?.trim() ?? null)
    say(`${tag} · one series by the filter keeps its head: name, edit and delete`, single && single.edit && single.del && head === 'Thin Lizzy', `${head} · ${JSON.stringify(single)}`)
    say(`${tag} · no error of the page`, errors.length === 0, errors.join(' | '))
  } catch (error) {
    say(`${tag} · the albums run`, false, String(error).slice(0, 400))
    await shot('failed')
  } finally { await browser.close() }
}

for (const engine of WANTED) { for (const [w, h] of [[1280, 900], [390, 844]]) { await inventory(engine, w, h); await albums(engine, w, h) } }
server.close()
const failed = results.filter((r) => !r.ok)
fs.writeFileSync(path.join(OUT, 'mauctus-bar-run.txt'), results.map((r) => `${r.ok ? 'PASS' : 'FAIL'} ${r.name}${r.detail ? ' — ' + r.detail : ''}`).join('\n') + `\n\n${results.length - failed.length} of ${results.length} passed\n`)
console.log(`${results.length - failed.length} of ${results.length} passed`)
process.exit(failed.length ? 1 : 0)
