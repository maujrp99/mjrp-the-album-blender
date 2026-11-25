/**
 * F93 (REQ-01, REQ-02, REQ-03, REQ-09; NFR-03): on the BUILT site (`vite build`, served as files), the owner turns the Discogs
 * values on and off in the Painel and the inventory of a person with albums follows. With the switch off no file of the
 * feature is asked for and the word «Discogs» is in no JavaScript and no HTML the browser downloaded; with it on, the files of
 * the feature come down and the values show.
 *
 *   node test/visual/switchesOnTheBuiltSite.mjs        (PLAYWRIGHT_MODULE=<path to playwright/index.mjs> when it is not installed here)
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
const AUTH_PORT = 9098
const FIRESTORE_PORT = 8088
const PORT = 5194
const WORD = /discogs/i

// ---- outside the emulators: write their configuration to a temporary folder and run this file inside them --------------------
if (!process.env.F93_INSIDE_THE_EMULATORS) {
    const folder = mkdtempSync(join(tmpdir(), 'mjrp-f93-emulators-'))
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
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright')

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
const server = http.createServer((request, response) => {
    const path = new URL(request.url, 'http://x').pathname
    if (toTheLogin.test(path)) return handOn(request, response, AUTH_PORT)
    if (toTheDatabase.test(path)) return handOn(request, response, FIRESTORE_PORT)
    if (path === '/api/value-sources') {
        world.asked++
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
await new Promise(done => server.listen(PORT, '127.0.0.1', done))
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

// ---- the browser ------------------------------------------------------------------------------------------------------------------
const browser = await chromium.launch()
const refused = new Set()
const blocked = []

/** A new browser profile, signed in as the test account: nothing of an earlier visit is in it (no cache, no copy of the switches). */
async function profile() {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } }) // the content policy of the page is on: no bypass
    await context.route('**/*', (route) => {
        const url = new URL(route.request().url())
        if (['127.0.0.1', 'localhost'].includes(url.hostname) && /^https?:$/.test(url.protocol)) return route.continue()
        refused.add(url.hostname || url.protocol)
        return route.abort()
    })
    const page = await context.newPage()
    if (process.env.PROOF_DEBUG) {
        page.on('console', message => console.log('  [page]', message.type(), message.text().slice(0, 240)))
        page.on('pageerror', error => console.log('  [page error]', String(error).slice(0, 240)))
        page.on('requestfailed', request => console.log('  [failed]', request.url().slice(0, 120)))
    }
    await page.goto(`${origin}/start`, { waitUntil: 'domcontentloaded' })
    await page.waitForFunction(() => typeof window.__signInTheProofAccount === 'function', null, { timeout: 30000 })
    await page.evaluate(({ name, word }) => window.__signInTheProofAccount(name, word), account)
    await page.close()
    return context
}

/** A page of the profile, with what it downloaded: the addresses, and the text of every script and page. */
async function open(context, path) {
    const page = await context.newPage()
    const got = { files: [], texts: [] }
    page.on('console', (message) => { if (/Content Security Policy/i.test(message.text())) blocked.push(message.text().slice(0, 160)) })
    page.on('response', async (response) => {
        const url = new URL(response.url())
        if (url.port !== String(PORT)) return
        const kind = response.request().resourceType()
        if (kind !== 'script' && kind !== 'document') return
        got.files.push(url.pathname)
        got.texts.push({ file: url.pathname, text: await response.text().catch(() => '') })
    })
    await page.goto(`${origin}${path}`, { waitUntil: 'domcontentloaded' })
    return { page, got }
}

/** The Painel: turn the Discogs switch the other way, through the question. */
async function turn(said) {
    world.server = said
    const context = await profile()
    const { page } = await open(context, '/admin/switches')
    await page.waitForSelector('[data-switch="discogsValues"]', { timeout: 30000 })
    const before = await page.getAttribute('[data-switch="discogsValues"]', 'data-state')
    await page.click('[data-switch="discogsValues"] [data-act="switch-toggle"]')
    const question = await page.getAttribute('[data-switch="discogsValues"] [data-switch-ask]', 'data-switch-ask')
    await page.click('[data-act="switch-confirm"]')
    await page.waitForSelector('[data-switch="discogsValues"] [data-switch-save="saved"]', { timeout: 15000 })
    const after = await page.getAttribute('[data-switch="discogsValues"]', 'data-state')
    await page.waitForFunction(() => document.querySelector('[data-switch-lock]')?.getAttribute('data-switch-lock') !== 'asking', null, { timeout: 15000 })
    const lock = await page.getAttribute('[data-switch-lock]', 'data-switch-lock')
    await context.close()
    return { before, question, after, lock }
}

/** Every distinct word of the texts that holds «discogs», with the file it is in. */
const wordsIn = (texts) => [...new Set(texts.flatMap(({ file, text }) => [...text.matchAll(/[\w$.-]*discogs[\w$.-]*/gi)].map(match => `${match[0]} (${file.replace(/-[\w-]{8}\.js$/, '.js')})`)))].sort()

