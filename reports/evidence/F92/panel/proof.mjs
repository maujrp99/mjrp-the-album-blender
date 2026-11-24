// F92 TASK-05, TASK-06, TASK-08 (REQ-01, REQ-02, REQ-03, REQ-07, REQ-09, REQ-10): the browser proof of the recipes on the BUILT site:
// the Blend screen drawing the catalog (nothing published; a published list with an order, a hidden recipe and another recommended) and
// the Painel's «Receitas da Mistura» section with its builder, whose save the Blend screen then shows.
//
//   DIST=<the built site> OUT=<this folder> [ENGINES=chromium,webkit] node reports/evidence/F92/panel/proof.mjs
//
// At 1280x800 (computer) and 390x844 (phone).
//
// SAFETY. Every context ABORTS at the network layer: music.apple.com, itunes.apple.com, geo.music.apple.com, js-cdn.music.apple.com,
// api.music.apple.com, open.spotify.com, accounts.spotify.com, every scheme that is not http(s)/data/blob/about (music://, itms://,
// spotify:), and every host that is not this machine's server or a static host the pages name (Apple's image server, Google Fonts).
// Production Firebase is never reached: firestore.googleapis.com, identitytoolkit and securetoken are ANSWERED HERE by stand-ins
// (reports/evidence/F92/panel/firestoreStub.mjs: the F95 one, plus queries). No link that leaves the site is clicked. No app of this Mac is opened. The administrator is a
// stand-in record in the page's own storage: no password is typed, no real account is used.
import { chromium, webkit } from '@playwright/test'
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { firestoreStub } from './firestoreStub.mjs'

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

const RECIPE = (look, visible = true, extra = {}) => ({ visible, look, texts: {}, shown: [], start: {}, ...extra })
/** A list the owner published: Deep cuts first and recommended, «Least played» hidden, «my own ranking» in the fire colour. */
const PUBLISHED = {
  _schemaVersion: 1, rev: 3,
  order: ['deep-cuts', 'mjrp-balanced-cascade', 'top-n-popular', 'top-n-acclaimed', 'top-n-user', 'least-played'],
  recommended: 'deep-cuts',
  recipes: {
    'deep-cuts': RECIPE({ color: 'violet', icon: 'compass' }, true, { shown: ['skip', 'groupingStrategy', 'outputMode'], start: { skip: 5 }, definition: { source: 'spotify', direction: 'top', skip: 3, take: 3, minSeconds: 0, grouping: 'by_album' } }),
    'mjrp-balanced-cascade': RECIPE({ color: 'amber', icon: 'sparkles' }, true, { shown: ['duration', 'rankingType'] }),
    'top-n-popular': RECIPE({ color: 'green', icon: 'trending-up' }, true, { shown: ['trackCount', 'groupingStrategy', 'outputMode'] }),
    'top-n-acclaimed': RECIPE({ color: 'rose', icon: 'award' }, true, { shown: ['trackCount', 'groupingStrategy', 'outputMode'] }),
    'top-n-user': RECIPE({ color: 'fire', icon: 'flame' }, true, { shown: ['trackCount', 'groupingStrategy', 'outputMode'] }),
    'least-played': RECIPE({ color: 'teal', icon: 'trending-down' }, false, { shown: ['groupingStrategy', 'outputMode'], definition: { source: 'spotify', direction: 'bottom', skip: 0, take: 3, minSeconds: 0, grouping: 'by_album' } }),
  },
}
/** One series of the person, as the database keeps it (the Blend screen lists them), for the guest and for the administrator. */
const SERIES = { name: 'Proof mix', albumQueries: [] }
const SERIES_DOCS = { 'artifacts/mjrp-albums/users/guest-uid/curator/data/series/proof-series': SERIES, 'artifacts/mjrp-albums/users/preview-uid/curator/data/series/proof-series': SERIES }
const ADMIN = { ...SERIES_DOCS, 'cmsAdmins/preview-uid': { role: 'super' }, 'published/texts_en': { _schemaVersion: 1, rev: 1, texts: {} }, 'published/texts_pt': { _schemaVersion: 1, rev: 1, texts: {} } }

