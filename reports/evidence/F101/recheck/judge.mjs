// F101 · the INDEPENDENT visual recheck (the judge did not build it). Product (built site of the branch) against the approved
// prototype A2 (design/proposals/f101-texts/option-a2-side-list-b-index.html): captures of both sides in the same states, the
// measurable facts of the side list on both sides, and the flows used by hand (approve one / selected / all, see more, fold,
// discard, edit + publish a Painel text, conflict, owned-elsewhere links, the phone sheet).
//   DIST=<built site> OUT=<this folder> [ENGINES=chromium,webkit] node reports/evidence/F101/recheck/judge.mjs
// SAFETY: the network layer below is the builder's proof's (reports/evidence/F101/texts/proof.mjs), unchanged: Apple and Spotify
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
const noScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)
const shot = (page, name) => page.screenshot({ path: path.join(OUT, name), type: 'jpeg', quality: 70, fullPage: false })
const element = (page, selector, name) => page.locator(selector).first().screenshot({ path: path.join(OUT, name), type: 'jpeg', quality: 75 })

const { pt: sitePt } = await import(path.join(process.cwd(), 'public/js/i18n/pt/index.js'))
const { pt: discogsPt } = await import(path.join(process.cwd(), 'public/js/features/discogs/texts.js'))
const SITE_KEYS = Object.keys({ ...sitePt, ...discogsPt })
const of = (area, from, count) => SITE_KEYS.filter((key) => key.startsWith(area + '.')).slice(from, from + count)
// what waits: the prototype's scenario «waiting» (2 notices, 6 albums, 9 inventory, 12 start) + one of the menu names
const WAITING = [...of('notices', 3, 2), ...of('albums', 10, 6), ...of('inventory', 40, 9), ...of('start', 5, 12), 'shell.phone.tabBlend']
const APPROVED = SITE_KEYS.filter((key) => !WAITING.includes(key))
const base = (approved) => ({
  'cmsAdmins/preview-uid': { role: 'super' }, 'cmsWork/approved_pt': { keys: approved },
  'published/texts_en': { _schemaVersion: 1, rev: 1, texts: {} }, 'published/texts_pt': { _schemaVersion: 1, rev: 1, texts: {} },
})
const ready = (page) => page.waitForSelector('.cms[data-section="texts"][data-phase="ready"] .tx-body', { timeout: 25000 })
const count = (page, selector) => page.locator(selector).count()
const text = (page, selector) => page.locator(selector).first().innerText().catch(() => '')
const PROTO = 'file://' + path.join(process.cwd(), 'design/proposals/f101-texts/option-a2-side-list-b-index.html')
const facts = {}
const notes = []

