// F101 TASK-01 to TASK-03 (REQ-01 to REQ-03): the browser proof of «Textos» organized as the approved prototype A2
// (design/proposals/f101-texts/option-a2-side-list-b-index.html), on the BUILT site: the screens by area in a list beside the
// texts, drawn as the index; one screen with its head and its first 30 rows; «only the ones waiting» and the search across
// every screen, grouped by screen; the eight texts with a screen of their own; the Painel's own texts edited, confirmed,
// saved and read back by the Painel; the conflict; the sheet of the phone. At 1280x800 (computer) and 390x844 (phone).
//
//   DIST=<the built site> OUT=<this folder> [ENGINES=chromium,webkit] node reports/evidence/F101/texts/proof.mjs
//
// SAFETY (the network layer and the stand-ins are the F100 Painel proof's, reports/evidence/F100/shell/proof.mjs): every context
// ABORTS music.apple.com, itunes.apple.com, geo.music.apple.com, js-cdn.music.apple.com, api.music.apple.com, open.spotify.com,
// accounts.spotify.com, every scheme that is not http(s)/data/blob/about, and every host that is not this machine's server or a
// static host the pages name. Production Firebase is never reached: firestore.googleapis.com, identitytoolkit and securetoken are
// ANSWERED HERE by stand-ins (the database is the in-memory stand-in of the F92 proof, not the emulator and not production).
// No link that leaves the site is clicked. No app of this Mac is opened. The administrator is a stand-in record in the page's
// own storage: no password is typed, no real account is used.
// NOT SHOWN HERE: «reading» and «the read failed» (the gate of the Painel, not changed by F101; test/screens/admin/TextsPanel.test.tsx).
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

// ----- F101: what the database holds, and the texts that wait -----
const { pt: sitePt } = await import(path.join(process.cwd(), 'public/js/i18n/pt/index.js'))
const { pt: discogsPt } = await import(path.join(process.cwd(), 'public/js/features/discogs/texts.js'))
const { admin: adminPt } = await import(path.join(process.cwd(), 'public/js/i18n/pt/admin.js'))
const SITE_KEYS = Object.keys({ ...sitePt, ...discogsPt })
const of = (area, from, count) => SITE_KEYS.filter((key) => key.startsWith(area + '.')).slice(from, from + count)
/** What waits for the owner: 6 of «Álbuns», 9 of «Acervo», 2 of «Avisos», 1 of the five names of the menu. Nothing of the Painel is on the approved list. */
const WAITING = [...of('albums', 10, 6), ...of('inventory', 40, 9), ...of('notices', 3, 2), 'shell.phone.tabBlend']
const APPROVED = SITE_KEYS.filter((key) => !WAITING.includes(key))
const base = (approved) => ({
  'cmsAdmins/preview-uid': { role: 'super' }, 'cmsWork/approved_pt': { keys: approved },
  'published/texts_en': { _schemaVersion: 1, rev: 1, texts: {} }, 'published/texts_pt': { _schemaVersion: 1, rev: 1, texts: {} },
})
const ready = (page) => page.waitForSelector('.cms[data-section="texts"][data-phase="ready"] .tx-body', { timeout: 25000 })
const count = (page, selector) => page.locator(selector).count()
const text = (page, selector) => page.locator(selector).first().innerText().catch(() => '')
const box = (page, selector) => page.locator(selector).first().boundingBox()
const visible = (page, selector) => page.locator(selector).first().isVisible().catch(() => false)

