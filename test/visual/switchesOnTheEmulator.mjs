/**
 * F93 (REQ-01, REQ-02, REQ-03, REQ-09; NFR-03): the owner turns the Discogs values on and off in the Painel, and the inventory
 * of a person WITH ALBUMS follows, in a real browser, signed in, against the local Firebase emulators (the login and the
 * database, with the real firestore.rules).
 *
 *   1. the administrator opens /admin/switches: the three cards; turns «Discogs values» ON (the question, «Turn on now»);
 *      `published/site` in the database says so, with rev 1, and who saved is in `cmsWork/save_site`
 *   2. the inventory, with albums: the file of the feature is asked for, a Discogs value shows on its card, Discogs is among
 *      the stores of «Where to buy», the sentence about the Discogs API is in the footer
 *   3. the administrator turns it OFF: `published/site` says so, rev 2
 *   4. the inventory again, a new page: the same albums, NO file of the feature asked for, no mark of it, the word Discogs
 *      nowhere on the page or in its HTML, and the server was not even asked
 *
 * What is the app's own: everything it downloads. Nothing of the Discogs module is replaced. What is a double: the app's
 * Firebase is pointed at the emulators (test/visual/support/firebaseOnTheEmulator.js takes the place of firebase-init.js),
 * and the answer of the app's server to GET /api/value-sources (the server is not running: its two locks are proven in
 * test/server/). The page's content policy is set aside in this browser (it allows Firebase's own hosts, not the emulators'
 * ports). Every host but this machine is refused: no production Firebase, no Apple, no Spotify, no Discogs.
 * The account is a test account the proof makes in the emulator, with a password it generates and never prints.
 *
 * Run (it starts and stops the emulators):
 *   firebase emulators:exec --config firebase.proof.json --only auth,firestore --project demo-f93-proof \
 *     "PLAYWRIGHT_MODULE=<path to playwright/index.mjs> node test/visual/switchesOnTheEmulator.mjs"
 */
import { createServer } from 'vite'
import { randomBytes } from 'node:crypto'
import { resolve } from 'node:path'
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright')

const PROJECT = 'demo-f93-proof'
const AUTH_PORT = 9098
const FIRESTORE_PORT = 8088
const PORT = 5195
const LOCAL = ['127.0.0.1', 'localhost']
const FEATURE_FILE = /\/js\/features\/discogs\//
const MARKS = '#updateValuesBtn, #valuesReadingNotice, #valuesWaitingNotice, #valuesSellerSettingsNotice, .inv-discogs-notice, [data-role="discogs-credit"], #discogsApiNotice, [data-feature="discogsValues"], [data-buy-store="discogs"]'

const results = []
const check = (name, value, expected) => results.push({ name, value, ok: JSON.stringify(value) === JSON.stringify(expected), expected })

// ---- the emulators: a test account, the administrator's record, an inventory with albums ---------------------------------------
const account = { name: `owner-${randomBytes(4).toString('hex')}@proof.test`, word: randomBytes(12).toString('hex') }
const signUp = await fetch(`http://127.0.0.1:${AUTH_PORT}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-key`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: account.name, password: account.word, returnSecureToken: true })
}).then(answer => answer.json())
const uid = signUp.localId
if (!uid) throw new Error('the login emulator made no account: is it running? (see «Run» at the top of this file)')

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
// one album with a Discogs reading kept in it (it shows a value when the feature is on), two with none
await album('item-1', 'Neil Young', 'Harvest', 1972, {
    discogs: { releaseId: 5012948, title: 'Harvest 1984, Europe', url: 'https://www.discogs.com/release/5012948' },
    discogsReading: { source: 'discogs', kind: 'found', basis: null, conditions: { mint: 15, nearMint: 12, veryGoodPlus: 9 }, currency: 'USD', readAt: READ_AT, release: { id: 5012948, title: 'Harvest 1984, Europe', url: 'https://www.discogs.com/release/5012948' } }
})
await album('item-2', 'Joni Mitchell', 'Hejira', 1976)
await album('item-3', 'Yes', 'Fragile', 1971)