/** The measurable look of the side list and of a row: the same reading on both sides. */
const look = () => {
  const cs = (el, pseudo) => el ? getComputedStyle(el, pseudo) : null
  const pick = (s, keys) => s ? Object.fromEntries(keys.map((k) => [k, s[k]])) : null
  const list = document.querySelector('.tx-split > .tx-list')
  const out = {}
  if (list && getComputedStyle(list).display !== 'none') {
    const r = list.getBoundingClientRect()
    out.list = { w: Math.round(r.width), ...pick(cs(list), ['position', 'top', 'paddingTop', 'paddingLeft', 'borderTopWidth', 'borderTopLeftRadius', 'backgroundColor', 'borderTopColor']) }
    const on = list.querySelector('[aria-current="true"]'); const off = [...list.querySelectorAll('[data-screen]')].find((b) => b !== on && !b.classList.contains('dim'))
    const K = ['fontSize', 'fontWeight', 'fontFamily', 'color', 'backgroundColor', 'paddingLeft', 'paddingRight', 'minHeight', 'borderTopLeftRadius', 'boxShadow', 'lineHeight']
    const D = ['width', 'height', 'backgroundColor', 'boxShadow', 'borderTopLeftRadius', 'left', 'borderTopWidth', 'borderTopColor']
    if (on) { out.on = pick(cs(on), K); out.onDot = pick(cs(on, '::before'), D); out.onH = Math.round(on.getBoundingClientRect().height) }
    if (off) { out.off = pick(cs(off), K); out.offDot = pick(cs(off, '::before'), D); out.line = pick(cs(off.parentElement, '::after'), ['width', 'backgroundColor', 'left']); out.offH = Math.round(off.getBoundingClientRect().height)
      const c = off.querySelector('.tx-c'); out.total = pick(cs(c), ['fontSize', 'fontFamily', 'color', 'fontWeight']); out.totalRight = Math.round(r.right - c.getBoundingClientRect().right) }
    const n = list.querySelector('[data-screen] .cms-n'); if (n) out.badge = { ...pick(cs(n), ['fontSize', 'backgroundColor', 'color', 'borderTopLeftRadius', 'height', 'minWidth']), beforeTotal: n.getBoundingClientRect().right <= n.parentElement.querySelector('.tx-c').getBoundingClientRect().left + 1 }
    const fold = list.querySelector('.tx-fold'); out.fold = pick(cs(fold), ['fontSize', 'fontWeight', 'fontFamily', 'letterSpacing', 'textTransform', 'color', 'marginTop', 'minHeight'])
    const legend = list.querySelector('.tx-legend'); out.legend = legend ? { text: legend.innerText.trim().slice(0, 80), ...pick(cs(legend), ['fontSize', 'color']) } : null
    out.areas = [...list.querySelectorAll('.tx-fold')].map((f) => f.innerText.replace(/\s+/g, ' ').trim() + ' [' + f.getAttribute('aria-expanded') + ']')
    out.screens = [...list.querySelectorAll('[data-screen]')].map((b) => b.innerText.replace(/\s+/g, ' ').trim())
  }
  const pk = document.querySelector('.tx-pick')
  if (pk && getComputedStyle(pk).display !== 'none') out.pick = { h: Math.round(pk.getBoundingClientRect().height), w: Math.round(pk.getBoundingClientRect().width), text: pk.innerText.replace(/\s+/g, ' ').trim(), ...pick(cs(pk), ['borderTopLeftRadius', 'backgroundColor', 'borderTopWidth', 'fontSize']) }
  const row = document.querySelector('.tx-body .cms-row')
  if (row) { const b = (s) => row.querySelector(s)?.getBoundingClientRect(); const en = b('[data-cell="en"], .cms-cell'); const cells = row.querySelectorAll('.cms-cell'); const pt = cells[1]?.getBoundingClientRect()
    out.row = { ...pick(cs(row), ['paddingTop', 'paddingLeft', 'borderTopStyle', 'borderTopLeftRadius', 'backgroundColor', 'gap']), sideBySide: en && pt ? Math.abs(en.top - pt.top) < 2 : null, key: pick(cs(row.querySelector('.cms-key')), ['fontSize', 'fontFamily', 'color']), text: pick(cs(row.querySelector('.cms-text')), ['fontSize', 'color']) } }
  const head = document.querySelector('[data-screen-head], .tx-head'); if (head) out.head = { text: head.innerText.replace(/\s+/g, ' ').trim().slice(0, 120), h: pick(cs(head.querySelector('h2,h3,b')), ['fontSize', 'fontWeight', 'fontFamily']) }
  const top = document.querySelector('.ak-top'); if (top) out.top = { acts: [...top.querySelectorAll('button')].map((b) => b.innerText.trim() + (b.disabled ? ' (off)' : '')), info: top.querySelector('.cms-bar-info')?.innerText ?? null }
  return out
}

