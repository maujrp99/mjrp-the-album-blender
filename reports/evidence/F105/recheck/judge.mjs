// F105 · the INDEPENDENT visual recheck (the judge did not build it): «Salvar» publishes at once, with no confirm step, and
// «Salvo e no ar» carries the summary. On the BUILT site of the branch, pt-BR, 1280 × 800 and 390 × 844: Textos, Caixa de Álbuns
// and Funções — one click saves, the summary shows, an invalid text is refused, the conflict still stops the save.
// SECOND PASS (076588c): the message is now brought into the window (Said, scrollIntoView) and the Funções notice is green with «✓».
//   DIST=<built site> OUT=<this folder> [ENGINES=chromium,webkit] node reports/evidence/F105/recheck/judge.mjs
// SAFETY: the network layer is the earlier judges' (reports/evidence/F101/recheck/judge.mjs, reports/evidence/F95/proof.mjs):
// Apple and Spotify hosts and every non-http scheme are ABORTED; production Firebase is never reached (answered by in-memory
// stand-ins); the administrator is a stand-in record in the page's own storage; no password is typed; no app of this Mac is opened;
// no link to Apple Music or Spotify is clicked.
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

// the crate's albums: the REAL set of the entry page as the source writes it (public/splash/covers.js); the plain build carries the
// fictional set, which has no album to offer the Painel, so the crate is opened on a PUBLISHED crate made of these (8 + 7).
// Their covers come from Apple's image server (as on the site); Apple's API and the album links are never asked.
const { coverImagesHtml } = await import(path.join(process.cwd(), 'public/splash/covers.js'))
const FIXED = [...coverImagesHtml('real').matchAll(/<img\s+class="sl s\d+"[^>]*>/g)].map((tag) => {
  const attr = (name) => (new RegExp(`${name}="([^"]*)"`).exec(tag[0]) ?? [])[1]?.replace(/&amp;/g, '&') ?? ''
  return { id: attr('data-k'), title: attr('data-t'), artist: attr('data-a'), year: Number(attr('data-y')), art: attr('src').replace(/^.*\/image\/thumb\//, '').replace(/\/[^/]+$/, ''), href: attr('data-href') }
})
const { encodeAlbum, decodeAlbum } = await import(path.join(process.cwd(), 'shared/content/crate.js'))
const CRATE_DOC = { _schemaVersion: 1, rev: 1, sideA: FIXED.slice(0, 8).map(encodeAlbum), sideB: FIXED.slice(8).reverse().map(encodeAlbum) }
const idsOf = (lines) => (lines ?? []).map((line) => (typeof line === 'string' ? decodeAlbum(line) : line)?.id)
const FOUND = [{ id: '1440851613', title: 'Rumours', artist: 'Fleetwood Mac', year: 1977, art: FIXED[7]?.art ?? '', href: 'https://music.apple.com/us/album/rumours/1440851613' }]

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
const element = (page, selector, name) => page.locator(selector).first().screenshot({ path: path.join(OUT, name), type: 'jpeg', quality: 72 }).catch(() => {})
const count = (page, selector) => page.locator(selector).count()
const text = (page, selector) => page.locator(selector).first().innerText().catch(() => '')
const writesOf = (stub, doc) => stub.log.filter((entry) => entry.write === doc).length
const facts = {}

/** The measurable look of a message: its box against the window and the bars, whether something covers it, its contrast, line by line. */
const lookAt = (selector) => {
  const el = document.querySelector(selector)
  if (!el) return null
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 1
  const g = canvas.getContext('2d', { willReadFrequently: true })
  const paint = (colors) => { g.clearRect(0, 0, 1, 1); g.fillStyle = '#fff'; g.fillRect(0, 0, 1, 1); for (const c of colors) { g.fillStyle = c; g.fillRect(0, 0, 1, 1) } return [...g.getImageData(0, 0, 1, 1).data].slice(0, 3) }
  const chain = (node) => { const out = []; for (let n = node; n; n = n.parentElement) out.unshift(getComputedStyle(n).backgroundColor); return out }
  const lum = ([r, gg, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }; return 0.2126 * f(r) + 0.7152 * f(gg) + 0.0722 * f(b) }
  const ratio = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100 }
  const box = (n) => { const r = n.getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), right: Math.round(r.right), bottom: Math.round(r.bottom) } }
  const bg = paint(chain(el))
  const lines = [...el.children].filter((c) => c.getBoundingClientRect().height > 0).map((c) => {
    const s = getComputedStyle(c); const fg = paint([...chain(c), s.color]); const own = paint(chain(c))
    return { tag: c.tagName.toLowerCase() + (c.className ? '.' + c.className : ''), text: c.innerText.replace(/\s+/g, ' ').trim().slice(0, 200), font: `${s.fontWeight} ${s.fontSize} ${s.fontFamily.split(',')[0]}`, color: s.color, contrast: ratio(fg, own), box: box(c), clippedX: c.scrollWidth > c.clientWidth + 1 && s.display !== 'inline', pastBox: c.getBoundingClientRect().right > el.getBoundingClientRect().right + 1 }
  })
  const es = getComputedStyle(el)
  const r = el.getBoundingClientRect()
  const pts = [[r.left + 6, r.top + 6], [r.right - 6, r.top + 6], [r.left + r.width / 2, r.top + r.height / 2], [r.left + 6, r.bottom - 6], [r.right - 6, r.bottom - 6]]
  const covered = pts.filter(([x, y]) => x >= 0 && y >= 0 && x < innerWidth && y < innerHeight).map(([x, y]) => { const hit = document.elementFromPoint(x, y); return hit && (el.contains(hit) || hit === el) ? null : (hit ? hit.tagName.toLowerCase() + '.' + String(hit.className).slice(0, 40) : 'none') }).filter(Boolean)
  const top = document.querySelector('.ak-top'); const fixedBottom = [...document.querySelectorAll('body *')].filter((n) => { const s = getComputedStyle(n); const b = n.getBoundingClientRect(); return (s.position === 'fixed' || s.position === 'sticky') && b.height > 0 && b.top > innerHeight / 2 && b.width > innerWidth / 2 }).map((n) => ({ tag: n.tagName.toLowerCase() + '.' + String(n.className).slice(0, 40), ...box(n) }))
  return {
    text: el.innerText.replace(/\s+/g, ' ').trim(), box: box(el), window: { w: innerWidth, h: innerHeight, scrollY: Math.round(scrollY), pageW: document.documentElement.scrollWidth },
    inWindow: r.top >= -1 && r.bottom <= innerHeight + 1, partlyInWindow: r.bottom > 0 && r.top < innerHeight, insideWidth: r.left >= 0 && r.right <= innerWidth + 1,
    topBar: top ? { ...box(top), position: getComputedStyle(top).position } : null, underTopBar: top ? r.top < top.getBoundingClientRect().bottom - 1 && getComputedStyle(top).position !== 'static' && r.bottom > top.getBoundingClientRect().top : null,
    fixedBottom, covered, background: es.backgroundColor, color: es.color, display: es.display, gap: es.rowGap, padding: es.padding, radius: es.borderTopLeftRadius, overflowX: el.scrollWidth > el.clientWidth + 1,
    bgOnPage: bg, lines, ownContrast: ratio(paint([...chain(el), es.color]), bg),
  }
}
/** Where the frame of the Painel sits (to see that nothing else moved with the save). */
const frame = () => {
  const box = (s) => { const n = document.querySelector(s); if (!n) return null; const r = n.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top + scrollY), Math.round(r.width), Math.round(r.height)] }
  return { top: box('.ak-top'), nav: box('.ak-nav'), h1: box('.ak-top h1'), bar: box('.cms-bar'), save: box('.ak-top [data-act="save"], .cms-bar [data-act="save"]'), pageW: document.documentElement.scrollWidth }
}
/** Right after the click on «Salvar»: is there any confirm step on the screen? */
const confirmStep = () => {
  const words = /(Salvar e pôr no ar|Pôr no ar|vão ao ar agora|vai ao ar agora|Desligar agora|Ligar agora)/
  const buttons = [...document.querySelectorAll('button')].filter((b) => b.getBoundingClientRect().height > 0).map((b) => b.innerText.trim())
  return {
    confirmBox: document.querySelectorAll('[data-state="confirm"], [role="alertdialog"], [data-act="save-confirm"], [data-act="save-back"], [data-switch-ask], [data-act="switch-confirm"], [data-act="switch-cancel"]').length,
    buttonsThatConfirm: buttons.filter((b) => words.test(b) || b === 'Voltar' || b === 'Cancelar'),
    wordsOnScreen: (words.exec(document.querySelector('.cms')?.innerText ?? '') ?? [null])[0],
  }
}
const judgeLook = (tag, what, look) => {
  facts[`${tag} ${what}`] = look
  if (!look) { say(`${tag} ${what}: the message is on the screen`, false, 'not found'); return }
  const weak = look.lines.filter((line) => line.contrast < 4.5)
  say(`${tag} ${what}: every line of the message reads (contrast ≥ 4.5:1)`, weak.length === 0, look.lines.map((line) => `${line.tag} ${line.contrast}`).join(' · '))
  say(`${tag} ${what}: the message is inside the width of the window, nothing past its box, no sideways scroll`, look.insideWidth && !look.overflowX && look.lines.every((line) => !line.pastBox && !line.clippedX) && look.window.pageW <= look.window.w + 1, `box ${JSON.stringify(look.box)} · page ${look.window.pageW}/${look.window.w}`)
  say(`${tag} ${what}: right after the save the message is in the window, not under the top bar, nothing over it`, look.inWindow && !look.underTopBar && look.covered.length === 0, `y ${look.box.y}..${look.box.bottom} of ${look.window.h} · scrollY ${look.window.scrollY} · whole in window: ${look.inWindow} · top bar ${JSON.stringify(look.topBar)} · covered by: ${look.covered.join(', ') || 'nothing'} · fixed at the bottom: ${JSON.stringify(look.fixedBottom)}`)
}

