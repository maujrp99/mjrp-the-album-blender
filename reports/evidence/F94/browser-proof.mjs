// F94 (REQ-01 to REQ-04): the browser proof of the passage between the screens, the way «C», on the BUILT site.
//
//   ENGINE=chromium|webkit WIDTH=1280|390 MOTION=full|reduce [VT=off] node reports/evidence/F94/browser-proof.mjs <dist>
//
// What the page is given:
//  * the built site, by a small static server on 127.0.0.1 (fallback to app.html, as the hosting answers a deep route); the language is Portuguese
//    (the person's stored choice, `albumblender:lang`), the one the owner reads;
//  * every other host ABORTED: Apple Music (music.apple.com, itunes, js-cdn, api.music), Spotify (open, accounts, api), the production Firebase
//    (identitytoolkit, securetoken, firestore, installations, hosting) and anything else; any address that is not http(s) to 127.0.0.1
//    (music://, itms://, spotify:) too. No app of this machine is opened or controlled; no key or password is read or typed;
//  * a slow screen and a failed one are made inside the page, by wrapping the route's own factory (window.router): the wait, or the error the
//    router reads as «no connection», comes before the real screen file is asked for. The passage does not know where a wait comes from;
//  * VT=off takes the browser's view transitions away before the app loads: the way A (only fading) is what is left.
// It checks, at each step, what the page is doing (the view transition's animations and their timing, the animations on #app, the row of fire
// that travels and its 280 ms, the classes of the bars, the skeleton, the focus, the words a screen reader is given) and takes figures.
// What it does not prove: the album window growing out of a cover (no album can be shown without the database: proved by
// test/ui/albumWindow/growFromCover.test.ts), the «new version» notice (it loads the page again: proved by test/router.offline.test.js), and
// Safari's own swipe back on an iPhone.
import { chromium, webkit } from '@playwright/test'
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'

const [dist] = process.argv.slice(2)
if (!dist || !fs.existsSync(path.join(dist, 'app.html'))) throw new Error('give the folder of the built site')
const HERE = path.dirname(new URL(import.meta.url).pathname)
const ENGINE_NAME = process.env.ENGINE === 'webkit' ? 'webkit' : 'chromium'
const ENGINE = ENGINE_NAME === 'webkit' ? webkit : chromium
const WIDTH = process.env.WIDTH === '390' ? 390 : 1280
const PHONE = WIDTH === 390
const REDUCE = process.env.MOTION === 'reduce'
const NO_VT = process.env.VT === 'off'
const TAG = `${ENGINE_NAME}-${WIDTH}-${REDUCE ? 'reduce' : 'full'}${NO_VT ? '-no-vt' : ''}`
const SHOTS = path.join(HERE, 'figures')
const RAW = path.join(HERE, 'raw')
fs.mkdirSync(SHOTS, { recursive: true })
fs.mkdirSync(RAW, { recursive: true })

const NEVER = /music\.apple\.com|itunes\.apple\.com|apple\.com|spotify\.com|identitytoolkit|securetoken|firestore\.googleapis|firebaseinstallations|firebaseapp\.com|web\.app|firebaseio\.com/
const SCHEMES = /^(music|musics|itms|itms-apps|spotify):/i

const results = []
const note = (what, ok, detail = '') => {
    results.push({ what, ok: Boolean(ok), detail: String(detail).slice(0, 600) })
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${TAG} · ${what}${detail !== '' ? '  ' + String(detail).slice(0, 240) : ''}`)
}

const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' }
function serve() {
    const server = http.createServer((req, res) => {
        const url = new URL(req.url, 'http://x')
        if (url.pathname.startsWith('/api/')) { res.writeHead(404, { 'content-type': 'application/json' }); res.end('{}'); return }
        let file = path.join(dist, decodeURIComponent(url.pathname))
        if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(dist, url.pathname.startsWith('/assets') ? 'missing' : 'app.html')
        if (!fs.existsSync(file)) { res.writeHead(404); res.end(); return }
        res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' })
        res.end(req.method === 'HEAD' ? undefined : fs.readFileSync(file))
    })
    return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve({ server, base: `http://127.0.0.1:${server.address().port}` })))
}

