// F120 (after F130) · the map published in production on 2026-12-20 11:35 (rev 2) predates the 15 artists F130 put in the code. Here the
// Painel opens on THAT document (a copy, in the stand-in database): it says what the code has more, «Trazer para o mapa» brings the
// artists in, «Publicar» writes rev 3 with them. Earlier header, for the safety notes:
// F120 · «Gêneros» in the Painel, on the BUILT site of the branch, pt-BR, 1280 × 800 and 390 × 844: the section opens on Rock with
// its six families, Brasil shows its families with artists, a subgenre edited and «Publicar» writes published/genres (rev 1) and
// cmsWork/save_genres; a family left with no name is refused before anything is sent; no horizontal scroll; no error in the console.
//   DIST=<built site> OUT=<this folder> [ENGINES=chromium] node reports/evidence/F120/genres-proof.mjs
// SAFETY: the network layer is the earlier judges' (reports/evidence/F105/recheck/judge.mjs): Apple and Spotify hosts and every
// non-http scheme are ABORTED; production Firebase is never reached (answered by an in-memory stand-in); the administrator is a
// stand-in record in the page's own storage; no password is typed.
import { chromium, webkit } from '@playwright/test'
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { firestoreStub } from '../F92/panel/firestoreStub.mjs'

const { DIST, OUT } = process.env
if (!DIST || !fs.existsSync(path.join(DIST, 'app.html'))) throw new Error('DIST: the folder of the built site')
fs.mkdirSync(OUT, { recursive: true })
const ENGINES = { chromium, webkit }
const WANTED = (process.env.ENGINES ?? 'chromium,webkit').split(',')
const NEVER = ['music.apple.com', 'itunes.apple.com', 'geo.music.apple.com', 'js-cdn.music.apple.com', 'api.music.apple.com', 'open.spotify.com', 'accounts.spotify.com']
const STATIC = new Set(['is1-ssl.mzstatic.com', 'fonts.googleapis.com', 'fonts.gstatic.com'])
const OK_SCHEMES = new Set(['http:', 'https:', 'data:', 'blob:', 'about:'])

const results = []
const say = (name, ok, detail = '') => { results.push({ name, ok: Boolean(ok), detail: String(detail) }); console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' — ' + String(detail).slice(0, 400) : ''}`) }
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const flatText = (s) => String(s).replace(/\s+/g, ' ').trim()

const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.jpg': 'image/jpeg' }
function serve() {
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
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({ server, SITE: `http://127.0.0.1:${server.address().port}` })))
}
const { server, SITE } = await serve()
const site = new URL(SITE)

const b64url = (o) => Buffer.from(JSON.stringify(o)).toString('base64url')
const now = Math.floor(Date.now() / 1000)
const tokenOf = (uid, provider) => `${b64url({ alg: 'RS256', typ: 'JWT' })}.${b64url({ iss: 'https://securetoken.google.com/x', aud: 'x', auth_time: now, user_id: uid, sub: uid, iat: now, exp: now + 86400, firebase: { sign_in_provider: provider } })}.sig`
const ID_TOKEN = tokenOf('preview-uid', 'password')
const ANON_TOKEN = tokenOf('guest-uid', 'anonymous')

const FOUND = []

