/**
 * F93 (REQ-01, REQ-02, REQ-03, REQ-09; NFR-03): on the BUILT site (`vite build`, served as files), the owner turns the Discogs
 * values on and off in the Painel and the inventory of a person with albums follows. With the switch off no file of the
 * feature is asked for and the word «Discogs» is in no JavaScript and no HTML the browser downloaded; with it on, the files of
 * the feature come down and the values show.
 *
 *   node reports/evidence/F93/recheck/judge.mjs  (the JUDGE's pass: the builder's bootstrap, the judge's own browser part)        (PLAYWRIGHT_MODULE=<path to playwright/index.mjs> when it is not installed here)
 *
 * It needs Java and the Firebase CLI (as `npm run test:rules` does) and runs itself inside the emulators: it writes the
 * emulators' configuration and a COPY of the real firestore.rules to a folder of the system's temporary files (the CLI only
 * takes rules that sit beside its configuration), so the repository keeps no configuration for it, and starts
 * `firebase emulators:exec` on that folder with this same file.
 *
 * What is the app's own: every file the build made, the page's content policy included (it is NOT set aside: the proof's
 * server answers at one address, hands the requests of the login and of the database on to the emulators, and so the page
 * talks only to «itself»). What is a double, and why:
 *   - public/js/firebase-init.js is replaced IN THE BUILD by test/visual/support/firebaseOnTheEmulator.js: the app has no
 *     switch for the emulators, and the real file would talk to the production project;
 *   - the app's server: GET /api/value-sources answers what the proof says (the two locks of the server are proven in
 *     test/server/); every other /api route answers «unavailable»;
 *   - the account: a test account the proof makes in the login emulator, with a password it generates and never prints.
 * Nothing of the feature is replaced. Every host but this machine is refused.
 */
import { spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { copyFileSync, createReadStream, existsSync, mkdtempSync, statSync, writeFileSync } from 'node:fs'
import http from 'node:http'
import { tmpdir } from 'node:os'
import { extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const PROJECT = 'demo-f93-proof'
const AUTH_PORT = 9198
const FIRESTORE_PORT = 8188
const PORT = 5294
const PORT_MAIN = 5295
const MAIN_ROOT = process.env.F93_MAIN_ROOT // main at 4e605b9, exported with git archive to a folder outside the repository
const WORD = /discogs/i

// ---- outside the emulators: write their configuration to a temporary folder and run this file inside them --------------------
if (!process.env.F93_INSIDE_THE_EMULATORS) {
    const folder = mkdtempSync(join(tmpdir(), 'mjrp-f93-judge-'))
    copyFileSync('firestore.rules', join(folder, 'firestore.rules'))
    writeFileSync(join(folder, 'firebase.json'), JSON.stringify({
        firestore: { rules: 'firestore.rules' },
        emulators: { singleProjectMode: true, auth: { host: '127.0.0.1', port: AUTH_PORT }, firestore: { host: '127.0.0.1', port: FIRESTORE_PORT }, ui: { enabled: false } }
    }, null, 2))
    const javaHome = ['/opt/homebrew/opt/openjdk/bin', '/usr/local/opt/openjdk/bin'].filter(existsSync)
    const env = { ...process.env, PATH: [...javaHome, process.env.PATH].join(':'), F93_INSIDE_THE_EMULATORS: folder, F93_PROJECT_ROOT: process.cwd() }
    const run = spawnSync('firebase', ['emulators:exec', '--config', join(folder, 'firebase.json'), '--only', 'auth,firestore', '--project', PROJECT, `node ${JSON.stringify(fileURLToPath(import.meta.url))}`], { env, stdio: 'inherit', cwd: folder })
    process.exit(run.status ?? 1)
}

process.chdir(process.env.F93_PROJECT_ROOT)
const { build } = await import('vite')
const { chromium, webkit } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright')

const results = []
const check = (name, value, expected) => results.push({ name, value, ok: JSON.stringify(value) === JSON.stringify(expected), expected })

// ---- the build: the site as it is published, with the app's Firebase pointed at this proof's own address --------------------
const site = join(process.env.F93_INSIDE_THE_EMULATORS, 'site')
const standIn = resolve('test/visual/support/firebaseOnTheEmulator.js')
const built = await build({
    configFile: 'vite.config.js', logLevel: 'error', build: { outDir: site, emptyOutDir: true },
    plugins: [{ name: 'firebase-on-the-emulator', enforce: 'pre', resolveId: (source) => (/(^|\/)firebase-init\.js$/.test(source) ? standIn : null) }]
})
const chunks = (Array.isArray(built) ? built : [built]).flatMap(part => part.output).filter(file => file.type === 'chunk')
const ofTheFeature = (id) => /\/features\/discogs\/|\/i18n\/pt\/discogsValues\.js/.test(id)
/** The files of the build that hold a module of the feature: its module, and the file that asks the server about it. */
const featureFiles = chunks.filter(chunk => Object.keys(chunk.modules).some(ofTheFeature)).map(chunk => `/${chunk.fileName}`)
check('the build keeps the feature in files of its own (nothing of another screen is in them)', chunks.filter(chunk => featureFiles.includes(`/${chunk.fileName}`)).every(chunk => !chunk.isEntry), true)
check('the build made files for the feature', featureFiles.length > 0, true)
const siteMain = join(process.env.F93_INSIDE_THE_EMULATORS, 'site-main')
process.chdir(MAIN_ROOT)
await build({ configFile: 'vite.config.js', logLevel: 'error', build: { outDir: siteMain, emptyOutDir: true },
    plugins: [{ name: 'firebase-on-the-emulator', enforce: 'pre', resolveId: (source) => (/(^|\/)firebase-init\.js$/.test(source) ? standIn : null) }] })
process.chdir(process.env.F93_PROJECT_ROOT)
const policy = (await import('node:fs')).readFileSync(join(site, 'app.html'), 'utf8').match(/Content-Security-Policy"\s+content="([^"]+)"/)?.[1] ?? ''
check('the built page carries its content policy, and the proof leaves it on', /connect-src 'self'/.test(policy), true)

// ---- the proof's server: the built files at one address, the login and the database handed on to the emulators ----------------
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.webp': 'image/webp' }
const toTheLogin = /^\/(identitytoolkit\.googleapis\.com|securetoken\.googleapis\.com|emulator)\//
const toTheDatabase = /^\/(google\.firestore\.v1\.Firestore|v1\/projects)\//
const world = { server: 'off', asked: 0 }
const handOn = (request, response, port) => {
    const onward = http.request({ host: '127.0.0.1', port, path: request.url, method: request.method, headers: { ...request.headers, host: `127.0.0.1:${port}` } }, (answer) => {
        response.writeHead(answer.statusCode ?? 502, answer.headers)
        answer.pipe(response)
    })
    onward.on('error', () => { response.writeHead(502); response.end() })
    request.pipe(onward)
}
const serve = (site) => http.createServer((request, response) => {
    const path = new URL(request.url, 'http://x').pathname
    if (toTheLogin.test(path)) return handOn(request, response, AUTH_PORT)
    if (toTheDatabase.test(path)) return handOn(request, response, FIRESTORE_PORT)
    if (path === '/api/value-sources') {
        if (!site.endsWith('site-main')) world.asked++
        response.writeHead(200, { 'Content-Type': 'application/json' })
        return response.end(JSON.stringify({ data: { discogs: world.server }, outcome: 'found' }))
    }
    if (path.startsWith('/api/')) {
        response.writeHead(503, { 'Content-Type': 'application/json' })
        return response.end(JSON.stringify({ error: { code: 'upstream_failed', retryable: false } }))
    }
    const file = join(site, path)
    // as the hosting does (firebase.json): a file is itself, «/» and «/home» are the entry page, every other address is the app's page
    const page = path === '/' || path === '/home' ? 'index.html' : 'app.html'
    const real = path !== '/' && existsSync(file) && statSync(file).isFile() ? file : (extname(path) ? null : join(site, page))
    if (!real) { response.writeHead(404); return response.end() }
    response.writeHead(200, { 'Content-Type': TYPES[extname(real)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' })
    createReadStream(real).pipe(response)
})
const server = serve(site)
const serverMain = serve(siteMain)
await new Promise(done => server.listen(PORT, '127.0.0.1', done))
await new Promise(done => serverMain.listen(PORT_MAIN, '127.0.0.1', done))
const originMain = `http://127.0.0.1:${PORT_MAIN}`
const origin = `http://127.0.0.1:${PORT}`

// ---- the emulators: a test account, the administrator's record, an inventory with albums ---------------------------------------
const account = { name: `owner-${randomBytes(4).toString('hex')}@proof.test`, word: randomBytes(12).toString('hex') }
const signUp = await fetch(`http://127.0.0.1:${AUTH_PORT}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-key`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: account.name, password: account.word, returnSecureToken: true })
}).then(answer => answer.json())
const uid = signUp.localId
if (!uid) throw new Error('the login emulator made no account')

const documents = `http://127.0.0.1:${FIRESTORE_PORT}/v1/projects/${PROJECT}/databases/(default)/documents`
const owner = { 'Content-Type': 'application/json', Authorization: 'Bearer owner' } // the emulator's own way around the rules, for the seed only
const fieldOf = (value) => {
    if (value === null) return { nullValue: null }
    if (typeof value === 'boolean') return { booleanValue: value }
    if (typeof value === 'number') return Number.isInteger(value) ? { integerValue: String(value) } : { doubleValue: value }
    if (typeof value === 'string') return { stringValue: value }
    return { mapValue: { fields: Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, fieldOf(inner)])) } }
}
const plainOf = (field) => {
    const [type, value] = Object.entries(field)[0]
    if (type === 'mapValue') return Object.fromEntries(Object.entries(value.fields ?? {}).map(([key, inner]) => [key, plainOf(inner)]))
    return type === 'integerValue' ? Number(value) : type === 'nullValue' ? null : value
}
const put = async (path, data) => {
    const answer = await fetch(`${documents}/${path}`, { method: 'PATCH', headers: owner, body: JSON.stringify({ fields: fieldOf(data).mapValue.fields }) })
    if (!answer.ok) throw new Error(`the seed of ${path} was refused: ${answer.status}`)
}
const read = async (path) => {
    const answer = await fetch(`${documents}/${path}`, { headers: owner })
    return answer.ok ? plainOf({ mapValue: { fields: (await answer.json()).fields } }) : null
}

await put(`cmsAdmins/${uid}`, { role: 'super' })
const READ_AT = new Date(Date.now() - 3 * 24 * 3600 * 1000).toISOString()
const album = (id, artist, title, year, more = {}) => put(`artifacts/mjrp-albums/users/${uid}/inventory/${id}`, {
    _schemaVersion: 1, title, artist, year, format: 'cd', owned: null, notes: '', albumData: { id: `album-${id}`, title, artist, year }, ...more
})
// one album with a reading kept in it (it shows a value when the feature is on), two with none
await album('item-1', 'Neil Young', 'Harvest', 1972, {
    discogs: { releaseId: 5012948, title: 'Harvest 1984, Europe', url: 'https://www.discogs.com/release/5012948' },
    discogsReading: { source: 'discogs', kind: 'found', basis: null, conditions: { mint: 15, nearMint: 12, veryGoodPlus: 9 }, currency: 'USD', readAt: READ_AT, release: { id: 5012948, title: 'Harvest 1984, Europe', url: 'https://www.discogs.com/release/5012948' } }
})
await album('item-2', 'Joni Mitchell', 'Hejira', 1976)
await album('item-3', 'Yes', 'Fragile', 1971)

// ================= the judge's own part (independent recheck, 2026-11-25) =================
import { mkdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
const { PNG } = createRequire(resolve('package.json'))('pngjs')
const OUT = resolve('reports/evidence/F93/recheck')
const refused = new Set()
const featureAsked = (files) => featureFiles.filter(file => files.includes(file))
const MARKS = '#updateValuesBtn, #valuesReadingNotice, #valuesWaitingNotice, #valuesSellerSettingsNotice, .inv-discogs-notice, [data-role="discogs-credit"], #discogsApiNotice, [data-feature="discogsValues"], [data-buy-store="discogs"], a[href*="discogs"]'
const step = async (name, fn) => { try { await fn() } catch (error) { results.push({ name: `${name} (the step broke)`, value: String(error).slice(0, 300), ok: false, expected: 'no error' }) } }
const diffOf = (a, b) => {
    const x = PNG.sync.read(a), y = PNG.sync.read(b)
    if (x.width !== y.width || x.height !== y.height) return `size ${x.width}x${x.height} vs ${y.width}x${y.height}`
    let n = 0
    for (let i = 0; i < x.data.length; i += 4) if (Math.abs(x.data[i] - y.data[i]) + Math.abs(x.data[i + 1] - y.data[i + 1]) + Math.abs(x.data[i + 2] - y.data[i + 2]) > 24) n++
    return Number((100 * n / (x.width * x.height)).toFixed(3))
}

async function contextOf(browser, size, base, signedIn = true) {
    const context = await browser.newContext({ viewport: size })
    await context.addInitScript(() => { try { window.localStorage.setItem('albumblender:lang', 'pt') } catch { /* no storage */ } })
    await context.route('**/*', (route) => {
        const url = new URL(route.request().url())
        if (['127.0.0.1', 'localhost'].includes(url.hostname) && /^https?:$/.test(url.protocol)) return route.continue()
        refused.add(url.hostname || url.protocol)
        return route.abort()
    })
    if (signedIn) {
        const page = await context.newPage()
        await page.goto(`${base}/start`, { waitUntil: 'domcontentloaded' })
        await page.waitForFunction(() => typeof window.__signInTheProofAccount === 'function', null, { timeout: 30000 })
        await page.evaluate(({ name, word }) => window.__signInTheProofAccount(name, word), account)
        await page.close()
    }
    return context
}
async function openAt(context, url) {
    const page = await context.newPage()
    const got = { files: [], errors: [] }
    page.on('pageerror', error => got.errors.push(String(error).slice(0, 200)))
    page.on('response', (response) => { const u = new URL(response.url()); if (response.request().resourceType() === 'script') got.files.push(u.pathname) })
    await page.goto(url, { waitUntil: 'domcontentloaded' })
    return { page, got }
}
const traces = (page) => page.evaluate((marks) => ({
    marks: [...document.querySelectorAll(marks)].map(node => node.id || node.getAttribute('data-role') || node.getAttribute('data-buy-store') || node.getAttribute('href') || node.className),
    onScreen: /discogs/i.test(document.body.innerText),
    inThePage: /discogs/i.test(document.documentElement.outerHTML),
    albums: ['Harvest', 'Hejira', 'Fragile'].filter(title => document.body.innerText.includes(title)).length,
    scrollX: document.documentElement.scrollWidth > document.documentElement.clientWidth
}), MARKS)

/** The inventory, walked: the page, the album window, and on the phone the sheets; on the computer the other view. */
async function walkInventory(context, base, tag, phone) {
    const { page, got } = await openAt(context, `${base}/inventory`)
    await page.waitForFunction(() => document.body.innerText.includes('Hejira'), null, { timeout: 30000 }).catch(() => { })
    await page.waitForTimeout(5000)
    const seen = { page: await traces(page) }
    const shots = { page: await page.screenshot({ path: join(OUT, `${tag}-inventory.png`), fullPage: true }) }
    const tryOpen = async (name, selector) => {
        const node = page.locator(selector).first()
        if (!(await node.count())) { seen[name] = 'absent'; return }
        await node.click({ timeout: 5000 }).catch(() => node.dispatchEvent('click'))
        await page.waitForTimeout(1200)
        seen[name] = await traces(page)
        shots[name] = await page.screenshot({ path: join(OUT, `${tag}-inventory-${name}.png`) })
        await page.keyboard.press('Escape'); await page.waitForTimeout(500)
        if (await page.locator('[role="dialog"]:visible, .modal:visible').count()) { await page.reload({ waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => document.body.innerText.includes('Hejira'), null, { timeout: 30000 }).catch(() => { }); await page.waitForTimeout(4000) }
    }
    await tryOpen('window', '[data-action="view-modal"]')
    if (phone) { await tryOpen('sheet-more', '[data-phone-action="more"]'); await tryOpen('sheet-status', '[data-phone-action="status"]'); await tryOpen('sheet-actions', '[data-phone-action="actions"], .inv-bar__more, [aria-label*="ações" i], [aria-label*="Ações" i]') }
    else { await tryOpen('edit', '[data-action="edit-modal"]'); const toggle = page.locator('#toggleViewMode'); if (await toggle.count()) { await toggle.click(); await page.waitForTimeout(1200); seen.otherView = await traces(page); shots.otherView = await page.screenshot({ path: join(OUT, `${tag}-inventory-otherView.png`), fullPage: true }); await tryOpen('window-otherView', '[data-album-id], [data-action="view-modal"]') } }
    const button = page.locator('#updateValuesBtn:visible').first()
    let round = 'no button visible'
    if (await button.count()) { await button.click().catch(() => { }); await page.waitForTimeout(2500); round = await page.evaluate(() => [...document.querySelectorAll('#valuesReadingNotice, #valuesWaitingNotice, .inv-discogs-notice, [role="status"], [role="alert"], .toast, .ak-notice')].map(node => node.innerText.trim().slice(0, 160)).filter(Boolean).join(' | ').slice(0, 500)); await page.screenshot({ path: join(OUT, `${tag}-inventory-round.png`) }) }
    await page.close()
    return { seen, shots, files: got.files, errors: got.errors, round }
}

async function painel(context, tag, to) {
    const { page, got } = await openAt(context, `${origin}/admin/switches`)
    const card = '[data-switch="discogsValues"]'
    await page.waitForSelector(card, { timeout: 30000 })
    await page.waitForFunction(() => document.querySelector('[data-switch-lock]')?.getAttribute('data-switch-lock') !== 'asking', null, { timeout: 20000 }).catch(() => { })
    const facts = { before: await page.getAttribute(card, 'data-state'), tagBefore: (await page.innerText(`${card} [data-switch-tag]`)), lockBefore: await page.getAttribute('[data-switch-lock]', 'data-switch-lock'), lockText: (await page.innerText('[data-switch-lock]')).slice(0, 90), lockWarn: await page.evaluate(() => document.querySelector('[data-switch-lock]').classList.contains('warn')),
        lockedSwitch: await page.evaluate(() => document.querySelector('[data-switch="portugueseForAll"] [data-act="switch-toggle"]')?.disabled), cards: await page.evaluate(() => [...document.querySelectorAll('[data-switch]')].map(n => n.getAttribute('data-switch'))), heading: await page.evaluate(() => [...document.querySelectorAll('h1,h2')].map(n => n.innerText).join(' / ')), scrollX: await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth) }
    await page.screenshot({ path: join(OUT, `${tag}-painel-1-before.png`), fullPage: true })
    await page.click(`${card} [data-act="switch-toggle"]`)
    facts.ask = await page.getAttribute(`${card} [data-switch-ask]`, 'data-switch-ask'); facts.askText = await page.innerText(`${card} [data-switch-ask]`)
    facts.stateWhileAsking = await page.getAttribute(card, 'data-state')
    await page.screenshot({ path: join(OUT, `${tag}-painel-2-ask.png`), fullPage: true })
    await page.click('[data-act="switch-cancel"]')
    facts.afterCancel = [await page.locator(`${card} [data-switch-ask]`).count(), await page.getAttribute(card, 'data-state')]
    world.server = to
    await page.click(`${card} [data-act="switch-toggle"]`); await page.click('[data-act="switch-confirm"]')
    await page.waitForSelector(`${card} [data-switch-save="saved"]`, { timeout: 15000 })
    facts.after = await page.getAttribute(card, 'data-state'); facts.savedText = await page.innerText(`${card} [data-switch-save]`); facts.aria = await page.getAttribute(`${card} [data-act="switch-toggle"]`, 'aria-checked')
    await page.waitForTimeout(1500)
    await page.screenshot({ path: join(OUT, `${tag}-painel-3-saved.png`), fullPage: true })
    await page.reload({ waitUntil: 'domcontentloaded' }); await page.waitForSelector(card, { timeout: 30000 })
    await page.waitForFunction(() => document.querySelector('[data-switch-lock]')?.getAttribute('data-switch-lock') !== 'asking', null, { timeout: 20000 }).catch(() => { })
    facts.afterReload = [await page.getAttribute(card, 'data-state'), await page.getAttribute('[data-switch-lock]', 'data-switch-lock')]
    facts.errors = got.errors
    await page.close()
    return facts
}

async function prototypeShots(browser, size, tag) {
    const context = await browser.newContext({ viewport: size })
    await context.route('**/*', (route) => (route.request().url().startsWith('file:') ? route.continue() : route.abort()))
    const page = await context.newPage()
    await page.goto(`file://${resolve('design/proposals/f82-cms/prototype.html')}`)
    await page.click('[data-act="level"][data-v="painel"]').catch(() => { })
    await page.click('[data-act="sec"][data-v="funcoes"]')
    await page.waitForTimeout(600)
    await page.screenshot({ path: join(OUT, `${tag}-prototype-1.png`), fullPage: true })
    await page.click('[data-act="feat-toggle"][data-id="discogs"]'); await page.waitForTimeout(300)
    await page.screenshot({ path: join(OUT, `${tag}-prototype-2-ask.png`), fullPage: true })
    await context.close()
}

const SAMPLE = ['/home', '/albums', '/playlists', '/admin/texts', '/admin/recipes']
const sample = async (context, base, tag) => {
    const out = {}
    for (const path of SAMPLE) {
        const { page } = await openAt(context, `${base}${path}`)
        await page.waitForTimeout(4500)
        out[path] = { shot: await page.screenshot({ path: join(OUT, `${tag}-sample${path.replace(/\//g, '_')}.png`) }), word: await page.evaluate(() => /discogs/i.test(document.body.innerText)) }
        await page.close()
    }
    return out
}

for (const [engineName, engine] of [['chromium', chromium], ['webkit', webkit]]) {
    const browser = await engine.launch()
    for (const size of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
        const tag = `${engineName}-${size.width}`
        const phone = size.width < 700
        const L = (text) => `[${tag}] ${text}`
        await step(L('prototype'), () => prototypeShots(browser, size, tag))
        const context = await contextOf(browser, size, origin)
        const contextMain = await contextOf(browser, size, originMain)
        // (a) the Painel: off, the server «unknown»; the question; cancel; on
        world.server = 'unknown'
        await step(L('Painel on'), async () => {
            const f = await painel(context, `${tag}-on`, 'on')
            check(L('Painel: three cards, Discogs off in production, the server lock says «unknown» as a warning, «Português para todos» locked'), [f.cards, f.before, f.lockBefore, f.lockWarn, f.lockedSwitch], [['discogsValues', 'usageMeasurement', 'portugueseForAll'], 'off', 'unknown', true, true])
            check(L('Painel: the switch asks first (state unchanged while asking), cancel changes nothing'), [f.ask, f.stateWhileAsking, f.afterCancel], ['on', 'off', [0, 'off']])
            check(L('Painel: confirmed, it is on and stays on after a reload, the lock says on'), [f.after, f.aria, f.afterReload], ['on', 'true', ['on', 'on']])
            check(L('Painel: no horizontal scroll, no page error'), [f.scrollX, f.errors], [false, []])
            console.log(L(`texts: tag «${f.tagBefore}» · lock «${f.lockText}» · ask «${f.askText.replace(/\n/g, ' / ')}» · saved «${f.savedText}» · headings «${f.heading}»`))
        })
        // (c) on: the branch beside main (main follows the server alone, as production today)
        world.server = 'on'
        let onBranch, onMain
        await step(L('inventory on'), async () => {
            onBranch = await walkInventory(context, origin, `${tag}-on-branch`, phone)
            onMain = await walkInventory(contextMain, originMain, `${tag}-on-main`, phone)
            check(L('ON: the albums show, the feature files came down, no page error'), [onBranch.seen.page.albums, featureAsked(onBranch.files).length, onBranch.errors], [3, featureFiles.length, []])
            const marksOf = (walk) => Object.fromEntries(Object.entries(walk.seen).map(([k, v]) => [k, v === 'absent' ? v : [...new Set(v.marks)].sort()]))
            check(L('ON: the same Discogs elements as main, surface by surface'), marksOf(onBranch), marksOf(onMain))
            check(L('ON: the round answers as on main'), onBranch.round, onMain.round)
            for (const name of Object.keys(onBranch.shots)) if (onMain.shots[name]) console.log(L(`ON pixels branch × main · ${name}: ${diffOf(onBranch.shots[name], onMain.shots[name])} %`))
            console.log(L(`ON marks: ${JSON.stringify(marksOf(onBranch))} · round: «${onBranch.round}»`))
        })
        // (a) off again, through the question
        await step(L('Painel off'), async () => {
            const f = await painel(context, `${tag}-off`, 'on')
            check(L('Painel: on → asks to turn off → off, and the lock keeps saying what the server says'), [f.before, f.ask, f.after, f.afterReload[0]], ['on', 'off', 'off', 'off'])
            console.log(L(`texts: ask «${f.askText.replace(/\n/g, ' / ')}» · saved «${f.savedText}» · lock after «${f.afterReload[1]}»`))
        })
        // (b) off: the returning visitor (same profile, it saw the feature on) and a new one; the server would say ON
        world.server = 'on'; world.asked = 0
        await step(L('inventory off'), async () => {
            for (const [who, ctx] of [['returning', context], ['new', await contextOf(browser, size, origin)]]) {
                const walk = await walkInventory(ctx, origin, `${tag}-off-${who}`, phone)
                const bad = Object.entries(walk.seen).filter(([, v]) => v !== 'absent' && (v.marks.length || v.onScreen || v.inThePage)).map(([k, v]) => `${k}: ${v.marks.join(',')} screen=${v.onScreen} html=${v.inThePage}`)
                check(L(`OFF, ${who} visitor: no Discogs element or word in the DOM on any surface (${Object.entries(walk.seen).map(([k, v]) => v === 'absent' ? `${k}:absent` : k).join(', ')})`), bad, [])
                check(L(`OFF, ${who} visitor: albums show, no feature file asked, no page error`), [walk.seen.page.albums, featureAsked(walk.files), walk.errors], [3, [], []])
                if (who === 'new') { const offMain = await (async () => { world.server = 'off'; const w = await walkInventory(await contextOf(browser, size, originMain), originMain, `${tag}-off-main`, phone); world.server = 'on'; return w })()
                    for (const name of Object.keys(walk.shots)) if (offMain.shots[name]) console.log(L(`OFF pixels branch × main(server off) · ${name}: ${diffOf(walk.shots[name], offMain.shots[name])} %`)) }
            }
            check(L('OFF: the server was not asked'), world.asked, 0)
        })
        // (e) a sample of the rest, the branch beside main
        if (engineName === 'chromium') await step(L('sample'), async () => {
            world.server = 'off'
            const a = await sample(context, origin, `${tag}-branch`), b = await sample(contextMain, originMain, `${tag}-main`)
            for (const path of SAMPLE) console.log(L(`sample pixels branch × main · ${path}: ${diffOf(a[path].shot, b[path].shot)} % · «Discogs» on screen: ${a[path].word}`))
        })
        await context.close(); await contextMain.close()
    }
    // (d) the Discogs phrases in «Textos», and the published text with the switch on
    if (engineName === 'chromium') await step('Textos', async () => {
        const size = { width: 1280, height: 800 }
        const context = await contextOf(browser, size, origin)
        const key = 'shell.footer.discogsNotice', mark = 'TEXTO DO JUIZ'
        const { page } = await openAt(context, `${origin}/admin/texts`)
        await page.waitForSelector('#cms-q', { timeout: 30000 })
        await page.fill('#cms-q', 'Discogs'); await page.waitForTimeout(1200)
        const rows = await page.evaluate(() => [...document.querySelectorAll('[data-key]')].map(n => n.getAttribute('data-key')))
        check('Textos: the Discogs phrases are listed for editing (search «Discogs»)', [rows.length > 10, rows.includes(key), rows.includes('inventory.totals.lowestNote')], [true, true, true])
        console.log(`Textos: ${rows.length} rows for «Discogs»`)
        await page.screenshot({ path: join(OUT, 'textos-1-search.png'), fullPage: true })
        await page.click(`[data-key="${key}"] [data-act="edit"]`)
        const area = page.locator(`[data-key="${key}"] [data-lang="pt"] textarea, [data-key="${key}"] [data-lang="pt"] input`).first()
        await area.fill(`${mark}: este app usa a API do Discogs.`)
        await page.screenshot({ path: join(OUT, 'textos-2-edit.png'), fullPage: true })
        await page.click('[data-act="save"]'); await page.click('[data-act="save-confirm"]')
        await page.waitForSelector('[data-state="saved"]', { timeout: 15000 })
        await page.screenshot({ path: join(OUT, 'textos-3-saved.png'), fullPage: true })
        await page.close()
        const footerOf = async (label) => { const { page: inv } = await openAt(await contextOf(browser, size, origin), `${origin}/inventory`); await inv.waitForTimeout(7000); const text = await inv.evaluate(() => document.querySelector('#discogsApiNotice')?.innerText ?? null); const word = await inv.evaluate(() => /discogs|TEXTO DO JUIZ/i.test(document.documentElement.outerHTML)); await inv.screenshot({ path: join(OUT, `textos-4-inventory-${label}.png`), fullPage: true }); await inv.close(); return { text, word } }
        world.server = 'on'
        const offNow = await footerOf('off')
        check('Textos: with the switch OFF the published Discogs text is not on the page', [offNow.text, offNow.word], [null, false])
        await painel(context, 'textos-on', 'on')
        const onNow = await footerOf('on')
        check('Textos: with the switch ON the published text shows in the footer', onNow.text?.includes(mark), true)
        console.log(`Textos: footer with the switch on: «${onNow.text}»`)
        await painel(context, 'textos-off', 'on')
        await context.close()
    })
    await browser.close()
}
await new Promise(done => server.close(done)); await new Promise(done => serverMain.close(done))
for (const { name, value, ok, expected } of results) console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : `\n      got ${JSON.stringify(value)}, expected ${JSON.stringify(expected)}`}`)
const failed = results.filter(result => !result.ok).length
console.log(`\n${results.length - failed} of ${results.length} passed`)
console.log(`feature files: ${featureFiles.join(', ')}`)
console.log(`hosts outside this machine asked for, all refused: ${[...refused].sort().join(', ') || 'none'}`)
process.exit(failed ? 1 : 0)
