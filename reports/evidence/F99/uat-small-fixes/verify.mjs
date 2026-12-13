// F99 · UAT-340, UAT-341, UAT-342 (jsdom test only), UAT-343 part 1: the fix's own check in a real browser, on the built site of the branch
// (DIST=<built site> OUT=<this folder> [ENGINES=chromium] node reports/evidence/F99/uat-small-fixes/verify.mjs).
// SAFETY (the F101 fix's network layer, copied): Apple and Spotify hosts and every non-http scheme are ABORTED; production Firebase is never
// reached (in-memory stand-ins); the administrator is a stand-in record in the page's own storage; no password is typed; the AI route is a 404.
import { chromium, webkit } from '@playwright/test'
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { firestoreStub } from '../../F92/panel/firestoreStub.mjs'

const { DIST, OUT } = process.env
if (!DIST || !fs.existsSync(path.join(DIST, 'app.html'))) throw new Error('DIST: the folder of the built site')
fs.mkdirSync(OUT, { recursive: true })
const ENGINES = { chromium, webkit }
const WANTED = (process.env.ENGINES ?? 'chromium,webkit').split(',')
const NEVER = ['music.apple.com', 'itunes.apple.com', 'geo.music.apple.com', 'js-cdn.music.apple.com', 'api.music.apple.com', 'open.spotify.com', 'accounts.spotify.com']
const STATIC = new Set(['is1-ssl.mzstatic.com', 'fonts.googleapis.com', 'fonts.gstatic.com'])
const OK_SCHEMES = new Set(['http:', 'https:', 'data:', 'blob:', 'about:'])