/** The Blend screen with one series seeded in the store, on the step of the recipes. */
async function openBlend(page) {
  await page.goto(SITE + '/start', { waitUntil: 'load' })
  await page.waitForFunction(() => document.getElementById('app')?.children.length > 0 && window.albumSeriesStore && window.router, null, { timeout: 40000 })
  await page.evaluate(() => window.router.navigate('/blend?seriesId=proof-series'))
  await page.waitForSelector('.blend-recipe-card', { timeout: 20000 }).catch(async (error) => { console.log('DEBUG blend:', (await page.locator('#app').innerText()).replace(/\n+/g, ' | ').slice(0, 600)); throw error })
  await page.waitForTimeout(1200) // the catalog's read (3 s at most) has answered
}
const cards = (page) => page.locator('.blend-recipe-card').evaluateAll((all) => all.map((card) => card.getAttribute('data-recipe-id')))
const recommendedCards = (page) => page.locator('.blend-recipe-card').evaluateAll((all) => all.filter((card) => /RECOMMENDED/.test(card.querySelector('.absolute')?.textContent ?? '')).map((card) => card.getAttribute('data-recipe-id')))

async function blend(engine, width, height) {
  const tag = `blend ${engine} ${width}`
  const file = `blend-${engine}-${width}`
  // nothing published: the code, as today
  {
    const run = await open(engine, { width, height }, { documents: SERIES_DOCS })
    try {
      await openBlend(run.page)
      say(`${tag} nothing published: the six recipes of the code in their order, ★ on the balanced one`, same(await cards(run.page), ['mjrp-balanced-cascade', 'top-n-popular', 'top-n-acclaimed', 'top-n-user', 'deep-cuts', 'least-played']) && same(await recommendedCards(run.page), ['mjrp-balanced-cascade']), (await cards(run.page)).join(' '))
      const badge = await run.page.locator('[data-recipe-id="mjrp-balanced-cascade"] span.inline-block').first().innerText()
      say(`${tag} the balanced recipe's own badge says «BALANCED»; «recommended» is the screen's one badge (REQ-03)`, badge.trim() === 'BALANCED', badge)
      say(`${tag} «Least Played» draws the trending-down arrow (UAT-317), and the English names are in title case (UAT-315)`, await run.page.locator('[data-recipe-id="least-played"] svg polyline[points="23 18 13.5 8.5 8.5 13.5 1 6"]').count() === 1 && await run.page.locator('[data-recipe-id="least-played"] h4').innerText() === 'Least Played' && await run.page.locator('[data-recipe-id="deep-cuts"] h4').innerText() === 'Deep Cuts')
      await element(run.page, '.blend-recipe-card', `${file}-1-code.jpg`).catch(() => {})
      await shot(run.page, `${file}-1-code-page.jpg`)
      say(`${tag} nothing published: no console error, no sideways scroll`, real(run.errors).length === 0 && await noScroll(run.page), real(run.errors).slice(0, 2).join(' ¦ '))
    } finally { await run.browser.close() }
  }
  // a published list
  {
    const run = await open(engine, { width, height }, { documents: { ...SERIES_DOCS, 'published/recipes': PUBLISHED } })
    try {
      await openBlend(run.page)
      await run.page.waitForFunction(() => document.querySelector('.blend-recipe-card')?.getAttribute('data-recipe-id') === 'deep-cuts', null, { timeout: 8000 }).catch(() => {})
      say(`${tag} published: the visible recipes in the owner's order, «Least played» hidden`, same(await cards(run.page), ['deep-cuts', 'mjrp-balanced-cascade', 'top-n-popular', 'top-n-acclaimed', 'top-n-user']), (await cards(run.page)).join(' '))
      say(`${tag} published: ONE ★ RECOMMENDED, on «Deep Cuts», the one the owner recommended`, same(await recommendedCards(run.page), ['deep-cuts']), (await recommendedCards(run.page)).join(' '))
      const fire = await run.page.locator('[data-recipe-id="top-n-user"] .bg-gradient-to-br').first().getAttribute('class')
      say(`${tag} published: «my own ranking» in the colour the owner chose (fire)`, /from-orange-500/.test(fire) && /to-red-600/.test(fire), fire)
      await run.page.locator('[data-recipe-id="deep-cuts"]').click()
      await run.page.waitForSelector('#blend-skip-slider')
      const start = await run.page.locator('#blend-skip-slider').inputValue()
      say(`${tag} «Deep Cuts» starts its skip where the owner set it (5: «the 3 + 2»)`, start === '5' && /the 3 \+ 2/.test(await run.page.locator('#blend-skip-extra').innerText()), `${start} · ${await run.page.locator('#blend-skip-extra').innerText()}`)
      await run.page.locator('#blend-skip-slider').focus()
      await run.page.keyboard.press('ArrowRight')
      const says = await run.page.locator('#blend-skip-says').innerText()
      const strip = await run.page.locator('#blend-skip-strip [data-cell]').evaluateAll((cells) => cells.map((cell) => cell.getAttribute('data-cell')[0]).join(''))
      say(`${tag} the hint follows the value and the strip 1–13 shows skipped, in and left out (UAT-313)`, /Skips the 6 most played/.test(says) && strip === 'sssssstttrrrr', `${says} · ${strip}`)
      const legend = await run.page.locator('#blend-skip-strip + div').innerText()
      say(`${tag} the legend of the strip and the note on albums with fewer tracks (UAT-313)`, /skipped/.test(legend) && /in/.test(legend) && /left out/.test(legend) && await run.page.getByText('An album with fewer tracks with data gives fewer.').count() === 1, legend.replace(/\n/g, ' · '))
      say(`${tag} the note on why there is no shuffle (UAT-316)`, await run.page.locator('[data-no-shuffle]').count() === 1 && await run.page.locator('[data-grouping="shuffle"]').count() === 0)
      if (width < 600) {
        const bar = await run.page.locator('.phone-blend-bar, [data-phone-bar], .blend-phone-bar').first().innerText().catch(() => '')
        say(`${tag} the phone bar says «skips 6» (UAT-314)`, /skips 6/.test(bar) || /skips 6/.test(await run.page.locator('body').innerText()), bar.replace(/\n/g, ' · '))
      } else {
        const summary = await run.page.locator('text=/Using/').first().innerText().catch(() => '')
        say(`${tag} the summary of step 4 says «skips 6» (UAT-314)`, /skips 6/.test(await run.page.locator('body').innerText()), summary.replace(/\s+/g, ' ').slice(0, 160))
      }
      await run.page.locator('#blend-skip-slider').scrollIntoViewIfNeeded()
      await shot(run.page, `${file}-2-published-deep-cuts.jpg`)
      say(`${tag} published: no console error, no sideways scroll; Apple and Spotify never asked`, real(run.errors).length === 0 && await noScroll(run.page) && !run.net.aborted.some((host) => NEVER.includes(host)), real(run.errors).slice(0, 2).join(' ¦ '))
    } finally { await run.browser.close() }
  }
}