// ---- the app, in a real browser ------------------------------------------------------------------------------------------------
const server = await createServer({ configFile: 'vite.config.js', server: { port: PORT, strictPort: true }, logLevel: 'error' })
await server.listen()
const origin = `http://127.0.0.1:${PORT}`
const standIn = `/@fs${resolve('test/visual/support/firebaseOnTheEmulator.js')}`
const browser = await chromium.launch()
// the page's own policy lets it talk to Firebase's hosts only; the emulators are other ports of this machine, so the proof sets the policy aside
const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, bypassCSP: true })
await context.addInitScript((world) => { window.__proofWorld = world }, { project: PROJECT, authPort: AUTH_PORT, firestorePort: FIRESTORE_PORT, account })

/** A new page of the same person; `said` is what the server double answers for Discogs. */
async function open(path, said) {
    const page = await context.newPage()
    const asked = { feature: [], valueSources: 0, refused: [] }
    if (process.env.PROOF_DEBUG) {
        page.on('console', message => { console.log('  [page]', message.text().slice(0, 300)) })
        page.on('pageerror', error => console.log('  [page error]', String(error).slice(0, 300)))
    }
    await page.route('**/*', async (route) => {
        const url = new URL(route.request().url())
        if (!LOCAL.includes(url.hostname) || !/^https?:$/.test(url.protocol)) { asked.refused.push(url.hostname); return route.abort() }
        if (url.port !== String(PORT)) return route.continue() // the emulators
        if (FEATURE_FILE.test(url.pathname)) asked.feature.push(url.pathname)
        if (url.pathname === '/js/firebase-init.js') return route.fulfill({ contentType: 'application/javascript', body: `export * from '${standIn}'` })
        if (url.pathname === '/api/value-sources') {
            asked.valueSources++
            return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ data: { discogs: said }, outcome: 'found' }) })
        }
        if (url.pathname.startsWith('/api/')) return route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: { code: 'upstream_failed', retryable: false } }) })
        return route.continue()
    })
    await page.goto(`${origin}${path}`, { waitUntil: 'domcontentloaded' })
    return { page, asked }
}

// the person signs in once, on a page of the proof's own; the browser keeps the session for the pages of the app
{
    const { page } = await open('/js/cache/CacheManager.js', 'off')
    const signedIn = await page.evaluate(async (path) => (await import(path)).signInTheProofAccount(), standIn)
    check('the test account is signed in, in the login emulator', signedIn, true)
    await page.close()
}

/** The Painel: turn the Discogs switch the other way, through the question. */
async function turnDiscogs(way, said) {
    const { page } = await open('/admin/switches', said)
    await page.waitForSelector('[data-switch="discogsValues"]', { timeout: 30000 }).catch(async (error) => {
        console.log('  [the Painel did not draw]', page.url(), (await page.evaluate(() => document.querySelector('#app')?.innerHTML ?? 'no #app')).slice(0, 600))
        throw error
    })
    const cards = await page.$$eval('[data-switch]', nodes => nodes.map(node => node.getAttribute('data-switch')))
    const before = await page.getAttribute('[data-switch="discogsValues"]', 'data-state')
    await page.click('[data-switch="discogsValues"] [data-act="switch-toggle"]')
    const question = await page.getAttribute('[data-switch="discogsValues"] [data-switch-ask]', 'data-switch-ask')
    await page.click('[data-act="switch-confirm"]')
    await page.waitForSelector('[data-switch="discogsValues"] [data-switch-save="saved"]', { timeout: 15000 })
    const after = await page.getAttribute('[data-switch="discogsValues"]', 'data-state')
    await page.waitForFunction(() => document.querySelector('[data-switch-lock]')?.getAttribute('data-switch-lock') !== 'asking', null, { timeout: 15000 })
    const lock = await page.getAttribute('[data-switch-lock]', 'data-switch-lock')
    const locked = await page.$eval('[data-switch="portugueseForAll"] [role="switch"]', node => node.disabled)
    await page.close()
    return { cards, before, question, after, lock, locked, way }
}

