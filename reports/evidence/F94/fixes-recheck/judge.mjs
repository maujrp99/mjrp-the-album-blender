// F94 · the independent visual recheck (the judge, not the builder): the passage between the screens of the BUILT site against the approved way C
// (docs/specs/info-arch.md § Protótipos aprovados «Transições entre as telas (F94) · v1 · C»; design/proposals/f94-transitions/prototype-v1.html,
// M.c and SPEC.c).
//
//   ENGINE=chromium|webkit WIDTH=1280|390 MOTION=full|reduce [VT=off] node reports/evidence/F94/recheck/judge.mjs <dist>
//
// Two kinds of evidence, both taken here and not read from the builder's proof:
//  * the real clock: every animation frame for a while after a touch is sampled inside the page (requestAnimationFrame), with what is drawn
//    (the held copy, the skeleton, the title, the opacity of #app, the clip of the travelling fire, the class of the bars, the focus) and every
//    animation alive (its target or pseudo-element, its timing, when it was first seen and when it finished, measured from the touch);
//  * the frames at fixed ms: the same touch again, the animations of the passage paused at t ms of their own clock, then a picture.
// And, first, the way in from the entry page (/home, a page of its own) to the app: every text the page shows while it loads (UAT-324).
//
// SAFETY: every request that is not http to 127.0.0.1 is aborted (Apple Music, iTunes, Spotify, every Firebase host, every other host, and every
// scheme that is not http: music://, itms://, spotify:). No key, no password, no account; the albums are a world put in the page's own stores
// (the seam of reports/evidence/F83/wave-6c). No app of this machine is opened.
import { chromium, webkit } from '@playwright/test'
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'

const [dist] = process.argv.slice(2)
if (!dist || !fs.existsSync(path.join(dist, 'app.html'))) throw new Error('give the folder of the built site')
const HERE = path.dirname(new URL(import.meta.url).pathname)
const ENGINE_NAME = process.env.ENGINE === 'webkit' ? 'webkit' : 'chromium'
const WIDTH = process.env.WIDTH === '390' ? 390 : 1280
const PHONE = WIDTH === 390
const REDUCE = process.env.MOTION === 'reduce'
const NO_VT = process.env.VT === 'off'
const TAG = `${ENGINE_NAME}-${WIDTH}-${REDUCE ? 'reduce' : 'full'}${NO_VT ? '-novt' : ''}`
const FRAMES = path.join(HERE, 'frames')
const RAW = path.join(HERE, 'raw')
fs.mkdirSync(FRAMES, { recursive: true })
fs.mkdirSync(RAW, { recursive: true })

