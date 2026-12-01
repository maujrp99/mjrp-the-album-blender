// F101 · UAT-347 and UAT-348, the fix's own check in a real browser (not the independent recheck): the built site of the branch,
// the Painel at /admin/texts with the stand-in administrator and the in-memory Firestore, against the approved prototype A2.
//   DIST=<built site> OUT=<this folder> [ENGINES=chromium,webkit] node reports/evidence/F101/fix-uat-347-348/verify.mjs
// UAT-347: the box of «Só os que aguardam você» and each row's box measure 18 × 18 px and carry the Painel's orange (accent-color).
// UAT-348: in the sheet «Escolha a tela» (phone) the list keeps 10 px each side, as the prototype.
// SAFETY: the network layer is the F101 judge's (reports/evidence/F101/recheck/judge.mjs), copied unchanged below: Apple and Spotify
// hosts and every non-http scheme are ABORTED; production Firebase is never reached (answered by in-memory stand-ins); the
// administrator is a stand-in record in the page's own storage; no password is typed; no app of this Mac is opened.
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
const { pt: sitePt } = await import(path.join(process.cwd(), 'public/js/i18n/pt/index.js'))
const { pt: discogsPt } = await import(path.join(process.cwd(), 'public/js/features/discogs/texts.js'))
const SITE_KEYS = Object.keys({ ...sitePt, ...discogsPt })
const WAITING = SITE_KEYS.filter((key) => key.startsWith('start.')).slice(5, 17)
const documents = {
  'cmsAdmins/preview-uid': { role: 'super' }, 'cmsWork/approved_pt': { keys: SITE_KEYS.filter((key) => !WAITING.includes(key)) },
  'published/texts_en': { _schemaVersion: 1, rev: 1, texts: {} }, 'published/texts_pt': { _schemaVersion: 1, rev: 1, texts: {} },
}
const PROTO = 'file://' + path.join(process.cwd(), 'design/proposals/f101-texts/option-a2-side-list-b-index.html')
const shot = (page, name) => page.screenshot({ path: path.join(OUT, name), type: 'jpeg', quality: 70, fullPage: false })
const boxes = () => ['.cms-only input', '.cms-chk input'].map((sel) => {
  const el = document.querySelector(sel)
  if (!el) return { sel, missing: true }
  const r = el.getBoundingClientRect()
  return { sel, w: Math.round(r.width), h: Math.round(r.height), accent: getComputedStyle(el).accentColor, checked: el.checked }
})
const sheet = (dialog) => {
  const d = document.querySelector(dialog); const list = d.querySelector('.tx-list'); const b = d.querySelector('[data-screen]')
  const dr = d.getBoundingClientRect(), br = b.getBoundingClientRect(), ls = getComputedStyle(list)
  return { listPadding: ls.padding, rowLeftFromSheet: Math.round(br.left - dr.left), rowRightFromSheet: Math.round(dr.right - br.right), rowWidth: Math.round(br.width), sheetWidth: Math.round(dr.width) }
}
const ORANGE = 'rgb(249, 115, 22)'
const facts = {}

for (const engine of WANTED) {
  // the prototype, the same states
  const pb = await ENGINES[engine].launch()
  try {
    for (const [w, h] of [[1280, 800], [375, 812]]) {
      const ctx = await pb.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce', deviceScaleFactor: 1, locale: 'pt-BR', serviceWorkers: 'block' })
      await ctx.route('**/*', (route) => (/^(file|data):/.test(route.request().url()) ? route.continue() : route.abort('blockedbyclient')))
      const page = await ctx.newPage()
      await page.goto(`${PROTO}#s=${w > 600 ? 'only' : 'waiting'}&bare=1`); await page.waitForSelector('.tx-split', { timeout: 8000 }); await page.waitForTimeout(150)
      if (w > 600) facts[`proto ${engine} ${w} boxes`] = await page.evaluate(boxes)
      else { await page.locator('.tx-pick').click(); await page.waitForTimeout(150); facts[`proto ${engine} ${w} sheet`] = await page.evaluate(sheet, '.tx-sheet-in'); await shot(page, `proto-${engine}-${w}-sheet.jpg`) }
      await ctx.close()
    }
  } finally { await pb.close() }
  // the built site
  for (const [w, h] of [[1280, 800], [375, 812]]) {
    const tag = `${engine} ${w}`
    const run = await open(engine, { width: w, height: h }, { documents, account: true })
    const { page } = run
    try {
      await page.goto(SITE + '/admin/texts/start', { waitUntil: 'domcontentloaded' })
      await page.waitForSelector('.cms[data-section="texts"][data-phase="ready"] .tx-body', { timeout: 25000 })
      if (w > 600) {
        await page.locator('.cms-only input').check(); await page.waitForTimeout(300)
        await page.locator('.cms-chk input').first().check(); await page.waitForTimeout(200)
        const got = await page.evaluate(boxes); facts[`prod ${tag} boxes`] = got
        await shot(page, `prod-${engine}-${w}-only.jpg`)
        for (const b of got) say(`${tag} UAT-347 ${b.sel} is 18 × 18 and orange (${b.checked ? 'ticked' : 'not ticked'})`, !b.missing && b.w === 18 && b.h === 18 && b.accent === ORANGE, JSON.stringify(b))
      } else {
        await page.locator('.tx-pick').click(); await page.waitForSelector('[data-sheet] [role="dialog"]'); await page.waitForTimeout(200)
        const got = await page.evaluate(sheet, '[data-sheet] [role="dialog"]'); facts[`prod ${tag} sheet`] = got
        const proto = facts[`proto ${engine} ${w} sheet`]
        await shot(page, `prod-${engine}-${w}-sheet.jpg`)
        say(`${tag} UAT-348 the list in the sheet keeps 10 px each side (prototype: row ${proto.rowLeftFromSheet} px from the left, ${proto.rowRightFromSheet} px from the right)`, got.listPadding === '10px 10px 12px' && got.rowLeftFromSheet === proto.rowLeftFromSheet && got.rowRightFromSheet === proto.rowRightFromSheet, JSON.stringify(got))
        say(`${tag} no sideways scroll`, await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1))
      }
      say(`${tag} no error in the console`, real(run.errors).length === 0, real(run.errors).join(' | '))
    } finally { await run.browser.close() }
  }
}
server.close()
fs.writeFileSync(path.join(OUT, 'verify-facts.json'), JSON.stringify(facts, null, 2))
const failed = results.filter((r) => !r.ok)
fs.writeFileSync(path.join(OUT, 'verify-proof.txt'), results.map((r) => `${r.ok ? 'PASS' : 'FAIL'} ${r.name}${r.detail ? ' — ' + r.detail : ''}`).join('\n') + `\n\n${results.length - failed.length} of ${results.length} pass\n`)
console.log(`${results.length - failed.length} of ${results.length} pass`)
process.exit(failed.length ? 1 : 0)
