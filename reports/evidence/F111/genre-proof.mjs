// F111 · the inventory grouped by genre, in a real browser, on the BUILT site of the branch. Acervo (/inventory): the line that offers to read
// the genres and «Ler agora» (the app's own server answered by a stand-in: Discogs for two albums, Apple Music for one, none for one); the genre
// group of the funnel and its chip; «Por gênero» beside the grid and the list, the sections by genre, «Recolher tudo» folding them; «Criar uma série»
// of a genre taking its albums to Criar with the genre as the name; the route /genres opening the inventory by genre; on the phone, the third view
// in the filters sheet. On the computer (1280) and on the phone (390).
//   DIST=<built site> OUT=<folder for the captures> [ENGINES=chromium,webkit] node reports/evidence/F111/genre-proof.mjs
// SAFETY (the network layer of reports/evidence/F114/mauctus-bar-proof.mjs, unchanged): Apple and Spotify hosts and every non-http scheme are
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
const asks = []
// what the stand-in of the app's server answers for each album: Discogs (first), Apple Music (second), or nothing
const GENRE_ANSWERS = {
  Vitalogy: { data: { genres: ['Rock'], styles: ['Grunge'], source: 'first', catalog: 'found' }, outcome: 'found' },
  Yield: { data: { genres: ['Rock', 'Alternative'], styles: [], source: 'second', catalog: 'not_found' }, outcome: 'found' },
  'No Code': { data: { catalog: 'not_found' }, outcome: 'not_found' }
}
const say = (name, ok, detail = '') => { results.push({ name, ok: Boolean(ok), detail: String(detail) }); console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' — ' + String(detail).slice(0, 700) : ''}`) }

const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.jpg': 'image/jpeg' }
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x')
  if (url.pathname === '/api/album-genres' && req.method === 'POST') {
    let raw = ''
    req.on('data', (chunk) => { raw += chunk })
    req.on('end', () => {
      const asked = JSON.parse(raw || '{}')
      asks.push(asked.title)
      const answer = GENRE_ANSWERS[asked.title] ?? { data: { catalog: 'not_found' }, outcome: 'not_found' }
      res.writeHead(200, { 'content-type': 'application/json' })
      res.end(JSON.stringify(answer))
    })
    return
  }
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
const READ = (genres, styles, source) => ({ genreRead: { genres, styles, source, catalog: source === 'first' ? 'found' : 'not_asked', readAt: '2026-12-19T10:00:00.000Z' } })
const ITEM = (id, title, owned, format, extra = {}) => ({ title, artist: 'Pearl Jam', format, ...(owned === undefined ? {} : { owned }), albumId: `pearl-jam_${id}`, albumData: { id: `pearl-jam_${id}`, title, artist: 'Pearl Jam', coverUrl: '' }, addedAt: new Date(2026, 0, 1).toISOString(), ...extra })
const SEED = {
  [`${INV}/ten`]: ITEM('ten', 'Ten', true, 'cd', READ(['Rock'], ['Grunge'], 'first')),
  [`${INV}/vs`]: ITEM('vs', 'Vs.', true, 'vinyl', { genresWritten: ['Grunge'] }),
  [`${INV}/vitalogy`]: ITEM('vitalogy', 'Vitalogy', false, 'vinyl'),
  [`${INV}/yield`]: ITEM('yield', 'Yield', false, 'cd'),
  [`${INV}/noc`]: ITEM('noc', 'No Code', undefined, 'cd')
}

const readScreen = () => {
  const visible = (node) => node.offsetParent !== null
  const sections = [...document.querySelectorAll('[data-role="genre-section"]')].map((s) => ({
    genre: s.dataset.genre,
    name: s.querySelector('[data-role="genre-name"]')?.textContent ?? '',
    count: s.querySelector('[data-role="genre-count"]')?.textContent ?? '',
    open: s.querySelector('[aria-expanded]')?.getAttribute('aria-expanded') === 'true',
    cards: new Set([...s.querySelectorAll('[data-album-id]')].filter(visible).map((c) => c.dataset.albumId)).size
  }))
  const run = document.querySelector('[data-role="genre-run"]')
  return {
    run: run ? run.textContent.replace(/\s+/g, ' ').trim() : null,
    sections,
    statusSections: document.querySelectorAll('[data-status-section]').length,
    visible: new Set([...document.querySelectorAll('[data-album-id]')].filter(visible).map((c) => c.dataset.albumId)).size,
    chips: [...document.querySelectorAll('.filters-chip')].map((c) => c.textContent.replace(/\s+/g, ' ').trim()),
    views: [...document.querySelectorAll('.filters-views button')].map((b) => `${b.id}:${b.getAttribute('aria-pressed')}`),
    foldAll: document.querySelector('button#inventoryFoldAll')?.getAttribute('aria-pressed') ?? null,
    sideways: document.documentElement.scrollWidth - window.innerWidth
  }
}

async function setup(engine, width, height, view = 'grid') {
  const phone = width < 600
  const browser = await ENGINES[engine].launch()
  const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', deviceScaleFactor: 1, locale: 'pt-BR', colorScheme: 'dark', serviceWorkers: 'block', ...(phone ? { hasTouch: true } : {}) })
  const stub = firestoreStub(SEED)
  const aborted = []
  const errors = []
  await ctx.addInitScript((VIEW) => { try { localStorage.setItem('albumblender:lang', 'pt'); localStorage.setItem('mjrp_inventory_view_mode', VIEW) } catch {} }, view)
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
  if (process.env.DEBUG) page.on('console', (message) => { if (['error', 'warning'].includes(message.type())) console.log('console:', message.text().slice(0, 400)) })
  return { browser, page, phone, errors, aborted, stub }
}

const opened = async (page, url) => {
  await page.goto(SITE + url, { waitUntil: 'load' })
  await page.waitForSelector('[data-album-id="vitalogy"]', { timeout: 40000 })
  await page.waitForTimeout(1200)
  await page.evaluate(() => document.fonts.ready)
}

async function computer(engine) {
  const tag = `${engine}-1280`
  const { browser, page, errors, aborted, stub } = await setup(engine, 1280, 900)
  const shot = (state) => page.screenshot({ path: path.join(OUT, `inventory-${tag}-${state}.jpg`), type: 'jpeg', quality: 80 }).catch((e) => console.log('shot failed', String(e).slice(0, 120)))
  try {
    await opened(page, '/inventory')
    let f = await page.evaluate(readScreen)
    await shot('opened')
    say(`${tag} · three albums have no genre: the line says so and offers «Ler agora»`, /3 álbuns ainda não têm gênero/.test(f.run ?? '') && /Ler agora/.test(f.run ?? ''), f.run)
    say(`${tag} · «Por gênero» sits beside the grid and the list, not pressed`, JSON.stringify(f.views) === JSON.stringify(['viewModeGrid:true', 'viewModeList:false', 'toggleGenreView:false']), f.views.join(' '))

    await page.click('[data-action="read-genres"]')
    await page.waitForFunction(() => (document.querySelector('[data-role="genre-run"]')?.textContent ?? '').trim() === 'Ler gêneros', null, { timeout: 20000 }).catch(() => {})
    await page.waitForTimeout(500)
    f = await page.evaluate(readScreen)
    const kept = (stub.log ?? []).filter((entry) => entry.write).length
    say(`${tag} · the genres read are written to the database (three items)`, kept >= 3, String(kept))
    say(`${tag} · «Ler agora» asks the server for the three albums only (never Ten, never Vs., whose genres he wrote)`, JSON.stringify([...asks].sort()) === JSON.stringify(['No Code', 'Vitalogy', 'Yield']), asks.join(', '))
    say(`${tag} · after the run nothing waits (No Code, found nowhere, is kept as such and not asked again on its own): the line offers «Ler gêneros»`, f.run === 'Ler gêneros', f.run)

    await page.click('#filtersButton'); await page.waitForTimeout(500)
    const genres = await page.evaluate(() => [...document.querySelectorAll('[data-filter-group="genre"]')].map((b) => b.textContent.trim()))
    await shot('funnel')
    say(`${tag} · the funnel has the genre group, each genre with its count`, genres.includes('Rock (3)') && genres.includes('Grunge (1)') && genres.includes('Alternative (1)') && genres.some((g) => g.startsWith('Sem gênero')), genres.join(' | '))
    await page.click('[data-filter-group="genre"][data-value="Grunge"]'); await page.waitForTimeout(400)
    await page.keyboard.press('Escape'); await page.waitForTimeout(400)
    f = await page.evaluate(readScreen)
    await shot('filtered')
    say(`${tag} · the genre Grunge leaves Vs. alone (his own word beats the read one of Ten) and shows a chip`, f.visible === 1 && f.chips.some((c) => /Grunge/.test(c)), `${f.visible} · ${f.chips.join(' | ')}`)
    await page.click('#filtersButton'); await page.waitForTimeout(300)
    await page.click('[data-filter-group="genre"][data-value="Grunge"]'); await page.waitForTimeout(300)
    await page.keyboard.press('Escape'); await page.waitForTimeout(400)

    await page.click('#toggleGenreView'); await page.waitForTimeout(600)
    f = await page.evaluate(readScreen)
    await shot('by-genre')
    say(`${tag} · «Por gênero» draws one section per genre, the biggest first, no section by status`, f.sections.map((s) => s.genre).join(',') === 'Rock,Alternative,Grunge,none' && f.statusSections === 0, JSON.stringify(f.sections))
    say(`${tag} · each section says how many albums it holds`, f.sections[0]?.count === '3 álbuns' && f.sections[3]?.count === '1 álbum', f.sections.map((s) => s.count).join(' | '))
    say(`${tag} · «Por gênero» is pressed, the grid and the list are not`, JSON.stringify(f.views) === JSON.stringify(['viewModeGrid:false', 'viewModeList:false', 'toggleGenreView:true']), f.views.join(' '))
    await page.click('button#inventoryFoldAll'); await page.waitForTimeout(400)
    f = await page.evaluate(readScreen)
    await shot('by-genre-folded')
    say(`${tag} · «Recolher tudo» folds every genre`, f.sections.length === 4 && f.sections.every((s) => !s.open) && f.visible === 0 && f.foldAll === 'true', JSON.stringify(f.sections.map((s) => s.open)))
    await page.click('button#inventoryFoldAll'); await page.waitForTimeout(400)

    await page.click('[data-role="genre-section"][data-genre="Rock"] [data-action="genre-series"]')
    await page.waitForFunction(() => location.pathname === '/start', null, { timeout: 15000 })
    await page.waitForTimeout(2500)
    const start = await page.evaluate(() => ({ name: document.querySelector('input#seriesName, input[name="seriesName"], [data-role="series-name"] input, .series-name input')?.value ?? null, inputs: [...document.querySelectorAll('input')].map((i) => `${i.id}=${i.value}`) }))
    await shot('start')
    say(`${tag} · «Criar uma série» of Rock goes to Criar with «Rock» as the name`, start.inputs.some((v) => /=Rock$/.test(v)), JSON.stringify(start.inputs))

    say(`${tag} · nothing spills sideways`, f.sideways <= 0, String(f.sideways))
    say(`${tag} · no error of the page; Apple and Spotify never reached`, errors.length === 0 && !aborted.some((host) => /apple|spotify/.test(host)), `${errors.join(' | ')} aborted: ${[...new Set(aborted)].join(',')}`)
  } catch (error) {
    say(`${tag} · the computer run`, false, String(error).slice(0, 400))
    await shot('failed')
  } finally { await browser.close() }
}

async function route(engine) {
  const tag = `${engine}-1280`
  const { browser, page, errors } = await setup(engine, 1280, 900, 'list')
  try {
    await opened(page, '/genres')
    const f = await page.evaluate(readScreen)
    say(`${tag} · /genres opens the inventory by genre`, (await page.evaluate(() => location.pathname)) === '/inventory' && f.sections.length >= 2, `${await page.evaluate(() => location.pathname)} · ${f.sections.length} sections`)
    say(`${tag} · /genres: no error of the page`, errors.length === 0, errors.join(' | '))
  } catch (error) {
    say(`${tag} · the /genres run`, false, String(error).slice(0, 400))
  } finally { await browser.close() }
}

async function phone(engine) {
  const tag = `${engine}-390`
  const { browser, page, errors } = await setup(engine, 390, 844, 'list')
  const shot = (state) => page.screenshot({ path: path.join(OUT, `inventory-${tag}-${state}.jpg`), type: 'jpeg', quality: 80 }).catch((e) => console.log('shot failed', String(e).slice(0, 120)))
  try {
    await opened(page, '/inventory')
    let f = await page.evaluate(readScreen)
    await shot('opened')
    say(`${tag} · the phone shows the line of the genres too`, /3 álbuns ainda não têm gênero/.test(f.run ?? ''), f.run)
    await page.tap('[data-phone-action="filters"]'); await page.waitForTimeout(600)
    const views = await page.evaluate(() => [...document.querySelectorAll('[data-view]')].map((b) => b.textContent.trim()))
    await shot('filters-sheet')
    say(`${tag} · the filters sheet offers three views: Galeria, Lista, Por gênero`, JSON.stringify(views) === JSON.stringify(['Galeria', 'Lista', 'Por gênero']), views.join(' | '))
    await page.tap('[data-view="genre"]'); await page.waitForTimeout(400)
    await page.tap('[data-role="filters-done"]'); await page.waitForTimeout(800)
    f = await page.evaluate(readScreen)
    await shot('by-genre')
    say(`${tag} · «Por gênero» draws the rows in sections by genre`, f.sections.length === 3 && f.sections.every((s) => s.cards > 0 || s.open === false), JSON.stringify(f.sections))
    say(`${tag} · nothing spills sideways`, f.sideways <= 0, String(f.sideways))
    say(`${tag} · no error of the page`, errors.length === 0, errors.join(' | '))
  } catch (error) {
    say(`${tag} · the phone run`, false, String(error).slice(0, 400))
    await shot('failed')
  } finally { await browser.close() }
}

for (const engine of WANTED) { await computer(engine); asks.length = 0; await route(engine); await phone(engine) }
server.close()
const failed = results.filter((r) => !r.ok)
fs.writeFileSync(path.join(OUT, 'genre-run.txt'), results.map((r) => `${r.ok ? 'PASS' : 'FAIL'} ${r.name}${r.detail ? ' — ' + r.detail : ''}`).join('\n') + `\n\n${results.length - failed.length} of ${results.length} passed\n`)
console.log(`${results.length - failed.length} of ${results.length} passed`)
process.exit(failed.length ? 1 : 0)
