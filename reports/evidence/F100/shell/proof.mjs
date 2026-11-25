// F100 TASK-01 to TASK-05 (REQ-01 to REQ-05): the browser proof of the Painel on the admin kit's shell, on the BUILT site: the side
// menu and the overview, each section at its own address, the name of the app and the title of the tab saved and read back, the
// file of texts downloaded and sent, the names of the menu. At 1280x800 (computer) and 390x844 (phone).
//
//   DIST=<the built site> OUT=<this folder> [ENGINES=chromium,webkit] node reports/evidence/F100/shell/proof.mjs
//
// SAFETY (the network layer and the stand-ins are the F92 Painel proof's, reports/evidence/F92/panel/proof.mjs): every context
// ABORTS music.apple.com, itunes.apple.com, geo.music.apple.com, js-cdn.music.apple.com, api.music.apple.com, open.spotify.com,
// accounts.spotify.com, every scheme that is not http(s)/data/blob/about, and every host that is not this machine's server or a
// static host the pages name. Production Firebase is never reached: firestore.googleapis.com, identitytoolkit and securetoken are
// ANSWERED HERE by stand-ins. No link that leaves the site is clicked. No app of this Mac is opened. The administrator is a stand-in
// record in the page's own storage: no password is typed, no real account is used.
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
  const ctx = await browser.newContext({ viewport, reducedMotion: 'reduce', deviceScaleFactor: 1, locale: 'en-US', serviceWorkers: 'block', ...(viewport.width < 600 ? { hasTouch: true } : {}) })
  const stub = firestoreStub(documents)
  const net = { aborted: [] }
  const errors = []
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

const ADMIN = { 'cmsAdmins/preview-uid': { role: 'super' }, 'published/texts_en': { _schemaVersion: 1, rev: 1, texts: {} }, 'published/texts_pt': { _schemaVersion: 1, rev: 1, texts: {} } }
const MENU = ['Overview', 'Texts as a file (.md)', 'Identity and brand', 'Icon and tab', 'Top and menu', 'Texts', 'Crate', 'Blend recipes', 'Switches · later']
const SECTIONS = ['file', 'identity', 'tab', 'menu', 'texts', 'crate', 'recipes']
const menuNames = (page) => page.locator('.ak-nav a').evaluateAll((entries) => entries.map((entry) => entry.firstChild.textContent))
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64')
const ready = (page, id) => page.waitForSelector(`.cms[data-section="${id}"][data-phase="ready"]`, { timeout: 20000 })
const typeIn = async (page, key, locale, text) => {
  await page.locator(`[data-field="${key}"] [data-lang="${locale}"] input.ak-input`).first().fill(text)
}
const saveNow = async (page) => {
  await page.locator('[data-act="save"]').first().click()
  await page.locator('[data-act="save-confirm"]').first().click()
  await page.waitForSelector('[data-state="saved"]', { timeout: 10000 })
}

