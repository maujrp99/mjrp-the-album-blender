// F100 judge (independent visual recheck): the eyes and the hands. Full-page captures of the approved prototype (bare) and of the BUILT
// product, in Portuguese, dark (the app has one theme), at 1280 and 390, Chromium and WebKit; then the flows the Painel already had.
//   DIST=<built site> PROTO=<folder with prototype-v1.html> OUT=<folder> node reports/evidence/F100/recheck/run/eyes.mjs
// SAFETY (the F100 proof's network layer): Apple Music / iTunes / Spotify hosts and every scheme that is not http(s)/data/blob/about are
// ABORTED; production Firebase is ANSWERED by stand-ins (firestoreStub); the administrator is a stand-in record in the page's storage.
// No password, no real account, no app of this Mac.
import { chromium, webkit } from '@playwright/test'
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'
import { firestoreStub } from '../../../F92/panel/firestoreStub.mjs'
import { PNG } from 'pngjs'
const { DIST, DIST_OLD, OUT } = process.env; const PROTO = process.cwd()+'/design/proposals/f100-admin'
fs.mkdirSync(OUT, { recursive: true })
const ENG = { chromium, webkit }
const NEVER = ['music.apple.com', 'itunes.apple.com', 'geo.music.apple.com', 'js-cdn.music.apple.com', 'api.music.apple.com', 'open.spotify.com', 'accounts.spotify.com']
const STATIC = new Set(['is1-ssl.mzstatic.com', 'fonts.googleapis.com', 'fonts.gstatic.com'])
const OK = new Set(['http:', 'https:', 'data:', 'blob:', 'about:'])
const T = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.jpg': 'image/jpeg' }
const serve = (root, fallback) => new Promise((ok) => { const s = http.createServer((q, r) => { const u = new URL(q.url, 'http://x')
  if (u.pathname.startsWith('/api/')) { r.writeHead(404); r.end('{}'); return }
  let f = path.join(root, decodeURIComponent(u.pathname)); if (!fs.existsSync(f) && u.pathname.startsWith('/assets/')) f = path.join(process.cwd(), 'public', decodeURIComponent(u.pathname))
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = fallback && !u.pathname.startsWith('/assets') ? path.join(root, fallback) : f
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)) })
  s.listen(0, '127.0.0.1', () => ok({ s, url: `http://127.0.0.1:${s.address().port}` })) })
