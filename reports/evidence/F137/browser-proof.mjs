// F137: the «Export» button counts the tracks and a bar fills while the export checks them, on the BUILT site (each catalog call
// answers after 120 ms, so the run can be seen half way). Built on the F136 proof.
// F136 (UAT-364), what the run exports: the Apple Music export in the store of the ACCOUNT. The tracks carry ids of the US store; the account
// is Brazilian. The store sells one of them as it is, another as the same recording (ISRC), and not the third: the report says
// «1 unavailable in your region» and «1 went in as the edition of your region», and every catalog call went to the Brazilian store.
// Built on the F98 proof (same walls, same stand-ins).
//
//   ENGINE=chromium|webkit WIDTH=1280|390 LANGUAGE=en|pt node reports/evidence/F137/browser-proof.mjs <dist>
//
// What the page is given:
//  * the built site, by a small static server on 127.0.0.1 (fallback to app.html, as the hosting answers a deep route);
//  * MusicKit is the stand-in of test/support/musicKitRecorder.js, put at `window.MusicKit` BEFORE the page loads: the real MusicKit script is
//    never asked for (the app loads it only when `window.MusicKit` is missing) and its address is aborted anyway. The stand-in answers the
//    developer token, the authorization, the folders, the catalogue searches and the creation of playlists, and writes every call down;
//  * api.spotify.com answered HERE, never by Spotify;
//  * every other host ABORTED: music.apple.com, itunes.apple.com, geo.music.apple.com, js-cdn.music.apple.com, api.music.apple.com,
//    open.spotify.com, accounts.spotify.com, the production Firebase (identitytoolkit, securetoken, firestore, installations, hosting) and
//    anything else; and any address that is not http(s) to 127.0.0.1 (music://, itms://, spotify:). No link that leaves the site is pressed.
//    No app of this machine is opened or controlled. No key or password is read or typed: the Spotify token is the word «proof-token».
//  * the language is the person's stored choice (`albumblender:lang`), set before the page loads.
// The sentences the page must say are read from the dictionaries of the site (public/js/i18n/<language>/), so the proof is the same in both
// languages; in Portuguese it also checks that no sentence of the English dictionary of the reports is on the screen.
// What it does not prove: what the real MusicKit throws for a real refused account (the stand-in rejects with an Error that carries a
// `status`), the usage event leaving the page (the collector is blocked: proved in test/services/usage), and Spotify's real answers.
import { chromium, webkit } from '@playwright/test'
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { installMusicKitRecorder } from '../../../test/support/musicKitRecorder.js'
import { exportWindow as EN } from '../../../public/js/i18n/en/exportWindow.js'
import { exportWindow as PT } from '../../../public/js/i18n/pt/exportWindow.js'

const [dist] = process.argv.slice(2)
if (!dist || !fs.existsSync(path.join(dist, 'app.html'))) throw new Error('give the folder of the built site')
const HERE = path.dirname(new URL(import.meta.url).pathname)
const ENGINE_NAME = process.env.ENGINE === 'webkit' ? 'webkit' : 'chromium'
const ENGINE = ENGINE_NAME === 'webkit' ? webkit : chromium
const WIDTH = process.env.WIDTH === '390' ? 390 : 1280
const LANGUAGE = process.env.LANGUAGE === 'pt' ? 'pt' : 'en'
const PHONE = WIDTH === 390
const TAG = `${ENGINE_NAME}-${WIDTH}-${LANGUAGE}`
const SHOTS = path.join(HERE, 'figures')
const RAW = path.join(HERE, 'raw')
fs.mkdirSync(SHOTS, { recursive: true })
fs.mkdirSync(RAW, { recursive: true })

const NEVER = /music\.apple\.com|itunes\.apple\.com|geo\.music\.apple\.com|js-cdn\.music\.apple\.com|api\.music\.apple\.com|open\.spotify\.com|accounts\.spotify\.com|identitytoolkit|securetoken|firestore\.googleapis|firebaseinstallations|firebaseapp\.com|web\.app|firebaseio\.com/
const SCHEMES = /^(music|musics|itms|itms-apps|spotify):/i

