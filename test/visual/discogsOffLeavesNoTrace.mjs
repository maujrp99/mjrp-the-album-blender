/**
 * F93 TASK-03 (REQ-03, REQ-06, REQ-08, REQ-09; NFR-03; F-6): in a REAL browser, with the Discogs values off, the page of the
 * inventory has no mark of the feature and the browser never asks for the file of its module; with both locks on it does.
 *
 * The real app on Vite's dev server (every module is its own request, so «was the file of the feature asked for?» is read
 * straight from the network). Every host but this machine (127.0.0.1, localhost) is refused (no Firebase, no Firestore, no Apple, no Spotify, no
 * Discogs), and so is every scheme that is not http(s) to localhost. Two modules of the app are replaced by doubles, by
 * name, so the cases can be told apart with no database: the site's repository of the published content (what
 * `published/site` answers) and the guest check of the paid routes (a person with an account). The server's answer to
 * GET /api/value-sources is a double too. Everything else is the app's own code: the reader of the published content with
 * its copy in localStorage, the gate of the features, the registry, the inventory screen.
 *
 * Run: PLAYWRIGHT_MODULE=<path to playwright/index.mjs> node test/visual/discogsOffLeavesNoTrace.mjs
 */
import { createServer } from 'vite'
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright')

const PORT = 5197
const server = await createServer({ configFile: 'vite.config.js', server: { port: PORT, strictPort: true }, logLevel: 'error' })
await server.listen()
// the app keeps to 127.0.0.1 on a developer machine (utils/localAddress.js sends localhost there)
const origin = `http://127.0.0.1:${PORT}`
const LOCAL = ["127.0.0.1", "localhost"]
const browser = await chromium.launch()
const results = []
const check = (name, value, expected) => results.push({ name, value, ok: JSON.stringify(value) === JSON.stringify(expected), expected })

/** The files of the module of the feature; the file that asks the server about it (serverLock.js) is counted apart: it comes down whenever the CMS did not turn the feature off. */
const FEATURE_FILE = /\/js\/features\/discogs\/(?!serverLock)/
const LOCK_FILE = /\/js\/features\/discogs\/serverLock/
/** What the feature draws: any of these on the page is a trace of it. */
const MARKS = '#updateValuesBtn, #valuesReadingNotice, #valuesWaitingNotice, #valuesSellerSettingsNotice, .inv-discogs-notice, [data-role="discogs-credit"], #discogsApiNotice:not([hidden]), [data-feature="discogsValues"]'

const repositoryDouble = (site) => `
const site = ${JSON.stringify(site)}
export const publishedContent = {
    readTexts: async () => ({ exists: false }),
    readRecipes: async () => ({ exists: false }),
    readAdmin: async () => null,
    readSite: async () => { if (site === 'fails') throw new Error('unavailable'); return site === null ? { exists: false } : { exists: true, data: site } }
}
export async function publishedContentWriter() { throw new Error('the proof saves nothing') }
`
const PAID_ROUTES_DOUBLE = `
export const isVisitor = () => false
export const createPaidRoutesGate = () => () => true
export const mayUsePaidRoutes = () => true
`

/**
 * One opening of the inventory.
 * @param {Object} world
 * @param {Object|null|'fails'} world.site - what published/site answers (null: no document; 'fails': the read fails)
 * @param {string|null} world.server - what GET /api/value-sources answers for Discogs (null: no answer)
 * @param {Object} [world.copy] - the copy of the switches a returning visitor carries in the browser
 */