async function proto(engine, width, height) {
  const browser = await ENGINES[engine].launch()
  const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', deviceScaleFactor: 1, locale: 'pt-BR', serviceWorkers: 'block' })
  await ctx.route('**/*', (route) => (route.request().url().startsWith('file:') || route.request().url().startsWith('data:') ? route.continue() : route.abort('blockedbyclient')))
  const page = await ctx.newPage()
  try {
    for (const s of ['waiting', 'today', 'only', 'only-none', 'search', 'search-none', 'menu', 'panel', 'edit', 'confirm', 'conflict']) {
      await page.goto('about:blank'); await page.goto(`${PROTO}#s=${s}&bare=1`); await page.waitForSelector('.tx-body, .cms-empty, .tx-split', { timeout: 8000 }).catch(() => {})
      await page.waitForTimeout(150)
      if (s === 'conflict' || s === 'confirm') await page.evaluate(() => window.scrollTo(0, 0))
      await shot(page, `proto-${engine}-${width}-${s}.jpg`)
      facts[`proto ${engine} ${width} ${s}`] = await page.evaluate(look)
      if (s === 'waiting' && width < 600) { await page.locator('.tx-pick').click(); await page.waitForTimeout(150); await shot(page, `proto-${engine}-${width}-sheet.jpg`)
        facts[`proto ${engine} ${width} sheet`] = await page.evaluate(() => { const d = document.querySelector('.tx-sheet-in'); const l = [...d.querySelectorAll('[data-screen]')]; const b = l[0]; const s = getComputedStyle(b); return { title: d.querySelector('.tx-sheet-h').innerText.replace(/\s+/g, ' '), lines: l.length, minH: Math.min(...l.map((x) => x.getBoundingClientRect().height)), fontSize: s.fontSize, dot: getComputedStyle(b, '::before').width, radius: getComputedStyle(d).borderTopLeftRadius, maxH: Math.round(d.getBoundingClientRect().height), areas: [...d.querySelectorAll('.tx-fold')].map((f) => f.innerText.replace(/\s+/g, ' ').trim() + ' [' + f.getAttribute('aria-expanded') + ']') } }) }
    }
  } finally { await browser.close() }
}