// ---------------------------------------------------------------------------------------------------------------------------------
const { pt: sitePt } = await import(path.join(process.cwd(), 'public/js/i18n/pt/index.js'))
const adminPt = (await import(path.join(process.cwd(), 'public/js/i18n/pt/admin.js'))).default ?? Object.values(await import(path.join(process.cwd(), 'public/js/i18n/pt/admin.js')))[0]
const { pt: discogsPt } = await import(path.join(process.cwd(), 'public/js/features/discogs/texts.js'))
const SITE_KEYS = Object.keys({ ...sitePt, ...discogsPt })
const TEXT_DOCS = () => ({
  'cmsAdmins/preview-uid': { role: 'super' }, 'cmsWork/approved_pt': { keys: SITE_KEYS },
  'published/texts_en': { _schemaVersion: 1, rev: 1, texts: {} }, 'published/texts_pt': { _schemaVersion: 1, rev: 1, texts: {} },
  'published/site': { _schemaVersion: 1, rev: 1, switches: { discogsValues: true } },
})

async function texts(engine, width, height) {
  const tag = `textos ${engine} ${width}`
  const f = (s) => `textos-${engine}-${width}-${s}.jpg`
  const wide = width > 960
  const run = await open(engine, { width, height }, TEXT_DOCS())
  const { page, stub } = run
  const ready = () => page.waitForSelector('.cms[data-section="texts"][data-phase="ready"] .tx-body', { timeout: 25000 })
  const goTo = async (screen) => {
    if (wide) {
      const line = page.locator(`.tx-split > .tx-list [data-screen="${screen}"]`)
      if (!(await line.count())) { const folds = page.locator('.tx-split > .tx-list .tx-fold[aria-expanded="false"]'); const n = await folds.count(); for (let i = 0; i < n; i++) await folds.first().click() }
      await line.click()
    } else { await page.locator('.tx-pick').click(); await page.locator(`[data-sheet] [data-screen="${screen}"]`).click() }
    await page.waitForSelector(`[data-screen-head="${screen}"]`, { timeout: 8000 })
  }
  const allRows = async () => { while (await count(page, '.tx-body [data-act="more"]')) await page.locator('.tx-body [data-act="more"]').click() }
  const edit = async (key, lang, value) => { if (!(await count(page, `[data-key="${key}"] .cms-editor`))) await page.locator(`[data-key="${key}"] [data-act="edit"]`).click(); await page.locator(`[data-key="${key}"] [data-lang="${lang}"] :is(input,textarea)`).first().fill(value) }
  const save = page.locator('.ak-top [data-act="save"]')
  try {
    await page.goto(SITE + '/admin/texts/panelSave', { waitUntil: 'domcontentloaded' })
    await ready(); await allRows()
    say(`${tag} the Painel speaks Portuguese; nothing to save yet («Tudo salvo», Salvar off)`, /^Textos/.test(await text(page, '.ak-top h1')) && (await text(page, '.ak-top .cms-bar-info b')) === 'Tudo salvo' && await save.isDisabled(), `${flatText(await text(page, '.ak-top h1'))} · ${await text(page, '.ak-top .cms-bar-info')}`)
    say(`${tag} the lead no longer promises a confirmation`, !/confirmar/i.test(await text(page, '.ak-top')), flatText(await text(page, '.ak-top')).slice(0, 220))
    await page.evaluate(() => window.scrollTo(0, 0)); await shot(page, f('1-before'))
    const frame0 = await page.evaluate(frame)

    // (1) two texts (one pt, one en): ONE click on «Salvar»
    await edit('admin.save.retry', 'pt', 'Tentar outra vez'); await edit('admin.conflict.loaded', 'en', 'As it was before')
    const barEdited = flatText(await text(page, '.ak-top .cms-bar-info'))
    const scrolledAt = await page.evaluate(() => Math.round(scrollY))
    await shot(page, f('2-edited'))
    const w0 = { pt: writesOf(stub, 'published/texts_pt'), en: writesOf(stub, 'published/texts_en') }
    await save.click()
    const step = await page.evaluate(confirmStep)
    await page.waitForSelector('[data-state="saved"]', { timeout: 10000 })
    const stepAfter = await page.evaluate(confirmStep)
    const look1 = await page.evaluate(lookAt, '[data-state="saved"]')
    await shot(page, f('3-saved-where-the-person-was'))
    const w1 = { pt: writesOf(stub, 'published/texts_pt'), en: writesOf(stub, 'published/texts_en') }
    say(`${tag} ONE click on «Salvar» (bar said «${barEdited}»): no confirm box, no «pôr no ar»/«Voltar»`, step.confirmBox === 0 && step.buttonsThatConfirm.length === 0 && !step.wordsOnScreen && stepAfter.confirmBox === 0 && stepAfter.buttonsThatConfirm.length === 0, JSON.stringify({ step, stepAfter }))
    say(`${tag} the save was sent: one write per language changed, the texts are live in the database`, w1.pt - w0.pt === 1 && w1.en - w0.en === 1 && stub.get('published/texts_pt')?.texts?.['admin.save.retry'] === 'Tentar outra vez' && stub.get('published/texts_en')?.texts?.['admin.conflict.loaded'] === 'As it was before', `writes pt ${w1.pt - w0.pt} · en ${w1.en - w0.en} · ${JSON.stringify(stub.get('published/texts_pt')?.texts)} ${JSON.stringify(stub.get('published/texts_en')?.texts)}`)
    const msg1 = flatText(await text(page, '[data-state="saved"]'))
    say(`${tag} «Salvo e no ar» with the summary: the count, the keys, when everybody sees it`, /Salvo e no ar: 2 textos\./.test(msg1) && msg1.includes('admin.save.retry') && msg1.includes('admin.conflict.loaded') && /Todos veem em até 1 minuto/.test(msg1), msg1)
    say(`${tag} the save bar is back to «Tudo salvo», Salvar and Descartar off`, (await text(page, '.ak-top .cms-bar-info b')) === 'Tudo salvo' && await save.isDisabled() && await page.locator('.ak-top [data-act="discard"]').isDisabled(), flatText(await text(page, '.ak-top .cms-bar-info')))
    judgeLook(tag, 'saved (2 texts), where the person was when clicking (scrollY ' + scrolledAt + ')', look1)
    facts[`${tag} the jump`] = { from: scrolledAt, to: look1?.window.scrollY, editedRowInWindow: await page.evaluate(() => { const r = document.querySelector('[data-key="admin.conflict.loaded"]')?.getBoundingClientRect(); return r ? r.bottom > 0 && r.top < innerHeight : null }) }
    await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(100)
    await shot(page, f('4-saved-top')); await element(page, '[data-state="saved"]', f('4-saved-message'))
    judgeLook(tag, 'saved (2 texts), at the top of the page', await page.evaluate(lookAt, '[data-state="saved"]'))
    const frame1 = await page.evaluate(frame)
    say(`${tag} nothing else moved: the top bar, the menu and the title sit where they sat before the save`, same(frame0.top, frame1.top) && same(frame0.nav, frame1.nav) && same(frame0.h1, frame1.h1) && same(frame0.save, frame1.save), JSON.stringify({ before: frame0, after: frame1 }))
    say(`${tag} no sideways scroll with the message on`, await noScroll(page))

    // (1b) six texts at once: the summary says the first four and «e mais 2»
    const six = ['admin.save.reason.network', 'admin.save.reason.session', 'admin.conflict.title', 'admin.conflict.other', 'admin.conflict.yours', 'admin.conflict.theirs']
    for (const key of six) await edit(key, 'pt', (adminPt[key] ?? 'x') + ' (novo)')
    await save.click(); const step6 = await page.evaluate(confirmStep)
    await page.waitForFunction(() => /6 textos/.test(document.querySelector('[data-state="saved"]')?.innerText ?? ''), null, { timeout: 10000 })
    await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(100)
    const msg6 = flatText(await text(page, '[data-state="saved"]'))
    await shot(page, f('5-saved-six')); await element(page, '[data-state="saved"]', f('5-saved-six-message'))
    say(`${tag} six texts in one click: «Salvo e no ar: 6 textos», the first four keys and «e mais 2»; no confirm`, /Salvo e no ar: 6 textos\./.test(msg6) && /e mais 2/.test(msg6) && step6.confirmBox === 0 && six.every((key) => stub.get('published/texts_pt')?.texts?.[key]?.endsWith('(novo)')), msg6)
    judgeLook(tag, 'saved (6 texts)', await page.evaluate(lookAt, '[data-state="saved"]'))

    // (2a) an invalid text: a Portuguese text that drops {count}
    const before = JSON.stringify(stub.get('published/texts_pt')); const wInv = writesOf(stub, 'published/texts_pt')
    await edit('admin.save.invalid.other', 'pt', 'Não salvou: textos não passam na conferência.')
    const inline = flatText(await text(page, '[data-key="admin.save.invalid.other"] [data-invalid]'))
    const saveOn = await save.isEnabled()
    if (saveOn) { await save.click(); await page.waitForSelector('[data-state="invalid"]', { timeout: 6000 }).catch(() => {}) }
    await page.waitForTimeout(500)
    const invalidMsg = flatText(await text(page, '[data-state="invalid"]'))
    const lookInv = await page.evaluate(lookAt, '[data-state="invalid"]'); await shot(page, f('6-invalid-where-the-person-was'))
    if (saveOn) judgeLook(tag, 'refused (invalid), where the person was when clicking', lookInv)
    // a second click on «Salvar» with the same invalid text, from down the list again
    await page.locator('[data-key="admin.save.invalid.other"]').scrollIntoViewIfNeeded(); await page.waitForTimeout(150)
    if (saveOn) { await save.click(); await page.waitForTimeout(500); const again = await page.evaluate(lookAt, '[data-state="invalid"]'); facts[`${tag} refused twice`] = again; say(`${tag} refused a SECOND time from down the list: the message is in the window again`, Boolean(again?.inWindow), `y ${again?.box.y}..${again?.box.bottom} of ${again?.window.h} · scrollY ${again?.window.scrollY}`) }
    await page.evaluate(() => window.scrollTo(0, 0)); await shot(page, f('6-invalid')); await page.locator('[data-key="admin.save.invalid.other"]').scrollIntoViewIfNeeded(); await shot(page, f('6-invalid-row'))
    say(`${tag} an invalid text (pt without {count}) is refused: nothing written, no «Salvo e no ar»`, JSON.stringify(stub.get('published/texts_pt')) === before && writesOf(stub, 'published/texts_pt') === wInv && await count(page, '[data-state="saved"]') === 0 && (saveOn ? /Não salvou: 1 texto não passa/.test(invalidMsg) : true), `inline: «${inline}» · Salvar ${saveOn ? 'on' : 'off'} · message: «${invalidMsg}» · bar: ${flatText(await text(page, '.ak-top .cms-bar-info'))}`)
    if (await page.locator('.ak-top [data-act="discard"]').isEnabled()) await page.locator('.ak-top [data-act="discard"]').click()

    // (2b) the conflict with another device still stops the save
    await goTo('notices'); const nk = await page.locator('.tx-body .cms-row:has([data-act="edit"])').first().getAttribute('data-key')
    await edit(nk, 'pt', 'Meu texto.')
    stub.beforeNextRead('published/texts_pt', (other) => { const doc = other.get('published/texts_pt'); other.set('published/texts_pt', { ...doc, rev: doc.rev + 1, texts: { ...doc.texts, [nk]: 'Do outro aparelho.' } }) })
    const wC = writesOf(stub, 'published/texts_pt')
    await save.click(); await page.waitForSelector('[data-state="conflict"]', { timeout: 10000 })
    const lookConf = await page.evaluate(lookAt, '[data-state="conflict"]'); await shot(page, f('7-conflict-where-the-person-was'))
    say(`${tag} the conflict notice is in the window right after the click, not under the top bar`, Boolean(lookConf?.inWindow && !lookConf.underTopBar && lookConf.covered.length === 0), `y ${lookConf?.box.y}..${lookConf?.box.bottom} of ${lookConf?.window.h} · covered: ${lookConf?.covered.join(', ')}`)
    const versions = await page.locator('[data-state="conflict"] .cms-conflict-grid > div').allInnerTexts()
    await page.evaluate(() => window.scrollTo(0, 0)); await shot(page, f('7-conflict'))
    say(`${tag} a conflict with another device still stops the save: the notice with the three versions, nothing written over the other`, versions.length === 3 && versions[1].includes('Do outro aparelho.') && versions[2].includes('Meu texto.') && stub.get('published/texts_pt')?.texts?.[nk] === 'Do outro aparelho.' && writesOf(stub, 'published/texts_pt') === wC && await count(page, '[data-state="saved"]') === 0 && await save.isDisabled(), versions.map(flatText).join(' | '))
    say(`${tag} no sideways scroll with the conflict open`, await noScroll(page))
    await page.locator('[data-act="conflict-mine"]').click(); await page.waitForSelector('[data-state="saved"]', { timeout: 10000 })
    say(`${tag} «Salvar a minha» then puts mine live, and says «Salvo e no ar»`, stub.get('published/texts_pt')?.texts?.[nk] === 'Meu texto.' && /Salvo e no ar: 1 texto\./.test(await text(page, '[data-state="saved"]')), flatText(await text(page, '[data-state="saved"]')))
    say(`${tag} no console error; Apple and Spotify never asked`, real(run.errors).length === 0 && !run.net.aborted.some((host) => NEVER.includes(host)), real(run.errors).slice(0, 3).join(' ¦ '))
  } finally { await run.browser.close() }
}

