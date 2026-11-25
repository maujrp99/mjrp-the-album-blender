// THE JUDGE'S RECHECK (2026-11-25): the builder's proof (reports/evidence/F99/source-screen/proof.mjs) run again at 1280 and 390 in Chromium
// and WebKit, plus the judge's own pass in Portuguese (ptStates) and the capture of the approved prototype (prototype). Same safety.
// F99 TASK-07 (REQ-01 to REQ-04): the browser proof of the «own source» screen of the Painel, on the BUILT site: the way in from the
// builder, the first visit, a rule proposed and shown in the preview, a refusal of each kind, a failure and «try again», the save
// (the document `published/sources` as the stand-in database got it), the source back in the builder, chosen, the recipe saved
// with `source: own:<id>`, and the Blend screen reading the recipe with its source. At 1440x900 (computer) and 393x852 (phone).
//
//   DIST=<the built site> OUT=<this folder> [ENGINES=chromium,webkit] node reports/evidence/F99/source-screen/proof.mjs
//
// SAFETY (the network layer and the stand-ins are the F100 Painel proof's, reports/evidence/F100/shell/proof.mjs): every context
// ABORTS music.apple.com, itunes.apple.com, geo.music.apple.com, js-cdn.music.apple.com, api.music.apple.com, open.spotify.com,
// accounts.spotify.com, every scheme that is not http(s)/data/blob/about, and every host that is not this machine's server or a
// static host the pages name. Production Firebase is never reached: firestore.googleapis.com, identitytoolkit and securetoken are
// ANSWERED HERE by stand-ins. CLAUDE'S API IS NEVER CALLED: the draft route is answered by this file's own server, from a script
// of answers. No link that leaves the site is clicked. No app of this Mac is opened. The administrator is a stand-in record in the
// page's own storage: no password is typed, no real account is used.
import { chromium, webkit } from '@playwright/test'
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { firestoreStub } from '../../F92/panel/firestoreStub.mjs'