/** The inventory of the person in a NEW profile, once its albums are on the page and the gate had the time to answer. */
async function inventory(said) {
    world.server = said
    world.asked = 0
    const context = await profile()
    const { page, got } = await open(context, '/inventory')
    await page.waitForFunction(() => document.body.innerText.includes('Hejira'), null, { timeout: 30000 }).catch(() => { })
    await page.waitForTimeout(6000)
    const seen = await page.evaluate(() => ({
        albums: ['Harvest', 'Hejira', 'Fragile'].filter(title => document.body.innerText.includes(title)),
        stores: [...new Set([...document.querySelectorAll('[data-buy-store]')].map(node => node.getAttribute('data-buy-store')))].sort(),
        button: Boolean(document.querySelector('#updateValuesBtn')),
        credit: Boolean(document.querySelector('[data-role="discogs-credit"]')),
        footer: Boolean(document.querySelector('#discogsApiNotice')),
        valueOnTheCard: /\$\s?12\.00/.test(document.body.innerText),
        wordOnScreen: /discogs/i.test(document.body.innerText),
        wordInThePage: /discogs/i.test(document.documentElement.outerHTML)
    }))
    await context.close()
    return { ...seen, files: got.files, words: wordsIn(got.texts), featureFilesAsked: featureFiles.filter(file => got.files.includes(file)), serverAsked: world.asked }
}

/**
 * The words with «discogs» that ARE in the files every visitor downloads, switch off or on, and why each is still there. The
 * proof fails on any other.
 */
const STILL_THERE = [
    /^discogsValues \(/, // the id of the switch: the gate, and each place a screen keeps for the feature, need it to ask whether the feature is on
    /^discogs \(\/assets\/main\.js\)$/ // the id of the store in the closed list of what the measurement of use may send (shared/usageEvents.js, `buy_link_opened`)
]

// 1. on, in the Painel
const on = await turn('on')
check('the Painel, signed in as the administrator: Discogs was off, the switch asks, and then it is on', [on.before, on.question, on.after], ['off', 'on', 'on'])
check('the Painel: the second lock shows what the server answers', on.lock, 'on')
const siteOn = await read('published/site')
check('the database: published/site says on, rev 1', [siteOn?.switches, siteOn?.rev], [{ discogsValues: true }, 1])

// 2. the inventory with the feature on
const shown = await inventory('on')
check('ON: the albums of the inventory are on the page', shown.albums, ['Harvest', 'Hejira', 'Fragile'])
check('ON: every file of the feature was asked for', shown.featureFilesAsked.length, featureFiles.length)
check('ON: the value read shows on its card, with the button, the credit and the sentence of the footer', [shown.valueOnTheCard, shown.button, shown.credit, shown.footer], [true, true, true, true])
check('ON: Discogs is among the stores of «Where to buy»', shown.stores, ['amazon', 'discogs', 'imusic'])

// 3. off, in the Painel
const off = await turn('off')
check('the Painel: Discogs was on, the switch asks, and then it is off', [off.before, off.question, off.after], ['on', 'off', 'off'])
const siteOff = await read('published/site')
check('the database: published/site says off, rev 2', [siteOff?.switches, siteOff?.rev], [{ discogsValues: false }, 2])

// 4. the inventory with the feature off: the server would say ON, to show that the switch of the CMS alone is enough
const hidden = await inventory('on')
check('OFF: the same albums are on the page', hidden.albums, ['Harvest', 'Hejira', 'Fragile'])
check('OFF: no file of the feature was asked for', hidden.featureFilesAsked, [])
check('OFF: nothing of the feature on the page (no value read, no button, no credit, no sentence, no Discogs store)', [hidden.valueOnTheCard, hidden.button, hidden.credit, hidden.footer, hidden.stores], [false, false, false, false, ['amazon', 'imusic']])
check('OFF: the word Discogs is nowhere on the screen, nor in the HTML of the page', [hidden.wordOnScreen, hidden.wordInThePage], [false, false])
check('OFF: the server was not even asked', hidden.serverAsked, 0)
const unexpected = hidden.words.filter(word => !STILL_THERE.some(known => known.test(word)))
check('OFF: «Discogs» is in no JavaScript and no HTML the browser downloaded, but for the words listed below', unexpected, [])
check('the content policy of the page blocked nothing the app asked for', blocked, [])

await browser.close()
await new Promise(done => server.close(done))
for (const { name, value, ok, expected } of results) console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : `\n      got ${JSON.stringify(value)}, expected ${JSON.stringify(expected)}`}`)
const failed = results.filter(result => !result.ok).length
console.log(`\n${results.length - failed} of ${results.length} passed`)
console.log(`the files of the feature in this build: ${featureFiles.join(', ')}`)
console.log(`OFF: the scripts and pages downloaded: ${hidden.files.length}; the words with «discogs» still in them: ${hidden.words.length ? hidden.words.join(' · ') : 'none'}`)
console.log(`hosts outside this machine the pages asked for, all refused: ${refused.size ? [...refused].sort().join(', ') : 'none'}`)
process.exit(failed ? 1 : 0)