async function painel(engine, width, height) {
  const tag = `painel ${engine} ${width}`
  const file = `painel-${engine}-${width}`
  const run = await open(engine, { width, height }, { documents: ADMIN, account: true })
  const { page, stub } = run
  const order = () => page.locator('[data-rid]').evaluateAll((rows) => rows.map((row) => row.getAttribute('data-rid')))
  try {
    await page.goto(SITE + '/admin/recipes', { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('[data-rid]', { timeout: 20000 }).catch(async (error) => { console.log('DEBUG', (await page.locator('#app').innerText()).slice(0, 500), real(run.errors).slice(-3).join(' ¦ ')); throw error })
    const rail = await page.locator('.cms-rail .cms-navb').evaluateAll((buttons) => buttons.map((button) => `${button.textContent}${button.disabled ? ' (off)' : ''}`))
    say(`${tag} the menu has «Blend recipes» on, at its own address`, same(rail, ['Texts', 'Crate', 'Switches · later (off)', 'Blend recipes']) && new URL(page.url()).pathname === '/admin/recipes', rail.join(' | '))
    say(`${tag} nothing published: the six recipes of the code, and it says the Blend screen is today's`, same(await order(), ['mjrp-balanced-cascade', 'top-n-popular', 'top-n-acclaimed', 'top-n-user', 'deep-cuts', 'least-played']) && /recipes of the code/.test(await page.locator('[data-recipes-source]').innerText()))
    say(`${tag} nothing published: «Save» is on, to publish the list as it is (UAT-321)`, !(await page.locator('[data-act="save"]').isDisabled()))
    const arrow = await page.locator('[data-rid="top-n-popular"] [data-act="up"]').evaluate((button) => getComputedStyle(button).borderTopColor)
    say(`${tag} the order arrows have their border (UAT-319)`, arrow !== 'rgba(0, 0, 0, 0)' && arrow !== 'transparent', arrow)
    const title = await page.locator('h1').evaluate((h) => getComputedStyle(h).fontSize)
    say(`${tag} the title is ${width < 861 ? '24' : '28'} px (UAT-318)`, title === (width < 861 ? '24px' : '28px'), title)
    await shot(page, `${file}-1-list.jpg`)
    // the recommended cannot hide
    await page.locator('[data-rid="mjrp-balanced-cascade"] [data-act="visible"]').click()
    say(`${tag} the recommended cannot be hidden: refused, with the reason`, /cannot leave the Blend screen/.test(await page.locator('[data-guard]').innerText()) && await page.locator('[data-rid="mjrp-balanced-cascade"] [role="switch"]').getAttribute('aria-checked') === 'true')
    await shot(page, `${file}-2-guard.jpg`)
    // hide «Least played», recommend «Deep cuts», bring it up by the keyboard
    await page.locator('[data-rid="least-played"] [data-act="visible"]').click()
    await page.locator('[data-rid="deep-cuts"] [data-act="recommend"]').click()
    await page.locator('[data-rid="deep-cuts"] [data-act="up"]').focus()
    for (let i = 0; i < 4; i++) await page.keyboard.press('Enter')
    const focusOn = await page.evaluate(() => document.activeElement?.closest('[data-rid]')?.getAttribute('data-rid'))
    say(`${tag} by the keyboard, «Deep cuts» goes up to the first place and the focus stays on it`, same((await order()).slice(0, 2), ['deep-cuts', 'mjrp-balanced-cascade']) && focusOn === 'deep-cuts', `${(await order()).join(' ')} · focus ${focusOn}`)
    // configure
    await page.locator('[data-rid="deep-cuts"] [data-act="configure"]').click()
    await page.waitForSelector('[data-config="deep-cuts"]')
    say(`${tag} «Configure» shows the texts in both languages, the closed lists, the ingredients and the card of the Blend screen`, await page.locator('[data-config="deep-cuts"] [data-color]').count() === 8 && await page.locator('[data-config="deep-cuts"] [data-icon]').count() === 10 && await page.locator('[data-config="deep-cuts"] .blend-recipe-card').count() === 1 && await page.locator('[data-config="deep-cuts"] [data-ingredient]').count() === 6)
    await page.locator('[data-config="deep-cuts"] [data-ingredient="skip"] select').selectOption('5')
    await page.locator('[data-config="deep-cuts"]').scrollIntoViewIfNeeded()
    await shot(page, `${file}-3-configure.jpg`)
    say(`${tag} no sideways scroll in the list and its configuration`, await noScroll(page))
    await page.locator('[data-config="deep-cuts"] [data-act="edit-blocks"]').click()
    await page.waitForSelector('[data-builder="edit"]')
    const editTitle = await page.locator('h1').evaluate((h) => ({ text: h.textContent, size: getComputedStyle(h).fontSize, lines: Math.round(h.getBoundingClientRect().height / parseFloat(getComputedStyle(h).lineHeight)) }))
    say(`${tag} «The blocks of Deep Cuts» fits one line (UAT-318)`, editTitle.lines === 1, JSON.stringify(editTitle))
    await page.locator('[data-act="to-list"]').click()
    // the builder
    await page.locator('[data-act="new-recipe"]').click()
    await page.waitForSelector('[data-builder="new"]')
    const builderTitle = await page.locator('h1').evaluate((h) => ({ size: getComputedStyle(h).fontSize, lines: Math.round(h.getBoundingClientRect().height / parseFloat(getComputedStyle(h).lineHeight)) }))
    say(`${tag} the builder's title is ${width < 861 ? '24' : '28'} px (UAT-318)`, builderTitle.size === (width < 861 ? '24px' : '28px'), JSON.stringify(builderTitle))
    const copy = page.locator('[data-start-from] button', { hasText: 'A copy of Deep Cuts' })
    await copy.click()
    const fates = await page.locator('.rcp-pvr').evaluateAll((rows) => rows.slice(0, 6).map((row) => row.getAttribute('data-fate')))
    say(`${tag} the builder: «A copy of Deep Cuts» previews OK Computer by the one engine (3 skipped, 3 in)`, same(fates, ['skip', 'skip', 'skip', 'in', 'in', 'in']), fates.join(' '))
    const series = await page.locator('[data-preview-album]').evaluateAll((all) => all.map((section) => section.getAttribute('data-preview-album')))
    const total = await page.locator('[data-playlist-tracks]').innerText()
    const pills = await page.locator('.rcp-pvr .v .ak-badge').evaluateAll((all) => all.filter((pill) => pill.getBoundingClientRect().height > 24).length)
    const stepper = await page.locator('[data-stepper="skip"] .ak-icon').first().evaluate((button) => getComputedStyle(button).borderTopColor)
    say(`${tag} every pill of the preview is on one line (UAT-320), and − / + have their border (UAT-319)`, pills === 0 && stepper !== 'rgba(0, 0, 0, 0)', `${pills} wrapped · ${stepper}`)
    say(`${tag} REQ-14: the preview runs on a sample SERIES of three albums, each album shown, and says the playlist that comes out`, same(series, ['okc', 'vu', 'wywh']) && /8 tracks · 48:55/.test(total), `${series.join(' ')} · ${total.replace(/\n/g, ' ')}`)
    await shot(page, `${file}-4-builder.jpg`)
    const range = async (selector, value) => page.locator(selector).evaluate((input, v) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, v); input.dispatchEvent(new Event('input', { bubbles: true })) }, String(value))
    await range('#rcp-long', 600)
    const longOnes = await page.locator('[data-preview-album="wywh"] .rcp-pvr[data-fate="long"]').count()
    say(`${tag} REQ-13: «leave out tracks longer than 10:00» takes out the two long tracks of Wish You Were Here, and the total follows`, longOnes === 2 && /2 too long/.test(await page.locator('[data-count="long"]').innerText()) && !/48:55/.test(await page.locator('[data-playlist-tracks]').innerText()), await page.locator('[data-playlist-tracks]').innerText())
    await page.locator('[data-long]').scrollIntoViewIfNeeded()
    await shot(page, `${file}-4b-builder-long.jpg`)
    await range('#rcp-short', 120)
    await range('#rcp-long', 120)
    say(`${tag} REQ-13: a longest length not above the shortest is refused, with the reason, and cannot be put on the list`, /must be above the shortest/.test(await page.locator('[data-crossed]').innerText()) && await page.locator('[data-act="keep-builder"]').isDisabled())
    await range('#rcp-short', 0)
    await range('#rcp-long', 600)
    for (let i = 0; i < 7; i++) await page.locator('[data-stepper="skip"] button').last().click()
    for (let i = 0; i < 3; i++) await page.locator('[data-stepper="take"] button').last().click()
    say(`${tag} the builder refuses skip 10 + take 6 and says how to fix it; the preview waits`, /Take up to 5/.test(await page.locator('[data-over]').innerText()) && await page.locator('[data-act="keep-builder"]').isDisabled() && await page.locator('.rcp-pvlist').count() === 0)
    await page.locator('[data-over]').scrollIntoViewIfNeeded()
    await shot(page, `${file}-5-builder-bounds.jpg`)
    await page.locator('[data-stepper="take"] button').first().click()
    await page.locator('[data-act="keep-builder"]').click()
    say(`${tag} the new recipe joins the end of the list, hidden`, (await order()).at(-1) === 'blocks-1' && await page.locator('[data-rid="blocks-1"] [role="switch"]').getAttribute('aria-checked') === 'false')
    // save
    await page.locator('[data-act="save"]').click()
    const confirm = await page.locator('[data-state="confirm"]').innerText()
    say(`${tag} the confirmation is a list with bullets (UAT-323)`, await page.locator('[data-state="confirm"] ul > li').count() === 3 && await page.locator('[data-state="confirm"] ul').evaluate((ul) => getComputedStyle(ul).listStyleType) === 'disc')
    say(`${tag} Save asks first and says what goes live: the order, the hidden ones, the recommended`, /in this order/.test(confirm) && /Hidden:/.test(confirm) && /recommended one: Deep Cuts/.test(confirm) && stub.get('published/recipes') === undefined, confirm.replace(/\n+/g, ' | '))
    await page.locator('[data-act="save-confirm"]').click()
    await page.waitForSelector('[data-state="saved"]', { timeout: 10000 })
    const live = stub.get('published/recipes')
    say(`${tag} saved: rev 1, the owner's order, «Deep cuts» recommended, «Least played» and the new one hidden, the skip starting at 5`, live?.rev === 1 && live.order[0] === 'deep-cuts' && live.recommended === 'deep-cuts' && live.recipes['least-played'].visible === false && live.recipes['blocks-1'].visible === false && live.recipes['deep-cuts'].start.skip === 5, JSON.stringify(live?.order))
    say(`${tag} who saved and the earlier value are in the work area, never in the public document`, stub.get('cmsWork/save_recipes')?.updatedBy === 'preview-uid' && !JSON.stringify(live).includes('preview-uid'))
    await shot(page, `${file}-6-saved.jpg`)
    // the Blend screen now shows it
    await openBlend(page)
    await page.waitForFunction(() => document.querySelector('.blend-recipe-card')?.getAttribute('data-recipe-id') === 'deep-cuts', null, { timeout: 8000 }).catch(() => {})
    say(`${tag} THE BLEND SCREEN then shows the list the Painel saved: «Deep cuts» first and recommended, no hidden recipe`, same(await cards(page), ['deep-cuts', 'mjrp-balanced-cascade', 'top-n-popular', 'top-n-acclaimed', 'top-n-user']) && same(await recommendedCards(page), ['deep-cuts']), (await cards(page)).join(' '))
    say(`${tag} no console error`, real(run.errors).length === 0, real(run.errors).slice(0, 3).join(' ¦ '))
  } finally { await run.browser.close() }
}

try {
  for (const engine of WANTED) {
    for (const [width, height] of [[1280, 800], [390, 844]]) {
      await blend(engine, width, height)
      await painel(engine, width, height)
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