async function product(engine, width, height) {
  const tag = `${engine} ${width}`
  const f = (s) => `prod-${engine}-${width}-${s}.jpg`
  const wide = width > 960
  const run = await open(engine, { width, height }, { documents: base(APPROVED), account: true })
  const { page } = run
  const AREA = { exportWindow: 'export', shell: 'frame', notices: 'frame', panelSave: 'panel', panelTexts: 'panel', panelMenu: 'panel' }
  const goTo = async (screen) => {
    if (wide) {
      const line = page.locator(`.tx-split > .tx-list [data-screen="${screen}"]`)
      if (!(await line.count())) { const folds = page.locator('.tx-split > .tx-list .tx-fold[aria-expanded="false"]'); const n = await folds.count(); for (let i = 0; i < n; i++) await folds.first().click() }
      await line.click()
    } else { await page.locator('.tx-pick').click(); await page.locator(`[data-sheet] [data-screen="${screen}"]`).click() }
    await page.waitForSelector(`[data-screen-head="${screen}"]`, { timeout: 8000 })
  }
  const saved = () => page.waitForSelector('[data-state="saved"]', { timeout: 10000 })
  try {
    await page.goto(SITE + '/admin/texts/start', { waitUntil: 'domcontentloaded' })
    await ready(page)
    say(`${tag} the Painel speaks Portuguese here (pt-BR browser)`, /^Textos/.test(await text(page, '.ak-top h1')), await text(page, '.ak-top h1'))
    await shot(page, f('waiting')); facts[`prod ${tag} waiting`] = await page.evaluate(look)
    say(`${tag} the menu badge and the filter count every screen (${WAITING.length})`, (await text(page, '.ak-nav a[href="/admin/texts"] .cms-n')) === String(WAITING.length) && (await text(page, '.cms-only')).includes(`(${WAITING.length})`), `${await text(page, '.ak-nav a[href="/admin/texts"] .cms-n')} · ${await text(page, '.cms-only')}`)
    say(`${tag} the screen's strip says 12 wait here`, /^12 /.test(await text(page, '.cms-bulk')), (await text(page, '.cms-bulk')).replace(/\s+/g, ' '))
    if (wide) {
      // current marking follows the click; folding an area
      await goTo('albums')
      const cur = await page.locator('.tx-split > .tx-list [aria-current="true"]').evaluateAll((n) => n.map((x) => x.dataset.screen))
      say(`${tag} one screen is marked as on view, and it is the one clicked`, same(cur, ['albums']) && new URL(page.url()).pathname === '/admin/texts/albums', cur.join(',') + ' ' + new URL(page.url()).pathname)
      const fold = page.locator('.tx-split > .tx-list [data-fold="export"]')
      const before = await fold.getAttribute('aria-expanded'); await fold.click(); const mid = await fold.getAttribute('aria-expanded'); const shown = await count(page, '.tx-split > .tx-list [data-area="export"] [data-screen]'); await fold.click(); const after = await fold.getAttribute('aria-expanded')
      say(`${tag} an area folds and unfolds on its heading (Export: ${before} → ${mid}, ${shown} screens → ${after})`, before === 'false' && mid === 'true' && shown > 0 && after === 'false')
      await page.locator('.tx-split > .tx-list [data-fold="export"]').click(); await page.locator('.tx-split > .tx-list [data-fold="panel"], .tx-split > .tx-list .tx-fold[aria-expanded="false"]').first().click().catch(() => {})
      await shot(page, f('all-open')); facts[`prod ${tag} all-open`] = await page.evaluate(look)
      say(`${tag} with every area open the list still ends inside the window (it scrolls inside)`, await page.evaluate(() => document.querySelector('.tx-split > .tx-list').getBoundingClientRect().bottom <= innerHeight))
    } else {
      await page.locator('.tx-pick').click(); await page.waitForSelector('[data-sheet] [role="dialog"]')
      await shot(page, f('sheet'))
      facts[`prod ${tag} sheet`] = await page.evaluate(() => { const d = document.querySelector('[data-sheet] [role="dialog"]'); const l = [...d.querySelectorAll('[data-screen]')]; const b = l[0]; const s = getComputedStyle(b); return { title: (d.querySelector('.tx-sheet-h') ?? d.firstElementChild).innerText.replace(/\s+/g, ' '), lines: l.length, minH: Math.min(...l.map((x) => x.getBoundingClientRect().height)), fontSize: s.fontSize, dot: getComputedStyle(b, '::before').width, radius: getComputedStyle(d).borderTopLeftRadius, maxH: Math.round(d.getBoundingClientRect().height), areas: [...d.querySelectorAll('.tx-fold')].map((x) => x.innerText.replace(/\s+/g, ' ').trim() + ' [' + x.getAttribute('aria-expanded') + ']'), current: d.querySelector('[aria-current="true"]')?.dataset.screen } })
      await page.locator('[data-sheet] [data-screen="albums"]').click(); await page.waitForSelector('[data-screen-head="albums"]')
      say(`${tag} the sheet: picking «Álbuns» closes it and opens that screen`, await count(page, '[data-sheet]') === 0 && new URL(page.url()).pathname === '/admin/texts/albums')
    }
    // «Ver mais N» brings N
    await goTo('albums')
    const moreText = await text(page, '.tx-body [data-act="more"]'); const n0 = await count(page, '.tx-body .cms-row'); await page.locator('.tx-body [data-act="more"]').click(); const n1 = await count(page, '.tx-body .cms-row')
    say(`${tag} «${moreText}» brings as many rows as it says (${n0} → ${n1})`, Number(/\d+/.exec(moreText)?.[0]) === n1 - n0, moreText)
    // approve one
    const w0 = (run.stub.get('cmsWork/approved_pt').keys ?? []).length
    const k1 = await page.locator('.tx-body .cms-row:has([data-act="approve"])').first().getAttribute('data-key')
    await page.locator(`[data-key="${k1}"] [data-act="approve"]`).click(); await saved()
    say(`${tag} OLD: approve one text — it leaves the waiting, the counts follow (${WAITING.length - 1})`, (run.stub.get('cmsWork/approved_pt').keys ?? []).includes(k1) && (await text(page, '.cms-only')).includes(`(${WAITING.length - 1})`) && await count(page, `[data-key="${k1}"] [data-tag="pending"]`) === 0 && /^5 /.test(await text(page, '.cms-bulk')), `${k1} · ${await text(page, '.cms-only')}`)
    // approve the selected (2)
    const boxes = page.locator('.tx-body .cms-row .cms-chk input[type="checkbox"]')
    await boxes.nth(0).check(); await boxes.nth(1).check()
    const selText = await text(page, '.cms-bulk [data-act="approve-selected"]')
    await shot(page, f('selected'))
    await page.locator('.cms-bulk [data-act="approve-selected"]').click(); await page.waitForFunction((n) => document.querySelector('.cms-only')?.innerText.includes(`(${n})`), WAITING.length - 3, { timeout: 10000 }).catch(() => {})
    say(`${tag} OLD: approve the selected (2) — only those two`, /\(2\)/.test(selText) && (run.stub.get('cmsWork/approved_pt').keys ?? []).length === w0 + 3 && (await text(page, '.cms-only')).includes(`(${WAITING.length - 3})`), `${selText} · ${await text(page, '.cms-only')}`)
    // approve all of this screen
    await page.locator('.cms-bulk [data-act="approve-screen"]').click(); await page.waitForFunction(() => !document.querySelector('.cms-bulk'), null, { timeout: 10000 }).catch(() => {})
    say(`${tag} OLD: approve all of this screen — the strip goes, the others still wait (${WAITING.length - 6})`, await count(page, '.cms-bulk') === 0 && (await text(page, '.cms-only')).includes(`(${WAITING.length - 6})`) && (run.stub.get('cmsWork/approved_pt').keys ?? []).length === w0 + 6, await text(page, '.cms-only'))
    // only the ones waiting, across the screens
    await page.locator('.cms-only input').check(); await page.waitForSelector('.tx-sum')
    const groups = await page.locator('[data-group]').evaluateAll((nodes) => nodes.map((node) => node.getAttribute('data-group') + ':' + node.querySelectorAll('.cms-row').length))
    say(`${tag} «Só os que aguardam você» shows every screen that has some, grouped, in the order of the areas`, same(groups.map((g) => g.split(':')[0]), ['start', 'inventory', 'shell', 'notices']), `${await text(page, '.tx-sum')} · ${groups.join(' ')}`)
    await shot(page, f('only')); facts[`prod ${tag} only`] = await page.evaluate(look)
    say(`${tag} no sideways scroll on the filter`, await noScroll(page))
    await page.locator('[data-group="inventory"] [data-act="open-screen"]').click(); await page.waitForSelector('[data-screen-head="inventory"]')
    say(`${tag} «Abrir a tela» of a group opens that screen (the filter stays or goes: ${await page.locator('.cms-only input').isChecked()})`, new URL(page.url()).pathname === '/admin/texts/inventory')
    if (await page.locator('.cms-only input').isChecked()) await page.locator('.cms-only input').uncheck()
    // search
    await page.locator('#cms-q').fill('playlist'); await page.waitForSelector('.tx-sum')
    const sg = await page.locator('[data-group]').evaluateAll((nodes) => nodes.map((node) => node.getAttribute('data-group')))
    say(`${tag} the search groups by screen, the Painel's among them`, sg.length >= 8 && sg.some((g) => g.startsWith('panel')), `${await text(page, '.tx-sum')} · ${sg.join(' ')}`)
    await shot(page, f('search')); facts[`prod ${tag} search`] = await page.evaluate(look)
    await page.locator('#cms-q').fill('xilofone'); await page.waitForSelector('[data-empty="search"]'); await shot(page, f('search-none'))
    say(`${tag} the empty search says so and offers to clear`, await count(page, '[data-empty="search"] button') === 1, (await text(page, '[data-empty="search"]')).replace(/\s+/g, ' '))
    await page.locator('[data-empty="search"] button').click()
    // owned elsewhere
    await goTo('shell'); await shot(page, f('menu')); facts[`prod ${tag} menu`] = await page.evaluate(look)
    while (await count(page, '.tx-body [data-act="more"]')) await page.locator('.tx-body [data-act="more"]').click()
    const owned = await page.locator('.cms-row.owned').evaluateAll((rows) => rows.map((row) => ({ key: row.dataset.key, tag: row.querySelector('[data-tag="owned"]')?.textContent, edit: row.querySelector('[data-act="edit"]') !== null, open: row.querySelector('[data-act="open-owner"]')?.textContent, border: getComputedStyle(row).borderTopStyle })))
    say(`${tag} eight texts are owned elsewhere: dashed, no «Editar», «Abrir <tela> →»`, owned.length === 8 && owned.every((r) => !r.edit && r.border === 'dashed' && /→$/.test(r.open ?? '')), JSON.stringify(owned.map((r) => [r.key, r.open])))
    const dest = {}; const backs = []; let backNote = ''
    for (const key of ['shell.logo.title', 'shell.tab.title', 'shell.phone.tabAlbums']) {
      await page.locator(`[data-key="${key}"] [data-act="open-owner"]`).click(); await page.waitForFunction(() => !location.pathname.startsWith('/admin/texts'), null, { timeout: 8000 }).catch(() => {})
      await page.waitForSelector('.cms[data-phase="ready"]', { timeout: 10000 }).catch(() => {})
      dest[key] = new URL(page.url()).pathname + ' «' + (await text(page, '.ak-top h1')).split('\n')[0] + '»'
      if (key === 'shell.logo.title') {
        await page.goBack({ waitUntil: 'commit', timeout: 6000 }).catch(() => {})
        await page.waitForTimeout(1200)
        backNote = `Back from ${dest[key]} → ${new URL(page.url()).pathname}`
      }
      await page.goto(SITE + '/admin/texts/shell', { waitUntil: 'domcontentloaded' }); await ready(page)
      while (await count(page, '.tx-body [data-act="more"]')) await page.locator('.tx-body [data-act="more"]').click()
    }
    notes.push(`${tag} the browser's Back after «Abrir … →»: ${backNote} (the Painel replaces the history entry on every navigation, as on main: not a check of F101)`)
    // a Painel text: edit, discard, edit again, confirm, publish, read back
    await goTo('panelSave'); await shot(page, f('panel')); facts[`prod ${tag} panel`] = await page.evaluate(look)
    const edit = async (key, lang, value) => { if (!(await count(page, `[data-key="${key}"] .cms-editor`))) await page.locator(`[data-key="${key}"] [data-act="edit"]`).click(); await page.locator(`[data-key="${key}"] [data-lang="${lang}"] :is(input,textarea)`).first().fill(value) }
    await edit('admin.bar.save', 'pt', 'Salvar agora')
    const info1 = await text(page, '.ak-top .cms-bar-info'); const inTop = await count(page, '.ak-top [data-act="discard"]') === 1 && await count(page, '.ak-top [data-act="save"]') === 1
    await page.locator('.ak-top [data-act="discard"]').click(); await page.waitForTimeout(200)
    say(`${tag} Discard and Save are in the top bar; Discard throws the change away`, inTop && await page.locator('.ak-top [data-act="save"]').isDisabled() && (await text(page, '[data-key="admin.bar.save"] [data-cell="pt"] .cms-text')) === 'Salvar', `${info1} → ${await text(page, '.ak-top .cms-bar-info')}`)
    await edit('admin.bar.save', 'pt', 'Salvar agora'); await edit('admin.bar.discard', 'en', 'Throw away')
    await page.evaluate(() => window.scrollTo(0, 0)); await shot(page, f('edit')); facts[`prod ${tag} edit`] = await page.evaluate(look)
    await page.locator('.ak-top [data-act="save"]').click(); await page.waitForSelector('[data-state="confirm"]'); await shot(page, f('confirm'))
    say(`${tag} the confirmation names the two keys and has its two buttons`, (await text(page, '[data-state="confirm"]')).includes('admin.bar.save') && (await text(page, '[data-state="confirm"]')).includes('admin.bar.discard') && await count(page, '[data-state="confirm"] [data-act]') === 2, (await text(page, '[data-state="confirm"]')).replace(/\s+/g, ' '))
    await page.locator('[data-act="save-confirm"]').click(); await saved()
    say(`${tag} a Painel text is published like any other, and the Painel speaks it at once`, run.stub.get('published/texts_pt')?.texts?.['admin.bar.save'] === 'Salvar agora' && run.stub.get('published/texts_en')?.texts?.['admin.bar.discard'] === 'Throw away' && (await text(page, '.ak-top [data-act="save"]')) === 'Salvar agora', `${JSON.stringify(run.stub.get('published/texts_pt')?.texts)} · top bar «${await text(page, '.ak-top [data-act="save"]')}»`)
    await page.reload({ waitUntil: 'domcontentloaded' }); await ready(page)
    await page.waitForFunction(() => document.querySelector('.ak-top [data-act="save"]')?.textContent === 'Salvar agora', null, { timeout: 10000 }).catch(() => {})
    say(`${tag} opened again, the Painel reads its own published text; nothing waits because of it`, (await text(page, '.ak-top [data-act="save"]')) === 'Salvar agora' && (await text(page, '.cms-only')).includes(`(${WAITING.length - 6})`), `${await text(page, '.ak-top [data-act="save"]')} · ${await text(page, '.cms-only')}`)
    // conflict, on a text of the app (notices), then «Salvar o meu»
    await goTo('notices'); const nk = await page.locator('.tx-body .cms-row:has([data-act="edit"])').first().getAttribute('data-key')
    await edit(nk, 'pt', 'Meu texto.')
    run.stub.beforeNextRead('published/texts_pt', (other) => { const doc = other.get('published/texts_pt'); other.set('published/texts_pt', { ...doc, rev: doc.rev + 1, texts: { ...doc.texts, [nk]: 'Do outro aparelho.' } }) })
    await page.locator('.ak-top [data-act="save"]').click(); await page.locator('[data-act="save-confirm"]').click(); await page.waitForSelector('[data-state="conflict"]', { timeout: 10000 })
    const versions = await page.locator('[data-state="conflict"] .cms-conflict-grid > div').allInnerTexts()
    await page.locator('[data-state="conflict"]').scrollIntoViewIfNeeded(); await shot(page, f('conflict'))
    say(`${tag} OLD: the conflict shows the three versions`, versions.length === 3 && versions[1].includes('Do outro aparelho.') && versions[2].includes('Meu texto.'), versions.map((v) => v.replace(/\s+/g, ' ')).join(' | '))
    say(`${tag} no sideways scroll with the conflict open`, await noScroll(page))
    await page.locator('[data-act="conflict-mine"]').click(); await page.waitForFunction(() => !document.querySelector('[data-state="conflict"]'), null, { timeout: 10000 })
    await page.waitForTimeout(400)
    say(`${tag} OLD: «Salvar o meu» puts mine live over the other`, run.stub.get('published/texts_pt')?.texts?.[nk] === 'Meu texto.', String(run.stub.get('published/texts_pt')?.texts?.[nk]))
    say(`${tag} no console error; Apple and Spotify never asked`, real(run.errors).length === 0 && !run.net.aborted.some((host) => NEVER.includes(host)), real(run.errors).slice(0, 3).join(' ¦ '))
  } finally { await run.browser.close() }
}

for (const engine of WANTED) for (const [width, height] of [[1280, 800], [390, 844]]) {
  try { await proto(engine, width, height) } catch (error) { say(`${engine} ${width} prototype captured`, false, String(error?.stack ?? error).slice(0, 500)) }
  try { await product(engine, width, height) } catch (error) { say(`${engine} ${width} ran to its end`, false, String(error?.stack ?? error).slice(0, 700)) }
}
server.close()
const failed = results.filter((r) => !r.ok)
fs.writeFileSync(path.join(OUT, 'judge-facts.json'), JSON.stringify(facts, null, 1))
fs.writeFileSync(path.join(OUT, 'judge-proof.txt'), results.map((r) => `${r.ok ? 'PASS' : 'FAIL'} ${r.name}${r.detail ? ' — ' + r.detail : ''}`).concat(notes.map((n) => 'NOTE ' + n)).join('\n') + `\n\n${results.length - failed.length} of ${results.length} passed\n`)
console.log(`${results.length - failed.length} of ${results.length} passed`)
process.exit(failed.length ? 1 : 0)