/** The text of a key in the language of this run, with its {placeholders} filled; a key with a plural is picked by the count. */
const D = LANGUAGE === 'pt' ? PT : EN
const say = (key, values = {}) => {
    const text = D[key] ?? D[`${key}.${values.count === 1 ? 'one' : 'other'}`]
    if (text === undefined) throw new Error(`no text for ${key}`)
    return text.replace(/\{(\w+)\}/g, (whole, name) => (name in values ? String(values[name]) : whole))
}
/** The sentences of the two reports in English that have no {placeholder} and differ in Portuguese: none may be on a Portuguese screen. */
const ENGLISH_ONLY = Object.keys(EN)
    .filter(key => /^(appleReport|exportReport|spotifyWindow\.(failure|end|refused|unchecked|retry|notCreated|empty|matched|incomplete$))/.test(key))
    .filter(key => !/\{/.test(EN[key]) && PT[key] !== EN[key] && EN[key].length > 8)
    .map(key => EN[key])

const results = []
const note = (what, ok, detail = '') => {
    results.push({ what, ok, detail: String(detail).slice(0, 600) })
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${TAG} · ${what}${detail ? '  ' + String(detail).slice(0, 240) : ''}`)
}

const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2' }
function serve() {
    const server = http.createServer((req, res) => {
        const url = new URL(req.url, 'http://x')
        if (url.pathname.startsWith('/api/')) { res.writeHead(404, { 'content-type': 'application/json' }); res.end('{}'); return }
        let file = path.join(dist, decodeURIComponent(url.pathname))
        if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(dist, url.pathname.startsWith('/assets') ? 'missing' : 'app.html')
        if (!fs.existsSync(file)) { res.writeHead(404); res.end(); return }
        res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' })
        res.end(fs.readFileSync(file))
    })
    return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve({ server, base: `http://127.0.0.1:${server.address().port}` })))
}

const PLAYLISTS = () => {
    const track = (title, appleMusicId, isrc) => ({ id: `t-${title}`, title, artist: 'Whitesnake', album: 'Lovehunter (Bonus Track Version)', duration: 200, appleMusicId, isrc })
    return [
        { id: 'g1', name: 'Lovehunter', title: 'Lovehunter', batchName: 'Mix', tracks: [track('Medicine Man', '1001', 'GBAYE7900001'), track('Long Way from Home', '1002', 'GBAYE7900002'), track('Rock N Roll Women', '1003', 'GBAYE7900003')] }
    ]
}
const CATALOG = {}
const NAMES = ['1. Unsaved Batch - Lovehunter']

/** Spotify, answered by the script. `spot.mode`: refused | down | empty | mixed | ok. Every request is written down. */
function spotifyStandIn(spot) {
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' }
    return async (route) => {
        const request = route.request()
        if (request.method() === 'OPTIONS') { await route.fulfill({ status: 204, headers: cors }); return }
        const url = new URL(request.url())
        const api = url.pathname.replace(/^\/v1/, '')
        const json = (body, status = 200) => {
            spot.calls.push(`${request.method()} ${api} -> ${status}`)
            return route.fulfill({ status, headers: { ...cors, 'content-type': 'application/json' }, body: JSON.stringify(body) })
        }
        if (spot.mode === 'refused') return json({ error: { status: 403, message: 'Check settings on developer.spotify.com/dashboard, the user may not be registered.' } }, 403)
        if (api === '/me') return json({ id: 'u1', display_name: 'Proof' })
        if (api === '/search') {
            const title = (url.searchParams.get('q') || '').match(/track:(.*?) artist:/)?.[1] || 'x'
            if (spot.mode === 'down' || (spot.mode === 'mixed' && title === 'Two')) return json({ error: { status: 500, message: 'Server error' } }, 500)
            const none = spot.mode === 'empty' || /Nowhere/.test(title)
            const id = title.replace(/\W/g, '')
            return json({ tracks: { href: request.url(), items: none ? [] : [{ uri: `spotify:track:${id}`, id, name: title, artists: [{ name: 'Artist' }] }], limit: 5, next: null, offset: 0, previous: null, total: none ? 0 : 1 } })
        }
        if (/^\/users\/u1\/playlists$/.test(api)) { spot.made += 1; return json({ id: `pl-${spot.made}`, external_urls: { spotify: `https://open.spotify.com/playlist/pl-${spot.made}` } }, 201) }
        if (/\/playlists\/[^/]+\/tracks$/.test(api)) return json({ snapshot_id: 's1' }, 201)
        return json({}, 404)
    }
}

const browser = await ENGINE.launch()
const { server, base } = await serve()

/** A fresh visit: its own context (nothing kept from another scenario), the walls, the stand-ins, the language, the playlists on the edit screen. */
async function open({ behavior = {}, spotifyMode = 'ok' } = {}) {
    const context = await browser.newContext({
        viewport: PHONE ? { width: 390, height: 844 } : { width: 1280, height: 900 },
        ...(PHONE ? { hasTouch: true, deviceScaleFactor: 2 } : {}),
        locale: 'en-US', timezoneId: 'America/Sao_Paulo', serviceWorkers: 'block', reducedMotion: 'reduce'
    })
    const spot = { calls: [], made: 0, mode: spotifyMode }
    const aborted = []
    // order: the last route registered is asked first, so the stand-in of Spotify answers before the wall
    await context.route(() => true, (route) => {
        const url = route.request().url()
        let host = ''
        try { host = new URL(url).hostname } catch { /* not an address */ }
        if (/^https?:/.test(url) && host === '127.0.0.1' && !SCHEMES.test(url)) return route.continue()
        aborted.push(url.slice(0, 80))
        return route.abort()
    })
    await context.route(NEVER, route => { aborted.push(route.request().url().slice(0, 80)); return route.abort() })
    await context.route(/^https:\/\/api\.spotify\.com\//, spotifyStandIn(spot))
    await context.addInitScript(({ recorder, behavior, language }) => {
        window.__mk = []
        window.__mkBehavior = behavior
        // eslint-disable-next-line no-eval
        eval(recorder)(window, window.__mk, window.__mkBehavior)
        try {
            localStorage.setItem('albumblender:lang', language)
            localStorage.setItem('spotify_access_token', 'proof-token')
            localStorage.setItem('spotify_expires_at', String(Date.now() + 3600000))
        } catch { /* none */ }
    }, { recorder: `(${installMusicKitRecorder.toString()})`, behavior: { catalog: CATALOG, folders: [], ...behavior }, language: LANGUAGE })
    const page = await context.newPage()
    const errors = []
    const left = []
    page.on('framenavigated', (frame) => { if (frame === page.mainFrame() && !frame.url().startsWith(base) && frame.url() !== 'about:blank') left.push(frame.url()) })
    page.on('pageerror', (e) => { if (!/^Worker Error/.test(e.message)) errors.push(e.message.slice(0, 200)) })
    page.on('console', (m) => {
        if (m.type() !== 'error') return
        if (/favicon|net::ERR|Failed to load resource|posthog|firestore|permission|identitytoolkit|auth\/|^Worker Error|Authentication issue|\[AppleMusic|\[MusicKit|\[SpotifyService\]|\[SpotifyExport|access control checks|due to access control|Could not connect|was blocked|Load failed/i.test(m.text())) return
        errors.push(m.text().slice(0, 200))
    })
    await page.goto(base + '/start', { waitUntil: 'load' })
    await page.waitForFunction(() => document.getElementById('app')?.children.length > 0 && window.router, null, { timeout: 40000 })
    await page.addStyleTag({ content: '#toast-container { visibility: hidden !important }' })
    await page.waitForTimeout(2500)
    await page.addScriptTag({ content: `window.__generated = ${PLAYLISTS.toString()}` })
    await page.waitForFunction(() => window.playlistsStore, null, { timeout: 20000 })
    await page.evaluate(() => { window.playlistsStore.setPlaylists(window.__generated(), 'sA'); window.playlistsStore.setBatchName('Mix'); window.router.navigate('/playlists') })
    await page.waitForSelector('#playlistsGrid .playlist-card, #playlistsGrid [data-phone-playlists]', { timeout: 20000 })
    await page.waitForTimeout(1000)
    return { context, page, spot, errors, left, aborted }
}

const shoot = async (page, name) => { await page.screenshot({ path: path.join(SHOTS, `${TAG}-${name}.png`), animations: 'disabled', caret: 'hide' }) }
const htmlLang = (page) => page.evaluate(() => document.documentElement.lang)

// ------------------------------------------------------------------------------------------------------------------------------
// Apple Music
// ------------------------------------------------------------------------------------------------------------------------------

/** The Apple Music export from the edit screen: the folder step, then «Export», to the report. */
async function exportToApple(page) {
    if (PHONE) {
        await page.locator('[data-phone-action="export"]').first().click()
        await page.waitForTimeout(600)
        await page.locator('[data-export="apple"]').first().click()
    } else {
        await page.locator('#exportAppleMusicBtn').first().click()
    }
    await page.waitForSelector('[data-apple-folder-step] [data-apple-export]', { timeout: 15000 })
    await page.waitForTimeout(500) // the folders are read
    await page.locator('[data-apple-export]').click()
    await page.waitForSelector('[data-apple-report]', { timeout: 30000 })
    await page.waitForTimeout(400)
}

const apple = {
    text: (page) => page.evaluate(() => document.querySelector('[data-apple-report]')?.textContent.replace(/\s+/g, ' ') ?? ''),
    heading: (page) => page.evaluate(() => document.querySelector('[data-apple-report] [data-export-heading]')?.textContent ?? ''),
    has: (page, selector) => page.evaluate((s) => !!document.querySelector(`[data-apple-report] ${s}`), selector),
    /** The result is a status region and its heading has the focus. */
    announced: (page) => page.evaluate(() => {
        const heading = document.querySelector('[data-apple-report] [data-export-heading]')
        const region = heading?.closest('[role="status"]')
        return !!region && region.getAttribute('aria-live') === 'polite' && document.activeElement === heading
    }),
    lists: (page) => page.evaluate(() => [...document.querySelectorAll('[data-apple-report] details')].map(box => box.textContent.replace(/\s+/g, ' '))),
    calls: (page) => page.evaluate(() => window.__mk.map(call => (call[0] === 'api.music' ? `${call[1]} ${call[2].replace(/\/v1\/catalog\/\w+/, '/catalog')}` : call[0]))),
    /** The window (the panel on the computer, the sheet on the phone) is inside the screen, and the page does not scroll sideways. */
    fits: (page) => page.evaluate(() => {
        const report = document.querySelector('[data-apple-report]')
        const panel = (report?.closest('.app-modal__panel') || report?.closest('.sheet') || report)?.getBoundingClientRect()
        const inner = report?.getBoundingClientRect()
        return !!panel && panel.left >= -0.5 && panel.right <= window.innerWidth + 0.5 && inner.left >= panel.left - 0.5 && inner.right <= panel.right + 0.5 &&
            document.documentElement.scrollWidth <= window.innerWidth + 0.5
    })
}

const NOT_FOUND = [say('appleReport.notFound', { count: 5 }).replace(/^5 /, ''), say('appleReport.empty'), say('appleReport.failure.notFound')]
const saysNotFound = (text) => NOT_FOUND.some(words => text.includes(words)) || /not found|não encontrad/i.test(text)

async function appleScenario(name, label, behavior, check) {
    const side = await open({ behavior })
    const { page } = side
    try {
        await exportToApple(page)
        const text = await apple.text(page)
        // before anything is pressed: the focus is where the report put it
        note(`${label} · the result is a status region and its heading has the focus`, await apple.announced(page))
        await check({ page, text, heading: await apple.heading(page), calls: await apple.calls(page) })
        note(`${label} · the window fits the screen, no sideways scroll`, await apple.fits(page))
        note(`${label} · the page speaks ${LANGUAGE}`, (await htmlLang(page)) === (LANGUAGE === 'pt' ? 'pt-BR' : 'en'), await htmlLang(page))
        if (LANGUAGE === 'pt') {
            const english = ENGLISH_ONLY.filter(words => text.includes(words))
            note(`${label} · no English sentence of the report on a Portuguese screen`, english.length === 0, english.join(' | '))
        }
    } catch (error) {
        note(`${label} · the run itself`, false, error.message.split('\n')[0])
        await shoot(page, `apple-${name}-broken`).catch(() => {})
    }
    note(`${label} · no page error`, side.errors.length === 0, side.errors.join(' | '))
    note(`${label} · the page never left the site`, side.left.length === 0, side.left.join(' | '))
    const calls = await apple.calls(page).catch(() => [])
    fs.writeFileSync(path.join(RAW, `${TAG}-apple-${name}.json`), JSON.stringify({ scenario: name, musicKit: calls, aborted: [...new Set(side.aborted)] }, null, 1))
    note(`${label} · the real MusicKit and Apple were never reached`, !side.aborted.some(url => /apple\.com/.test(url)), side.aborted.filter(url => /apple\.com/.test(url)).join(' | '))
    await side.context.close()
}

const searches = (calls) => calls.filter(call => /^GET \/catalog\/search/.test(call)).length
const creations = (calls) => calls.filter(call => call === 'POST /v1/me/library/playlists').length


const side = await open({ behavior: { storefront: 'br', delayMs: 120, notSold: [], isrcCatalog: {} } })
try {
    const { page } = side
    if (PHONE) {
        await page.locator('[data-phone-action="export"]').first().click()
        await page.waitForTimeout(600)
        await page.locator('[data-export="apple"]').first().click()
    } else {
        await page.locator('#exportAppleMusicBtn').first().click()
    }
    await page.waitForSelector('[data-apple-folder-step] [data-apple-export]', { timeout: 15000 })
    await page.waitForTimeout(500)
    await page.locator('[data-apple-export]').click()
    await page.waitForSelector('[data-apple-export-bar]', { timeout: 15000 })
    const seen = []
    for (let i = 0; i < 40 && seen.length < 3; i += 1) {
        const now = await page.evaluate(() => ({ text: document.querySelector('[data-apple-export]')?.textContent ?? '', value: document.querySelector('[data-apple-export-bar]')?.getAttribute('aria-valuenow') }))
        if (now.value && !seen.some(one => one.value === now.value)) seen.push(now)
        await page.waitForTimeout(40)
    }
    await shoot(page, 'apple-progress')
    note('apple progress · the button counts the tracks («N de 3» / «N of 3»)', seen.some(one => /\b[0-3]\b.*\b3\b/.test(one.text)), JSON.stringify(seen))
    note('apple progress · the bar moves while the export runs', new Set(seen.map(one => one.value)).size >= 2, JSON.stringify(seen))
    await page.waitForSelector('[data-apple-report]', { timeout: 30000 })
    note('apple progress · the bar is gone with the report', !(await page.$('[data-apple-export-bar]')))
} catch (error) {
    note('apple progress · the run itself', false, error.message.split('\n')[0])
}
note('apple progress · no page error', side.errors.length === 0, side.errors.join(' | '))
await side.context.close()

await browser.close()
server.close()
const failed = results.filter(r => !r.ok)
fs.writeFileSync(path.join(RAW, `browser-proof-${TAG}.json`), JSON.stringify({ tag: TAG, passed: results.length - failed.length, failed: failed.length, results }, null, 1))
console.log(`\n${TAG}: ${results.length - failed.length} passed, ${failed.length} failed`)
process.exit(failed.length ? 1 : 0)
