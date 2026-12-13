// F100 · UAT-339, the four remaining parts: the entry page's menu in the saved order, no flash of the file's own identity,
// the cards of Textos, Caixa and Receitas, the names of the stops for the computer and for the phone. A real browser on the built site,
// with the stand-in administrator and the in-memory Firestore (the harness of reports/evidence/F100/uat-small-fixes/verify.mjs).
//   DIST must be the build with VITE_SPLASH_COVERS=real (the entry page then reads the published identity, from the stand-in database).
//   DIST=<built site> OUT=<this folder> node reports/evidence/F100/uat-339-remaining/verify.mjs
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

let firestoreDelay = 0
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
    if (u.hostname === 'firestore.googleapis.com') { if (firestoreDelay) await new Promise((resolve) => setTimeout(resolve, firestoreDelay)); return stub.handle(route).catch(() => {}) }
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


// ---- the stand-in published identity: another order, a title, an icon and a mark of the owner's ----
const RED = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='
const BLUE = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPj/HwAC/wH/CXd6RgAAAABJRU5ErkJggg=='
const ORDER = ['inventory', 'home', 'albums', 'blend', 'playlists']
const identity = { _schemaVersion: 1, rev: 2, order: ORDER, entryTitle: { en: 'Whole albums', pt: 'Álbuns inteiros' }, panelTitle: { en: '', pt: '' }, icon: RED, mark: BLUE }
const SITE_OF = { start: 'start', albums: 'albums', blend: 'blend', playlists: 'playlists', inventory: 'inventory', home: 'start' }
const wantedOrder = ORDER.map((id) => SITE_OF[id])
const entryFacts = (page) => page.evaluate(() => ({
  title: document.title, icon: document.querySelector('link[rel="icon"]')?.getAttribute('href')?.slice(0, 40), mark: document.querySelector('img.logo')?.getAttribute('src')?.slice(0, 40),
  bar: [...document.querySelectorAll('#ms .stop')].map((a) => a.getAttribute('data-for')), foot: [...document.querySelectorAll('footer nav a[data-stop]')].map((a) => a.getAttribute('data-stop')),
  waiting: document.documentElement.classList.contains('ident-wait'), logoVisibility: getComputedStyle(document.querySelector('img.logo')).visibility,
  flip: getComputedStyle(document.querySelector('#ms .flipmark')).display, custom: document.getElementById('ms')?.getAttribute('data-order'),
}))
const ENTRY_KEY = 'albumblender:entry-identity'

