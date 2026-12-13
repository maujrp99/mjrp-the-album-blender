// F100 · the small fixes of the Painel (UAT-338, 339, 344 to 346, 349, 350): one quick check in a real browser on the built site,
// with the stand-in administrator and the in-memory Firestore (copied from reports/evidence/F101/fix-uat-347-348/verify.mjs).
//   DIST=<built site> OUT=<this folder> node reports/evidence/F100/uat-small-fixes/verify.mjs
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
  'published/site': { _schemaVersion: 1, rev: 1, switches: { discogsValues: true, portugueseForAll: false } },
}
const shot = (page, name) => page.screenshot({ path: path.join(OUT, name), type: 'jpeg', quality: 70, fullPage: false })
const style = (page, selector, props) => page.evaluate(([sel, list]) => { const el = document.querySelector(sel); if (!el) return null; const cs = getComputedStyle(el); return Object.fromEntries(list.map((p) => [p, cs[p]])) }, [selector, props])
const facts = {}
const GREY_OR_GREEN = (c) => c

for (const [w, h] of [[1280, 800], [390, 844]]) {
  const tag = `chromium ${w}`
  const run = await open('chromium', { width: w, height: h }, { documents, account: true })
  const { page } = run
  const go = async (route, ready) => { await page.goto(SITE + route, { waitUntil: 'domcontentloaded' }); await page.waitForSelector(ready, { timeout: 25000 }); await page.waitForTimeout(300) }
  try {
    // overview: UAT-338
    await go('/admin', '.cms-areas')
    facts[`${tag} overview`] = { open: await style(page, '.cms-area .cms-lnk', ['color', 'textDecorationLine']), last: await style(page, '.cms-last', ['borderTopWidth', 'paddingTop']), textsRow: await page.evaluate(() => document.querySelector('[data-area="texts"]')?.innerText) }
    await shot(page, `overview-${w}.jpg`)
    say(`${tag} UAT-338 «Abrir →» is orange, not underlined`, facts[`${tag} overview`].open?.textDecorationLine === 'none' && facts[`${tag} overview`].open?.color !== 'rgb(255, 255, 255)', JSON.stringify(facts[`${tag} overview`].open))
    say(`${tag} UAT-338 «Última publicação» is a card`, facts[`${tag} overview`].last?.borderTopWidth === '1px', JSON.stringify(facts[`${tag} overview`].last))
    // switches: UAT-345 and UAT-346
    await go('/admin/switches', '[data-switch]')
    const tags = await page.evaluate(() => [...document.querySelectorAll('[data-switch-tag]')].map((el) => ({ tag: el.getAttribute('data-switch-tag'), color: getComputedStyle(el).color, background: getComputedStyle(el).backgroundColor })))
    facts[`${tag} switches`] = { tags, later: await style(page, '.cms-feat-later', ['borderTopStyle', 'borderTopWidth']), laterBold: await page.evaluate(() => document.querySelector('.cms-feat-later b')?.textContent) }
    await shot(page, `switches-${w}.jpg`)
    const on = tags.find((x) => x.tag === 'on'), off = tags.find((x) => x.tag === 'off')
    say(`${tag} UAT-345 «on in production» and «off in production» do not look the same`, on && off && (on.color !== off.color || on.background !== off.background), JSON.stringify({ on, off }))
    say(`${tag} UAT-346 the candidates are a dashed box with a bold title`, facts[`${tag} switches`].later?.borderTopStyle === 'dashed' && Boolean(facts[`${tag} switches`].laterBold), JSON.stringify(facts[`${tag} switches`].later) + ' ' + facts[`${tag} switches`].laterBold)
    // menu: UAT-338 / 339
    await go('/admin/menu', '[data-block="menu-order"]')
    facts[`${tag} menu`] = { names: await page.evaluate(() => [...document.querySelectorAll('[data-block="menu-names"] .cms-named-h b')].map((b) => b.textContent)), draggable: await page.evaluate(() => [...document.querySelectorAll('.cms-order-row')].map((r) => r.getAttribute('draggable'))), samplePill: await style(page, '.cms-barsample li', ['borderTopWidth', 'borderTopLeftRadius']) }
    await shot(page, `menu-${w}.jpg`)
    say(`${tag} UAT-338 stop names in Portuguese`, facts[`${tag} menu`].names.join() === 'Criar,Álbuns,Mistura,Playlists,Acervo', facts[`${tag} menu`].names.join())
    say(`${tag} UAT-339 the rows of the order are draggable`, facts[`${tag} menu`].draggable.every((v) => v === 'true'), facts[`${tag} menu`].draggable.join())
    // drag by mouse (the real drag and drop of the browser) on the computer
    if (w > 600) {
      const before = await page.getAttribute('.cms-order', 'data-order')
      await page.dragAndDrop('[data-stop="inventory"] .cms-order-grip', '[data-stop="home"]')
      await page.waitForTimeout(200)
      const after = await page.getAttribute('.cms-order', 'data-order')
      say(`${tag} UAT-339 dragging a stop onto another moves it`, before !== after && after.startsWith('inventory'), `${before} -> ${after}`)
      await shot(page, `menu-dragged-${w}.jpg`)
      await page.locator('.ak-top [data-act="discard"]').click(); await page.waitForTimeout(200)
    }
    // tab: UAT-338
    await go('/admin/tab', '[data-block="tab-app"]')
    facts[`${tag} tab`] = { cards: await page.evaluate(() => [...document.querySelectorAll('.ak-blk > .ak-blk-h b')].map((b) => b.textContent)), entrySample: await page.evaluate(() => document.querySelector('[data-band="entry"] [data-tab-sample="pt"] .ak-tab span')?.textContent) }
    await shot(page, `tab-${w}.jpg`)
    say(`${tag} UAT-338 one card per tab, the blank entry title shows the page's own`, facts[`${tag} tab`].cards.length === 5 && facts[`${tag} tab`].entrySample?.startsWith('The Album Blender'), JSON.stringify(facts[`${tag} tab`]))
    // identity at the phone width: badges
    await go('/admin/identity', '[data-block="name-places"]')
    facts[`${tag} identity`] = await page.evaluate(() => [...document.querySelectorAll('.cms-places li > .ak-badge')].slice(0, 3).map((b) => Math.round(b.getBoundingClientRect().width)))
    await shot(page, `identity-${w}.jpg`)
    if (w < 600) say(`${tag} UAT-338 the badges are the size of their text, not the width of the row`, facts[`${tag} identity`].every((x) => x < 250), facts[`${tag} identity`].join())
    // texts: UAT-349 / 350 — a refused save twice, the page does not move
    await go('/admin/texts/albums', '.cms[data-section="texts"][data-phase="ready"] .tx-body')
    const KEY = await page.evaluate(() => [...document.querySelectorAll('[data-key]')].filter((row) => row.querySelector('[data-act="edit"]') && /\{\w+\}/.test(row.textContent ?? '')).map((row) => row.getAttribute('data-key')).at(-1))
    facts[`${tag} key`] = KEY
    await page.locator(`[data-key="${KEY}"] [data-act="edit"]`).scrollIntoViewIfNeeded()
    await page.locator(`[data-key="${KEY}"] [data-act="edit"]`).click()
    const field = page.locator(`[data-key="${KEY}"] [data-lang="pt"] input.ak-input`)
    await field.scrollIntoViewIfNeeded()
    await field.fill('texto sem o marcador')
    const y0 = await page.evaluate(() => window.scrollY + (document.querySelector('.cms')?.scrollTop ?? 0))
    const save = page.locator('.ak-top [data-act="save"]')
    await save.click(); await page.waitForTimeout(400)
    const first = await page.evaluate(() => { const m = document.querySelector('.ak-top [data-state]'); const r = m?.getBoundingClientRect(); return { state: m?.getAttribute('data-state'), top: r && Math.round(r.top), visible: Boolean(r && r.top >= 0 && r.bottom <= innerHeight) } })
    const y1 = await page.evaluate(() => window.scrollY + (document.querySelector('.cms')?.scrollTop ?? 0))
    await shot(page, `texts-refused-${w}.jpg`)
    await field.fill('outro texto, ainda sem o marcador')
    await save.click(); await page.waitForTimeout(400)
    const second = await page.evaluate(() => { const m = document.querySelector('.ak-top [data-state]'); const r = m?.getBoundingClientRect(); return { state: m?.getAttribute('data-state'), visible: Boolean(r && r.top >= 0 && r.bottom <= innerHeight) } })
    facts[`${tag} texts`] = { first, second, scrollBefore: y0, scrollAfter: y1 }
    say(`${tag} UAT-349 a refusal is in the window, the first time and the second`, first.visible && second.visible && first.state === 'invalid' && second.state === 'invalid', JSON.stringify(facts[`${tag} texts`]))
    say(`${tag} UAT-350 the page did not move to the message`, y0 === y1, `${y0} -> ${y1}`)
    await page.locator('.ak-top [data-act="discard"]').click(); await page.waitForTimeout(200)
    // file: UAT-338
    await go('/admin/file', '[data-block="file-upload"]')
    await shot(page, `file-${w}.jpg`)
    say(`${tag} no error in the console`, real(run.errors).length === 0, real(run.errors).join(' | '))
  } finally { await run.browser.close() }
}
server.close()
fs.writeFileSync(path.join(OUT, 'verify-facts.json'), JSON.stringify(facts, null, 2))
const failed = results.filter((r) => !r.ok)
fs.writeFileSync(path.join(OUT, 'verify-proof.txt'), results.map((r) => `${r.ok ? 'PASS' : 'FAIL'} ${r.name}${r.detail ? ' — ' + r.detail : ''}`).join('\n') + `\n\n${results.length - failed.length} of ${results.length} pass\n`)
console.log(`${results.length - failed.length} of ${results.length} pass`)
process.exit(failed.length ? 1 : 0)