/** The inventory of the person, once its albums are on the page and the gate had the time to answer. */
async function inventory(said) {
    const { page, asked } = await open('/inventory', said)
    await page.waitForSelector('[data-buy-store], .inventory-card, [data-item-id]', { timeout: 30000 }).catch(() => { })
    await page.waitForTimeout(6000)
    const seen = await page.evaluate((marks) => ({
        albums: ['Harvest', 'Hejira', 'Fragile'].filter(title => document.body.innerText.includes(title)),
        marks: [...new Set([...document.querySelectorAll(marks)].map(node => node.id || node.getAttribute('data-role') || node.getAttribute('data-buy-store') || node.className))].sort(),
        stores: [...new Set([...document.querySelectorAll('[data-buy-store]')].map(node => node.getAttribute('data-buy-store')))].sort(),
        wordOnScreen: /discogs/i.test(document.body.innerText),
        wordInThePage: /discogs/i.test(document.body.innerHTML)
    }), MARKS)
    await page.close()
    return { ...seen, ...asked }
}

// 1. on, in the Painel
const on = await turnDiscogs('on', 'on')
check('the Painel, signed in as the administrator: the three cards of «Funções»', on.cards, ['discogsValues', 'usageMeasurement', 'portugueseForAll'])
check('the Painel: Discogs was off, the switch asks before turning it on, and then it is on', [on.before, on.question, on.after], ['off', 'on', 'on'])
check('the Painel: the second lock shows what the server answers', on.lock, 'on')
check('the Painel: «Portuguese for everybody» is locked', on.locked, true)
const siteOn = await read('published/site')
check('the database: published/site says on, rev 1, with the earlier value', [siteOn?.switches, siteOn?.rev, siteOn?.previous], [{ discogsValues: true }, 1, { discogsValues: null }])
const savedBy = await read('cmsWork/save_site')
check('the database: who saved is the administrator, in cmsWork/save_site', [savedBy?.updatedBy === uid, savedBy?.rev, savedBy?.doc], [true, 1, 'site'])

// 2. the inventory with the feature on
const shown = await inventory('on')
check('ON: the albums of the inventory are on the page', shown.albums, ['Harvest', 'Hejira', 'Fragile'])
check('ON: the file of the feature was asked for', [shown.feature.some(path => path.endsWith('/js/features/discogs/index.js')), shown.feature.some(path => path.endsWith('/js/features/discogs/pieces.tsx'))], [true, true])
check('ON: the pieces of the feature are on the page (the button, the credit, the sentence of the footer, the store)', ['updateValuesBtn', 'discogsApiNotice', 'discogs', 'discogs-credit'].filter(mark => shown.marks.includes(mark)), ['updateValuesBtn', 'discogsApiNotice', 'discogs', 'discogs-credit'])
check('ON: Discogs is among the stores of «Where to buy»', shown.stores, ['amazon', 'discogs', 'imusic'])

// 3. off, in the Painel
const off = await turnDiscogs('off', 'off')
check('the Painel: Discogs was on, the switch asks before turning it off, and then it is off', [off.before, off.question, off.after], ['on', 'off', 'off'])
const siteOff = await read('published/site')
check('the database: published/site says off, rev 2, with the earlier value', [siteOff?.switches, siteOff?.rev, siteOff?.previous], [{ discogsValues: false }, 2, { discogsValues: true }])

// 4. the inventory with the feature off: the server double would say ON, to show that the switch of the CMS alone is enough
const hidden = await inventory('on')
check('OFF: the same albums are on the page', hidden.albums, ['Harvest', 'Hejira', 'Fragile'])
check('OFF: no file of the feature was asked for', hidden.feature, [])
check('OFF: no mark of the feature on the page', hidden.marks, [])
check('OFF: «Where to buy» keeps the other stores, without Discogs', hidden.stores, ['amazon', 'imusic'])
check('OFF: the word Discogs is nowhere on the screen, nor anywhere in the HTML of the page, hidden or not', [hidden.wordOnScreen, hidden.wordInThePage], [false, false])
check('OFF: the server was not even asked', hidden.valueSources, 0)
const refused = [...new Set([...shown.refused, ...hidden.refused])].sort()

await browser.close()
await server.close()
for (const { name, value, ok, expected } of results) console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : `\n      got ${JSON.stringify(value)}, expected ${JSON.stringify(expected)}`}`)
const failed = results.filter(result => !result.ok).length
console.log(`\n${results.length - failed} of ${results.length} passed`)
console.log(`hosts outside this machine the pages asked for, all refused: ${refused.length ? refused.join(', ') : 'none'}`)
process.exit(failed ? 1 : 0)