for (const [w, h] of [[1280, 800], [390, 844]]) {
  const tag = `chromium ${w}`
  // ---- the entry page, FIRST visit: nothing kept; the mark waits for the read, then everything is the published ----
  {
    const run = await open('chromium', { width: w, height: h }, { documents: { ...documents, 'published/identity': identity } })
    const { page } = run
    firestoreDelay = 1500
    await page.goto(SITE + '/index.html', { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(400)
    const early = await entryFacts(page)
    facts[`${tag} entry first visit, before the read`] = early
    say(`${tag} UAT-339 first visit: the file's mark is held while the read goes (never the page)`, early.waiting && early.logoVisibility === 'hidden', JSON.stringify({ waiting: early.waiting, vis: early.logoVisibility }))
    await page.waitForFunction(() => document.querySelector('img.logo')?.getAttribute('src')?.startsWith('data:image/png'), null, { timeout: 8000 })
    await page.waitForTimeout(300)
    const late = await entryFacts(page)
    facts[`${tag} entry first visit, after the read`] = late
    say(`${tag} UAT-339 first visit: after the read the page has the published title, icon, mark and menu order`, late.title === 'Álbuns inteiros' && late.icon?.startsWith('data:image/png') && late.mark === BLUE.slice(0, 40) && late.bar.join() === wantedOrder.join() && late.foot.join() === wantedOrder.join() && !late.waiting && late.logoVisibility === 'visible', JSON.stringify(late))
    say(`${tag} UAT-339 the footer and the bar of the page have the one order`, late.bar.join() === late.foot.join(), `${late.bar} | ${late.foot}`)
    say(`${tag} UAT-339 the ⟲ of the story is not drawn between stops in another order`, late.custom === 'custom' && (w < 600 || late.flip === 'none'), `${late.custom} ${late.flip}`)
    const kept = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) || 'null')?.order, ENTRY_KEY)
    say(`${tag} UAT-339 what the read found is kept for the next visit`, kept?.join() === ORDER.join(), String(kept))
    await shot(page, `entry-first-${w}.jpg`)
    // the bar fills by the story whatever the order: scroll to the middle of the story
    await page.evaluate(() => document.getElementById('albums').scrollIntoView({ block: 'center' }))
    await page.waitForTimeout(500)
    const fill = await page.evaluate(() => {
      const bars = [...document.querySelectorAll('#eqbar i')]
      const slot = bars.length / 5
      return { lit: [0, 1, 2, 3, 4].map((place) => bars.slice(Math.round(place * slot), Math.round((place + 1) * slot)).filter((b) => b.classList.contains('on')).length), per: Math.round(slot), cur: document.querySelector('#ms .stop.cur')?.getAttribute('data-for'), on: [...document.querySelectorAll('#ms .stop.on')].map((a) => a.getAttribute('data-for')) }
    })
    facts[`${tag} entry fill`] = fill
    // order: inventory, start, albums, blend, playlists. In the story of «albums»: start is read (full), albums is being read (some), the others are not.
    say(`${tag} UAT-339 each stop lights its own stretch: Criar full, Álbuns part, the others none, wherever they stand`, fill.cur === 'albums' && fill.lit[0] === 0 && fill.lit[1] >= fill.per - 1 && fill.lit[2] > 0 && fill.lit[2] < fill.per && fill.lit[3] === 0 && fill.lit[4] === 0, JSON.stringify(fill))
    await shot(page, `entry-reading-${w}.jpg`)
    say(`${tag} entry page: no error in the console`, real(run.errors).length === 0, real(run.errors).join(' | '))
    firestoreDelay = 0
    await run.browser.close()
  }
  // ---- the entry page, SECOND visit: the copy is there; the read is slow (2.5 s) and the page is already the published at the first moment ----
  {
    const run = await open('chromium', { width: w, height: h }, { documents: { ...documents, 'published/identity': identity } })
    const { page } = run
    await page.addInitScript(([key, value]) => { try { localStorage.setItem(key, JSON.stringify(value)) } catch {} }, [ENTRY_KEY, identity])
    firestoreDelay = 2500
    // what the page has at EACH FRAME it draws (requestAnimationFrame runs right before a paint), from the first one on: the file's own must not be in any
    await page.addInitScript(() => {
      window.__seen = { titles: [], marks: [], icons: [], frames: 0 }
      const note = () => {
        const t = document.title; const m = document.querySelector('img.logo')?.getAttribute('src'); const i = document.querySelector('link[rel="icon"]')?.getAttribute('href')
        window.__seen.frames += 1
        if (m && !window.__seen.marks.includes(m.slice(0, 40))) window.__seen.marks.push(m.slice(0, 40))
        if (i && !window.__seen.icons.includes(i.slice(0, 40))) window.__seen.icons.push(i.slice(0, 40))
        if (t && !window.__seen.titles.includes(t)) window.__seen.titles.push(t)
        requestAnimationFrame(note)
      }
      requestAnimationFrame(note)
    })
    await page.goto(SITE + '/index.html', { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(700)
    const first = await entryFacts(page)
    facts[`${tag} entry second visit, read still going`] = first
    say(`${tag} UAT-339 second visit: before the read answers the page already has the published order, title, icon and mark`, first.bar.join() === wantedOrder.join() && first.foot.join() === wantedOrder.join() && first.title === 'Álbuns inteiros' && first.icon?.startsWith('data:image/png') && first.mark === BLUE.slice(0, 40) && !first.waiting && first.logoVisibility === 'visible', JSON.stringify(first))
    await page.waitForTimeout(2600)
    const seen = await page.evaluate(() => window.__seen)
    facts[`${tag} entry values ever seen`] = seen
    // the file's own mark is /splash/wordmark.jpg and its icon /favicon.png
    const own = seen.marks.some((m) => m.includes('wordmark')) || seen.icons.some((i) => i.includes('favicon'))
    say(`${tag} UAT-339 second visit: the file's own mark and icon were in none of the frames drawn (${seen.frames} frames)`, !own && seen.marks.length >= 1, JSON.stringify(seen))
    say(`${tag} UAT-339 second visit: the title is the published at every frame drawn`, seen.titles.length === 1 && seen.titles[0] === 'Álbuns inteiros', JSON.stringify(seen.titles))
    firestoreDelay = 0
    await shot(page, `entry-second-${w}.jpg`)
    await run.browser.close()
  }
  // ---- the entry page when the owner published nothing: the page as its file is, and the story's own order ----
  {
    const run = await open('chromium', { width: w, height: h }, { documents })
    const { page } = run
    await page.goto(SITE + '/index.html', { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(1500)
    const none = await entryFacts(page)
    say(`${tag} UAT-339 nothing published: the story's own order, the file's mark, no hold left`, none.bar.join() === 'start,albums,blend,playlists,inventory' && none.mark?.includes('wordmark') && !none.waiting && none.custom === null, JSON.stringify(none))
    await run.browser.close()
  }
}

// ---- the Painel ----
for (const [w, h] of [[1280, 800], [390, 844]]) {
  const tag = `chromium ${w}`
  const run = await open('chromium', { width: w, height: h }, { documents, account: true })
  const { page } = run
  const go = async (route, ready) => { await page.goto(SITE + route, { waitUntil: 'domcontentloaded' }); await page.waitForSelector(ready, { timeout: 25000 }); await page.waitForTimeout(300) }
  try {
    for (const [route, ready, titles, name] of [
      ['/admin/texts', '[data-block="texts-find"]', ['Achar um texto', 'Os textos'], 'texts'],
      ['/admin/crate', '[data-side="a"]', ['Lado A', 'Lado B', 'Adicionar um álbum'], 'crate'],
      ['/admin/recipes', '.rcp-list', ['As receitas', 'Nova receita'], 'recipes'],
    ]) {
      await go(route, ready)
      const got = await page.evaluate(() => ({ cards: [...document.querySelectorAll('.ak-blk > .ak-blk-h')].map((head) => `${head.querySelector('.ak-num')?.textContent} ${head.querySelector('b')?.textContent}`), index: [...document.querySelectorAll('.ak-ix a')].map((a) => a.textContent), heading: document.querySelector('.ak-ix')?.textContent?.slice(0, 40) }))
      facts[`${tag} ${name}`] = got
      say(`${tag} UAT-339 ${name}: numbered cards and «Nesta tela»`, got.cards.join() === titles.map((x, i) => `${i + 1} ${x}`).join() && got.index.join() === titles.join() && /Nesta tela/.test(got.heading ?? ''), JSON.stringify(got))
      await shot(page, `${name}-${w}.jpg`)
    }
    // the index leads to the card (desktop)
    if (w > 600) {
      await go('/admin/crate', '[data-side="a"]')
      await page.locator('.ak-ix a', { hasText: 'Adicionar um álbum' }).click(); await page.waitForTimeout(500)
      const top = await page.evaluate(() => { const r = document.querySelector('.cms-add')?.getBoundingClientRect(); return r && Math.round(r.top) })
      say(`${tag} UAT-339 crate: «Nesta tela» leads to «Adicionar um álbum»`, top !== null && top >= 0 && top < 800, String(top))
    }
    // recipes: opening the builder leaves the cards
    await go('/admin/recipes', '.rcp-list')
    await page.locator('[data-act="new-recipe"]').click(); await page.waitForTimeout(600)
    const building = await page.evaluate(() => ({ index: document.querySelectorAll('.ak-ix a').length, cards: document.querySelectorAll('.ak-blk > .ak-blk-h').length }))
    facts[`${tag} recipes builder`] = building
    say(`${tag} UAT-339 recipes: the builder is one piece with no cards`, building.index === 0 && building.cards === 0, JSON.stringify(building))
    await shot(page, `recipes-builder-${w}.jpg`)
    // the names of the menu: computer and phone apart
    await go('/admin/menu', '[data-block="menu-names"]')
    const names = await page.evaluate(() => ({ fields: [...document.querySelectorAll('[data-block="menu-names"] [data-field]')].map((f) => f.getAttribute('data-field')), labels: [...document.querySelectorAll('[data-block="menu-names"] .cms-named-h b')].map((b) => b.textContent), bars: [...document.querySelectorAll('.cms-barsample ol')].map((o) => `${o.getAttribute('data-bar-kind')}/${o.getAttribute('data-bar-lang')}`) }))
    facts[`${tag} menu names`] = names
    say(`${tag} UAT-339 menu: one name field for the computer and one for the phone, per stop`, names.fields.length === 10 && names.labels[0] === 'Criar · no computador' && names.labels[1] === 'Criar · no celular' && names.bars.length === 4, JSON.stringify(names))
    const field = page.locator('[data-field="shell.nav.blend"] [data-lang="pt"] input.ak-input')
    await field.scrollIntoViewIfNeeded(); await field.fill('O Menu de Mistura'); await page.waitForTimeout(300)
    const pv = await page.evaluate(() => ({ desk: [...document.querySelectorAll('[data-bar-kind="desk"][data-bar-lang="pt"] li')].map((l) => l.textContent), phone: [...document.querySelectorAll('[data-bar-kind="phone"][data-bar-lang="pt"] li')].map((l) => l.textContent) }))
    facts[`${tag} menu preview`] = pv
    say(`${tag} UAT-339 menu: the computer's name changes alone`, pv.desk[2] === 'O Menu de Mistura' && pv.phone[2] === 'Mistura', JSON.stringify(pv))
    await shot(page, `menu-names-${w}.jpg`)
    await page.locator('.ak-top [data-act="discard"]').click(); await page.waitForTimeout(200)
    // «Funções · depois» is gone: the menu has no disabled item
    const nav = await page.evaluate(() => [...document.querySelectorAll('.ak-nav a, .ak-nav [aria-disabled]')].map((a) => ({ text: a.textContent?.trim().slice(0, 30), disabled: a.getAttribute('aria-disabled') })))
    facts[`${tag} nav`] = nav
    say(`${tag} UAT-339 the menu has no «Funções · depois» and no item disabled for the mouse`, !nav.some((i) => /depois/i.test(i.text ?? '') || i.disabled === 'true'), JSON.stringify(nav))
    say(`${tag} Painel: no error in the console`, real(run.errors).length === 0, real(run.errors).join(' | '))
  } finally { await run.browser.close() }
}

// ---- the app's own bars: the computer's name and the phone's name, published apart ----
for (const [w, h] of [[1280, 800], [390, 844]]) {
  const tag = `chromium ${w}`
  const docs = { ...documents, 'published/texts_en': { _schemaVersion: 1, rev: 2, texts: { 'shell.nav.blend': 'The Blending Menu', 'shell.phone.tabBlend': 'Mix' } } }
  const run = await open('chromium', { width: w, height: h }, { documents: docs })
  const { page } = run
  await page.addInitScript(() => { try { localStorage.setItem('albumblender:lang', 'en') } catch {} })
  try {
    await page.goto(SITE + '/start', { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('nav.ms a.stop', { state: 'attached', timeout: 25000 })
    await page.waitForFunction(() => [...document.querySelectorAll('nav.ms a.stop[data-tab="blend"] .lb')].some((el) => /Blending|Mix/.test(el.textContent)), null, { timeout: 8000 }).catch(() => {})
    const names = await page.evaluate(() => [...document.querySelectorAll('nav.ms a.stop[data-tab="blend"] .lb')].filter((el) => el.getBoundingClientRect().width > 0).map((el) => el.textContent))
    facts[`${tag} app bar blend`] = names
    const want = w > 600 ? 'The Blending Menu' : 'Mix'
    say(`${tag} UAT-339 the app's ${w > 600 ? "computer bar says the computer's" : "phone bar says the phone's"} name for Blend`, names.includes(want), JSON.stringify(names))
    await shot(page, `app-bar-${w}.jpg`)
  } finally { await run.browser.close() }
}

server.close()
fs.writeFileSync(path.join(OUT, 'verify-facts.json'), JSON.stringify(facts, null, 2))
const failed = results.filter((r) => !r.ok)
fs.writeFileSync(path.join(OUT, 'verify-proof.txt'), results.map((r) => `${r.ok ? 'PASS' : 'FAIL'} ${r.name}${r.detail ? ' — ' + r.detail : ''}`).join('\n') + `\n\n${results.length - failed.length} of ${results.length} pass\n`)
console.log(`${results.length - failed.length} of ${results.length} pass`)
process.exit(failed.length ? 1 : 0)