const browser = await ENGINE.launch()
const { server, base } = await serve()
const context = await browser.newContext({
    viewport: PHONE ? { width: 390, height: 844 } : { width: 1280, height: 900 },
    ...(PHONE ? { hasTouch: true, deviceScaleFactor: 2 } : {}),
    locale: 'pt-BR', timezoneId: 'America/Sao_Paulo', serviceWorkers: 'block', reducedMotion: REDUCE ? 'reduce' : 'no-preference'
})
const aborted = []
await context.route(() => true, (route) => {
    const url = route.request().url()
    let host = ''
    try { host = new URL(url).hostname } catch { /* not an address */ }
    if (/^https?:/.test(url) && host === '127.0.0.1' && !SCHEMES.test(url)) return route.continue()
    aborted.push(url.slice(0, 90))
    return route.abort()
})
await context.route(NEVER, route => { aborted.push(route.request().url().slice(0, 90)); return route.abort() })
await context.addInitScript(({ noVt }) => {
    try { localStorage.setItem('albumblender:lang', 'pt') } catch { /* none */ }
    if (noVt) { delete Document.prototype.startViewTransition; delete document.startViewTransition }
    // every element ever put at #globalProgress (the orange line) is written down: it must never come
    window.__orangeLine = 0
    new MutationObserver(() => { if (document.getElementById('globalProgress')) window.__orangeLine += 1 }).observe(document, { childList: true, subtree: true })
}, { noVt: NO_VT })

const page = await context.newPage()
const errors = []
const left = []
page.on('framenavigated', (frame) => { if (frame === page.mainFrame() && !frame.url().startsWith(base) && frame.url() !== 'about:blank') left.push(frame.url()) })
page.on('pageerror', (e) => { if (!/^Worker Error/.test(e.message)) errors.push(e.message.slice(0, 200)) })
page.on('console', (m) => {
    if (m.type() !== 'error') return
    // the walls of this proof: the login, the database and the fonts are aborted on purpose
    if (/favicon|net::ERR|Failed to load resource|posthog|firestore|firebase|permission|identitytoolkit|auth\/|^Worker Error|Authentication issue|access control checks|due to access control|Could not connect|was blocked|Load failed|offline \(proof\)|\[Router\] Render failed/i.test(m.text())) return
    errors.push(m.text().slice(0, 200))
})

const shoot = async (name) => { await page.screenshot({ path: path.join(SHOTS, `${TAG}-${name}.jpg`), type: 'jpeg', quality: 70, caret: 'hide' }) }
const stop = (href) => (PHONE ? `#phone-tabbar a.stop[href="${href}"]` : `#top-menu-bar a.stop[href="${href}"]`)
const barRow = PHONE ? '#phone-tabbar .eqbar:not(.eqtravel)' : '#top-menu-bar .eqbar:not(.eqtravel)'

/** What moves right after a touch: sampled inside the page, a few frames after the click. */
const touchAndSample = (href, after = 40) => page.evaluate(async ({ selector, after, row }) => {
    document.querySelector(selector).click()
    const atTouch = { held: !!document.querySelector('#app .screen-held'), skeleton: !!document.querySelector('#app .screen-skeleton') }
    // the view transition starts a frame or two after the touch: every animation seen in the first 300 ms is written down
    const seen = new Map()
    const started = performance.now()
    let atAfter = null
    while (performance.now() - started < Math.max(after, window.__sampleMs ?? 300)) {
        await new Promise(resolve => requestAnimationFrame(resolve))
        for (const a of document.getAnimations()) seen.set(a, true)
        if (!atAfter && performance.now() - started >= after) atAfter = { held: !!document.querySelector('#app .screen-held'), skeleton: !!document.querySelector('#app .screen-skeleton'), passage: document.documentElement.classList.contains('screen-passage') }
    }
    const all = [...seen.keys()]
    const timing = (a) => { const t = a.effect?.getTiming?.() ?? {}; return { pseudo: a.effect?.pseudoElement ?? null, target: a.effect?.target?.id || a.effect?.target?.className || null, duration: t.duration, delay: t.delay, easing: t.easing, name: a.animationName ?? null } }
    const travel = document.querySelector('.eqbar.eqtravel')
    return {
        passageClass: document.documentElement.classList.contains('screen-passage'),
        transitionAnimations: all.filter(a => a.effect?.pseudoElement).map(timing),
        appAnimations: all.filter(a => a.effect?.target?.id === 'app').map(timing),
        travel: all.filter(a => a.effect?.target?.classList?.contains('eqtravel')).map(timing),
        atAfter,
        atTouch,
        stopLit: document.querySelector('a.stop.cur')?.getAttribute('href') ?? null,
        rowClass: document.querySelector(row)?.className ?? null
    }
}, { selector: stop(href), after, row: barRow })