let site = await serve(DIST, 'app.html'); const proto = await serve(PROTO); const siteOld = await serve(DIST_OLD, 'app.html')
const out = {}; const note = (k, v) => { out[k] = v; console.log(k, '→', typeof v === 'string' ? v.slice(0, 400) : JSON.stringify(v).slice(0, 400)) }
const clean = (s) => String(s).replace(/key=[^&\s'"]+/g, 'key=…')
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url'); const now = Math.floor(Date.now() / 1000)
const tok = (uid, p) => `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64({ iss: 'https://securetoken.google.com/x', aud: 'x', auth_time: now, user_id: uid, sub: uid, iat: now, exp: now + 86400, firebase: { sign_in_provider: p } })}.sig`
const ID = tok('preview-uid', 'password')
const ADMIN = { 'cmsAdmins/preview-uid': { role: 'super' }, 'published/texts_en': { _schemaVersion: 1, rev: 1, texts: {} }, 'published/texts_pt': { _schemaVersion: 1, rev: 1, texts: {} } }

async function open(engine, w, withSite, S = site) {
  const browser = await ENG[engine].launch()
  const ctx = await browser.newContext({ viewport: { width: w, height: w < 600 ? 844 : 800 }, locale: 'pt-BR', colorScheme: 'dark', reducedMotion: 'reduce', deviceScaleFactor: 1, serviceWorkers: 'block', ...(w < 600 ? { hasTouch: true } : {}) })
  const stub = firestoreStub(ADMIN); const aborted = []; const errors = []
  await ctx.addInitScript(() => { try { localStorage.setItem('albumblender:lang', 'pt') } catch {} window.MusicKit = { configure: async () => {}, getInstance: () => ({ isAuthorized: false, api: { music: async () => ({ data: { data: [] } }) } }) } })
  await ctx.route('**/*', async (route) => { const url = route.request().url(); const u = new URL(url)
    if (!OK.has(u.protocol) || NEVER.includes(u.hostname)) { aborted.push(u.hostname || u.protocol); return route.abort('blockedbyclient') }
    if (u.origin === site.url || u.origin === siteOld.url || u.origin === proto.url) return route.continue()
    if (u.hostname === 'firestore.googleapis.com') return stub.handle(route).catch(() => {})
    if (u.hostname === 'identitytoolkit.googleapis.com' && url.includes('accounts:signUp')) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ idToken: tok('guest-uid', 'anonymous'), refreshToken: 'fixture', expiresIn: '3600', localId: 'guest-uid' }) })
    if (u.hostname === 'identitytoolkit.googleapis.com' && url.includes('accounts:lookup')) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ users: [{ localId: 'preview-uid', email: 'preview@example.invalid', displayName: 'Admin', emailVerified: true, providerUserInfo: [{ providerId: 'password', federatedId: 'preview@example.invalid', email: 'preview@example.invalid' }], lastLoginAt: String(Date.now()), createdAt: String(Date.now()) }] }) })
    if (u.hostname === 'securetoken.googleapis.com') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: ID, id_token: ID, expires_in: '3600', token_type: 'Bearer', refresh_token: 'fixture', user_id: 'preview-uid', project_id: 'x' }) })
    if (STATIC.has(u.hostname)) return route.continue()
    aborted.push(u.hostname); return route.abort('blockedbyclient') })
  const page = await ctx.newPage()
  page.on('console', (m) => { if (m.type() === 'error' && !/ERR_BLOCKED_BY_CLIENT|Failed to load resource|ERR_FAILED|net::ERR|access control checks|blockedbyclient|cdn\.jsdelivr\.net/i.test(m.text())) errors.push(clean(m.text())) })
  page.on('pageerror', (e) => errors.push('pageerror: ' + clean(e.message))); page.on('dialog', (d) => d.dismiss())
  if (withSite) {
    const guest = page.waitForResponse((r) => r.url().includes('accounts:signUp'), { timeout: 8000 }).catch(() => {})
    await page.goto(S.url + '/start', { waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => window.__firebase_config); await guest; await page.waitForTimeout(500)
    await page.evaluate(async () => { const apiKey = window.__firebase_config.apiKey; const exp = Date.now() + 36e5 * 24 * 30
      const user = { uid: 'preview-uid', email: 'preview@example.invalid', emailVerified: true, displayName: 'Admin', isAnonymous: false, photoURL: null, providerData: [{ providerId: 'password', uid: 'preview@example.invalid', displayName: 'Admin', email: 'preview@example.invalid', phoneNumber: null, photoURL: null }], stsTokenManager: { refreshToken: 'fixture', accessToken: 'fixture', expirationTime: exp }, createdAt: String(Date.now()), lastLoginAt: String(Date.now()), apiKey, appName: '[DEFAULT]' }
      const db = await new Promise((res, rej) => { const q = indexedDB.open('firebaseLocalStorageDb', 1); q.onupgradeneeded = () => { if (!q.result.objectStoreNames.contains('firebaseLocalStorage')) q.result.createObjectStore('firebaseLocalStorage', { keyPath: 'fbase_key' }) }; q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error) })
      await new Promise((res, rej) => { const tx = db.transaction('firebaseLocalStorage', 'readwrite'); tx.objectStore('firebaseLocalStorage').put({ fbase_key: 'firebase:authUser:' + apiKey + ':[DEFAULT]', value: user }); tx.oncomplete = res; tx.onerror = () => rej(tx.error) }); db.close() })
  }
  return { browser, page, stub, aborted, errors }
}
const full = (page, name) => page.screenshot({ path: path.join(OUT, name + '.jpg'), type: 'jpeg', quality: 62, fullPage: true })
const view = (page, name) => page.screenshot({ path: path.join(OUT, name + '.jpg'), type: 'jpeg', quality: 62, fullPage: false })
const ready = (page, id) => page.waitForSelector(`.cms[data-section="${id}"][data-phase="ready"]`, { timeout: 20000 })
const noScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)
const txt = async (page, sel) => (await page.locator(sel).first().innerText().catch(() => '')).replace(/\s+/g, ' ').trim()
const PROTO_STATES = ['overview', 'file', 'file-review', 'identity', 'tab', 'menu', 'texts', 'crate', 'recipes']
const SECTIONS = [['overview', ''], ['file', '/file'], ['identity', '/identity'], ['tab', '/tab'], ['menu', '/menu'], ['texts', '/texts'], ['crate', '/crate'], ['recipes', '/recipes']]