async function texts(engine, width, height) {
  const tag = `${engine} ${width}`
  const file = `texts-${engine}-${width}`
  const wide = width > 960
  const run = await open(engine, { width, height }, { documents: base(APPROVED), account: true })
  const { page } = run
  /** Opens a screen: by the list beside the texts on the computer, by the sheet on the phone. */
  const goTo = async (screen) => {
    if (wide) {
      const line = page.locator(`.tx-split > .tx-list [data-screen="${screen}"]`)
      if (!(await line.count())) await page.locator(`.tx-split > .tx-list [data-area]:has-text("${AREA_OF[screen]}") .tx-fold`).click()
      await line.click()
    } else {
      await page.locator('.tx-pick').click()
      await page.locator(`[data-sheet] [data-screen="${screen}"]`).click()
    }
    await page.waitForSelector(`[data-screen-head="${screen}"]`, { timeout: 8000 })
  }
  const AREA_OF = { exportWindow: 'Export', shell: 'On every screen', notices: 'On every screen', panelSave: 'The Painel', panelTexts: 'The Painel', panelMenu: 'The Painel' }
  try {
    // ^f101-texts-screen: one screen open, what waits is elsewhere
    await page.goto(SITE + '/admin/texts/blend', { waitUntil: 'domcontentloaded' })
    await ready(page).catch(async (error) => { console.log('DEBUG', (await page.locator('#app').innerText()).slice(0, 400), real(run.errors).slice(-3).join(' ¦ ')); throw error })
    say(`${tag} the row of pills is gone: no pill of a screen in «Texts»`, await count(page, '.cms[data-section="texts"] .cms-chip, .cms[data-section="texts"] .cms-screens') === 0)
    say(`${tag} the head of the screen says its name, its area and how many texts it has`, /^Screens of the app · \d+ texts$/.test(await text(page, '[data-screen-head="blend"] p')), await text(page, '[data-screen-head="blend"]'))
    say(`${tag} «Texts» in the Painel's menu counts what waits on every screen (${WAITING.length}); the filter says the same number`, await text(page, '.ak-nav a[href="/admin/texts"] .cms-n') === String(WAITING.length) && (await text(page, '.cms-only')).includes(`(${WAITING.length})`), `${await text(page, '.ak-nav a[href="/admin/texts"] .cms-n')} · ${await text(page, '.cms-only')}`)
    say(`${tag} a long screen shows 30 rows and «See more»`, await (async () => { await goTo('albums'); return await count(page, '.tx-body .cms-row') === 30 && /^See 30 more · \d+ left$/.test(await text(page, '[data-act="more"]')) })(), await text(page, '[data-act="more"]'))
    if (wide) {
      const names = await page.locator('.tx-split > .tx-list .tx-fold > span:first-child').allInnerTexts()
      say(`${tag} the list beside the texts has the four areas, in order`, same(names.map((name) => name.replace(/\s*NEW$/i, '').trim().toUpperCase()), ['SCREENS OF THE APP', 'EXPORT', 'ON EVERY SCREEN', 'THE PAINEL']), names.join(' | '))
      const app = await page.locator('.tx-split > .tx-list [data-area="app"] [data-screen] > span:first-child').allInnerTexts()
      say(`${tag} «Screens of the app» lists its screens in the order of the app's menu`, same(app, ['Create', 'Albums', 'Blend', 'Playlists', 'Saved playlists', 'Inventory', 'Coming soon']), app.join(' | '))
      const look = await page.evaluate(() => {
        const list = document.querySelector('.tx-split > .tx-list')
        const on = list.querySelector('[aria-current="true"]')
        const dot = getComputedStyle(on, '::before')
        const line = getComputedStyle(on.parentElement, '::after')
        const name = on.querySelector('span')
        const total = on.querySelector('.tx-c')
        const body = document.querySelector('.tx-body').getBoundingClientRect()
        const rect = list.getBoundingClientRect()
        return {
          screen: on.dataset.screen, dot: dot.backgroundColor, dotSize: dot.width, ring: dot.boxShadow !== 'none', tint: getComputedStyle(on).backgroundColor, line: line.width,
          nameLeft: name.getBoundingClientRect().left < total.getBoundingClientRect().left, totalRight: Math.round(rect.right - total.getBoundingClientRect().right),
          width: Math.round(rect.width), beside: rect.right <= body.left, bottom: rect.bottom <= window.innerHeight, sticky: getComputedStyle(list).position,
          weight: getComputedStyle(on).fontWeight, waiting: on.querySelector('.cms-n')?.textContent ?? '',
        }
      })
      say(`${tag} A2: each screen is an orange dot of 9 px on a thin line, the name on the left, what waits and the total on the right; the screen on view has the ring and the tint`,
        look.screen === 'albums' && look.dot === 'rgb(249, 115, 22)' && look.dotSize === '9px' && look.ring && look.tint !== 'rgba(0, 0, 0, 0)' && look.line === '1px' && look.nameLeft && look.waiting === '6' && Number(look.weight) >= 700, JSON.stringify(look))
      say(`${tag} the list is 236 px wide, beside the texts, sticky, and ends inside the window`, look.width === 236 && look.beside && look.bottom && look.sticky === 'sticky', JSON.stringify(look))
      const folded = await page.locator('.tx-split > .tx-list [data-fold="export"]').getAttribute('aria-expanded')
      say(`${tag} an area with neither the screen on view nor something waiting is folded to one line, with its total`, folded === 'false' && /^\d+$/.test(await text(page, '.tx-split > .tx-list [data-fold="export"] .tx-c')), await text(page, '.tx-split > .tx-list [data-fold="export"]'))
      const row = await page.evaluate(() => { const r = document.querySelector('.tx-body .cms-row'); const b = (s) => r.querySelector(s).getBoundingClientRect(); return { sameLine: Math.abs(b('[data-cell="en"]').top - b('[data-cell="pt"]').top) < 2, enFirst: b('[data-cell="en"]').right <= b('[data-cell="pt"]').left + 1, keyAbove: b('.cms-key').bottom <= b('[data-cell="en"]').top + 1, actsOnKeyLine: Math.abs(b('.cms-row-acts').top - b('.cms-key').top) < 24 } })
      say(`${tag} a row: the key and the actions on the first line, English and Portuguese side by side on the second`, row.sameLine && row.enFirst && row.keyAbove && row.actsOnKeyLine, JSON.stringify(row))
    } else {
      say(`${tag} on the phone the list is not beside the texts; the button says the area and the screen`, !(await visible(page, '.tx-split > .tx-list')) && await visible(page, '.tx-pick') && (await text(page, '.tx-pick')).replace(/\s+/g, ' ').startsWith('SCREEN · SCREENS OF THE APP Albums'), (await text(page, '.tx-pick')).replace(/\s+/g, ' '))
      const pick = await box(page, '.tx-pick')
      await goTo('blend')
      const firstRow = Math.round((await box(page, '.tx-body .cms-row')).y)
      say(`${tag} the button is at least 52 px tall; on a screen with nothing waiting the first text starts in the upper half of the window`, pick.height >= 52 && firstRow < height / 2, `${pick.height} px · first row at ${firstRow} px of ${height}`)
      await goTo('albums')
    }
    say(`${tag} ^f101-texts-screen and ^f101-texts-waiting: the strip of what waits on this screen, with the two approvals`, /^6 Portuguese texts of this screen wait for you\./.test(await text(page, '.cms-bulk')) && await count(page, '.cms-bulk [data-act]') === 2, await text(page, '.cms-bulk'))
    say(`${tag} no sideways scroll on a screen`, await noScroll(page))
    await shot(page, `${file}-1-screen-waiting.jpg`)

    // ^f101-texts-a-phone-sheet
    if (!wide) {
      await page.locator('.tx-pick').click()
      const sheet = await page.evaluate(() => { const dialog = document.querySelector('[data-sheet] [role="dialog"]'); const lines = [...dialog.querySelectorAll('[data-screen]')]; return { label: dialog.getAttribute('aria-label'), open: [...dialog.querySelectorAll('.tx-fold')].every((fold) => fold.getAttribute('aria-expanded') === 'true'), areas: dialog.querySelectorAll('.tx-fold').length, min: Math.min(...lines.map((line) => line.getBoundingClientRect().height)), screens: lines.length, onTop: document.elementFromPoint(innerWidth / 2, innerHeight - 40)?.closest('[data-sheet]') !== null, focus: document.activeElement?.getAttribute('data-act') } })
      say(`${tag} ^f101-texts-a-phone-sheet: «Pick the screen», the four areas open, lines of 48 px, over everything, the focus on «Close»`, sheet.label === 'Pick the screen' && sheet.open && sheet.areas === 4 && sheet.min >= 48 && sheet.onTop && sheet.focus === 'sheet-close', JSON.stringify(sheet))
      await shot(page, `${file}-2-sheet.jpg`)
      await page.keyboard.press('Escape')
      say(`${tag} Escape closes the sheet`, await count(page, '[data-sheet]') === 0)
    }

    // ^f101-texts-only-pending
    await page.locator('.cms-only input').check()
    const groups = await page.locator('[data-group]').evaluateAll((nodes) => nodes.map((node) => node.getAttribute('data-group')))
    say(`${tag} ^f101-texts-only-pending: what waits on every screen, grouped by screen in the order of the areas`, same(groups, ['albums', 'inventory', 'shell', 'notices']) && (await text(page, '.tx-sum')) === `${WAITING.length} texts wait for you, on 4 screens`, `${await text(page, '.tx-sum')} · ${groups.join(' ')}`)
    say(`${tag} each group says «N of M» and approves its own; a group shows six rows before «See more»`, /· 9 of \d+$/.test(await text(page, '[data-group="inventory"] .tx-gh .tx-c')) && await count(page, '[data-group="inventory"] .cms-row') === 6 && await count(page, '[data-group="inventory"] [data-act="approve-screen"]') === 1 && (await text(page, '[data-group="inventory"] [data-act="more"]')) === 'See 3 more · 3 left', await text(page, '[data-group="inventory"] .tx-gh'))
    if (wide) {
      const hits = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('.tx-split > .tx-list [data-screen]')].map((line) => [line.dataset.screen, [line.querySelector('.tx-c').textContent, line.className, getComputedStyle(line).opacity]])))
      say(`${tag} the list says how many the filter found on each screen; a screen with none is dimmed, its dot hollow, in its place`, hits.albums?.[0] === '6' && hits.albums?.[1] === '' && hits.blend?.[0] === '0' && hits.blend?.[1] === 'dim' && hits.blend?.[2] === '0.6', JSON.stringify({ albums: hits.albums, blend: hits.blend }))
    }
    say(`${tag} no sideways scroll on the filter`, await noScroll(page))
    await shot(page, `${file}-3-only-waiting.jpg`)
    await page.locator('[data-group="notices"] [data-act="approve-screen"]').click()
    await page.waitForSelector('[data-state="saved"]', { timeout: 10000 })
    say(`${tag} «Approve all of this screen», in a group, approves that screen only and the count follows`, (await text(page, '.cms-only')).includes(`(${WAITING.length - 2})`) && await count(page, '[data-group="notices"]') === 0 && (run.stub.get('cmsWork/approved_pt').keys ?? []).length === APPROVED.length + 2, await text(page, '.cms-only'))
    await page.locator('.cms-only input').uncheck()

    // ^f101-texts-search and ^f101-texts-search-empty
    await page.locator('#cms-q').fill('playlist')
    await page.waitForSelector('.tx-sum')
    const found = await text(page, '.tx-sum')
    say(`${tag} ^f101-texts-search: «N texts with «playlist», on M screens», one group per screen, the Painel's own screens among them`, /^\d+ texts with «playlist», on \d+ screens$/.test(found) && await count(page, '[data-group]') >= 8 && await count(page, '[data-group^="panel"]') >= 1 && await page.locator('[data-group]').evaluateAll((nodes) => nodes.every((node) => node.querySelectorAll('.cms-row').length <= 6)), found)
    await shot(page, `${file}-4-search.jpg`)
    await page.locator('#cms-q').fill('xilofone')
    say(`${tag} ^f101-texts-search-empty: «No text with «xilofone».» and the way to clear`, (await text(page, '[data-empty="search"] b')) === 'No text with «xilofone».' && await count(page, '[data-empty="search"] button') === 1)
    await shot(page, `${file}-5-search-none.jpg`)
    await page.locator('[data-empty="search"] button').click()

    // ^f101-texts-owned-elsewhere (REQ-03)
    await goTo('shell')
    const owned = await page.locator('.cms-row.owned').evaluateAll((rows) => rows.map((row) => ({ key: row.dataset.key, tag: row.querySelector('[data-tag="owned"]')?.textContent, edit: row.querySelector('[data-act="edit"]') !== null, open: row.querySelector('[data-act="open-owner"]')?.textContent, border: getComputedStyle(row).borderTopStyle })))
    // the eight are among the first 30 of «Menu and frame» or not: bring every row of the screen
    while (await count(page, '.tx-body [data-act="more"]')) await page.locator('.tx-body [data-act="more"]').click()
    const all = await page.locator('.cms-row.owned').evaluateAll((rows) => rows.map((row) => ({ key: row.dataset.key, tag: row.querySelector('[data-tag="owned"]')?.textContent, edit: row.querySelector('[data-act="edit"]') !== null, open: row.querySelector('[data-act="open-owner"]')?.textContent, border: getComputedStyle(row).borderTopStyle })))
    say(`${tag} ^f101-texts-owned-elsewhere: the eight texts with a screen of their own say «changes in <screen>», offer «Open <screen> →» and no «Edit», in a dashed row`,
      all.length === 8 && all.every((row) => !row.edit && row.border === 'dashed' && /^changes in (Top and menu|Icon and tab|Identity and brand)$/.test(row.tag ?? '') && /^Open (Top and menu|Icon and tab|Identity and brand) →$/.test(row.open ?? '')), JSON.stringify(all.map((row) => [row.key, row.tag])) + ` (${owned.length} in the first 30)`)
    say(`${tag} the note at the top of «Menu and frame» says who owns what, with the three screens named`, /Eight texts here have a screen of their own in the Painel/.test(await text(page, '.tx-note')) && await count(page, '.tx-note b') === 3, await text(page, '.tx-note'))
    say(`${tag} the approval of the Portuguese of one of them stays in «Texts»`, await count(page, '[data-key="shell.phone.tabBlend"] [data-act="approve"]') === 1 && await count(page, '[data-key="shell.phone.tabBlend"] [data-tag="pending"]') === 1)
    await page.locator('[data-key="shell.phone.tabBlend"]').scrollIntoViewIfNeeded()
    await shot(page, `${file}-6-owned.jpg`)
    await page.locator('[data-key="shell.phone.tabBlend"] [data-act="open-owner"]').click()
    await page.waitForSelector('.cms[data-section="menu"][data-phase="ready"]', { timeout: 10000 })
    say(`${tag} «Open Top and menu →» opens that screen of the Painel, where the name of the stop is a field`, new URL(page.url()).pathname === '/admin/menu' && await count(page, '[data-field="shell.phone.tabBlend"] input.ak-input') >= 2, new URL(page.url()).pathname)
    await page.locator('.ak-menu-btn').click({ timeout: 800 }).catch(() => {})
    await page.locator('.ak-nav a[href="/admin/texts"]').click()
    await ready(page)

    // ^f101-texts-panel-own, ^f101-texts-editing, ^f101-texts-confirm (REQ-02)
    await goTo('panelSave')
    say(`${tag} ^f101-texts-panel-own: a screen of the Painel itself, in the area «The Painel», its rows like the others, none waiting`, /^The Painel · \d+ texts$/.test(await text(page, '[data-screen-head="panelSave"] p')) && await count(page, '[data-key="admin.bar.save"] [data-act="edit"]') === 1 && await count(page, '.tx-body [data-tag="pending"]') === 0 && await count(page, '.tx-body [data-tag="live"]') > 0, await text(page, '[data-screen-head="panelSave"]'))
    await shot(page, `${file}-7-panel-own.jpg`)
    await page.locator('[data-key="admin.bar.save"] [data-act="edit"]').click()
    await page.locator('[data-key="admin.bar.save"] [data-lang="en"] input.ak-input').fill('Save now')
    await page.locator('[data-key="admin.bar.discard"] [data-act="edit"]').click()
    await page.locator('[data-key="admin.bar.discard"] [data-lang="pt"] input.ak-input').fill('Jogar fora')
    say(`${tag} ^f101-texts-editing: the row open with the two fields and «translate»; «2 changes not saved» in the top bar, Save on`, await count(page, '[data-key="admin.bar.discard"] .cms-editor input.ak-input') === 2 && await page.locator('.ak-top .cms-bar').getAttribute('data-unsaved') === '2' && await page.locator('.ak-top [data-act="save"]').isEnabled() && await count(page, '[data-key="admin.bar.discard"] .cms-editor button') >= 2, await text(page, '.ak-top .cms-bar-info'))
    await shot(page, `${file}-8-editing.jpg`)
    await page.locator('.ak-top [data-act="save"]').click()
    say(`${tag} ^f101-texts-confirm: «2 texts go live now.», the keys, «Save and put live» and «Back»`, /^2 texts/.test(await text(page, '[data-state="confirm"] b')) && (await text(page, '[data-state="confirm"] .cms-keys')).includes('admin.bar.save') && await count(page, '[data-state="confirm"] [data-act]') === 2, (await text(page, '[data-state="confirm"]')).replace(/\s+/g, ' '))
    await shot(page, `${file}-9-confirm.jpg`)
    await page.locator('[data-act="save-confirm"]').click()
    await page.waitForSelector('[data-state="saved"]', { timeout: 10000 })
    say(`${tag} REQ-02: the text of the Painel is saved in the published document, like any other`, run.stub.get('published/texts_en')?.texts?.['admin.bar.save'] === 'Save now' && run.stub.get('published/texts_pt')?.texts?.['admin.bar.discard'] === 'Jogar fora', JSON.stringify(run.stub.get('published/texts_en')?.texts))
    say(`${tag} REQ-02: the Painel speaks what was published at once: its own «Save» key now says «Save now»`, (await text(page, '.ak-top [data-act="save"]')) === 'Save now', await text(page, '.ak-top [data-act="save"]'))
    await page.reload({ waitUntil: 'domcontentloaded' })
    await ready(page)
    await page.waitForFunction(() => document.querySelector('.ak-top [data-act="save"]')?.textContent === 'Save now', null, { timeout: 10000 }).catch(() => {})
    say(`${tag} REQ-02: opened again, the Painel reads its own published text, and the site refuses none of them`, (await text(page, '.ak-top [data-act="save"]')) === 'Save now' && await count(page, '[data-rejected]') === 0, `${await text(page, '.ak-top [data-act="save"]')} · ${await text(page, '.cms-site')}`)

    // ^f101-texts-conflict: another device changes the same text between the read and the save
    await goTo('panelSave')
    await page.locator('[data-key="admin.bar.save"] [data-act="edit"]').click()
    await page.locator('[data-key="admin.bar.save"] [data-lang="en"] input.ak-input').fill('Save it')
    run.stub.beforeNextRead('published/texts_en', (other) => { const doc = other.get('published/texts_en'); other.set('published/texts_en', { ...doc, rev: doc.rev + 1, texts: { ...doc.texts, 'admin.bar.save': 'Save (other device)' } }) })
    await page.locator('.ak-top [data-act="save"]').click()
    await page.locator('[data-act="save-confirm"]').click()
    await page.waitForSelector('[data-state="conflict"]', { timeout: 10000 })
    const versions = await page.locator('[data-state="conflict"] .cms-conflict-grid > div').allInnerTexts()
    say(`${tag} ^f101-texts-conflict: as it was, the other and yours, with «Save mine» and «Keep the other»`, versions.length === 3 && versions[0].includes('Save now') && versions[1].includes('Save (other device)') && versions[2].includes('Save it') && await count(page, '[data-state="conflict"] [data-act]') === 2, versions.map((v) => v.replace(/\s+/g, ' ')).join(' | '))
    await page.locator('[data-state="conflict"]').scrollIntoViewIfNeeded()
    await shot(page, `${file}-10-conflict.jpg`)
    say(`${tag} no sideways scroll with the conflict open`, await noScroll(page))
    if (wide) say(`${tag} with the conflict open above it, the list still ends inside the window`, await page.evaluate(() => document.querySelector('.tx-split > .tx-list').getBoundingClientRect().bottom <= window.innerHeight))
    await page.locator('[data-act="conflict-theirs"]').click()
    await page.waitForFunction(() => !document.querySelector('[data-state="conflict"]'), null, { timeout: 10000 })
    say(`${tag} «Keep the other» gives up the change: the row shows what the other device left`, (await text(page, '[data-key="admin.bar.save"] [data-cell="en"] .cms-text')) === 'Save (other device)', await text(page, '[data-key="admin.bar.save"] [data-cell="en"] .cms-text'))
    say(`${tag} no console error; Apple and Spotify never asked; production Firebase answered here`, real(run.errors).length === 0 && !run.net.aborted.some((host) => NEVER.includes(host)), real(run.errors).slice(0, 2).join(' ¦ '))
  } finally { await run.browser.close() }
}

