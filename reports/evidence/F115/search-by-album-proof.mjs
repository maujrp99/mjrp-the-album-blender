// F115 · «Artista | Álbum» on Criar, in a real browser, on the BUILT site of the branch: the switch stands inside the field on the computer and
// above it on the phone; on Álbum the field asks for an album, the catalog's albums with the name come with their artists, without the type
// chips and without «Adicionar todos»; a cover goes into the series; turning back to Artista searches the text again as a discography; the
// side chosen is remembered after a reload. On the computer (1280) and on the phone (390).
// The catalog is a stand-in of MusicKit (window.MusicKit) answering the two searches the app asks; nothing reaches Apple.
//   DIST=<built site> OUT=<folder for the captures> [ENGINES=chromium,webkit] node reports/evidence/F115/search-by-album-proof.mjs
// SAFETY (the network layer of reports/evidence/F109/reorder-albums-proof.mjs): Apple and Spotify hosts and every non-http scheme are ABORTED;
// production Firebase is never reached (in-memory stand-ins, a stand-in guest); headless browsers only; the server closes at the end.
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
const STATIC = new Set(['fonts.googleapis.com', 'fonts.gstatic.com'])
const OK_SCHEMES = new Set(['http:', 'https:', 'data:', 'blob:', 'about:'])