const out = { tag: TAG, checks: [], data: {} }
const check = (what, ok, detail = '') => { out.checks.push({ what, ok: Boolean(ok), detail: String(detail).slice(0, 600) }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${TAG} · ${what}${detail !== '' ? '  ' + String(detail).slice(0, 260) : ''}`) }
// the curve of an animation: a CSS animation carries it on its keyframes (the effect's own is linear); written short, «.3» for «0.3»
const ez = (a) => String((a?.easing === 'linear' || !a?.easing) && a?.from?.easing ? a.from.easing : a?.easing).replace(/\s/g, '').replace(/(^|[(,])0\./g, '$1.')
const near = (value, target, tol) => typeof value === 'number' && Math.abs(value - target) <= tol

const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' }
// the hosting's rewrites (firebase.json): /home is the entry page (index.html), every other address the app (app.html)
function serve() {
    const server = http.createServer((req, res) => {
        const url = new URL(req.url, 'http://x')
        if (url.pathname.startsWith('/api/')) { res.writeHead(404, { 'content-type': 'application/json' }); res.end('{}'); return }
        let file = url.pathname === '/home' ? path.join(dist, 'index.html') : path.join(dist, decodeURIComponent(url.pathname))
        if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(dist, url.pathname.startsWith('/assets') ? 'missing' : 'app.html')
        if (!fs.existsSync(file)) { res.writeHead(404); res.end(); return }
        res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' })
        res.end(fs.readFileSync(file))
    })
    return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve({ server, base: `http://127.0.0.1:${server.address().port}` })))
}

const browser = await (ENGINE_NAME === 'webkit' ? webkit : chromium).launch()
const { server, base } = await serve()
const context = await browser.newContext({
    viewport: PHONE ? { width: 390, height: 844 } : { width: 1280, height: 800 },
    ...(PHONE ? { hasTouch: true, isMobile: ENGINE_NAME === 'chromium' } : {}),
    locale: 'pt-BR', timezoneId: 'America/Sao_Paulo', serviceWorkers: 'block', reducedMotion: REDUCE ? 'reduce' : 'no-preference'
})
const aborted = new Set()
await context.route(() => true, (route) => {
    const url = route.request().url()
    let u = null
    try { u = new URL(url) } catch { /* not an address */ }
    if (u && u.protocol === 'http:' && u.hostname === '127.0.0.1') return route.continue()
    aborted.add(u ? (u.hostname || u.protocol) : url.slice(0, 20))
    return route.abort()
})
await context.addInitScript(({ noVt }) => {
    try { localStorage.setItem('albumblender:lang', 'pt') } catch { /* none */ }
    if (noVt) { delete Document.prototype.startViewTransition; delete document.startViewTransition }
    window.__orange = []
    // every text of a «loading» kind the page ever shows, from the first byte parsed (UAT-324), kept across the page load in sessionStorage
    const t0 = performance.now()
    const seen = []
    const look = () => {
        const text = document.body ? document.body.innerText || '' : (document.documentElement.textContent || '')
        const hit = text.match(/Loading\.\.\.|Carregando\.\.\.|Loading…|Carregando…/g)
        if (hit) seen.push({ t: Math.round(performance.now() - t0), hit: [...new Set(hit)], where: location.pathname })
        const line = document.querySelector('#globalProgress, .progress-bar-container, .progress-bar')
        if (line) window.__orange.push(line.id || line.className)
    }
    new MutationObserver(look).observe(document, { childList: true, subtree: true, characterData: true })
    const loop = () => { look(); if (performance.now() - t0 < 4000) requestAnimationFrame(loop) }
    requestAnimationFrame(loop)
    addEventListener('pagehide', () => { try { sessionStorage.setItem('judge:loading:' + location.pathname, JSON.stringify(seen.slice(0, 20))) } catch { /* none */ } })
    window.__loadingSeen = () => seen.slice(0, 20)
}, { noVt: NO_VT })

// the recorder: every frame for `ms` after `act()` runs inside the page
await context.addInitScript(() => {
    window.__record = (ms, act, bar) => new Promise((resolve) => {
        const t0 = performance.now()
        const frames = []
        const anims = new Map()
        const describe = (a, t) => {
            const effect = a.effect
            const target = effect?.target
            const timing = effect?.getTiming?.() ?? {}
            const r = { first: Math.round(t), name: a.animationName ?? '', pseudo: effect?.pseudoElement ?? '', target: target ? (target.id ? '#' + target.id : String(target.className?.baseVal ?? target.className ?? target.tagName).slice(0, 50)) : '', duration: timing.duration, delay: timing.delay, easing: timing.easing, finished: null, state: a.playState }
            try {
                const kf = effect?.getKeyframes?.() ?? []
                const pick = (k) => k && { opacity: k.opacity, transform: k.transform, clipPath: k.clipPath ?? k['clip-path'], easing: k.easing }
                r.from = pick(kf[0]); r.to = pick(kf[kf.length - 1])
            } catch { /* none */ }
            a.finished?.then(() => { r.finished = Math.round(performance.now() - t0) }, () => { r.finished = 'cancelled@' + Math.round(performance.now() - t0) })
            return r
        }
        const tick = () => {
            const t = performance.now() - t0
            const app = document.getElementById('app')
            const travel = document.querySelector(bar + ' .eqbar.eqtravel')
            const row = document.querySelector(bar + ' .eqbar:not(.eqtravel)')
            const active = document.activeElement
            frames.push({
                t: Math.round(t),
                held: Boolean(app.querySelector('.screen-held')),
                skeleton: Boolean(app.querySelector('.screen-skeleton')),
                h1: (app.querySelector('.screen-skeleton__title, h1')?.textContent ?? '').trim().slice(0, 40),
                wait: (app.querySelector('.screen-skeleton__wait')?.textContent ?? '').trim(),
                text: (app.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 90),
                vt: document.documentElement.classList.contains('screen-passage'),
                appOpacity: getComputedStyle(app).opacity,
                fire: travel ? getComputedStyle(travel).clipPath : null,
                bar: row ? row.className : null,
                barMoving: row ? [...row.querySelectorAll('i.on')].filter(i => i.getAnimations().some(x => x.playState === 'running')).length : 0,
                focus: active ? `${active.tagName}${active.id ? '#' + active.id : ''}:${(active.textContent ?? '').trim().slice(0, 30)}` : null
            })
            for (const a of document.getAnimations()) {
                const target = a.effect?.target
                if (target && target.matches?.('.eqbar i')) continue // the bars' own endless motion is counted per frame, not listed
                if (!anims.has(a)) anims.set(a, describe(a, t))
                anims.get(a).state = a.playState
            }
            if (t < ms) requestAnimationFrame(tick)
            else resolve({ frames, anims: [...anims.values()] })
        }
        requestAnimationFrame(tick)
        act()
    })
    // the same touch, and every animation of the passage paused at `at` ms of its own clock (a frame at a fixed time)
    window.__freezeAt = (at, act, holdMs = 650) => new Promise((resolve) => {
        const want = (a) => {
            const pseudo = a.effect?.pseudoElement ?? ''
            const target = a.effect?.target
            return pseudo.includes('view-transition') || target?.id === 'app' || target?.classList?.contains('eqtravel') || Boolean(target?.closest?.('.sheet, .modal-overlay, .album-window'))
        }
        // every animation of the passage, as soon as it exists, is paused at `at`; the bar drawn anew starts its run again: that one too
        const done = new WeakSet()
        const t0 = performance.now()
        let paused = 0
        const loop = () => {
            for (const a of document.getAnimations()) if (want(a) && !done.has(a)) { a.pause(); a.currentTime = at; done.add(a); paused += 1 }
            if (performance.now() - t0 < holdMs) requestAnimationFrame(loop)
            else resolve({ paused })
        }
        act()
        requestAnimationFrame(loop)
    })
    window.__release = () => { for (const a of document.getAnimations()) if (a.playState === 'paused') a.play() }
})

const page = await context.newPage()
const errors = []
page.on('pageerror', (e) => { if (!/^Worker Error/.test(e.message)) errors.push(e.message.slice(0, 200)) })

const BAR = PHONE ? '#phone-tabbar' : '#top-menu-bar'
const stop = (href) => `${BAR} a.stop[href="${href}"]`
const shot = async (name) => page.screenshot({ path: path.join(FRAMES, `${TAG}-${name}.jpg`), type: 'jpeg', quality: 55, caret: 'hide', animations: 'allow' })

// ---- 0 · the way in: /home (the entry page) → an app screen (UAT-324: no «Loading...» / «Carregando...» flashes)
out.data.wayIn = []
for (const href of ['/start', '/albums', '/blend', '/saved-playlists', '/inventory']) {
    await page.goto(base + '/home', { waitUntil: 'load' })
    await page.waitForTimeout(800)
    const onHome = await page.evaluate(() => window.__loadingSeen())
    const link = await page.evaluate((h) => { const a = [...document.querySelectorAll(`a[href="${h}"]`)]; const shown = a.find(x => x.getClientRects().length) ?? a[0]; if (!shown) return false; shown.click(); return true }, href)
    if (!link) { check(`way in · a link to ${href} on the entry page`, false, 'none'); continue }
    await page.waitForURL(u => new URL(u).pathname === href, { timeout: 15000 }).catch(() => null)
    await page.waitForTimeout(1800)
    const inApp = await page.evaluate(() => window.__loadingSeen())
    const ascii = inApp.filter(s => s.hit.some(h => h.endsWith('...')))
    out.data.wayIn.push({ href, onHome, inApp })
    check(`way in · /home → ${href}: no «Loading...» / «Carregando...» shown while the app loads`, ascii.length === 0, JSON.stringify(inApp.slice(0, 4)))
    if (inApp.length && !ascii.length) out.data.wayIn.push({ note: `${href}: only the skeleton's «Carregando…» seen`, inApp })
}

// the albums world (the seam of F83 wave 6c), put in the page's own stores
const WORLD = `(async () => {
  const names = ['Speak to Me', 'Breathe', 'On the Run', 'Time', 'The Great Gig in the Sky', 'Money']
  const tracks = () => names.map((t, i) => ({ title: t, position: i + 1, duration: 60 + 31 * i, rank: i + 1 }))
  const make = (sid, j, artist, title) => ({ id: sid + '-' + j, title, artist, year: String(1970 + j), releaseDate: (1970 + j) + '-01-01', type: 'Album',
    coverUrl: 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300"><rect width="300" height="300" fill="hsl(' + (j * 40) + ',55%,40%)"/></svg>'),
    tracks: tracks(), seriesIds: [sid], getTracks: () => tracks() })
  const series = [{ id: 's0', name: 'Floyd', createdAt: new Date(2026, 0, 10), albumQueries: Array.from({ length: 6 }, (_, j) => ({ artist: 'Pink Floyd', title: 'Album ' + j })) }]
  window.albumLoadService.load = () => {}
  window.albumLoadService.refreshSource = () => {}
  window.albumSeriesStore.setSeries(series)
  window.albumLoadStore.setSeriesOrder(['s0'])
  const all = series[0].albumQueries.map((q, j) => make('s0', j, q.artist, q.title))
  window.albumLoadStore.setSeriesEntries('s0', series[0].albumQueries.map((q, j) => ({ key: (q.artist + ' - ' + q.title).toLowerCase(), seriesId: 's0', query: q, status: 'found', error: null, album: all[j], enrichment: { acclaim: 'done', popularity: 'done', userRanking: 'not-connected' } })))
  window.albumsStore.setAlbumsBySeries({ ALL_SERIES_VIEW: all })
  window.albumLoadStore.flush()
})()`

const touch = (selector) => `() => document.querySelector(${JSON.stringify(selector)}).click()`
const record = (ms, act) => page.evaluate(({ ms, act, bar }) => window.__record(ms, eval(act), bar), { ms, act, bar: BAR })
const freeze = (at, act) => page.evaluate(({ at, act }) => window.__freezeAt(at, eval(act)), { at, act })
const settle = (ms = 900) => page.waitForTimeout(ms)
const lastFrame = (rec) => rec.frames[rec.frames.length - 1]
const screenAnims = (rec) => rec.anims.filter(a => a.pseudo.includes('app-screen') || a.target === '#app')
const toAlbums = async () => { await page.evaluate(() => window.router.navigate('/albums')); await settle(1200); await page.evaluate(WORLD); await settle(700) }

// ---- the app, the world, the wrapped factories
await page.goto(base + '/albums', { waitUntil: 'load' })
await page.waitForFunction(() => window.router && window.albumLoadService && window.albumLoadStore && window.albumSeriesStore && window.albumsStore && document.querySelector('#app h1'), null, { timeout: 40000 })
await page.waitForTimeout(1500)
await page.evaluate(WORLD)
await page.waitForSelector('[data-action="view-modal"]', { timeout: 15000 }).catch(() => null)
await page.addStyleTag({ content: '#toast-container { visibility: hidden !important }' })
await page.evaluate(() => {
    window.__ask = {}
    for (const address of ['/albums', '/blend', '/inventory', '/saved-playlists', '/start']) {
        const route = window.router.routes.get(address)
        if (!route) continue
        const real = route.viewFactory
        route.viewFactory = async () => {
            const ask = window.__ask[address] || {}
            if (ask.delay) await new Promise(resolve => setTimeout(resolve, ask.delay))
            if (ask.fail) throw Object.assign(new Error('the judge: no connection'), { code: 'screen-load-timeout' })
            return real()
        }
    }
})
await settle(1500)
const covers = await page.locator('[data-action="view-modal"]').count()
check('the albums world is drawn (covers to touch)', covers > 0, covers)
await shot('00-albums')

// ---- 1 · Álbuns → Mistura, the real clock (^f94-screen-change)
const change = await record(900, touch(stop('/blend')))
out.data.change = change
{
    const screen = screenAnims(change)
    const old = screen.find(a => a.pseudo.includes('old(app-screen)'))
    const neu = screen.find(a => a.pseudo.includes('new(app-screen)'))
    const appFade = screen.filter(a => a.target === '#app')
    const travel = change.anims.find(a => a.target.includes('eqtravel'))
    const end = lastFrame(change)
    if (REDUCE) {
        check('reduce · the change is a cut: no animation of the screen', screen.length === 0, JSON.stringify(screen.map(a => [a.pseudo || a.target, a.duration])))
        check('reduce · the fire does not travel', !travel && change.frames.every(f => f.fire === null), travel ? JSON.stringify(travel) : '')
    } else if (NO_VT) {
        const outA = appFade.find(a => String(a.to?.opacity) === '0')
        const inA = appFade.find(a => String(a.from?.opacity) === '0')
        check('no view transitions · way A: #app fades out in 100 ms, cubic-bezier(.4,0,1,1)', outA && outA.duration === 100 && ez(outA) === 'cubic-bezier(.4,0,1,1)', JSON.stringify(outA))
        check('no view transitions · way A: #app fades in in 200 ms, cubic-bezier(0,0,.2,1), no scale', inA && inA.duration === 200 && ez(inA) === 'cubic-bezier(0,0,.2,1)' && !inA.from?.transform, JSON.stringify(inA))
        const done = typeof inA?.finished === 'number' ? inA.finished : null
        check('no view transitions · the fade ends ~300 ms after the touch (real clock, ≤ 420 ms)', done !== null && done <= 420, done)
    } else {
        check('screen out: 90 ms, cubic-bezier(.4,0,1,1)', old && old.duration === 90 && ez(old) === 'cubic-bezier(.4,0,1,1)', JSON.stringify(old))
        check('screen in: 210 ms after 90 ms, cubic-bezier(0,0,.2,1)', neu && neu.duration === 210 && neu.delay === 90 && ez(neu) === 'cubic-bezier(0,0,.2,1)', JSON.stringify(neu))
        check('screen in grows 98 % → 100 %', neu && /0\.98/.test(JSON.stringify(neu.from)), JSON.stringify(neu?.from))
        const done = typeof neu?.finished === 'number' ? neu.finished : null
        check('the passage ends ~300 ms after the touch (real clock, 250–420 ms)', done !== null && done >= 250 && done <= 420, `finished at ${done} ms; first seen at ${neu?.first} ms`)
    }
    if (!REDUCE) {
        check('the fire travels: 280 ms, cubic-bezier(.3,0,0,1)', travel && travel.duration === 280 && ez(travel) === 'cubic-bezier(.3,0,0,1)', JSON.stringify(travel && { d: travel.duration, e: ez(travel), from: travel.from?.clipPath, to: travel.to?.clipPath, fin: travel.finished }))
        const fireFrames = change.frames.filter(f => f.fire)
        const lastFire = fireFrames.length ? fireFrames[fireFrames.length - 1].t : null
        check('the fire runs on the real clock until ~280 ms after the touch (±80 ms)', lastFire !== null && near(lastFire, 280, 80), `fire seen from ${fireFrames[0]?.t} to ${lastFire} ms (${fireFrames.length} frames)`)
        out.data.fireClip = fireFrames.map(f => [f.t, f.fire])
    }
    const orange = await page.evaluate(() => window.__orange.length)
    check('no orange top line', orange === 0, orange)
    check('arrived: «O Menu de Mistura», nothing held, no passage class, #app opacity 1', /Menu de Mistura/.test(end.h1) && !end.held && !end.vt && end.appOpacity === '1', JSON.stringify(end))
    check('the focus goes to the new title', /^H1.*Mistura/.test(end.focus ?? ''), end.focus)
}
await shot('01-blend-arrived')
// a real pointer touch (not a script's click): the title takes the focus; is a focus ring drawn on it?
await page.evaluate(() => window.router.navigate('/albums')); await settle(1200); await page.evaluate(WORLD); await settle(600)
if (PHONE) await page.tap(stop('/blend')); else await page.click(stop('/blend'))
await settle(1200)
const ring = await page.evaluate(() => { const a = document.activeElement; const cs = a ? getComputedStyle(a) : null; return { el: a ? a.tagName + ':' + (a.textContent || '').trim().slice(0, 30) : null, focusVisible: a ? a.matches(':focus-visible') : null, outline: cs ? `${cs.outlineStyle} ${cs.outlineWidth} ${cs.outlineColor}` : null } })
out.data.realTouchFocus = ring
check('real touch · the focus is on the new title, with no focus ring drawn', /^H1/.test(ring.el ?? '') && (ring.outline ?? '').startsWith('none'), JSON.stringify(ring))
await shot('01b-blend-real-touch')
await page.evaluate(() => window.router.navigate('/albums')); await settle(1200); await page.evaluate(WORLD); await settle(600)
await page.evaluate(() => window.router.navigate('/blend')); await settle(1200)

// ---- 2 · back, Mistura → Álbuns (^f94-screen-back)
const back = await record(900, '() => history.back()')
out.data.back = back
{
    const neu = screenAnims(back).find(a => a.pseudo.includes('new(app-screen)'))
    const travel = back.anims.find(a => a.target.includes('eqtravel'))
    const end = lastFrame(back)
    if (!REDUCE && !NO_VT) check('back: the same passage (90 / 210 ms)', neu && neu.duration === 210, JSON.stringify(neu))
    if (!REDUCE) check('back: the fire runs back (Mistura → Álbuns)', travel && travel.from?.clipPath !== travel.to?.clipPath, JSON.stringify(travel && [travel.from?.clipPath, travel.to?.clipPath]))
    check('back: arrived at Álbuns', /álbuns/i.test(end.h1 + end.text), end.h1)
}
await page.evaluate(WORLD)
await settle(800)

// ---- 3 · frames at fixed ms of the change (0, 45, 90, 150, 200, 300)
if (!REDUCE) {
    out.data.frozen = []
    for (const at of [0, 45, 90, 150, 200, 300]) {
        const r = await freeze(at, touch(stop('/blend')))
        await page.waitForTimeout(80)
        await shot(`02-change-at-${String(at).padStart(3, '0')}ms`)
        out.data.frozen.push({ at, ...r })
        await page.evaluate(() => window.__release())
        await settle(700)
        await toAlbums()
    }
}

// ---- 4 · the slow screen: Álbuns → Acervo in 2.4 s (^f94-screen-waiting)
await page.evaluate(() => { window.__ask['/inventory'] = { delay: 2400 }; window.__orange = [] })
const slow = await record(3400, touch(stop('/inventory')))
out.data.slow = { frames: slow.frames.filter((f, i) => i % 3 === 0 || f.skeleton !== slow.frames[Math.max(0, i - 1)].skeleton), anims: slow.anims }
{
    const firstSkel = slow.frames.find(f => f.skeleton)
    const lastSkel = [...slow.frames].reverse().find(f => f.skeleton)
    const during = slow.frames.filter(f => f.skeleton)
    const orange = await page.evaluate(() => window.__orange.length)
    check('slow · no orange top line, ever', orange === 0, orange)
    check('slow · the skeleton comes ~150 ms after the touch (real clock, 120–260 ms)', firstSkel && firstSkel.t >= 120 && firstSkel.t <= 260, firstSkel?.t)
    check('slow · the skeleton shows the real title «Minha coleção» and «Carregando…»', firstSkel && /Minha coleção/.test(firstSkel.h1) && firstSkel.wait === 'Carregando…', JSON.stringify(firstSkel && { h1: firstSkel.h1, wait: firstSkel.wait }))
    const mid = during[Math.floor(during.length / 2)]
    if (REDUCE) check('slow · reduce: the bars stay still', during.every(f => f.barMoving === 0), JSON.stringify(mid && { bar: mid.bar, moving: mid.barMoving }))
    else check('slow · the lit bars move while waiting', during.some(f => /waiting/.test(f.bar ?? '') && f.barMoving > 0), JSON.stringify(mid && { bar: mid.bar, moving: mid.barMoving }))
    const end = lastFrame(slow)
    check('slow · the screen arrives, the skeleton gone, the bars rest', /Minha coleção/.test(end.h1) && !end.skeleton && !/waiting/.test(end.bar ?? ''), JSON.stringify({ h1: end.h1, bar: end.bar, skelUntil: lastSkel?.t }))
    const replace = slow.anims.find(a => a.target === '#app' && a.duration === 150)
    if (!REDUCE) check('slow · the screen takes the skeleton\'s place fading in 150 ms', Boolean(replace), JSON.stringify(slow.anims.filter(a => a.target === '#app').map(a => [a.duration, a.first, a.finished])))
}
await toAlbums()
await page.evaluate(() => { window.__ask['/inventory'] = { delay: 2400 } })
await page.click(stop('/inventory'))
await page.waitForTimeout(700)
await shot('03-slow-skeleton')
await page.waitForTimeout(2600)
await page.evaluate(() => { delete window.__ask['/inventory'] })

// ---- 5 · the failure: → Playlists, no connection (^f94-screen-failed)
await toAlbums()
await page.evaluate(() => { window.__ask['/saved-playlists'] = { fail: true } })
const fail = await record(1500, touch(stop('/saved-playlists')))
out.data.fail = { frames: fail.frames.filter((f, i) => i % 4 === 0), anims: fail.anims }
{
    const end = lastFrame(fail)
    const failText = await page.locator('#app').innerText()
    check('fail · «Sem conexão» and «Tentar de novo» are shown', /Sem conexão/.test(failText) && /Tentar de novo/.test(failText), failText.replace(/\s+/g, ' ').slice(0, 200))
    check('fail · the bars of the stretch go flat', /flat/.test(end.bar ?? ''), end.bar)
    check('fail · nothing left mid-animation (no passage class, #app opacity 1)', !end.vt && end.appOpacity === '1' && !end.held, JSON.stringify(end))
}
await shot('04-failed')
await page.evaluate(() => { delete window.__ask['/saved-playlists'] })
const retry = page.locator('#app button', { hasText: 'Tentar de novo' })
if (await retry.count()) {
    await retry.first().click()
    await settle(1500)
    const h1 = (await page.locator('#app h1').first().textContent().catch(() => '')) ?? ''
    check('fail · «Tentar de novo» brings the screen', /séries de playlists/i.test(h1), h1)
}

// ---- 6 · two quick taps: Playlists and, gap ms later, Acervo (^f94-interrupted)
for (const gap of [60, 20, 160]) {
    await toAlbums()
    const double = await record(1300, `() => { document.querySelector(${JSON.stringify(stop('/saved-playlists'))}).click(); setTimeout(() => document.querySelector(${JSON.stringify(stop('/inventory'))}).click(), ${gap}) }`)
    out.data[`double${gap}`] = { frames: double.frames.filter((f, i) => i % 2 === 0), anims: double.anims }
    const flashed = double.frames.filter(f => f.t > gap + 34 && /séries de playlists/i.test(f.h1) && !f.held)
    const end = lastFrame(double)
    const running = await page.evaluate(() => document.getAnimations().filter(a => a.playState === 'running' && !a.effect?.target?.matches?.('.eqbar i')).length)
    check(`double ${gap} ms · only the last touch arrives, nothing held, no passage class, #app opacity 1`, /Minha coleção/.test(end.h1) && !end.held && !end.vt && end.appOpacity === '1' && !end.skeleton, JSON.stringify(end))
    check(`double ${gap} ms · Playlists never drawn after the second touch`, flashed.length === 0, flashed.slice(0, 2).map(f => `${f.t}:${f.h1}`).join(' '))
    check(`double ${gap} ms · no animation left running at the end`, running === 0, running)
}
await shot('05-double-end')

// ---- 7 · the album window and a bottom sheet of the phone (^f94-window-open-close, ^f94-sheet-open-close)
await toAlbums()
const coverSel = PHONE ? '.album-tile__cover, .album-row__main, [data-action="view-modal"]' : '[data-action="view-modal"]'
const closeSel = PHONE ? '.album-window__close' : '.modal-header [data-action="close"]'
const windowOpen = () => page.locator('.modal-overlay.album-window, .album-window').count()
if (await page.locator(coverSel).count()) {
    const coverBox = await page.locator(coverSel).first().boundingBox()
    const win = await record(700, touch(coverSel))
    out.data.windowOpen = { anims: win.anims, cover: coverBox }
    const grow = win.anims.find(a => a.from?.clipPath || /scale\(0?\.94\)/.test(JSON.stringify(a.from)))
    await page.waitForTimeout(200)
    await shot('06-window-open')
    if (REDUCE) check('window · reduce: the album window does not grow', !grow, JSON.stringify(grow))
    else {
        check('window · the album window grows: 280 ms, cubic-bezier(.3,0,0,1)', grow && grow.duration === 280 && ez(grow) === 'cubic-bezier(.3,0,0,1)', JSON.stringify(grow && { d: grow.duration, e: ez(grow), from: grow.from, target: grow.target, fin: grow.finished }))
        if (!PHONE) check('window · computer: it grows out of the touched cover (a clip from the cover\'s rectangle)', grow && /inset\(/.test(grow.from?.clipPath ?? ''), `${grow?.from?.clipPath} · cover ${JSON.stringify(coverBox)}`)
    }
    if (await page.locator(closeSel).count()) {
        const shut = await record(600, touch(closeSel))
        out.data.windowClose = shut.anims
        const shrink = shut.anims.find(a => a.to?.clipPath || /scale\(0?\.94\)/.test(JSON.stringify(a.to)))
        if (!REDUCE) check('window · it closes back in 220 ms, cubic-bezier(.3,0,.8,.15)', shrink && shrink.duration === 220 && ez(shrink) === 'cubic-bezier(.3,0,.8,.15)', JSON.stringify(shrink && { d: shrink.duration, e: ez(shrink), to: shrink.to, target: shrink.target }))
        await settle(500)
        check('window · gone after closing', (await windowOpen()) === 0, await windowOpen())
    } else check('window · a close control found', false, closeSel)
    if (!REDUCE) {
        for (const at of [0, 90, 180, 280]) {
            await freeze(at, touch(coverSel))
            await page.waitForTimeout(80)
            await shot(`07-window-at-${String(at).padStart(3, '0')}ms`)
            await page.evaluate(() => window.__release())
            await settle(500)
            if (await windowOpen()) { await page.locator(closeSel).first().click().catch(() => {}); await settle(500) }
            if (await windowOpen()) { await page.keyboard.press('Escape'); await settle(500) }
        }
    }
} else check('window · a cover to touch', false, 'none')

if (PHONE) {
    await toAlbums()
    if (await page.locator('[data-action="album-more"]').count()) {
        const open = await record(600, touch('[data-action="album-more"]'))
        const panel = open.anims.find(a => /sheet__panel/.test(a.target))
        out.data.sheetOpen = open.anims
        if (REDUCE) check('sheet · reduce: the bottom sheet does not slide', !panel, JSON.stringify(panel))
        else {
            check('sheet · the bottom sheet rises in 280 ms, cubic-bezier(.3,0,0,1)', panel && panel.duration === 280 && ez(panel) === 'cubic-bezier(.3,0,0,1)', JSON.stringify(panel && { d: panel.duration, e: ez(panel), name: panel.name, fin: panel.finished }))
            check('sheet · it ends ~280 ms after the touch (real clock, ±100 ms)', panel && typeof panel.finished === 'number' && near(panel.finished, 280, 100), panel?.finished)
        }
        await page.waitForTimeout(100)
        await shot('08-sheet-open')
        const shut = await record(500, '() => document.querySelector(".sheet__backdrop").click()')
        const fall = shut.anims.find(a => /sheet__panel/.test(a.target))
        out.data.sheetClose = shut.anims
        if (!REDUCE) check('sheet · it falls in 200 ms, cubic-bezier(.3,0,1,1)', fall && fall.duration === 200 && ez(fall) === 'cubic-bezier(.3,0,1,1)', JSON.stringify(fall && { d: fall.duration, e: ez(fall), name: fall.name, fin: fall.finished }))
        await settle(400)
        check('sheet · gone after closing', (await page.locator('.sheet').count()) === 0, await page.locator('.sheet').count())
        if (!REDUCE) {
            for (const at of [0, 140, 280]) {
                await freeze(at, touch('[data-action="album-more"]'))
                await page.waitForTimeout(80)
                await shot(`09-sheet-at-${String(at).padStart(3, '0')}ms`)
                await page.evaluate(() => window.__release())
                await settle(400)
                await page.evaluate(() => document.querySelector('.sheet__backdrop')?.click())
                await settle(400)
            }
        }
    } else check('sheet · the «⋯» of an album found', false, 'none')
}

// ---- 8 · the words
const words = JSON.stringify(out.data).match(/\bdiscos?\b/gi) ?? []
check('no «discos» in what the passage showed', words.length === 0, words.join(','))
check('no error on the page', errors.length === 0, errors.slice(0, 3).join(' | '))
out.data.aborted = [...aborted]

fs.writeFileSync(path.join(RAW, `${TAG}.json`), JSON.stringify(out, null, 1))
const failed = out.checks.filter(c => !c.ok).length
console.log(`${TAG}: ${out.checks.length - failed} of ${out.checks.length} pass`)
await browser.close()
server.close()
process.exit(0)