/** The page at rest after a passage: first the passage ends (no transition, no fire row, no copy, no skeleton; up to 8 s, the machine may be slow), then it is read. */
const settled = async () => {
    await page.waitForFunction(() => !document.documentElement.classList.contains('screen-passage') && !document.querySelector('.eqbar.eqtravel') && !document.querySelector('#app .screen-held') && !document.querySelector('#app .screen-skeleton') && (document.getElementById('app').getAnimations?.() ?? []).length === 0, null, { timeout: 8000 }).catch(() => { })
    await page.waitForTimeout(300)
    return readPage()
}
const readPage = () => page.evaluate(({ row }) => {
    // what the passage moves: the view transition, #app, the row of fire (a screen's own entrance animations are not the passage's)
    const moving = document.getAnimations().filter(a => a.playState === 'running' && (a.effect?.pseudoElement || a.effect?.target?.id === 'app' || a.effect?.target?.classList?.contains('eqtravel')))
    return {
        title: document.querySelector('#app h1')?.textContent?.trim() ?? null,
        // the title shown takes the focus; a screen whose title is hidden (the phone's Albums: the top bar names it) takes it itself
        focusOnTitle: (() => { const shown = [...document.querySelectorAll('#app h1')].find(h => h.getClientRects().length > 0); return document.activeElement === (shown ?? document.getElementById('app')) })(),
        focus: document.activeElement?.tagName,
        announced: document.getElementById('screen-announcer')?.textContent ?? null,
        held: !!document.querySelector('#app .screen-held'),
        skeleton: !!document.querySelector('#app .screen-skeleton'),
        passageClass: document.documentElement.classList.contains('screen-passage'),
        stillMoving: moving.map(a => a.effect?.pseudoElement || a.effect?.target?.id || a.effect?.target?.className),
        rowClass: document.querySelector(row)?.className ?? null,
        travel: !!document.querySelector('.eqbar.eqtravel'),
        noSideways: document.documentElement.scrollWidth <= window.innerWidth + 0.5,
        orangeLine: window.__orangeLine + (document.getElementById('globalProgress') ? 1 : 0)
    }
}, { row: barRow })