const results = []
const say = (name, ok, detail = '') => { results.push({ name, ok: Boolean(ok), detail: String(detail) }); console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' — ' + String(detail).slice(0, 700) : ''}`) }

const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.jpg': 'image/jpeg' }
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x')
  if (url.pathname === '/api/musickit-token') { res.writeHead(200, { 'content-type': 'application/json' }); res.end('{"token":"stand-in"}'); return }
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

/** The stand-in of MusicKit: «blue» as albums of several artists; «blue» as an artist, Joni Mitchell and two of her albums. */
function musicKitStandIn() {
  const art = { url: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=', width: 300, height: 300 }
  const al = (id, name, artistName, releaseDate) => ({ id, type: 'albums', attributes: { name, artistName, releaseDate, trackCount: 10, artwork: art, genreNames: ['Rock'], url: '' } })
  const BY_TITLE = [al('a1', 'Blue', 'Joni Mitchell', '1971-06-22'), al('a2', 'Kind of Blue', 'Miles Davis', '1959-08-17'), al('a3', 'Weezer (Blue Album)', 'Weezer', '1994-05-10'), al('a4', 'Blue Train', 'John Coltrane', '1958-01-01')]
  const DISCOGRAPHY = [al('j1', 'Blue', 'Joni Mitchell', '1971-06-22'), al('j2', 'Hejira', 'Joni Mitchell', '1976-11-01')]
  window.__asked = []
  const api = {
    music: async (url, params = {}) => {
      window.__asked.push([url, params.types ?? null, params.term ?? null])
      if (url.endsWith('/search') && params.types === 'albums') return { data: { results: { albums: { data: BY_TITLE } } } }
      if (url.endsWith('/search') && params.types === 'artists') return { data: { results: { artists: { data: [{ id: 'joni', attributes: { name: 'Joni Mitchell' } }] } } } }
      if (url.includes('/artists/joni/albums')) return { data: { data: params.offset ? [] : DISCOGRAPHY } }
      return { data: { data: [] } }
    }
  }
  window.MusicKit = { configure: async () => {}, getInstance: () => ({ isAuthorized: false, storefrontId: 'us', api, addEventListener: () => {} }) }
}

const read = () => ({
  side: document.querySelector('#homeSearchKind [aria-checked="true"]')?.dataset.searchKind ?? null,
  inField: Boolean(document.querySelector('#homeField #homeSearchKind')),
  inRow: Boolean(document.querySelector('.home-kind-row #homeSearchKind')),
  placeholder: document.getElementById('artistScanInput')?.getAttribute('placeholder'),
  heading: document.getElementById('homeArtistName')?.textContent ?? null,
  line: document.getElementById('statusArtistName')?.textContent ?? null,
  artists: [...document.querySelectorAll('.home-card__artist')].map((a) => a.textContent),
  chips: Boolean(document.getElementById('home-toolbar')),
  addAllHidden: document.getElementById('btnAddAll')?.hidden ?? null,
  titles: [...document.querySelectorAll('#discographyGrid .home-card__title')].map((a) => a.textContent),
  series: (window.controller?.albums?.() ?? []).map((a) => `${a.title} · ${a.artist}`),
  sideways: document.documentElement.scrollWidth - window.innerWidth
})

async function run(engine, width, height) {
  const tag = `${engine}-${width}`
  const phone = width < 600
  const browser = await ENGINES[engine].launch()
  const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', deviceScaleFactor: 1, locale: 'pt-BR', colorScheme: 'dark', serviceWorkers: 'block', ...(phone ? { hasTouch: true } : {}) })
  const stub = firestoreStub({})
  const aborted = []
  const errors = []
  await ctx.addInitScript(() => { try { localStorage.setItem('albumblender:lang', 'pt') } catch {} })
  await ctx.addInitScript(musicKitStandIn)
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
  const shot = (state) => page.screenshot({ path: path.join(OUT, `search-by-album-${tag}-${state}.jpg`), type: 'jpeg', quality: 80 }).catch((e) => console.log('shot failed', String(e).slice(0, 120)))
  const searchFor = async (text) => { await page.fill('#artistScanInput', text); await press('#btnScanArtist'); await page.waitForTimeout(900) }
  try {
    await page.goto(SITE + '/start', { waitUntil: 'load' })
    await page.waitForSelector('#homeSearchKind', { timeout: 40000 })
    await page.waitForTimeout(1000)
    await page.evaluate(() => document.fonts.ready)
    let f = await page.evaluate(read)
    await shot('opened')
    say(`${tag} · opens on Artista, ${phone ? 'in a row above the field' : 'inside the field'}`, f.side === 'artist' && (phone ? f.inRow && !f.inField : f.inField && !f.inRow) && f.placeholder === 'Digite um artista', JSON.stringify(f))

    await press('#homeSearchKind [data-search-kind="album"]')
    await page.waitForTimeout(300)
    f = await page.evaluate(read)
    say(`${tag} · on Álbum the field asks for an album name`, f.side === 'album' && f.placeholder === 'Digite o nome de um álbum', f.placeholder)

    await searchFor('Blue')
    await page.waitForSelector('.home-card__artist', { timeout: 10000 })
    f = await page.evaluate(read)
    await shot('albums')
    say(`${tag} · the albums named «Blue», of several artists, each with its artist`, f.heading === 'Álbuns com «Blue»' && JSON.stringify(f.artists) === JSON.stringify(['Joni Mitchell', 'Miles Davis', 'Weezer', 'John Coltrane']), `${f.heading} · ${f.line} · ${f.artists.join(', ')}`)
    say(`${tag} · the line says how many albums of how many artists`, f.line === '4 álbuns de 4 artistas · os mais parecidos primeiro', f.line)
    say(`${tag} · no type chips and no «Adicionar todos» on Álbum`, !f.chips && f.addAllHidden === true, JSON.stringify({ chips: f.chips, addAllHidden: f.addAllHidden }))
    say(`${tag} · nothing spills sideways`, f.sideways <= 0, String(f.sideways))

    await press('[data-action="pick-album"][data-id="a2"]')
    await page.waitForTimeout(600)
    f = await page.evaluate(read)
    await shot('picked')
    say(`${tag} · a cover of the Álbum side goes into the series`, JSON.stringify(f.series) === JSON.stringify(['Kind of Blue · Miles Davis']), f.series.join(' | '))

    await page.fill('#artistScanInput', 'Joni Mitchell')
    await press('#homeSearchKind [data-search-kind="artist"]')
    await page.waitForSelector('#home-toolbar', { timeout: 10000 })
    await page.waitForTimeout(600)
    f = await page.evaluate(read)
    await shot('artist-again')
    say(`${tag} · turning back to Artista searches the text of the field as a discography, with the type chips`, f.side === 'artist' && f.heading === 'Joni Mitchell' && f.chips && f.artists.length === 0, `${f.heading} · ${f.titles.join(', ')}`)

    const asked = await page.evaluate(() => window.__asked)
    say(`${tag} · the Álbum side asked the catalog's album search with the text`, asked.some(([url, types, term]) => url.endsWith('/search') && types === 'albums' && term === 'Blue'), JSON.stringify(asked.slice(0, 6)))
    await press('#homeSearchKind [data-search-kind="album"]')
    await page.waitForTimeout(800)
    await page.reload({ waitUntil: 'load' })
    await page.waitForSelector('#homeSearchKind', { timeout: 40000 })
    await page.waitForTimeout(800)
    f = await page.evaluate(read)
    say(`${tag} · the side chosen last is remembered after a reload`, f.side === 'album', f.side)
    say(`${tag} · no error of the page; Apple and Spotify never reached`, errors.length === 0 && !aborted.some((host) => /apple|spotify/.test(host)), `${errors.join(' | ')} aborted: ${[...new Set(aborted)].join(',')}`)
  } catch (error) {
    say(`${tag} · the run`, false, String(error).slice(0, 400))
    await shot('failed')
  } finally { await browser.close() }
}

for (const engine of WANTED) { await run(engine, 1280, 900); await run(engine, 390, 844) }
server.close()
const failed = results.filter((r) => !r.ok)
fs.writeFileSync(path.join(OUT, 'search-by-album-run.txt'), results.map((r) => `${r.ok ? 'PASS' : 'FAIL'} ${r.name}${r.detail ? ' — ' + r.detail : ''}`).join('\n') + `\n\n${results.length - failed.length} of ${results.length} passed\n`)
console.log(`${results.length - failed.length} of ${results.length} passed`)
process.exit(failed.length ? 1 : 0)