async function open(engine, viewport, documents) {
  const browser = await ENGINES[engine].launch()
  const ctx = await browser.newContext({ viewport, reducedMotion: 'reduce', deviceScaleFactor: 1, locale: 'pt-BR', serviceWorkers: 'block', ...(viewport.width < 600 ? { hasTouch: true } : {}) })
  const stub = firestoreStub(documents)
  const net = { aborted: [], lock: 'on' }
  const errors = []
  await ctx.addInitScript(() => { try { localStorage.setItem('albumblender:lang', 'pt') } catch {} })
  await ctx.addInitScript(() => { window.MusicKit = { configure: async () => {}, getInstance: () => ({ isAuthorized: false, api: { music: async () => ({ data: { data: [] } }) } }) } })
  await ctx.route('**/*', async (route) => {
    const request = route.request()
    const url = request.url()
    const u = new URL(url)
    if (!OK_SCHEMES.has(u.protocol) || NEVER.includes(u.hostname)) { net.aborted.push(u.hostname || u.protocol); return route.abort('blockedbyclient') }
    if (u.origin === site.origin) {
      if (u.pathname === '/api/admin/apple-albums') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ data: { albums: FOUND }, outcome: 'found' }) })
      if (u.pathname === '/api/value-sources') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ data: { discogs: net.lock }, outcome: 'found' }) })
      if (u.pathname.startsWith('/api/')) return route.fulfill({ status: 404, contentType: 'application/json', body: '{"error":"fixture"}' })
      return route.continue()
    }
    if (u.hostname === 'firestore.googleapis.com') return stub.handle(route).catch(() => {})
    if (u.hostname === 'identitytoolkit.googleapis.com' && url.includes('accounts:signUp')) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ idToken: ANON_TOKEN, refreshToken: 'fixture', expiresIn: '3600', localId: 'guest-uid' }) })
    if (u.hostname === 'identitytoolkit.googleapis.com' && url.includes('accounts:lookup')) {
      const user = { localId: 'preview-uid', email: 'preview@example.invalid', displayName: 'Admin', emailVerified: true, providerUserInfo: [{ providerId: 'password', federatedId: 'preview@example.invalid', email: 'preview@example.invalid' }] }
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ users: [{ ...user, lastLoginAt: String(Date.now()), createdAt: String(Date.now()) }] }) })
    }
    if (u.hostname === 'securetoken.googleapis.com') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: ID_TOKEN, id_token: ID_TOKEN, expires_in: '3600', token_type: 'Bearer', refresh_token: 'fixture', user_id: 'preview-uid', project_id: 'x' }) })
    if (STATIC.has(u.hostname)) return route.continue()
    net.aborted.push(u.hostname)
    return route.abort('blockedbyclient')
  })
  const page = await ctx.newPage()
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()) })
  page.on('pageerror', (error) => errors.push('pageerror: ' + error.message))
  page.on('dialog', (dialog) => dialog.dismiss())
  const guest = page.waitForResponse((response) => response.url().includes('accounts:signUp'), { timeout: 8000 }).catch(() => {})
  await page.goto(SITE + '/start', { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => window.__firebase_config)
  await guest
  await page.waitForTimeout(500)
  await page.evaluate(async () => {
    const apiKey = window.__firebase_config.apiKey
    const exp = Date.now() + 36e5 * 24 * 30
    const user = {
      uid: 'preview-uid', email: 'preview@example.invalid', emailVerified: true, displayName: 'Admin', isAnonymous: false, photoURL: null,
      providerData: [{ providerId: 'password', uid: 'preview@example.invalid', displayName: 'Admin', email: 'preview@example.invalid', phoneNumber: null, photoURL: null }],
      stsTokenManager: { refreshToken: 'fixture', accessToken: 'fixture', expirationTime: exp }, createdAt: String(Date.now()), lastLoginAt: String(Date.now()), apiKey, appName: '[DEFAULT]',
    }
    const db = await new Promise((res, rej) => { const q = indexedDB.open('firebaseLocalStorageDb', 1); q.onupgradeneeded = () => { if (!q.result.objectStoreNames.contains('firebaseLocalStorage')) q.result.createObjectStore('firebaseLocalStorage', { keyPath: 'fbase_key' }) }; q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error) })
    await new Promise((res, rej) => { const tx = db.transaction('firebaseLocalStorage', 'readwrite'); tx.objectStore('firebaseLocalStorage').put({ fbase_key: 'firebase:authUser:' + apiKey + ':[DEFAULT]', value: user }); tx.oncomplete = res; tx.onerror = () => rej(tx.error) })
    db.close()
  })
  return { browser, ctx, page, stub, net, errors }
}