async function open({ site, server: said, copy = null }) {
    const context = await browser.newContext()
    const page = await context.newPage()
    const asked = { feature: [], lock: [], valueSources: 0, outside: 0 }
    if (copy) await context.addInitScript(([key, value]) => { window.localStorage.setItem(key, value) }, ['mjrp.cms.site', JSON.stringify({ at: Date.now(), switches: copy })])
    await page.route('**/*', async (route) => {
        const url = new URL(route.request().url())
        if (!LOCAL.includes(url.hostname) || !/^https?:$/.test(url.protocol)) { asked.outside++; return route.abort() }
        if (FEATURE_FILE.test(url.pathname)) asked.feature.push(url.pathname)
        if (LOCK_FILE.test(url.pathname)) asked.lock.push(url.pathname)
        if (url.pathname === '/js/repositories/publishedContent.js') return route.fulfill({ contentType: 'application/javascript', body: repositoryDouble(site) })
        if (url.pathname === '/js/api/paidRoutes.js') return route.fulfill({ contentType: 'application/javascript', body: PAID_ROUTES_DOUBLE })
        if (url.pathname === '/api/value-sources') {
            asked.valueSources++
            return said === null ? route.abort() : route.fulfill({ contentType: 'application/json', body: JSON.stringify({ data: { discogs: said }, outcome: 'found' }) })
        }
        if (url.pathname.startsWith('/api/')) return route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: { code: 'upstream_failed', retryable: false } }) })
        return route.continue()
    })
    await page.goto(`${origin}/inventory`, { waitUntil: 'domcontentloaded' })
    // the inventory screen is on the page, and the gate had the time to answer (the read of the switches has 3 s)
    await page.waitForSelector('#app *', { timeout: 30000 })
    await page.waitForTimeout(6000)
    const seen = await page.evaluate((marks) => ({
        screen: Boolean(document.querySelector('#app')?.children.length),
        marks: [...document.querySelectorAll(marks)].map(node => node.id || node.className || node.getAttribute('data-role')),
        visibleDiscogs: /discogs/i.test(document.body.innerText)
    }), MARKS)
    await context.close()
    return { ...seen, ...asked }
}

const off = (label, seen, { serverAsked }) => {
    check(`${label}: the screen is drawn`, seen.screen, true)
    check(`${label}: no mark of the feature on the page`, seen.marks, [])
    check(`${label}: the word Discogs is nowhere on the screen`, seen.visibleDiscogs, false)
    check(`${label}: the file of the feature was never asked for`, seen.feature, [])
    check(`${label}: the server ${serverAsked ? 'was asked' : 'was not even asked'}`, seen.valueSources > 0, serverAsked)
    check(`${label}: the file that asks the server ${serverAsked ? 'came down' : 'was not downloaded either'}`, seen.lock.length > 0, serverAsked)
}

// ---- the control: both locks on -------------------------------------------------------------------------------------------
const on = await open({ site: { rev: 1, switches: { discogsValues: true } }, server: 'on' })
check('ON (the CMS on, the server on): the file of the feature was asked for', on.feature.some(path => path.endsWith('/js/features/discogs/index.js')), true)
check('ON: the feature shows on the page', on.marks.length > 0, true)

// ---- each combination of the two locks, and the server's «unknown» ---------------------------------------------------------
off('the CMS off, the server on', await open({ site: { rev: 2, switches: { discogsValues: false } }, server: 'on' }), { serverAsked: false })
off('the CMS on, the server off (the variable of the service)', await open({ site: { rev: 1, switches: { discogsValues: true } }, server: 'off' }), { serverAsked: true })
off('the CMS off, the server off', await open({ site: { rev: 2, switches: { discogsValues: false } }, server: 'off' }), { serverAsked: false })
off('the CMS on, the server «unknown» (it could not read the key)', await open({ site: { rev: 1, switches: { discogsValues: true } }, server: 'unknown' }), { serverAsked: true })
off('the CMS on, the server does not answer', await open({ site: { rev: 1, switches: { discogsValues: true } }, server: null }), { serverAsked: true })
off('no document published', await open({ site: null, server: 'on' }), { serverAsked: false })

// ---- who already visited: the copy in the browser ---------------------------------------------------------------------------
off('a returning visitor, the copy says off and the database is out', await open({ site: 'fails', server: 'on', copy: { discogsValues: false } }), { serverAsked: false })
off('a returning visitor, the copy says ON, the database is out and the server says off: the copy turns nothing on', await open({ site: 'fails', server: 'off', copy: { discogsValues: true } }), { serverAsked: true })
const back = await open({ site: 'fails', server: 'on', copy: { discogsValues: true } })
check('the database out, no copy that turns it off: the server is the authority, and on there it shows', [back.valueSources > 0, back.feature.length > 0], [true, true])

await browser.close()
await server.close()
for (const { name, value, ok, expected } of results) console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : `\n      got ${JSON.stringify(value)}, expected ${JSON.stringify(expected)}`}`)
const failed = results.filter(result => !result.ok).length
console.log(`\n${results.length - failed} of ${results.length} passed`)
process.exit(failed ? 1 : 0)