async function painel(engine, width, height) {
  const tag = `${engine} ${width}`
  const file = `painel-${engine}-${width}`
  const run = await open(engine, { width, height }, { documents: ADMIN, account: true })
  const { page } = run
  try {
    await page.goto(SITE + '/admin', { waitUntil: 'domcontentloaded' })
    await ready(page, 'overview').catch(async (error) => { console.log('DEBUG', (await page.locator('#app').innerText()).slice(0, 500), real(run.errors).slice(-3).join(' ¦ ')); throw error })
    say(`${tag} /admin is the overview, on the kit's shell, with the whole menu in the prototype's order`, same(await menuNames(page), MENU) && (await page.locator('.ak-top h1').innerText()).startsWith('Overview'), (await menuNames(page)).join(' | '))
    const hidden = await page.evaluate(() => ['#header-container', '#footer-container', '#phone-topbar', '#phone-tabbar'].filter((sel) => { const node = document.querySelector(sel); return node && getComputedStyle(node).display !== 'none' }))
    say(`${tag} UAT-330: the bars of the app and the site's footer are not drawn on the Painel`, hidden.length === 0, hidden.join(' '))
    const keys = await page.locator('.ak-top > .cms-bar [data-act]').evaluateAll((nodes) => nodes.map((node) => node.getAttribute('data-act')))
    say(`${tag} UAT-331: «Discard» and «Save» are in the top bar, in that order`, same(keys, ['discard', 'save']), keys.join(' '))
    say(`${tag} UAT-334: one line per area with its state, and the sentence in large with the orange key`, await page.locator('[data-area]').count() === 8 && await page.locator('[data-waiting] .cms-wait-big').count() === 1 && await page.locator('[data-act="approve-in-texts"].pri').count() === 1)
    say(`${tag} UAT-336: «Texts» in the menu carries its count in a badge`, /^\d+$/.test(await page.locator('.ak-nav a[href="/admin/texts"] .cms-n').innerText().catch(() => '')))
    say(`${tag} UAT-334: «Last publication» says nothing was published yet (a new database)`, await page.locator('[data-last-publication="none"]').count() === 1, await page.locator('[data-last-publication]').innerText().catch(() => ''))
    say(`${tag} the overview says what waits for the owner`, await page.locator('[data-waiting]').count() === 1, await page.locator('[data-waiting]').innerText().catch(() => ''))
    await shot(page, `${file}-1-overview.jpg`)
    if (width < 600) {
      const side = () => page.locator('.ak-side').evaluate((node) => node.getBoundingClientRect().left >= 0 && getComputedStyle(node).visibility !== 'hidden' && getComputedStyle(node).display !== 'none')
      await page.locator('.ak-menu-btn').click()
      await page.waitForTimeout(400)
      say(`${tag} on the phone the menu is a drawer the «Menu» button opens`, await side())
      // UAT-330: nothing of the app covers the drawer: its brand at the top and its foot are the topmost thing where they are drawn
      const onTop = (selector) => page.evaluate((sel) => { const node = document.querySelector(sel); if (!node) return false; const box = node.getBoundingClientRect(); const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2); return box.height > 0 && box.top >= 0 && box.bottom <= innerHeight && Boolean(hit && node.contains(hit)) }, selector)
      say(`${tag} UAT-330: the drawer is whole, with the brand at the top and «See the site» at the foot, under no bar of the app`, await onTop('.ak-logo') && await onTop('.ak-side-end .cms-foot-lnk'))
      await shot(page, `${file}-1b-menu-open.jpg`)
      await page.locator('.ak-nav a[href="/admin/identity"]').click()
      await ready(page, 'identity')
      say(`${tag} an entry of the drawer opens its section at its own address`, new URL(page.url()).pathname === '/admin/identity')
    }
    let n = 2
    for (const id of SECTIONS) {
      await page.goto(`${SITE}/admin/${id}`, { waitUntil: 'domcontentloaded' })
      await ready(page, id)
      const current = await page.locator('.ak-nav a[aria-current="page"]').innerText().catch(() => '')
      say(`${tag} /admin/${id} opens its section, marked in the menu, with no sideways scroll`, current.length > 0 && await noScroll(page), current)
      await shot(page, `${file}-${n++}-${id}.jpg`)
    }
    // Identidade e marca: a new name in Portuguese, saved after the confirmation
    await page.goto(`${SITE}/admin/identity`, { waitUntil: 'domcontentloaded' })
    await ready(page, 'identity')
    await typeIn(page, 'shell.logo.title', 'pt', 'O Misturador')
    if (width >= 961) say(`${tag} UAT-336: «On this screen» lists the three numbered cards of the screen`, same(await page.locator('.ak-ix a').allInnerTexts(), ["The app's name", 'Where the name shows', 'The mark']), (await page.locator('.ak-ix a').allInnerTexts()).join(' | '))
    say(`${tag} UAT-332: the name is a field with a name, with no key of a text on the screen`, await page.locator('[data-block="app-name"] .cms-row').count() === 0 && !(await page.locator('[data-block="app-name"]').innerText()).includes('shell.'))
    say(`${tag} identity: a name typed is «not saved», with «Discard» on`, await page.locator('.cms-bar').first().getAttribute('data-unsaved') === '1' && await page.locator('[data-act="discard"]').first().isEnabled())
    // «Replace with the name» in a text that writes the name by hand, and «Send another mark» (UAT-335)
    const swaps = page.locator('[data-act="swap-name"]:not([disabled])')
    say(`${tag} identity: with the name changed, «Replace with the name» is offered where the name is written by hand`, await swaps.count() > 0, `${await swaps.count()} places`)
    await page.locator('[data-act="upload-mark"] input[type="file"]').setInputFiles({ name: 'mark.png', mimeType: 'image/png', buffer: PNG })
    await page.waitForSelector('[data-image="mark"][data-sent]', { timeout: 5000 })
    say(`${tag} identity: the mark sent is on screen at once, not saved yet`, (await page.locator('[data-image="mark"] img').getAttribute('src')).startsWith('data:image/png;base64,'))
    await saveNow(page)
    say(`${tag} identity: the save goes through after the confirmation, and the mark is live`, await page.locator('[data-state="saved"]').count() > 0 && await page.locator('[data-identity-state="saved"]').count() > 0)
    await shot(page, `${file}-${n++}-identity-saved.jpg`)
    // Ícone e aba: the title of the tab, saved, is the title of the tab at once
    await page.locator('.ak-menu-btn').click({ timeout: 1000 }).catch(() => {})
    await page.locator('.ak-nav a[href="/admin/tab"]').click()
    await ready(page, 'tab')
    const before = await page.title()
    // UAT-337: with nothing sent, the icon of the tab is still the site's own file, and the card and the samples show it
    const iconNow = await page.evaluate(async () => { const href = document.querySelector('link[rel="icon"]').getAttribute('href'); const type = (await fetch(href)).headers.get('content-type'); return { href, type, drawn: [...document.querySelectorAll('[data-image="icon"] img, [data-tab-sample] img')].map((image) => image.naturalWidth) } })
    say(`${tag} UAT-337: the tab's icon is the site's own image, and «The icon» and the twelve samples draw it`, /^image\//.test(iconNow.type || '') && iconNow.drawn.length === 13 && iconNow.drawn.every((width) => width > 0), `${iconNow.href} · ${iconNow.type} · ${iconNow.drawn.join(' ')}`)
    say(`${tag} tab: one band per tab (the app, the entry page, this Panel)`, same(await page.locator('[data-band]').evaluateAll((bands) => bands.map((band) => band.getAttribute('data-band'))), ['app', 'entry', 'panel']))
    await page.locator('[data-title="panelTitle"] [data-lang="en"] input').fill('Panel · proof')
    await page.locator('[data-act="upload-icon"] input[type="file"]').setInputFiles({ name: 'icon.png', mimeType: 'image/png', buffer: PNG })
    await page.waitForSelector('[data-image="icon"][data-sent]', { timeout: 5000 })
    await page.locator('.ak-top [data-act="save"]').click()
    await page.waitForSelector('[data-identity-state="saved"]', { timeout: 10000 })
    await page.waitForFunction(() => document.title === 'Panel · proof', null, { timeout: 5000 }).catch(() => {})
    say(`${tag} tab: the title of the Painel's tab and the icon sent are on the browser's tab at the save`, await page.title() === 'Panel · proof' && (await page.locator('link[rel="icon"]').first().getAttribute('href')).startsWith('data:image/png;base64,'), await page.title())
    await page.locator('[data-title="panelTitle"] [data-lang="en"] input').fill('')
    await page.locator('.ak-top [data-act="save"]').click()
    await page.waitForFunction(() => document.title !== 'Panel · proof', null, { timeout: 10000 }).catch(() => {})
    await typeIn(page, 'shell.tab.title', 'en', 'The Album Blender · proof')
    say(`${tag} tab: the sample of the tab follows what is typed`, (await page.locator('[data-tab-sample="en"] .ak-tab span').first().innerText()) === 'The Album Blender · proof')
    await saveNow(page)
    await page.waitForFunction(() => document.title === 'The Album Blender · proof', null, { timeout: 5000 }).catch(() => {})
    say(`${tag} tab: saving the title changes the browser's tab at once, with no code published`, await page.title() === 'The Album Blender · proof', `${before} -> ${await page.title()}`)
    await shot(page, `${file}-${n++}-tab-saved.jpg`)
    // Topo e menu: a name of the menu, saved, is on the app's bar
    await page.locator('.ak-menu-btn').click({ timeout: 1000 }).catch(() => {})
    await page.locator('.ak-nav a[href="/admin/menu"]').click()
    await ready(page, 'menu')
    // the order of the menu (TASK-05): «Inventory» one place up, saved at once in the published identity
    await page.locator('[data-stop="inventory"] [data-act="stop-up"]').click()
    say(`${tag} menu: a stop moved is marked out of its saved place, and the bar sample follows`, await page.locator('.cms-order-row[data-moved]').count() === 2 && (await page.locator('.cms-order').getAttribute('data-order')) === 'home albums blend inventory playlists')
    await page.locator('.ak-top [data-act="save"]').click()
    await page.waitForSelector('[data-identity-state="saved"]', { timeout: 10000 })
    say(`${tag} menu: the order is saved from the top bar and nothing stays out of place`, await page.locator('.cms-order-row[data-moved]').count() === 0)
    await typeIn(page, 'shell.phone.tabInventory', 'en', 'Shelf')
    say(`${tag} menu: the bar sample reads the name being typed`, (await page.locator('[data-bar-lang="en"] li').allInnerTexts()).includes('Shelf'))
    await saveNow(page)
    await shot(page, `${file}-${n++}-menu-saved.jpg`)
    // Texto em arquivo: download, edit one line, send, review, bring in, save
    await page.locator('.ak-menu-btn').click({ timeout: 1000 }).catch(() => {})
    await page.locator('.ak-nav a[href="/admin/file"]').click()
    await ready(page, 'file')
    const [download] = await Promise.all([page.waitForEvent('download', { timeout: 10000 }), page.locator('[data-act="file-download"]').click()])
    const kept = path.join(OUT, `${file}-texts.md`)
    await download.saveAs(kept)
    const content = fs.readFileSync(kept, 'utf8')
    say(`${tag} file: the download is the file of texts, with the names just saved`, content.includes('<!-- album-blender-texts v1 -->') && content.includes('"Shelf"') && content.includes('"O Misturador"'), `${content.length} characters`)
    await page.locator('[data-act="file-upload"] input[type="file"]').setInputFiles({ name: 'notes.md', mimeType: 'text/markdown', buffer: Buffer.from('# notes') })
    await page.waitForSelector('[data-file="refused"]', { timeout: 5000 })
    say(`${tag} file: a file that is not the file of texts is not sent`, await page.locator('[data-block="file-review"]').count() === 0)
    const changed = content.replace('- en: "Shelf"', '- en: "Inventory, from the file"') + '\n### ghost.key\n- en: "Boo"\n'
    await page.locator('[data-act="file-upload"] input[type="file"]').setInputFiles({ name: 'album-blender-texts.md', mimeType: 'text/markdown', buffer: Buffer.from(changed) })
    await page.waitForSelector('[data-block="file-review"]', { timeout: 5000 })
    say(`${tag} file: the review shows the text that changes and refuses the key the site does not have`, await page.locator('[data-change]').count() === 1 && await page.locator('[data-refused-reason="unknown_key"]').count() === 1, await page.locator('[data-change]').first().innerText().catch(() => ''))
    await shot(page, `${file}-${n++}-file-review.jpg`)
    await page.locator('[data-act="file-apply"]').click()
    await page.waitForSelector('[data-file="done"]', { timeout: 10000 })
    say(`${tag} file: «Put N changes live» saves in one step, with no second confirmation`, await page.locator('[data-state="confirm"]').count() === 0 && await page.locator('.cms-bar').first().getAttribute('data-unsaved') === '0', await page.locator('[data-file="done"]').innerText().catch(() => ''))
    // back on the overview: «Last publication» now says when, what and who
    await page.locator('.ak-menu-btn').click({ timeout: 1000 }).catch(() => {})
    await page.locator('.ak-nav a[href="/admin"]').click()
    await page.waitForSelector('[data-last-publication]:not([data-last-publication="none"])', { timeout: 10000 }).catch(() => {})
    say(`${tag} UAT-334: «Last publication» says when, what and who, after the saves`, /by you$/.test(await page.locator('[data-last-publication]').innerText().catch(() => '')), await page.locator('[data-last-publication]').innerText().catch(() => ''))
    await shot(page, `${file}-${n++}-overview-after.jpg`)
    // out of the Painel: the app reads what was saved (the name of the stop on its bar, the title on the tab)
    // The app reads what is published within its own deadline (3 s) and keeps the code's when the read is late: on a busy machine a
    // first opening can be late, so the page is opened up to three times, and the proof says how many it took.
    const arrived = () => page.waitForFunction(() => document.title === 'The Album Blender · proof' && [...document.querySelectorAll('nav.ms')].some((bar) => bar.textContent.includes('Inventory, from the file')), null, { timeout: 8000 }).then(() => true, () => false)
    let openings = 0
    for (let ok = false; !ok && openings < 3; openings++) { await page.goto(SITE + '/start', { waitUntil: 'domcontentloaded' }); ok = await arrived() }
    say(`${tag} the app, outside the Painel, read what was published at its first opening`, openings === 1, `${openings} opening(s)`)
    const bars = await page.locator('nav.ms').allInnerTexts()
    const stops = await page.locator('nav.ms').first().locator('.stop, a').allInnerTexts()
    const places = stops.map((text) => text.trim()).filter(Boolean)
    say(`${tag} the app, outside the Painel, shows the stops in the saved order («Inventory» before «Playlists»)`, places.findIndex((text) => text.includes('Inventory, from the file')) >= 0 && places.findIndex((text) => text.includes('Inventory, from the file')) < places.findIndex((text) => text.includes('Playlists')), places.join(' | '))
    say(`${tag} the app, outside the Painel, draws the mark and the icon the owner sent`, await page.evaluate(() => [...document.querySelectorAll('.top-menu__logo, .phone-topbar__logo')].some((image) => image.getAttribute('src').startsWith('data:image/png;base64,')) && document.querySelector('link[rel="icon"]').getAttribute('href').startsWith('data:image/png;base64,')))
    say(`${tag} the app, outside the Painel, shows the saved name of the stop on its bar and the saved title on the tab`, bars.some((bar) => bar.includes('Inventory, from the file')) && await page.title() === 'The Album Blender · proof', `${await page.title()} ¦ ${bars.join(' ').replace(/\s+/g, ' ').slice(0, 120)}`)
    say(`${tag} no console error; Apple and Spotify never asked`, real(run.errors).length === 0 && !run.net.aborted.some((host) => NEVER.includes(host)), real(run.errors).slice(0, 2).join(' ¦ '))
  } finally { await run.browser.close() }
}

try {
  for (const engine of WANTED) {
    for (const [width, height] of [[1280, 800], [390, 844]]) {
      try { await painel(engine, width, height) } catch (error) { say(`${engine} ${width} ran to its end`, false, String(error?.stack ?? error).slice(0, 600)) }
    }
  }
} catch (error) {
  say('the proof ran to its end', false, String(error?.stack ?? error).slice(0, 900))
}
server.close()
const failed = results.filter((result) => !result.ok)
fs.writeFileSync(path.join(OUT, 'browser-proof.txt'), results.map((r) => `${r.ok ? 'PASS' : 'FAIL'} ${r.name}${r.detail ? ' — ' + r.detail : ''}`).join('\n') + `\n\n${results.length - failed.length} of ${results.length} passed\n`)
console.log(`${results.length - failed.length} of ${results.length} passed`)
process.exit(failed.length ? 1 : 0)