const real = (errors) => errors.filter((text) => !/ERR_BLOCKED_BY_CLIENT|Failed to load resource|ERR_FAILED|net::ERR|due to access control checks|blockedbyclient|cdn\.jsdelivr\.net/i.test(text))
const noScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)
const shot = (page, name) => page.screenshot({ path: path.join(OUT, name), type: 'jpeg', quality: 62, fullPage: false })

const PUBLISHED = JSON.parse(fs.readFileSync(path.join(path.dirname(new URL(import.meta.url).pathname), 'published-genres-rev2.json'), 'utf8'))
const F130 = ['The Black Keys', 'The Black Crowes', 'Dire Straits', 'Grateful Dead', 'Uriah Heep', 'New Order', 'Depeche Mode']
const rockArtists = (map) => new Set(map.mapped.find((g) => g.id === 'rock').families.flatMap((f) => f.subgenres.flatMap((s) => s.artists.map((a) => a.replace(/ \*$/, '')))))
for (const engine of WANTED) {
  for (const [label, viewport] of [['1280', { width: 1280, height: 800 }], ['390', { width: 390, height: 844 }]]) {
    const tag = `${engine}-${label}`
    const { browser, page, stub, errors } = await open(engine, viewport, { 'cmsAdmins/preview-uid': { role: 'super' }, 'published/genres': PUBLISHED })
    await page.goto(SITE + '/admin/genres', { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('[data-genre="rock"]', { timeout: 15000 })
    const live = await page.locator('[data-genres-live]').getAttribute('data-genres-live')
    const absent = F130.filter((a) => !rockArtists(PUBLISHED.map).has(a))
    say(`${tag} the published map is read (rev 2) and six of the seven F130 artists are not in its Rock (The Black Crowes was already in Southern Rock)`, live === 'published' && absent.length === F130.length - 1 && !absent.includes('The Black Crowes'), JSON.stringify({ live, absent }))
    const notice = page.locator('[data-genres-from-code]')
    say(`${tag} the Painel says the code has 15 artists more`, (await notice.getAttribute('data-genres-from-code')) === '15', await notice.innerText())
    await shot(page, `from-code-${tag}-1-notice.jpg`)
    await page.locator('[data-act="genres-from-code"]').click()
    say(`${tag} after «Trazer para o mapa» the notice is gone and the map has changes to publish`, (await notice.count()) === 0 && (await page.locator('.cms-bar').first().getAttribute('data-unsaved')) === '1')
    await page.locator('[data-family="rock-raizes"] summary').click()
    say(`${tag} The Black Keys and The Black Crowes are in Blues Rock on screen`, /The Black Keys[\s\S]*The Black Crowes/.test(await page.locator('[data-family="rock-raizes"] [data-subgenre="0"] [data-field="subgenre.artists"]').inputValue()))
    await page.locator('[data-family="rock-raizes"] [data-subgenre="0"]').scrollIntoViewIfNeeded()
    await shot(page, `from-code-${tag}-2-brought-in.jpg`)
    await page.locator('[data-act="save"]').first().click()
    await page.waitForSelector('[data-genres-save="saved"]', { timeout: 10000 }).catch(() => {})
    const stored = stub.get('published/genres')
    say(`${tag} «Publicar» writes rev 3 with every F130 artist in Rock`, stored?.rev === 3 && F130.every((a) => rockArtists(stored.map).has(a)), JSON.stringify({ rev: stored?.rev }))
    say(`${tag} no error in the console`, real(errors).length === 0, real(errors).join(' | '))
    await browser.close()
  }
}
server.close()
fs.writeFileSync(path.join(OUT, 'from-code-run.txt'), results.map((r) => `${r.ok ? 'PASS' : 'FAIL'} ${r.name}${r.detail ? ' — ' + r.detail : ''}`).join('\n') + '\n')
process.exit(results.every((r) => r.ok) ? 0 : 1)