try {
    await page.goto(base + '/albums', { waitUntil: 'load' })
    await page.waitForFunction(() => document.getElementById('app')?.children.length > 0 && window.router && document.querySelector('#app h1'), null, { timeout: 40000 })
    await page.addStyleTag({ content: '#toast-container { visibility: hidden !important }' })
    await page.waitForTimeout(2500)
    // the slow screen and the failed one: the route's own factory, wrapped in the page
    await page.evaluate(() => {
        window.__proof = {}
        for (const address of ['/albums', '/blend', '/inventory', '/saved-playlists', '/start']) {
            const route = window.router.routes.get(address)
            const real = route.viewFactory
            route.viewFactory = async () => {
                const ask = window.__proof[address] || {}
                if (ask.delay) await new Promise(resolve => setTimeout(resolve, ask.delay))
                if (ask.fail) throw Object.assign(new Error('offline (proof)'), { code: 'screen-load-timeout' })
                return real()
            }
        }
    })
    const first = await settled()
    note('the first screen: Álbuns, and the focus is not moved on the first screen of a visit', /séries de álbuns/i.test(first.title ?? '') && !first.focusOnTitle, JSON.stringify(first))

    // 1 · change of screen, Álbuns → Mistura (^f94-screen-change): every animation of the first 800 ms is written down (the machine may be slow)
    await page.evaluate(() => { window.__sampleMs = 800 })
    const change = await touchAndSample('/blend')
    await page.evaluate(() => { window.__sampleMs = 300 })
    fs.writeFileSync(path.join(RAW, `${TAG}-1-change.json`), JSON.stringify(change, null, 1))
    note('change · the stop touched lights at once', change.stopLit === '/blend', change.stopLit)
    if (REDUCE) {
        note('change · reduce motion: no view transition, nothing on #app, no fire running (REQ-03)', !change.passageClass && change.transitionAnimations.length === 0 && change.appAnimations.length === 0 && change.travel.length === 0, JSON.stringify(change))
    } else if (NO_VT) {
        note('change · without view transitions, the way A: #app fades out in 100 ms and in in 200 ms', change.appAnimations.some(a => a.duration === 100) && change.appAnimations.some(a => a.duration === 200) && change.transitionAnimations.length === 0, JSON.stringify(change.appAnimations))
        note('change · the fire of the bar runs to the new stop in 280 ms', change.travel?.some(a => a.duration === 280), JSON.stringify(change.travel))
    } else {
        const old = change.transitionAnimations.find(a => /view-transition-old\(app-screen\)/.test(a.pseudo))
        const neu = change.transitionAnimations.find(a => /view-transition-new\(app-screen\)/.test(a.pseudo))
        note('change · a view transition of #app: the screen of now out in 90 ms', old?.duration === 90, JSON.stringify(change.transitionAnimations))
        note('change · the new screen in 210 ms, after 90 ms', neu?.duration === 210 && neu?.delay === 90, JSON.stringify(neu))
        note('change · the fire of the bar runs to the new stop in 280 ms', change.travel?.some(a => a.duration === 280), JSON.stringify(change.travel))
    }
    const atBlend = await settled()
    note('change · Mistura arrived: its title, the focus on it, its name said to a screen reader', /Mistura/.test(atBlend.title ?? '') && atBlend.focusOnTitle && atBlend.announced === 'Mistura', JSON.stringify(atBlend))
    note('change · nothing left moving or held (no copy, no transition, no fire row)', !atBlend.held && !atBlend.passageClass && atBlend.stillMoving.length === 0 && !atBlend.travel, JSON.stringify(atBlend))
    await shoot('1-blend')

    // 2 · back, Mistura → Álbuns (^f94-screen-back)
    const back = await page.evaluate(async () => { history.back(); await new Promise(r => setTimeout(r, 40)); const t = document.querySelector('.eqbar.eqtravel'); return { travel: t ? t.getAnimations().map(a => a.effect.getKeyframes().map(k => k.clipPath)) : null, passage: document.documentElement.classList.contains('screen-passage') } })
    if (!REDUCE) note('back · the fire runs back, from Mistura to Álbuns', back.travel?.[0]?.[0]?.includes('40%') || back.travel?.[0]?.[0]?.includes('40'), JSON.stringify(back))
    else note('back · reduce motion: nothing runs', !back.travel && !back.passage, JSON.stringify(back))
    const atAlbums = await settled()
    note('back · Álbuns arrived, the focus on its title', /séries de álbuns/i.test(atAlbums.title ?? '') && atAlbums.focusOnTitle, JSON.stringify(atAlbums))

    // 3 · a slow screen, Álbuns → Acervo, 2.4 s (^f94-screen-waiting): the skeleton, the bars waiting, never the orange line
    await page.evaluate(() => { window.__proof['/inventory'] = { delay: 4000 } })
    const slow = await touchAndSample('/inventory', 60)
    note('slow · at the touch: the screen of now stays (an inert copy), no skeleton yet', !slow.atTouch?.skeleton && slow.atTouch?.held, JSON.stringify(slow.atTouch))
    await page.waitForFunction(() => document.querySelector('#app .screen-skeleton') && !document.querySelector('.eqbar.eqtravel') && !document.documentElement.classList.contains('screen-passage') && (document.getElementById('app').getAnimations?.() ?? []).length === 0, null, { timeout: 3000 }).catch(() => { })
    await page.waitForFunction(() => /Carregando/.test(document.getElementById('screen-announcer')?.textContent ?? ''), null, { timeout: 2000 }).catch(() => { })
    const waiting = await page.evaluate(({ row }) => {
        const bar = document.querySelector(`${row} i.on`)
        return {
            title: document.querySelector('#app .screen-skeleton__title')?.textContent,
            words: document.querySelector('#app .screen-skeleton__wait')?.textContent,
            blocks: document.querySelectorAll('#app .screen-skeleton__row, #app .screen-skeleton__cover').length,
            busy: document.querySelector('#app .screen-skeleton')?.getAttribute('aria-busy'),
            rowClass: document.querySelector(row)?.className,
            barAnimation: bar ? getComputedStyle(bar).animationName : null,
            announced: document.getElementById('screen-announcer')?.textContent ?? null,
            topBar: document.querySelector('#phone-topbar .phone-topbar__title, #phone-topbar h1, #phone-topbar [data-screen-name]')?.textContent?.trim() ?? null,
            orangeLine: window.__orangeLine + (document.getElementById('globalProgress') ? 1 : 0)
        }
    }, { row: barRow })
    fs.writeFileSync(path.join(RAW, `${TAG}-3-waiting.json`), JSON.stringify(waiting, null, 1))
    note('slow · the skeleton: the real title «Minha coleção», «Carregando…», still blocks', waiting.title === 'Minha coleção' && waiting.words === 'Carregando…' && waiting.blocks > 0 && waiting.busy === 'true', JSON.stringify(waiting))
    note('slow · a screen reader hears «Carregando Acervo»', waiting.announced === 'Carregando Acervo', waiting.announced)
    if (PHONE) note('slow · the top bar of the phone names the screen on its way, «Acervo»', waiting.topBar === 'Acervo', waiting.topBar)
    note(REDUCE ? 'slow · reduce motion: the bars of the stretch stay still (REQ-03)' : 'slow · the lit stretch of the bars moves («esperando»)', /waiting/.test(waiting.rowClass ?? '') && (REDUCE ? waiting.barAnimation === 'none' : waiting.barAnimation === 'eqb'), JSON.stringify({ rowClass: waiting.rowClass, barAnimation: waiting.barAnimation }))
    note('slow · the orange line never comes', waiting.orangeLine === 0, waiting.orangeLine)
    await shoot('3-skeleton')
    const atInventory = await settled()
    note('slow · the screen took the place of the skeleton, the focus on its title; the bars rest', /coleção/i.test(atInventory.title ?? '') && atInventory.focusOnTitle && !atInventory.skeleton && !/waiting/.test(atInventory.rowClass ?? '') && atInventory.stillMoving.length === 0, JSON.stringify(atInventory))
    await shoot('3-inventory')

    // 4 · a failed screen, Acervo → Playlists (^f94-screen-failed): «Sem conexão», the bars flat, nothing stuck; «Tentar de novo» brings it
    await page.evaluate(() => { window.__proof['/saved-playlists'] = { delay: 400, fail: true } })
    await touchAndSample('/saved-playlists', 10)
    await page.waitForFunction(() => document.querySelector('#app [role="alert"]') && !document.documentElement.classList.contains('screen-passage') && (document.getElementById('app').getAnimations?.() ?? []).length === 0, null, { timeout: 8000 }).catch(() => { })
    await page.waitForTimeout(200)
    const failed = await page.evaluate(({ row }) => ({
        alert: document.querySelector('#app [role="alert"]')?.textContent?.replace(/\s+/g, ' ').trim(),
        retry: !!document.querySelector('#app [data-action="retry-screen"]'),
        rowClass: document.querySelector(row)?.className,
        moving: document.getAnimations().filter(a => a.playState === 'running' && (a.effect?.pseudoElement || a.effect?.target?.id === 'app' || a.effect?.target?.classList?.contains('eqtravel'))).length,
        passage: document.documentElement.classList.contains('screen-passage')
    }), { row: barRow })
    fs.writeFileSync(path.join(RAW, `${TAG}-4-failed.json`), JSON.stringify(failed, null, 1))
    note('failed · «Sem conexão», today\'s words, with «Tentar de novo»', /Sem conexão/.test(failed.alert ?? '') && /Tentar de novo/.test(failed.alert ?? '') && failed.retry, failed.alert)
    note('failed · the bars of the stretch go flat; no animation stuck in the middle (REQ-04)', /flat/.test(failed.rowClass ?? '') && failed.moving === 0 && !failed.passage, JSON.stringify(failed))
    await shoot('4-failed')
    await page.evaluate(() => { window.__proof['/saved-playlists'] = {} })
    await page.click('#app [data-action="retry-screen"]')
    await page.waitForFunction(() => /playlists/i.test(document.querySelector('#app h1')?.textContent ?? ''), null, { timeout: 8000 }).catch(() => { })
    const retried = await settled()
    note('failed · «Tentar de novo» brings the screen, the bars rest', /playlists/i.test(retried.title ?? '') && !/flat/.test(retried.rowClass ?? ''), JSON.stringify(retried))

    // 5 · two touches in a row, Playlists → Acervo (slow) and at once Mistura (^f94-interrupted): the last touch wins, nothing is stuck
    await page.evaluate(() => { window.__proof['/inventory'] = { delay: 1500 } })
    await touchAndSample('/inventory', 60)
    const second = await touchAndSample('/blend', 30)
    await page.waitForTimeout(2000) // the slow screen's own wait (1.5 s) is over: had it drawn, it would be here
    const afterTwo = await settled()
    fs.writeFileSync(path.join(RAW, `${TAG}-5-two-touches.json`), JSON.stringify({ second, afterTwo }, null, 1))
    note('two touches · the last touch wins: Mistura, and the slow Acervo never draws over it', /Mistura/.test(afterTwo.title ?? '') && !afterTwo.skeleton && !afterTwo.held, JSON.stringify(afterTwo))
    note('two touches · nothing left moving, no transition left open (REQ-04)', afterTwo.stillMoving.length === 0 && !afterTwo.passageClass && !afterTwo.travel, JSON.stringify(afterTwo.stillMoving))
    note('two touches · the stop of the last touch is the lit one', (await page.evaluate(() => document.querySelector('a.stop.cur')?.getAttribute('href'))) === '/blend')

    // 6 · the sheet of the phone rises in 280 ms and falls in 200 ms, with the curves of the screens (REQ-02, ^f94-sheet-open-close)
    if (PHONE) {
        await page.click('#phoneMenuBtn')
        await page.waitForTimeout(60)
        const rise = await page.evaluate(() => { const p = document.querySelector('.sheet .sheet__panel'); const s = p && getComputedStyle(p); return s ? { name: s.animationName, duration: s.animationDuration, easing: s.animationTimingFunction } : null })
        note(REDUCE ? 'sheet · reduce motion: the sheet does not slide' : 'sheet · the sheet rises in 280 ms with the curve of what travels', REDUCE ? rise?.name === 'none' : rise?.duration === '0.28s' && /0\.3, 0, 0, 1/.test(rise?.easing ?? ''), JSON.stringify(rise))
        await page.waitForTimeout(400)
        await shoot('6-sheet')
        await page.keyboard.press('Escape')
        await page.waitForTimeout(20)
        const fall = await page.evaluate(() => { const p = document.querySelector('.sheet--closing .sheet__panel'); const s = p && getComputedStyle(p); return s ? { name: s.animationName, duration: s.animationDuration, easing: s.animationTimingFunction } : null })
        if (!REDUCE) note('sheet · it falls in 200 ms', fall?.duration === '0.2s' && /0\.3, 0, 1, 1/.test(fall?.easing ?? ''), JSON.stringify(fall))
        await page.waitForTimeout(400)
        note('sheet · gone after it fell', (await page.evaluate(() => document.querySelectorAll('.sheet').length)) === 0)
    }

    const end = await settled()
    note('the page never scrolls sideways', end.noSideways)
    note('the orange line never came in the whole run', end.orangeLine === 0, end.orangeLine)
} catch (error) {
    note('the run itself', false, error.message.split('\n')[0])
    await shoot('broken').catch(() => { })
}
note('no error in the console, no page error', errors.length === 0, errors.join(' | '))
note('the page never left the site', left.length === 0, left.join(' | '))
note('Apple Music, Spotify and the production Firebase were never reached (every ask aborted)', aborted.every(url => NEVER.test(url) || !/^https?:\/\/127\.0\.0\.1/.test(url)), [...new Set(aborted.map(url => url.replace(/\?.*$/, '')))].slice(0, 8).join(' | '))
fs.writeFileSync(path.join(RAW, `${TAG}-results.json`), JSON.stringify({ tag: TAG, results, aborted: [...new Set(aborted.map(url => url.replace(/\?.*$/, '')))] }, null, 1))
const failedCount = results.filter(r => !r.ok).length
console.log(`${TAG}: ${results.length - failedCount} passed, ${failedCount} failed`)
await context.close()
await browser.close()
server.close()
process.exit(failedCount ? 1 : 0)