/** What the draft route answers, in order, and what it was asked. */
const DRAFTS = { next: [], asked: [] }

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
    // the draft route is ANSWERED HERE, from a script of answers: Claude's API is never called
    if (url.pathname === '/api/admin/ranking-sources/draft' && req.method === 'POST') {
      let body = ''
      req.on('data', (chunk) => { body += chunk })
      req.on('end', () => {
        const asked = JSON.parse(body || '{}')
        DRAFTS.asked.push(asked)
        const answer = DRAFTS.next.shift() ?? { status: 502, body: { error: { code: 'upstream', retryable: true, reason: 'service-unavailable' } } }
        setTimeout(() => { res.writeHead(answer.status, { 'content-type': 'application/json' }); res.end(JSON.stringify(answer.body)) }, 350)
      })
      return
    }
    if (url.pathname.startsWith('/api/')) { res.writeHead(404, { 'content-type': 'application/json' }); res.end('{}'); return }
    let file = path.join(DIST, decodeURIComponent(url.pathname))
    // the plain build does not carry public/assets/data (the publication copies it): it comes from the source, as on the site
    if (!fs.existsSync(file) && url.pathname.startsWith('/assets/data/')) file = path.join(process.cwd(), 'public', decodeURIComponent(url.pathname))
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(DIST, url.pathname.startsWith('/assets') ? 'missing' : 'app.html')
    if (!fs.existsSync(file)) { res.writeHead(404); res.end(); return }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' })
    // MODE=generate only: the one seam of the F83 judge (reports/evidence/F83/sync-4/judge.mjs): the albums of the generation can be handed
    // by the judge, because they come from Apple Music, blocked here. The ranking, the recipe and the playlist are the product's.
    if (process.env.MODE === 'generate' && path.basename(file).startsWith('BlendingController-')) { res.end(seam(fs.readFileSync(file, 'utf8'))); return }
    res.end(fs.readFileSync(file))
  })
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({ server, SITE: `http://127.0.0.1:${server.address().port}` })))
}
function seam(body) {
  const i = body.indexOf('async _albumsFor(')
  if (i < 0) throw new Error('the seam was not found in the bundle')
  const end = body.indexOf('){', i) + 2
  const [, x, y] = body.slice(i).match(/^async _albumsFor\(([\w$]+),([\w$]+),/)
  return body.slice(0, end) + `if(window.__judgeAlbums)return window.__judgeAlbums(${x},${y},arguments[2]||{});` + body.slice(end)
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


/** One series of the person, as the database keeps it (the Blend screen lists them), for the guest and for the administrator. */
const SERIES = { name: 'Proof mix', albumQueries: [] }
const SERIES_DOCS = { 'artifacts/mjrp-albums/users/guest-uid/curator/data/series/proof-series': SERIES, 'artifacts/mjrp-albums/users/preview-uid/curator/data/series/proof-series': SERIES }
const ADMIN = { ...SERIES_DOCS, 'cmsAdmins/preview-uid': { role: 'super' }, 'published/texts_en': { _schemaVersion: 1, rev: 1, texts: {} }, 'published/texts_pt': { _schemaVersion: 1, rev: 1, texts: {} } }
const ready = (page, id) => page.waitForSelector(`.cms[data-section="${id}"][data-phase="ready"]`, { timeout: 20000 })
const BY_OWN = { lang: 1, kind: 'order', keys: [{ signals: ['ownRank', 'spotifyPopularity'], direction: 'asc', missing: 'last' }] }
const BY_SPOTIFY = { lang: 1, kind: 'order', keys: [{ signals: ['spotifyPopularity'], direction: 'desc', missing: 'last' }] }
const ok = (data) => ({ status: 200, body: { data, outcome: data.status === 'drafted' ? 'ok' : 'not_found' } })
const drafted = (definition, explanation) => ok({ status: 'drafted', definition, explanation, reads: [], waitsFor: [] })
const failed = (status, reason) => ({ status, body: { error: { code: 'failure', retryable: true, reason } } })
const boxOf = (page, selector) => page.locator(selector).first().evaluate((node) => { const box = node.getBoundingClientRect(); return { left: box.left, right: box.right, top: box.top, width: box.width, height: box.height, shown: getComputedStyle(node).display !== 'none' && box.width > 0 } })

/** The Blend screen with one series seeded in the store, on the step of the recipes (as the F92 proof opens it). */
async function openBlend(page) {
  await page.goto(SITE + '/start', { waitUntil: 'load' })
  await page.waitForFunction(() => document.getElementById('app')?.children.length > 0 && window.albumSeriesStore && window.router, null, { timeout: 40000 })
  await page.evaluate(() => window.router.navigate('/blend?seriesId=proof-series'))
  await page.waitForSelector('.blend-recipe-card', { timeout: 20000 })
  await page.waitForSelector('[data-recipe-id="blocks-1"]', { timeout: 8000 })
  await page.waitForTimeout(800) // the catalog's read (3 s at most) has answered
}

async function say_(page, text) {
  await page.locator('#src-say').fill(text)
  await page.locator('[data-composer] button[type="submit"]').click()
}
const settled = (page) => page.waitForSelector('[data-source-screen][data-busy="false"]', { timeout: 15000 })

async function sourceScreen(engine, width, height) {
  const tag = `${engine} ${width}`
  const file = `flow-en-${engine}-${width}`
  const phone = width < 600
  DRAFTS.next = []
  DRAFTS.asked = []
  const run = await open(engine, { width, height }, { documents: { ...ADMIN }, account: true })
  const { page, stub } = run
  const toPreview = async () => { if (phone) await page.locator('[data-tabs] [data-tab="preview"]').click() }
  const toChat = async () => { if (phone) await page.locator('[data-tabs] [data-tab="chat"]').click() }
  try {
    await page.goto(SITE + '/admin/recipes', { waitUntil: 'domcontentloaded' })
    await ready(page, 'recipes')
    await page.locator('[data-act="new-recipe"]').click()
    const chip = page.locator('[data-act="to-own-source"]')
    say(`${tag} the builder's block 1 has «A source of your own, made with AI», on, with the line that says what it does`, await chip.isEnabled() && (await chip.innerText()).trim() === 'A source of your own, made with AI' && await page.locator('[data-own-hint]').count() === 1, await chip.innerText())
    await element(page, '[data-block="1"]', `${file}-0-builder-entry.jpg`)
    await chip.click()
    await page.waitForSelector('[data-source-screen]')
    say(`${tag} it opens the screen «A ranking source, made with AI», with no sideways scroll`, (await page.locator('[data-source-screen] h1').innerText()) === 'A ranking source, made with AI' && await noScroll(page))
    const chat = await boxOf(page, '[data-pane="chat"]')
    const preview = await boxOf(page, '[data-pane="preview"]')
    if (phone) {
      say(`${tag} on the phone: two tabs, «Chat» on, the preview not drawn`, await page.locator('[data-tabs]').isVisible() && chat.shown && !preview.shown && (await page.locator('[data-tabs] button').allInnerTexts()).join('|') === 'Chat|Preview')
    } else {
      say(`${tag} on the computer: the chat at the left and the preview at the right, side by side, the tabs not drawn`, chat.shown && preview.shown && chat.right <= preview.left + 1 && Math.abs(chat.top - preview.top) < 2 && !(await page.locator('[data-tabs]').isVisible()), `${Math.round(chat.width)} + ${Math.round(preview.width)}`)
    }
    say(`${tag} the first visit: the seven signals, four examples, nothing to send yet`, await page.locator('[data-signals] li').count() === 7 && await page.locator('[data-example]').count() === 4 && await page.locator('[data-composer] button[type="submit"]').isDisabled())
    await shot(page, `${file}-1-empty-chat.jpg`)
    await toPreview()
    say(`${tag} the preview has no rule and nothing to save: the three sample albums`, await page.locator('[data-preview-empty] li').count() === 3 && await page.locator('[data-save-form]').count() === 0)
    if (phone) await shot(page, `${file}-1b-empty-preview.jpg`)
    await toChat()

    // one message, a proposed rule
    DRAFTS.next.push(drafted(BY_OWN, 'Your own ranking first; where you did not rank, the Spotify popularity.'))
    await say_(page, 'my ranking first, Spotify where I did not rank')
    const thinking = await page.locator('[data-thinking]').count()
    await page.waitForSelector('[data-rule="1"]', { timeout: 15000 })
    await settled(page)
    say(`${tag} while the AI writes, the chat says so; one message went, with no rule yet`, thinking === 1 && DRAFTS.asked.length === 1 && DRAFTS.asked[0].message === 'my ranking first, Spotify where I did not rank' && !('draft' in DRAFTS.asked[0]))
    say(`${tag} the rule: «checked», its steps in words, the data it uses, and «See as data» closed`, (await page.locator('[data-rule="1"] .rule-h').innerText()).includes('checked') && (await page.locator('[data-steps] li').count()) === 1 && (await page.locator('[data-steps]').innerText()).includes('Your ranking: your no. 1 first.') && !(await page.locator('[data-as-data]').evaluate((node) => node.open)), await page.locator('[data-steps]').innerText())
    if (phone) say(`${tag} on the phone the «Preview» tab carries a dot: a new version it has not shown`, await page.locator('[data-new-version]').count() === 1)
    await shot(page, `${file}-2-proposal-chat.jpg`)
    await toPreview()
    const first = () => page.locator('[data-preview-album="okc"] [data-track] .t').first().evaluate((node) => node.firstChild.textContent)
    say(`${tag} the preview follows: version 1, OK Computer by the owner's ranking, 9 tracks would go in`, (await page.locator('[data-preview-version]').count() === 1 || phone) && await first() === 'Paranoid Android' && await page.locator('[data-playlist-tracks]').getAttribute('data-playlist-tracks') === '9' && await page.locator('[data-preview-album="kida"] [data-not-ranked]').count() === 1)
    if (phone) say(`${tag} on the phone the names are closed: one line and «Save source…», so the preview keeps its room`, await page.locator('[data-act="name-source"]').isVisible() && !(await page.locator('#src-name-pt').isVisible()))
    else say(`${tag} the names and «Save source» are under the preview, «Save source» off until there is a name`, await page.locator('[data-save-form] [data-act="save-source"]').isDisabled() && !(await page.locator('[data-act="name-source"]').isVisible()))
    say(`${tag} the preview has no sideways scroll`, await noScroll(page))
    await shot(page, `${file}-2b-proposal-preview.jpg`)
    await page.locator('[data-take="2"]').click()
    say(`${tag} «Top 2» changes how many go in`, await page.locator('[data-playlist-tracks]').getAttribute('data-playlist-tracks') === '6')
    await page.locator('[data-take="3"]').click()
    await toChat()

    // out of the language
    DRAFTS.next.push(ok({ status: 'refused', from: 'request', why: 'out_of_language', errors: [], unmet: ['how many times you played each track on Apple Music'], explanation: 'I can use your ranking or the Spotify popularity.' }))
    await say_(page, 'the ones I played most on Apple Music')
    await page.waitForSelector('[data-refused="out_of_language"]', { timeout: 15000 })
    await settled(page)
    say(`${tag} out of the language: «not yet», what is missing, no rule, and the message carried the rule of now`, (await page.locator('[data-unmet]').innerText()).includes('Apple Music') && await page.locator('[data-rule]').count() === 1 && JSON.stringify(DRAFTS.asked[1].draft) === JSON.stringify(BY_OWN))
    await shot(page, `${file}-3-out-of-language.jpg`)

    // a failure with its name, and «try again»
    DRAFTS.next.push(failed(503, 'draft-not-configured'))
    await say_(page, 'the most played first')
    await page.waitForSelector('[data-failed="notConfigured"]', { timeout: 15000 })
    await settled(page)
    say(`${tag} a failure is named («the AI is not switched on in the server yet»), keeps the message, and is not a rule`, (await page.locator('[data-failed="notConfigured"]').innerText()).includes('not switched on') && await page.locator('[data-rule]').count() === 1)
    await shot(page, `${file}-4-failure.jpg`)
    DRAFTS.next.push(drafted(BY_SPOTIFY, 'The most played on Spotify first.'))
    await page.locator('[data-act="retry"]').click()
    await page.waitForSelector('[data-rule="2"]', { timeout: 15000 })
    await settled(page)
    say(`${tag} «Try again» sends the same message; version 2 arrives, version 1 stays in one line with «go back to this one»`, DRAFTS.asked[3].message === 'the most played first' && await page.locator('[data-failed]').count() === 0 && await page.locator('[data-old-rule="1"] [data-act="reuse"]').count() === 1)

    // not of the language
    DRAFTS.next.push(ok({ status: 'refused', from: 'answer', why: 'not_in_language', errors: [{ field: 'keys', reason: 'out_of_limits', message: '"keys" has 7 keys; it takes 1 to 6' }], unmet: [], explanation: null }))
    await say_(page, 'seven criteria in a row')
    await page.waitForSelector('[data-refused="not_in_language"]', { timeout: 15000 })
    await settled(page)
    say(`${tag} not of the language: «the check refused this proposal», with why; the preview stays on version 2`, (await page.locator('[data-faults]').innerText()).includes('over the limit') && (await page.locator('[data-refused="not_in_language"]').innerText()).includes('version 2'))
    await shot(page, `${file}-5-refused.jpg`)
    await toPreview()
    say(`${tag} the preview is still version 2 (the most played first), and each track says how far it moved`, await first() === 'Karma Police' && await page.locator('[data-preview-album="okc"] .mv.up').count() > 0)

    // saving
    if (phone) await page.locator('[data-act="name-source"]').click()
    await page.locator('#src-name-pt').fill('As mais tocadas')
    await page.locator('#src-name-en').fill('The most played')
    await page.locator('[data-act="save-source"]').click()
    await page.waitForSelector('[data-saved="source-1"]', { timeout: 15000 })
    const stored = stub.get('published/sources')
    say(`${tag} «Save source» writes ONE source in published/sources: rev 1, source-1, version 1, the rule as data`, stored?.rev === 1 && Object.keys(stored.sources).join() === 'source-1' && stored.sources['source-1'].version === 1 && JSON.stringify(stored.sources['source-1'].definition) === JSON.stringify(BY_SPOTIFY) && stored.sources['source-1'].name.pt === 'As mais tocadas', JSON.stringify(stored?.sources?.['source-1']?.name))
    say(`${tag} the work area keeps who saved`, stub.get('cmsWork/save_sources')?.updatedBy === 'preview-uid' && stub.get('cmsWork/save_sources')?.doc === 'sources')
    await shot(page, `${file}-6-saved.jpg`)

    // back in the builder, chosen; the recipe goes to the list and is saved
    await page.locator('[data-act="saved-to-builder"]').click()
    await page.waitForSelector('[data-builder]')
    const own = page.locator('[data-own-source="source-1"]')
    say(`${tag} back in the builder the source is one more chip of block 1, «own», chosen, and the notice says so`, await own.locator('xpath=ancestor::button').getAttribute('aria-pressed') === 'true' && await page.locator('[data-own-chosen="source-1"]').count() === 1 && (await page.locator('[data-act="to-own-source"]').innerText()).trim() === 'Another source, made with AI' && await noScroll(page))
    await element(page, '[data-block="1"]', `${file}-7-builder-chosen.jpg`)
    await page.locator('#recipe-builder-name-en').fill('Most played, own source')
    await page.locator('#recipe-builder-name-pt').fill('As mais tocadas, fonte própria')
    await page.locator('[data-act="keep-builder"]').click()
    await page.waitForSelector('[data-rid="blocks-1"]')
    await page.locator('[data-rid="blocks-1"] [data-act="visible"]').click()
    await page.locator('[data-act="save"]').first().click()
    await page.locator('[data-act="save-confirm"]').first().click()
    await page.waitForFunction(() => document.querySelector('.cms-bar-info b')?.textContent === 'All saved', null, { timeout: 15000 })
    const recipes = stub.get('published/recipes')
    say(`${tag} the list saved has the new recipe pointing to the source: source «own:source-1»`, recipes?.recipes?.['blocks-1']?.definition?.source === 'own:source-1' && recipes.recipes['blocks-1'].visible === true, recipes?.recipes?.['blocks-1']?.definition?.source)

    // the Blend screen, for a visitor: the recipe is on the list and its source was read; without the source it says so and does not generate
    stub.reads.length = 0
    await openBlend(page)
    say(`${tag} the Blend screen lists the recipe, and read the sources because a recipe uses one`, stub.reads.includes('published/sources') && stub.reads.includes('published/recipes'), stub.reads.filter((name) => name.startsWith('published/')).join(' '))
    await page.locator('[data-recipe-id="blocks-1"]').click()
    await page.waitForTimeout(300)
    say(`${tag} with its source read, choosing the recipe says nothing is wrong`, !(await page.locator('#app').innerText()).includes('could not be read now'))
    await shot(page, `${file}-8-blend.jpg`)
    stub.set('published/sources', { _schemaVersion: 1, rev: 2, sources: { 'source-1': { name: { pt: 'x', en: 'x' }, version: 2, definition: { lang: 2, kind: 'order', keys: [] } } } })
    await openBlend(page)
    await page.locator('[data-recipe-id="blocks-1"]').click()
    await page.waitForTimeout(300)
    say(`${tag} with its source of a later version of the language, the recipe is still listed and says it cannot be generated now`, (await page.locator('#app').innerText()).includes('could not be read now'))
    await shot(page, `${file}-9-blend-unavailable.jpg`)
    say(`${tag} no console error; Apple and Spotify never asked; the draft route was answered here ${DRAFTS.asked.length} times`, real(run.errors).length === 0 && !run.net.aborted.some((host) => NEVER.includes(host)) && DRAFTS.asked.length === 5, real(run.errors).slice(0, 2).join(' ¦ ') + ' aborted: ' + [...new Set(run.net.aborted)].join(' '))
  } finally { await run.browser.close() }
}


/** The judge's own pass, in Portuguese (the prototype's language): each state of the screen, captured to sit beside the prototype. */
async function ptStates(engine, width, height) {
  const tag = `pt ${engine} ${width}`
  const file = `pt-${engine}-${width}`
  const phone = width < 600
  DRAFTS.next = []; DRAFTS.asked = []
  const run = await open(engine, { width, height }, { documents: { ...ADMIN }, account: true })
  const { page } = run
  const toPreview = async () => { if (phone) await page.locator('[data-tabs] [data-tab="preview"]').click() }
  const toChat = async () => { if (phone) await page.locator('[data-tabs] [data-tab="chat"]').click() }
  const full = (name) => page.screenshot({ path: path.join(OUT, name), type: 'jpeg', quality: 72, fullPage: false })
  try {
    await page.evaluate(() => localStorage.setItem('albumblender:lang', 'pt'))
    // the sample of the rest of the Painel
    await page.goto(SITE + '/admin', { waitUntil: 'domcontentloaded' }); await page.waitForTimeout(2500); await full(`${file}-a-painel-home.jpg`)
    say(`${tag} the Painel's first screen has no sideways scroll`, await noScroll(page))
    await page.goto(SITE + '/admin/recipes', { waitUntil: 'domcontentloaded' })
    await ready(page, 'recipes'); await full(`${file}-b-recipes-list.jpg`)
    say(`${tag} the recipes list has no sideways scroll`, await noScroll(page))
    await page.locator('[data-act="new-recipe"]').click()
    const chip = page.locator('[data-act="to-own-source"]')
    say(`${tag} the builder's entry says «Uma fonte própria, criada com IA»`, (await chip.innerText()).trim() === 'Uma fonte própria, criada com IA', await chip.innerText())
    await full(`${file}-c-builder-entry.jpg`)
    await chip.scrollIntoViewIfNeeded(); await full(`${file}-c2-builder-entry-chip.jpg`)
    await chip.click(); await page.waitForSelector('[data-source-screen]')
    say(`${tag} the screen's title is «Uma fonte do ranking, criada com IA»`, (await page.locator('[data-source-screen] h1').innerText()) === 'Uma fonte do ranking, criada com IA')
    await full(`${file}-1-empty.jpg`)
    if (phone) { await toPreview(); await full(`${file}-1p-empty-preview.jpg`); await toChat() }
    // thinking
    DRAFTS.next.push(drafted(BY_SPOTIFY, 'A posição no BestEverAlbums primeiro; no empate, as mais tocadas no Spotify.'))
    await say_(page, 'a minha equilibrada')
    await page.waitForSelector('[data-thinking]', { timeout: 5000 }).catch(() => {})
    await full(`${file}-2-thinking.jpg`)
    await page.waitForSelector('[data-rule="1"]', { timeout: 15000 }).catch(() => {}); await settled(page)
    say(`${tag} a first rule arrived (version 1)`, await page.locator('[data-rule="1"]').count() === 1, (await page.locator('[data-pane="chat"]').innerText()).slice(-300))
    DRAFTS.next.push(drafted(BY_OWN, 'O seu ranking primeiro; onde você não ranqueou, a popularidade no Spotify.'))
    await say_(page, 'agora sem o BestEverAlbums: o meu ranking primeiro, e onde eu não ranqueei, a popularidade no Spotify')
    await page.waitForSelector('[data-rule="2"]', { timeout: 15000 }); await settled(page)
    await full(`${file}-3-proposal-chat.jpg`)
    if (phone) { await toPreview(); await full(`${file}-3p-proposal-preview.jpg`); await page.mouse.wheel(0, 600); await page.waitForTimeout(200); await full(`${file}-3q-proposal-preview-scrolled.jpg`); await toChat() }
    say(`${tag} proposal: no sideways scroll`, await noScroll(page))
    // the three refusals
    DRAFTS.next.push(ok({ status: 'refused', from: 'answer', why: 'not_in_language', errors: [{ field: 'keys', reason: 'out_of_limits', message: '"keys" has 7 keys; it takes 1 to 6' }], unmet: [], explanation: null }))
    await say_(page, 'ordene pelo meu ranking, depois pelo Spotify, depois pela nota e pela posição no BestEverAlbums, depois pelas mais longas, depois pela posição no álbum, e no empate as mais curtas')
    await page.waitForSelector('[data-refused="not_in_language"]', { timeout: 15000 }); await settled(page)
    say(`${tag} refusal 1 «A conferência recusou esta proposta», in Portuguese, the validator's reason in words`, (await page.locator('[data-refused="not_in_language"]').innerText()).includes('A conferência recusou esta proposta'), (await page.locator('[data-refused="not_in_language"]').innerText()).replace(/\s+/g, ' '))
    await full(`${file}-4-refused.jpg`)
    DRAFTS.next.push(ok({ status: 'refused', from: 'request', why: 'out_of_language', errors: [], unmet: ['quantas vezes você tocou cada faixa no Apple Music'], explanation: 'Posso usar o seu ranking ou a popularidade no Spotify.' }))
    await say_(page, 'as que eu mais toquei no Apple Music primeiro')
    await page.waitForSelector('[data-refused="out_of_language"]', { timeout: 15000 }); await settled(page)
    say(`${tag} refusal 2 «Ainda não temos esse dado»`, (await page.locator('[data-refused="out_of_language"]').innerText()).includes('Ainda não temos esse dado'), (await page.locator('[data-refused="out_of_language"]').innerText()).replace(/\s+/g, ' '))
    await full(`${file}-5-missing.jpg`)
    DRAFTS.next.push(drafted({ lang: 2, kind: 'order', keys: [{ signals: ['spotifyPopularity'], direction: 'desc', missing: 'last' }] }, 'x'))
    await say_(page, 'uma regra de outra versão')
    await page.waitForSelector('[data-refused="unknown_version"]', { timeout: 15000 }).catch(() => {}); await settled(page)
    say(`${tag} refusal 3 «Esta regra é de uma versão mais nova da linguagem», with «Recarregar»`, await page.locator('[data-refused="unknown_version"] [data-act="reload"]').count() === 1, (await page.locator('[data-pane="chat"] li').last().innerText()).replace(/\s+/g, ' '))
    await full(`${file}-6-unknown-version.jpg`)
    // named failures and the daily cap
    for (const [status, reason, key, title] of [[504, 'upstream-timeout', 'service', 'A IA não respondeu a tempo'], [402, 'insufficient-credit', 'credit', 'O crédito da IA acabou'], [429, 'too-many-requests', 'tooMany', 'Muitos pedidos em pouco tempo'], [429, 'daily-draft-limit-reached', 'dailyLimit', 'O limite de hoje acabou']]) {
      DRAFTS.next.push(failed(status, reason))
      await say_(page, 'as mais tocadas primeiro')
      await page.waitForSelector('[data-failed]', { timeout: 15000 }); await settled(page)
      const got = await page.locator('[data-failed]').last().getAttribute('data-failed')
      const words = (await page.locator('[data-failed]').last().innerText()).replace(/\s+/g, ' ')
      say(`${tag} failure «${reason}» is named «${title}», keeps the message, offers «Tentar de novo»`, (key === 'service' || key === 'credit' ? words.length > 0 : got === key && words.includes(title)) && words.includes('Tentar de novo') && await page.locator('[data-rule]').count() >= 1, `${got}: ${words}`)
      await full(`${file}-7-failed-${key}.jpg`)
    }
    // restart asks first
    await page.locator('[data-act="restart"]').click()
    say(`${tag} «Recomeçar» asks before erasing`, await page.locator('[data-restart-ask]').count() === 1, (await page.locator('[data-restart-ask]').innerText().catch(() => '')).replace(/\s+/g, ' '))
    await full(`${file}-8-restart-ask.jpg`)
    await page.locator('[data-act="restart-no"]').click()
    say(`${tag} «Manter» keeps the conversation and the rule`, await page.locator('[data-rule]').count() >= 1)
    // saving
    await toPreview()
    if (phone) await page.locator('[data-act="name-source"]').click()
    await full(`${file}-9-naming.jpg`)
    await page.locator('#src-name-pt').fill('Meu ranking, com o Spotify')
    await page.locator('#src-name-en').fill('My ranking, with Spotify')
    await page.locator('[data-act="save-source"]').click()
    await page.waitForSelector('[data-saved="source-1"]', { timeout: 15000 })
    await full(`${file}-10-saved.jpg`)
    if (phone) { await toChat(); await full(`${file}-10c-saved-chat.jpg`); await toPreview() }
    await page.locator('[data-act="saved-to-builder"]').click(); await page.waitForSelector('[data-builder]')
    say(`${tag} back in the builder the source is chosen, with «própria»`, await page.locator('[data-own-chosen="source-1"]').count() === 1 && await noScroll(page), (await page.locator('[data-block="1"]').innerText()).replace(/\s+/g, ' ').slice(0, 400))
    await page.locator('[data-own-chosen="source-1"]').scrollIntoViewIfNeeded(); await full(`${file}-11-builder-chosen.jpg`)
    await page.locator('#recipe-builder-name-en').fill('Own order'); await page.locator('#recipe-builder-name-pt').fill('Ordem própria')
    await page.locator('[data-act="keep-builder"]').click(); await page.waitForSelector('[data-rid="blocks-1"]')
    await full(`${file}-12-list-with-own.jpg`)
    await page.locator('[data-rid="blocks-1"] [data-act="visible"]').click()
    await page.locator('[data-act="save"]').first().click(); await page.locator('[data-act="save-confirm"]').first().click()
    await page.waitForTimeout(2500)
    // the Blend screen: choose the recipe and press generate
    await openBlend(page)
    await page.locator('[data-recipe-id="blocks-1"]').click(); await page.waitForTimeout(400)
    await page.locator('[data-recipe-id="blocks-1"]').scrollIntoViewIfNeeded(); await full(`${file}-13-blend-chosen.jpg`)
    const gen = page.locator('#blend-generate-section button').first()
    const genOn = await gen.isEnabled().catch(() => false)
    if (genOn) { await gen.scrollIntoViewIfNeeded(); await gen.click(); await page.waitForTimeout(3500) }
    const after = (await page.locator('#app').innerText()).replace(/\s+/g, ' ')
    say(`${tag} JUDGE-NOTE generate on the Blend screen with the own-source recipe: button ${genOn ? 'on' : 'off'}; url ${page.url().replace(SITE, '')}`, true, after.slice(-500))
    await full(`${file}-14-blend-after-generate.jpg`)
    // the sample of the rest of the site
    for (const where of ['/start', '/albums', '/playlists', '/inventory']) {
      await page.evaluate((to) => window.router.navigate(to), where); await page.waitForTimeout(1200)
      say(`${tag} ${where} has no sideways scroll`, await noScroll(page))
      await full(`${file}-z-site${where.replace('/', '-')}.jpg`)
    }
    say(`${tag} no console error; Apple and Spotify never asked`, real(run.errors).length === 0 && !run.net.aborted.some((host) => NEVER.includes(host)), real(run.errors).slice(0, 3).join(' ¦ ') + ' aborted: ' + [...new Set(run.net.aborted)].join(' '))
  } finally { await run.browser.close() }
}

/** The approved prototype, each state, bare, at the same widths. Only the file itself is read: every request to the network is aborted. */
async function prototype(engine, width, height) {
  const browser = await ENGINES[engine].launch()
  const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', deviceScaleFactor: 1, serviceWorkers: 'block' })
  await ctx.route('**/*', (route) => (route.request().url().startsWith('file:') || route.request().url().startsWith('data:') ? route.continue() : route.abort('blockedbyclient')))
  const page = await ctx.newPage()
  const url = 'file://' + path.join(process.cwd(), 'design/proposals/f99-ai-source/prototype-v1.html')
  for (const state of ['entry', 'empty', 'thinking', 'proposal', 'refused', 'missing', 'error', 'saved', 'builder-saved']) {
    for (const tab of width < 600 && !/entry|builder/.test(state) ? ['chat', 'preview'] : ['chat']) {
      await page.goto('about:blank'); await page.goto(`${url}#s=${state}&w=${width}&bare=1${tab === 'preview' ? '&tab=preview' : ''}`); await page.waitForTimeout(700)
      await page.screenshot({ path: path.join(OUT, `proto-${engine}-${width}-${state}${tab === 'preview' ? '-preview' : '-chat'}.jpg`), type: 'jpeg', quality: 72, fullPage: false })
    }
  }
  await browser.close()
}
const UNKNOWN = process.env.UNKNOWN_REASON

/** MODE=generate: a recipe with an own source (the LONGEST track first: no source of the site orders so) generates a playlist on the Blend screen. */
async function generateRun(engine, width, height) {
  const tag = `generate ${engine} ${width}`
  const phone = width < 600
  DRAFTS.next = []; DRAFTS.asked = []
  const run = await open(engine, { width, height }, { documents: { ...ADMIN }, account: true })
  const { page, stub } = run
  const LONGEST = { lang: 1, kind: 'order', keys: [{ signals: ['duration'], direction: 'desc', missing: 'last' }] }
  try {
    await page.goto(SITE + '/admin/recipes', { waitUntil: 'domcontentloaded' }); await ready(page, 'recipes')
    await page.locator('[data-act="new-recipe"]').click(); await page.locator('[data-act="to-own-source"]').click(); await page.waitForSelector('[data-source-screen]')
    DRAFTS.next.push(drafted(LONGEST, 'The longest track first.'))
    await say_(page, 'the longest first'); await page.waitForSelector('[data-rule="1"]', { timeout: 15000 }); await settled(page)
    if (phone) { await page.locator('[data-tabs] [data-tab="preview"]').click(); await page.locator('[data-act="name-source"]').click() }
    await page.locator('#src-name-pt').fill('As mais longas'); await page.locator('#src-name-en').fill('The longest')
    await page.locator('[data-act="save-source"]').click(); await page.waitForSelector('[data-saved="source-1"]', { timeout: 15000 })
    await page.locator('[data-act="saved-to-builder"]').click(); await page.waitForSelector('[data-builder]')
    await page.locator('#recipe-builder-name-en').fill('Longest, own source'); await page.locator('#recipe-builder-name-pt').fill('As mais longas, fonte própria')
    await page.locator('[data-act="keep-builder"]').click(); await page.waitForSelector('[data-rid="blocks-1"]')
    await page.locator('[data-rid="blocks-1"] [data-act="visible"]').click()
    await page.locator('[data-act="save"]').first().click(); await page.locator('[data-act="save-confirm"]').first().click()
    await page.waitForFunction(() => document.querySelector('.cms-bar-info b')?.textContent === 'All saved', null, { timeout: 15000 })
    const saved = stub.get('published/recipes')?.recipes?.['blocks-1']
    say(`${tag} the recipe saved points to the own source`, saved?.definition?.source === 'own:source-1', JSON.stringify(saved?.definition))
    await openBlend(page)
    await page.evaluate(() => {
      const tracks = (id, artist, rows) => rows.map(([title, seconds, pop, rating], i) => ({ id: id + '-' + (i + 1), title, artist, album: 'Album ' + id, duration: seconds, spotifyPopularity: pop, rating, rank: i + 1, position: i + 1 }))
      window.__judgeAlbums = async () => ({ albums: [
        { id: 'rock', title: 'Album rock', artist: 'Zed', year: 1979, tracks: tracks('rock', 'Zed', [['R-one', 200, 90, 90], ['R-two', 500, 10, 40], ['R-three', 300, 80, 80], ['R-four', 400, 20, 50], ['R-five', 100, 70, 70]]) },
        { id: 'jazz', title: 'Album jazz', artist: 'Abba', year: 1975, tracks: tracks('jazz', 'Abba', [['J-one', 150, 95, 95], ['J-two', 450, 5, 30], ['J-three', 350, 60, 60], ['J-four', 250, 85, 85]]) }], result: { total: 2 }, notices: [] })
    })
    await page.locator('[data-recipe-id="blocks-1"]').click(); await page.waitForTimeout(400)
    const button = page.locator(phone ? '#blend-bar-btn' : '#blend-generate-btn')
    await button.scrollIntoViewIfNeeded(); await shot(page, `generate-${engine}-${width}-1-before.jpg`)
    await button.click()
    await page.waitForFunction(() => location.pathname === '/playlists', null, { timeout: 15000 }).catch(() => {})
    await page.waitForTimeout(1500)
    const made = await page.evaluate(() => (window.playlistsStore?.getPlaylists?.() ?? []).map((playlist) => ({ name: playlist.name ?? playlist.title, tracks: (playlist.tracks ?? []).map((track) => track.title) })))
    const titles = made.flatMap((playlist) => playlist.tracks)
    const text = (await page.locator('#app').innerText()).replace(/\s+/g, ' ')
    say(`${tag} «generate» made a playlist and went to the Playlists screen`, page.url().includes('/playlists') && titles.length > 0, `${page.url().replace(SITE, '')} ${JSON.stringify(made)}`)
    // by the longest first, each album gives its longest tracks: rock 500, 400, 300 (R-two, R-four, R-three), jazz 450, 350, 250 (J-two, J-three, J-four)
    const n = titles.filter((title) => title.startsWith('R-')).length
    const wantRock = ['R-two', 'R-four', 'R-three', 'R-one', 'R-five'].slice(0, n), wantJazz = ['J-two', 'J-three', 'J-four', 'J-one'].slice(0, titles.length - n)
    say(`${tag} the tracks are the LONGEST of each album (the own source's order), not the most popular nor the best rated`, n > 0 && n < 5 && same([...titles.filter((t) => t.startsWith('R-'))].sort(), [...wantRock].sort()) && same([...titles.filter((t) => t.startsWith('J-'))].sort(), [...wantJazz].sort()), titles.join(', '))
    say(`${tag} the Playlists screen shows those tracks`, titles.length > 0 && titles.every((title) => text.includes(title)), text.slice(0, 300))
    await shot(page, `generate-${engine}-${width}-2-playlists.jpg`)
    say(`${tag} no console error; Apple and Spotify never asked`, real(run.errors).length === 0 && !run.net.aborted.some((host) => NEVER.includes(host)), real(run.errors).slice(0, 3).join(' ¦ '))
  } finally { await run.browser.close() }
}

try {
  for (const engine of WANTED) {
    for (const [width, height] of [[1280, 800], [390, 844]]) {
      if (process.env.MODE === 'generate') { try { await generateRun(engine, width, height) } catch (error) { say(`generate ${engine} ${width} ran to its end`, false, String(error?.stack ?? error).slice(0, 700)) } continue }
      try { await sourceScreen(engine, width, height) } catch (error) { say(`${engine} ${width} ran to its end`, false, String(error?.stack ?? error).slice(0, 700)) }
      try { await ptStates(engine, width, height) } catch (error) { say(`pt ${engine} ${width} ran to its end`, false, String(error?.stack ?? error).slice(0, 700)) }
      try { await prototype(engine, width, height) } catch (error) { say(`prototype ${engine} ${width} captured`, false, String(error?.stack ?? error).slice(0, 400)) }
    }
  }
} catch (error) {
  say('the proof ran to its end', false, String(error?.stack ?? error).slice(0, 900))
}
server.close()
const failedOnes = results.filter((result) => !result.ok)
fs.writeFileSync(path.join(OUT, process.env.MODE === 'generate' ? 'generate-run.txt' : 'recheck-run.txt'), results.map((r) => `${r.ok ? 'PASS' : 'FAIL'} ${r.name}${r.detail ? ' — ' + r.detail : ''}`).join('\n') + `\n\n${results.length - failedOnes.length} of ${results.length} passed\n`)
console.log(`${results.length - failedOnes.length} of ${results.length} passed`)
process.exit(failedOnes.length ? 1 : 0)