/** ^f101-texts-only-pending-empty: with every Portuguese text approved, the filter says so. The Painel's 883 own texts are on no list and wait for nothing. */
async function nothingWaits(engine, width, height) {
  const tag = `${engine} ${width}`
  const run = await open(engine, { width, height }, { documents: base(SITE_KEYS), account: true })
  const { page } = run
  try {
    await page.goto(SITE + '/admin/texts', { waitUntil: 'domcontentloaded' })
    await ready(page)
    say(`${tag} with no screen in the address, «Texts» opens on «Create», the first of the list`, await count(page, '[data-screen-head="start"]') === 1)
    say(`${tag} the decision: the ${Object.keys(adminPt).length} texts of the Painel itself are born approved — nothing waits, no badge on «Texts» in the menu`, (await text(page, '.cms-only')).includes('(0)') && await count(page, '.ak-nav a[href="/admin/texts"] .cms-n') === 0, await text(page, '.cms-only'))
    await page.locator('.cms-only input').check()
    say(`${tag} ^f101-texts-only-pending-empty: «Nothing waiting for you.» and «Show all the texts»`, (await text(page, '[data-empty="pending"] b')) === 'Nothing waiting for you.' && (await text(page, '[data-empty="pending"] button')) === 'Show all the texts', (await text(page, '[data-empty="pending"]')).replace(/\s+/g, ' '))
    await shot(page, `texts-${engine}-${width}-11-nothing-waits.jpg`)
    await page.goto(SITE + '/admin', { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('.cms[data-section="overview"][data-phase="ready"]', { timeout: 20000 })
    say(`${tag} the overview says nothing waits`, await page.locator('[data-waiting]').getAttribute('data-waiting') === '0', await text(page, '[data-waiting]'))
    say(`${tag} no console error (nothing waits)`, real(run.errors).length === 0, real(run.errors).slice(0, 2).join(' ¦ '))
  } finally { await run.browser.close() }
}

try {
  for (const engine of WANTED) {
    for (const [width, height] of [[1280, 800], [390, 844]]) {
      try { await texts(engine, width, height) } catch (error) { say(`${engine} ${width} ran to its end`, false, String(error?.stack ?? error).slice(0, 600)) }
      try { await nothingWaits(engine, width, height) } catch (error) { say(`${engine} ${width} (nothing waits) ran to its end`, false, String(error?.stack ?? error).slice(0, 600)) }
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