const probe = (page) => page.evaluate(async () => { const href = document.querySelector('link[rel="icon"]')?.getAttribute('href'); const r = await fetch(href).catch(() => null); const img = new Image(); img.src = href; await new Promise((ok) => { img.onload = ok; img.onerror = ok; setTimeout(ok, 3000) }); return { href, status: r?.status, type: r?.headers.get('content-type'), loaded: img.naturalWidth > 0, px: img.naturalWidth } })
const ROUTES = [['albums', '/albums'], ['home', '/home'], ['admin', '/admin'], ['tab', '/admin/tab']]
const diff = (a, b) => { const A = PNG.sync.read(fs.readFileSync(a)), B = PNG.sync.read(fs.readFileSync(b)); if (A.width !== B.width || A.height !== B.height) return `tamanho ${A.width}x${A.height} vs ${B.width}x${B.height}`; let n = 0; for (let i = 0; i < A.data.length; i += 4) if (A.data[i] !== B.data[i] || A.data[i + 1] !== B.data[i + 1] || A.data[i + 2] !== B.data[i + 2]) n++; return n }
for (const engine of ['chromium', 'webkit']) for (const w of [1280, 390]) for (const [which, S] of [['new', site], ['old', siteOld]]) { const k = `${engine}-${w}-${which}`
  try { const run = await open(engine, w, true, S); const { page } = run
    for (const [name, route] of ROUTES) { await page.goto(S.url + route, { waitUntil: 'domcontentloaded' })
      if (name === 'tab') await ready(page, 'tab').catch(() => {})
      const first = await page.evaluate(() => document.querySelector('link[rel="icon"]')?.getAttribute('href'))
      await page.waitForTimeout(3500)
      const p = await probe(page)
      const extra = name === 'tab' ? await page.evaluate(() => [...document.querySelectorAll('[data-image="icon"] img, .ak-tab img')].map((i) => `${i.getAttribute('src')}:${i.naturalWidth}px`)) : undefined
      note(`${k} ${name}`, JSON.stringify({ first, depois3s: p, extra, erros: run.errors.slice(0, 3), semRolagemLateral: await noScroll(page) }))
      await page.screenshot({ path: path.join(OUT, `${k}-${name}.png`), fullPage: false }) }
    note(`${k} bloqueados`, [...new Set(run.aborted)].join(','))
    await run.browser.close() } catch (e) { note(`${k} PAROU`, clean(String(e?.stack ?? e).slice(0, 400))) } }
for (const engine of ['chromium', 'webkit']) for (const w of [1280, 390]) for (const [name] of ROUTES) { const a = path.join(OUT, `${engine}-${w}-old-${name}.png`), b = path.join(OUT, `${engine}-${w}-new-${name}.png`); try { note(`DIFF ${engine}-${w}-${name} (pixels diferentes, velho×novo)`, String(diff(a, b))) } catch (e) { note(`DIFF ${engine}-${w}-${name}`, 'erro ' + e.message) } }
fs.writeFileSync(path.join(OUT, 'icon3.json'), JSON.stringify(out, null, 1)); site.s.close(); siteOld.s.close(); proto.s.close(); process.exit(0)