async function crate(engine, width, height) {
  const tag = `caixa ${engine} ${width}`
  const f = (s) => `caixa-${engine}-${width}-${s}.jpg`
  const run = await open(engine, { width, height }, { ...TEXT_DOCS(), 'published/crate': CRATE_DOC })
  const { page, stub } = run
  const ids = (side) => page.locator(`[data-side="${side}"] [data-album]`).evaluateAll((rows) => rows.map((row) => row.getAttribute('data-album')))
  const save = page.locator('.cms-bar [data-act="save"]')
  try {
    await page.goto(SITE + '/admin/crate', { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('[data-side="a"] [data-album]', { timeout: 12000 }).catch(async (error) => { console.log('DEBUG crate:', (await page.locator('#app').innerText()).replace(/\n+/g, ' | ').slice(0, 700), '· errors:', run.errors.slice(-4).join(' ¦ ').slice(0, 600), '· aborted:', [...new Set(run.net.aborted)].join(', '), '· albums:', JSON.stringify(FIXED.slice(0, 2))); throw error })
    const a0 = await ids('a'); const b0 = await ids('b')
    say(`${tag} the section opens in Portuguese on the published crate (A ${a0.length}, B ${b0.length}); «Tudo salvo»; the lead no longer promises a confirmation`, (await text(page, '.cms-bar-info b')) === 'Tudo salvo' && await save.isDisabled() && !/confirmar/i.test(await text(page, '.ak-top')), flatText(await text(page, '.ak-top')).slice(0, 260))
    await page.evaluate(() => window.scrollTo(0, 0)); await shot(page, f('1-before'))
    const frame0 = await page.evaluate(frame)
    // a change of each kind: the order, one out, one in
    await page.locator(`[data-album="${a0[1]}"] [data-act="up"]`).click()
    await page.locator(`[data-album="${a0[7]}"] [data-act="remove"]`).click()
    await page.locator('#cms-crate-q').fill('fleetwood mac'); await page.locator('#cms-crate-q').press('Enter'); await page.waitForSelector('[data-search="found"]')
    await page.locator('[data-result="1440851613"] [data-act="add-b"]').click()
    const a1 = await ids('a'); const b1 = await ids('b')
    const barEdited = flatText(await text(page, '.cms-bar-info'))
    const scrolledAt = await page.evaluate(() => Math.round(scrollY))
    await shot(page, f('2-edited'))
    const w0 = writesOf(stub, 'published/crate')
    await save.click()
    const step = await page.evaluate(confirmStep)
    await page.waitForSelector('[data-state="saved"]', { timeout: 15000 })
    const stepAfter = await page.evaluate(confirmStep)
    const look1 = await page.evaluate(lookAt, '[data-state="saved"]')
    await shot(page, f('3-saved-where-the-person-was'))
    const live = stub.get('published/crate')
    say(`${tag} ONE click on «Salvar» (bar said «${barEdited}»): no confirm box, no «pôr no ar»/«Voltar»`, step.confirmBox === 0 && step.buttonsThatConfirm.length === 0 && !step.wordsOnScreen && stepAfter.confirmBox === 0 && stepAfter.buttonsThatConfirm.length === 0, JSON.stringify({ step, stepAfter }))
    say(`${tag} the save was sent: one write of the crate, as it was on the screen`, writesOf(stub, 'published/crate') - w0 === 1 && same(idsOf(live?.sideA), a1) && same(idsOf(live?.sideB), b1), `writes ${writesOf(stub, 'published/crate') - w0} · rev ${live?.rev} · A ${live?.sideA?.length} B ${live?.sideB?.length}`)
    const msg = flatText(await text(page, '[data-state="saved"]'))
    say(`${tag} «Salvo e no ar» with the summary: how many on each side, who came in, who went out, the order`, new RegExp(`Salvo e no ar: a caixa da página de entrada, com ${a1.length} álbuns no lado A e ${b1.length} álbuns no lado B\\.`).test(msg) && /1 álbum entrou: Rumours/.test(msg) && /1 álbum saiu: /.test(msg) && /A ordem ou o lado dos álbuns que ficaram mudou\./.test(msg) && /Quem abrir a página de entrada a partir de agora vê esta caixa/.test(msg), msg)
    say(`${tag} the save bar is back to «Tudo salvo», Salvar and Descartar off`, (await text(page, '.cms-bar-info b')) === 'Tudo salvo' && await save.isDisabled() && await page.locator('.cms-bar [data-act="discard"]').isDisabled(), flatText(await text(page, '.cms-bar-info')))
    judgeLook(tag, 'saved, where the person was when clicking (scrollY ' + scrolledAt + ')', look1)
    await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(100)
    await shot(page, f('4-saved-top')); await element(page, '[data-state="saved"]', f('4-saved-message'))
    judgeLook(tag, 'saved, at the top of the page', await page.evaluate(lookAt, '[data-state="saved"]'))
    const frame1 = await page.evaluate(frame)
    say(`${tag} nothing else moved: the top bar, the menu and the title sit where they sat before the save`, same(frame0.top, frame1.top) && same(frame0.nav, frame1.nav) && same(frame0.h1, frame1.h1) && same(frame0.save, frame1.save), JSON.stringify({ before: frame0, after: frame1 }))
    say(`${tag} no sideways scroll with the message on`, await noScroll(page))

    // a side outside its limits still holds the save
    const a2 = await ids('a')
    for (const id of a2.slice(5)) await page.locator(`[data-album="${id}"] [data-act="remove"]`).click()
    say(`${tag} a side under its minimum still holds the save (Salvar off, the reason in words)`, await save.isDisabled() && await count(page, '[data-count-problem="few"]') === 1, flatText(await text(page, '.cms-bar-info')))
    await page.locator('.cms-bar [data-act="discard"]').click()

    // the conflict with another device
    const a3 = await ids('a')
    await page.locator(`[data-album="${a3[2]}"] [data-act="up"]`).click()
    const theirs = { ...stub.get('published/crate'), rev: stub.get('published/crate').rev + 1, sideA: [...stub.get('published/crate').sideA].reverse() }
    stub.beforeNextRead('published/crate', (other) => other.set('published/crate', theirs))
    const wC = writesOf(stub, 'published/crate')
    await save.click(); await page.waitForSelector('[data-state="conflict"]', { timeout: 15000 })
    const lookConf = await page.evaluate(lookAt, '[data-state="conflict"]'); await shot(page, f('5-conflict-where-the-person-was'))
    say(`${tag} the conflict notice is in the window right after the click, not under the top bar`, Boolean(lookConf?.inWindow && !lookConf.underTopBar && lookConf.covered.length === 0), `y ${lookConf?.box.y}..${lookConf?.box.bottom} of ${lookConf?.window.h}`)
    await page.evaluate(() => window.scrollTo(0, 0)); await shot(page, f('5-conflict'))
    say(`${tag} a conflict with another device still stops the save: the notice, nothing written over the other`, /mudou noutro aparelho/.test(await text(page, '[data-state="conflict"]')) && writesOf(stub, 'published/crate') === wC && stub.get('published/crate').rev === theirs.rev && await count(page, '[data-state="saved"]') === 0, flatText(await text(page, '[data-state="conflict"]')))
    say(`${tag} no sideways scroll with the conflict open`, await noScroll(page))
    say(`${tag} no console error; Apple and Spotify never asked`, real(run.errors).length === 0 && !run.net.aborted.some((host) => NEVER.includes(host)), real(run.errors).slice(0, 3).join(' ¦ '))
  } finally { await run.browser.close() }
}

async function switches(engine, width, height) {
  const tag = `funções ${engine} ${width}`
  const f = (s) => `funcoes-${engine}-${width}-${s}.jpg`
  const run = await open(engine, { width, height }, TEXT_DOCS())
  const { page, stub } = run
  const card = '[data-switch="discogsValues"]'
  try {
    await page.goto(SITE + '/admin/switches', { waitUntil: 'domcontentloaded' })
    await page.waitForSelector(card, { timeout: 25000 })
    await page.waitForFunction(() => document.querySelector('[data-switch-lock]')?.getAttribute('data-switch-lock') !== 'asking', null, { timeout: 15000 }).catch(() => {})
    const before = await page.getAttribute(card, 'data-state')
    await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(400); await page.evaluate(() => window.scrollTo(0, 0)); const frame0 = await page.evaluate(frame)
    await page.locator(card).scrollIntoViewIfNeeded(); await shot(page, f('1-before'))
    const w0 = writesOf(stub, 'published/site')
    await page.evaluate((sel) => { const r = document.querySelector(sel).getBoundingClientRect(); window.scrollBy(0, r.bottom - innerHeight + 24) }, `${card} [data-act="switch-toggle"]`); await page.waitForTimeout(150)
    const toggleAt = await page.evaluate((sel) => Math.round(document.querySelector(sel).getBoundingClientRect().top), `${card} [data-act="switch-toggle"]`)
    await shot(page, f('1-before-switch-at-the-foot'))
    await page.locator(`${card} [data-act="switch-toggle"]`).click()
    const step = await page.evaluate(confirmStep)
    await page.waitForSelector(`${card} [data-switch-save="saved"]`, { timeout: 15000 })
    const stepAfter = await page.evaluate(confirmStep)
    const savedText = flatText(await text(page, `${card} [data-switch-save]`))
    await page.waitForTimeout(300); const lookS = await page.evaluate(lookAt, `${card} [data-switch-save]`)
    await shot(page, f('2-saved-off'))
    facts[`${tag} saved off, where the person was`] = { toggleAt, ...lookS }
    say(`${tag} with the switch at the foot of the window (y ${toggleAt}) the message is whole in the window after the click, nothing over it`, Boolean(lookS?.inWindow && !lookS.underTopBar && lookS.covered.length === 0), `y ${lookS?.box.y}..${lookS?.box.bottom} of ${lookS?.window.h} · covered: ${lookS?.covered.join(', ')}`)
    say(`${tag} the message is green as the other sections' and reads (contrast ≥ 4.5:1)`, lookS?.ownContrast >= 4.5 && /^✓ /.test(lookS?.text ?? ''), `${lookS?.color} on ${lookS?.background} · ${lookS?.ownContrast}`)
    // the page is the person's again: scrolled away, it does not jump back
    await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(1500); const stays = await page.evaluate(() => Math.round(scrollY)); await page.locator(`${card} [data-switch-save]`).scrollIntoViewIfNeeded()
    say(`${tag} scrolled away after the save, the page does not jump back to the message`, stays === 0, `scrollY ${stays}`)
    say(`${tag} ONE click on the switch (it was «${before}»): no question, no «Desligar agora · Cancelar»`, before === 'on' && step.confirmBox === 0 && step.buttonsThatConfirm.length === 0 && stepAfter.confirmBox === 0 && stepAfter.buttonsThatConfirm.length === 0, JSON.stringify({ step, stepAfter }))
    say(`${tag} the save was sent: one write, the switch is off in the database and on the card`, writesOf(stub, 'published/site') - w0 === 1 && stub.get('published/site')?.switches?.discogsValues === false && await page.getAttribute(card, 'data-state') === 'off' && await page.getAttribute(`${card} [data-act="switch-toggle"]`, 'aria-checked') === 'false', JSON.stringify(stub.get('published/site')))
    say(`${tag} the card says «Salvo e no ar: «Valores do Discogs» desligada…»`, /^✓ Salvo e no ar: «Valores do Discogs» desligada\. Some para todos na próxima abertura do site/.test(savedText), savedText)
    const look = await page.evaluate((sel) => {
      const el = document.querySelector(sel); const r = el.getBoundingClientRect(); const s = getComputedStyle(el); const c = el.closest('[data-switch]').getBoundingClientRect()
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
      return { box: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)], card: [Math.round(c.left), Math.round(c.top), Math.round(c.width), Math.round(c.height)], insideCard: r.left >= c.left - 1 && r.right <= c.right + 1, insideWindow: r.left >= 0 && r.right <= innerWidth + 1 && r.top >= 0 && r.bottom <= innerHeight, seen: el.contains(hit) || hit === el, color: s.color, background: s.backgroundColor, font: `${s.fontWeight} ${s.fontSize}`, pageW: document.documentElement.scrollWidth, w: innerWidth, overflow: el.scrollWidth > el.clientWidth + 1 }
    }, `${card} [data-switch-save]`)
    facts[`${tag} saved off`] = { text: savedText, ...look }
    say(`${tag} the message is inside its card and the window, nothing over it, no sideways scroll`, look.insideCard && look.insideWindow && look.seen && !look.overflow && look.pageW <= look.w + 1, JSON.stringify(look))
    const at = await page.evaluate(() => scrollY); await page.evaluate(() => window.scrollTo(0, 0)); const frame1 = await page.evaluate(frame); await page.evaluate((y) => window.scrollTo(0, y), at)
    say(`${tag} nothing else moved: the top bar, the menu and the title sit where they sat`, same(frame0.top, frame1.top) && same(frame0.nav, frame1.nav) && same(frame0.h1, frame1.h1), JSON.stringify({ before: frame0, after: frame1 }))
    // back on, one click
    await page.locator(`${card} [data-act="switch-toggle"]`).click()
    const stepOn = await page.evaluate(confirmStep)
    await page.waitForFunction((sel) => /ligada\./.test(document.querySelector(sel)?.innerText ?? '') && !/desligada/.test(document.querySelector(sel)?.innerText ?? ''), `${card} [data-switch-save="saved"]`, { timeout: 15000 })
    const onText = flatText(await text(page, `${card} [data-switch-save]`))
    await shot(page, f('3-saved-on'))
    say(`${tag} one more click turns it on again: «Salvo e no ar: «Valores do Discogs» ligada…», no question`, stepOn.confirmBox === 0 && /^✓ Salvo e no ar: «Valores do Discogs» ligada\./.test(onText) && stub.get('published/site')?.switches?.discogsValues === true, onText)
    // another device saved in between: the Painel does not overwrite
    stub.beforeNextTransaction((other) => { const doc = other.get('published/site'); other.set('published/site', { ...doc, rev: doc.rev + 1, switches: { ...doc.switches, usageMeasurement: true } }) })
    stub.beforeNextRead('published/site', (other) => { const doc = other.get('published/site'); other.set('published/site', { ...doc, rev: doc.rev + 1, switches: { ...doc.switches, usageMeasurement: true } }) })
    const revBefore = stub.get('published/site').rev
    await page.locator(`${card} [data-act="switch-toggle"]`).click()
    await page.waitForFunction((sel) => { const n = document.querySelector(sel); return n && n.getAttribute('data-switch-save') !== 'saving' && !/ligada\. Aparece/.test(n.innerText) }, `${card} [data-switch-save]`, { timeout: 15000 }).catch(() => {})
    const afterConflict = { step: await page.getAttribute(`${card} [data-switch-save]`, 'data-switch-save').catch(() => null), text: flatText(await text(page, `${card} [data-switch-save]`)), doc: stub.get('published/site'), revBefore }
    await shot(page, f('4-conflict'))
    facts[`${tag} conflict`] = afterConflict
    say(`${tag} a save made in between on another device is not overwritten: the card says so (conflict)`, afterConflict.step === 'conflict' && afterConflict.doc.switches.discogsValues === true, JSON.stringify(afterConflict))
    say(`${tag} no console error; Apple and Spotify never asked`, real(run.errors).length === 0 && !run.net.aborted.some((host) => NEVER.includes(host)), real(run.errors).slice(0, 3).join(' ¦ '))
  } finally { await run.browser.close() }
}

const ONLY = (process.env.ONLY ?? 'texts,crate,switches').split(',')
const RUNS = { texts, crate, switches }
for (const engine of WANTED) for (const [width, height] of [[1280, 800], [390, 844]]) for (const what of ONLY) {
  try { await RUNS[what](engine, width, height) } catch (error) { say(`${what} ${engine} ${width} ran to its end`, false, String(error?.stack ?? error).slice(0, 700)) }
}
server.close()
const failed = results.filter((r) => !r.ok)
fs.writeFileSync(path.join(OUT, 'judge-facts.json'), JSON.stringify(facts, null, 1))
fs.writeFileSync(path.join(OUT, 'judge-proof.txt'), results.map((r) => `${r.ok ? 'PASS' : 'FAIL'} ${r.name}${r.detail ? ' — ' + r.detail : ''}`).join('\n') + `\n\n${results.length - failed.length} of ${results.length} passed\n`)
console.log(`${results.length - failed.length} of ${results.length} passed`)
process.exit(failed.length ? 1 : 0)