const results = []
const say = (name, ok, detail = '') => { results.push({ name, ok: Boolean(ok), detail: String(detail) }); console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' — ' + String(detail).slice(0, 300) : ''}`) }
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)

const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.jpg': 'image/jpeg' }
function serve() {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://x')
    if (url.pathname.startsWith('/api/')) { res.writeHead(404, { 'content-type': 'application/json' }); res.end('{}'); return }
    let file = path.join(DIST, decodeURIComponent(url.pathname))
    // the plain build does not carry public/assets/data (the publication copies it): it comes from the source, as on the site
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

/** One browser context with the network held (the F95 proof's, cut to what this one needs). */
async function open(engine, viewport, { documents = {}, account = false } = {}) {
  const browser = await ENGINES[engine].launch()
  const ctx = await browser.newContext({ viewport, reducedMotion: 'reduce', deviceScaleFactor: 1, locale: 'pt-BR', serviceWorkers: 'block', ...(viewport.width < 600 ? { hasTouch: true } : {}) })
  const stub = firestoreStub(documents)
  const net = { aborted: [] }
  const errors = []
  await ctx.addInitScript(() => { try { localStorage.setItem('albumblender:lang', 'pt') } catch {} })
  await ctx.addInitScript(() => { window.MusicKit = { configure: async () => {}, getInstance: () => ({ isAuthorized: false, api: { music: async () => ({ data: { data: [] } }) } }) } })
  await ctx.route('**/*', async (route) => {
    const request = route.request()
    const url = request.url()
    const u = new URL(url)
    if (!OK_SCHEMES.has(u.protocol) || NEVER.includes(u.hostname)) { net.aborted.push(u.hostname || u.protocol); return route.abort('blockedbyclient') }
    if (u.origin === site.origin) return route.continue()
    if (u.hostname === 'firestore.googleapis.com') return stub.handle(route).catch(() => {})
    if (u.hostname === 'identitytoolkit.googleapis.com' && url.includes('accounts:signUp')) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ idToken: ANON_TOKEN, refreshToken: 'fixture', expiresIn: '3600', localId: 'guest-uid' }) })
    if (u.hostname === 'identitytoolkit.googleapis.com' && url.includes('accounts:lookup')) {
      const user = account
        ? { localId: 'preview-uid', email: 'preview@example.invalid', displayName: 'Admin', emailVerified: true, providerUserInfo: [{ providerId: 'password', federatedId: 'preview@example.invalid', email: 'preview@example.invalid' }] }
        : { localId: 'guest-uid' }
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ users: [{ ...user, lastLoginAt: String(Date.now()), createdAt: String(Date.now()) }] }) })
    }
    if (u.hostname === 'securetoken.googleapis.com') {
      const token = account ? ID_TOKEN : ANON_TOKEN
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: token, id_token: token, expires_in: '3600', token_type: 'Bearer', refresh_token: 'fixture', user_id: account ? 'preview-uid' : 'guest-uid', project_id: 'x' }) })
    }
    if (STATIC.has(u.hostname)) return route.continue()
    net.aborted.push(u.hostname)
    return route.abort('blockedbyclient')
  })
  const page = await ctx.newPage()
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()) })
  page.on('pageerror', (error) => errors.push('pageerror: ' + error.message))
  page.on('dialog', (dialog) => dialog.dismiss())
  if (account) {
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
  }
  return { browser, ctx, page, stub, net, errors }
}

const real = (errors) => errors.filter((text) => !/ERR_BLOCKED_BY_CLIENT|Failed to load resource|ERR_FAILED|net::ERR|due to access control checks|blockedbyclient|cdn\.jsdelivr\.net/i.test(text))

const SOURCE = { lang: 1, kind: 'order', keys: [{ signals: ['ownRank', 'spotifyPopularity'], direction: 'asc' }] }
const ADMIN = {
  'cmsAdmins/preview-uid': { role: 'super' }, 'published/texts_en': { _schemaVersion: 1, rev: 1, texts: {} }, 'published/texts_pt': { _schemaVersion: 1, rev: 1, texts: {} },
  'published/sources': { _schemaVersion: 1, rev: 1, sources: { 'source-1': { name: { pt: 'Meu ranking', en: 'My ranking' }, version: 1, definition: SOURCE } } },
}
const SERIES = { name: 'Proof mix', albumQueries: [] }
const SERIES_DOCS = { 'artifacts/mjrp-albums/users/guest-uid/curator/data/series/proof-series': SERIES }
const entry = (over) => ({ visible: true, look: { color: 'amber', icon: 'sparkles' }, texts: {}, shown: ['duration', 'rankingType'], start: {}, ...over })
const RECIPES = {
  _schemaVersion: 1, rev: 1, order: ['own-r', 'mjrp-balanced-cascade'], recommended: 'mjrp-balanced-cascade',
  recipes: {
    'own-r': entry({ texts: { pt: { name: 'Minha receita' }, en: { name: 'My recipe' } }, shown: ['groupingStrategy'], definition: { source: 'own:source-9', direction: 'top', skip: 0, take: 3, minSeconds: 0, maxSeconds: 0, grouping: 'by_album' } }),
    'mjrp-balanced-cascade': entry(),
  },
}
const shot = (page, name) => page.screenshot({ path: path.join(OUT, name), type: 'jpeg', quality: 70, fullPage: false })

for (const engine of WANTED) {
  // UAT-340 and UAT-343 part 1, in the Painel
  for (const [w, h] of [[390, 844], [1280, 800]]) {
    const tag = `${engine} ${w}`
    const run = await open(engine, { width: w, height: h }, { documents: ADMIN, account: true })
    const { page } = run
    try {
      await page.goto(SITE + '/admin/recipes', { waitUntil: 'domcontentloaded' })
      await page.waitForSelector('.cms[data-section="recipes"][data-phase="ready"] [data-act="new-recipe"]', { timeout: 25000 })
      await page.locator('[data-act="new-recipe"]').click()
      await page.waitForSelector('[data-builder]')
      await page.locator('[data-own-source="source-1"]').click()
      await page.waitForSelector('.rcp-pvr', { timeout: 8000 })
      const order = await page.locator('[data-preview-album="okc"] .rcp-pvr .tt').evaluateAll((all) => all.slice(0, 3).map((el) => el.firstChild.textContent))
      const guide = await page.locator('.rcp-pvguide').innerText()
      say(`${tag} UAT-343(1) the builder's preview orders by the chosen own source (the owner's places first), and says so`, same(order, ['Paranoid Android', 'Let Down', 'Exit Music (For a Film)']) && /A ordem abaixo é a desta fonte própria/.test(guide) && !/popularidade no Spotify/.test(guide), order.join(' | '))
      await shot(page, `uat-343-${engine}-${w}-builder-own-order.jpg`)
      await page.locator('[data-act="to-own-source"]').click()
      await page.waitForSelector('[data-source-screen]')
      await page.waitForTimeout(200)
      const top = await page.evaluate(() => {
        const bar = document.querySelector('.cms .ak-top'); const screen = document.querySelector('[data-source-screen]')
        return { barShown: getComputedStyle(bar).display !== 'none', screenTop: Math.round(screen.getBoundingClientRect().top), scroll: document.documentElement.scrollWidth <= window.innerWidth + 1 }
      })
      if (w < 600) say(`${tag} UAT-340 on the phone the section header is not drawn: the screen starts at the top (was ~170 px down)`, !top.barShown && top.screenTop < 40 && top.scroll, JSON.stringify(top))
      else say(`${tag} UAT-340 on the computer the section header stays`, top.barShown, JSON.stringify(top))
      await shot(page, `uat-340-${engine}-${w}-source-screen.jpg`)
      say(`${tag} no error in the console`, real(run.errors).length === 0, real(run.errors).join(' | '))
    } finally { await run.browser.close() }
  }
  // UAT-341 on the Blend
  for (const [w, h] of [[390, 844], [1280, 800]]) {
    const tag = `${engine} ${w}`
    const run = await open(engine, { width: w, height: h }, { documents: { ...SERIES_DOCS, 'published/recipes': RECIPES } })
    const { page } = run
    try {
      await page.goto(SITE + '/start', { waitUntil: 'load' })
      await page.waitForFunction(() => document.getElementById('app')?.children.length > 0 && window.albumSeriesStore && window.router, null, { timeout: 40000 })
      await page.evaluate(() => window.router.navigate('/blend?seriesId=proof-series'))
      await page.waitForSelector('[data-recipe-id="own-r"]', { timeout: 20000 })
      await page.waitForTimeout(1200)
      await page.locator('[data-recipe-id="own-r"]').click()
      await page.waitForSelector('[data-own-source-unavailable]')
      await page.waitForTimeout(400)
      const seen = await page.evaluate(() => {
        const note = document.querySelector('[data-own-source-unavailable]').getBoundingClientRect()
        return { noteTop: Math.round(note.top), noteBottom: Math.round(note.bottom), viewport: window.innerHeight, results: document.querySelector('#blend-results').textContent.trim() }
      })
      say(`${tag} UAT-341 the warning is by the chosen card, inside the visible screen, and the results area stays empty`, seen.noteTop >= 0 && seen.noteBottom <= seen.viewport && seen.results === '', JSON.stringify(seen))
      await shot(page, `uat-341-${engine}-${w}-blend-unavailable.jpg`)
      say(`${tag} no error in the console`, real(run.errors).length === 0, real(run.errors).join(' | '))
    } finally { await run.browser.close() }
  }
}
server.close()
const failed = results.filter((r) => !r.ok)
fs.writeFileSync(path.join(OUT, 'verify-proof.txt'), results.map((r) => `${r.ok ? 'PASS' : 'FAIL'} ${r.name}${r.detail ? ' — ' + r.detail : ''}`).join('\n') + `\n\n${results.length - failed.length} of ${results.length} pass\n`)
console.log(`${results.length - failed.length} of ${results.length} pass`)
process.exit(failed.length ? 1 : 0)
