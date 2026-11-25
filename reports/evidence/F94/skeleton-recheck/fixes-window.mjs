// F94 · the judge's own look at the four fixes (UAT-325, 326, 328, 329), on the built site:   node fixes.mjs <dist>
// Not the builder's proof: every frame is read inside the page (which Animation object moves the fire, which stop is lit, what the line under
// the menu says), with a real touch, on a slow screen, in Chromium and WebKit at 1280 and 390, with and without view transitions and with
// «reduce motion». Only http to 127.0.0.1 goes through; every other host and scheme (Apple, Spotify, Firebase) is aborted. No account, no key.
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'

const [dist] = process.argv.slice(2)
const { chromium, webkit } = await import(path.resolve(dist, '../node_modules/@playwright/test/index.mjs'))
const HERE = path.dirname(new URL(import.meta.url).pathname)
const FRAMES = path.join(HERE, 'frames')
const RAW = path.join(HERE, 'raw')
fs.mkdirSync(FRAMES, { recursive: true }); fs.mkdirSync(RAW, { recursive: true })
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png' }
const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://x')
    let file = path.join(dist, decodeURIComponent(url.pathname))
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(dist, url.pathname.startsWith('/assets') ? 'missing' : 'app.html')
    if (!fs.existsSync(file)) { res.writeHead(404); res.end(); return }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' }); res.end(fs.readFileSync(file))
})
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
const base = `http://127.0.0.1:${server.address().port}`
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

const lines = []
const say = (t) => fs.appendFileSync(path.join(HERE, process.env.WIN ? 'progress-window.txt' : 'progress.txt'), t + '\n')
let passed = 0, total = 0
const all = {}
const RUNS = [
    ['chromium', chromium, 1280, {}], ['webkit', webkit, 1280, {}], ['chromium', chromium, 390, {}], ['webkit', webkit, 390, {}],
    ['chromium', chromium, 1280, { novt: true }], ['chromium', chromium, 390, { novt: true }],
    ['webkit', webkit, 1280, { reduce: true }], ['chromium', chromium, 390, { reduce: true }],
].filter(r => !process.env.MAIN || !(r[3].novt || r[3].reduce))
for (const [name, type, width, opt] of RUNS) {
    const phone = width === 390
    const tag = `${name}-${width}${opt.novt ? '-novt' : ''}${opt.reduce ? '-reduce' : ''}`
    const check = (what, ok, detail = '') => { total++; if (ok) passed++; lines.push(`${ok ? 'PASS' : 'FAIL'}  ${tag} · ${what}${detail !== '' ? '  ' + String(detail).slice(0, 520) : ''}`); say(lines[lines.length - 1].slice(0, 300)) }
    const browser = await type.launch()
    try {
    const context = await browser.newContext({ viewport: phone ? { width: 390, height: 844 } : { width: 1280, height: 800 }, ...(phone ? { hasTouch: true, isMobile: name === 'chromium' } : {}), locale: 'pt-BR', serviceWorkers: 'block', reducedMotion: opt.reduce ? 'reduce' : 'no-preference' })
    await context.route(() => true, (route) => { let u = null; try { u = new URL(route.request().url()) } catch { /* none */ } return u && u.protocol === 'http:' && u.hostname === '127.0.0.1' ? route.continue() : route.abort() })
    await context.addInitScript(({ novt }) => {
        try { localStorage.setItem('albumblender:lang', 'pt') } catch { /* none */ }
        if (novt) { delete Document.prototype.startViewTransition; delete document.startViewTransition }
        // every frame from the touch: each Animation object that moves the fire (its own number), the lit stop, the line under the menu, the skeleton
        window.__watch = (bar, ms, afterArrival) => new Promise((resolve) => {
            const t0 = performance.now()
            const ids = new WeakMap(); let next = 0
            const fires = []; const lit = []; const sub = []; const clip = []
            let skeletonFrom = null, skeletonUntil = null, arrived = null
            const loop = () => {
                const now = Math.round(performance.now() - t0)
                for (const a of document.getAnimations()) {
                    const target = a.effect?.target
                    if (!target?.classList?.contains('eqtravel') || !target.closest(bar)) continue
                    if (!ids.has(a)) { const k = a.effect.getKeyframes(); const r = { id: ++next, seenAt: now, from: k[0]?.clipPath, to: k[k.length - 1]?.clipPath, duration: a.effect.getTiming().duration, back: 0, lastTime: -1 }; ids.set(a, r); fires.push(r) }
                    const r = ids.get(a); const ct = Number(a.currentTime ?? 0)
                    if (ct < r.lastTime - 1) r.back++
                    r.lastTime = ct; r.until = now
                }
                const travel = document.querySelector(bar + ' .eqbar.eqtravel')
                const c = travel ? getComputedStyle(travel).clipPath : null
                if (!clip.length || clip[clip.length - 1][1] !== c) clip.push([now, c])
                const stop = document.querySelector(bar + ' a.stop.cur')?.getAttribute('href') ?? null
                if (!lit.length || lit[lit.length - 1][1] !== stop) lit.push([now, stop])
                const row = document.querySelector('#top-menu-sub')
                const text = row ? (row.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 60) : null
                if (!sub.length || sub[sub.length - 1][1] !== text) sub.push([now, text])
                const skeleton = Boolean(document.querySelector('#app .screen-skeleton'))
                if (skeleton && skeletonFrom === null) skeletonFrom = now
                if (!skeleton && skeletonFrom !== null && skeletonUntil === null) { skeletonUntil = now; arrived = now }
                if ((afterArrival && arrived !== null && now - arrived > afterArrival) || now > ms) resolve({ fires, lit, sub, clip: clip.slice(0, 80), skeletonFrom, skeletonUntil, title: document.querySelector('#app h1')?.textContent?.trim() })
                else requestAnimationFrame(loop)
            }
            requestAnimationFrame(loop)
        })
    }, { novt: Boolean(opt.novt) })
    const page = await context.newPage()
    { const ev = page.evaluate.bind(page); page.evaluate = (...a) => Promise.race([ev(...a), new Promise((_, no) => setTimeout(() => no(new Error('evaluate: 20 s, no answer: ' + String(a[0]).slice(0, 80))), 20000))]) }
    page.setDefaultTimeout(15000)
    const errors = []
    page.on('pageerror', error => errors.push(String(error)))
    const bar = phone ? '#phone-tabbar' : '#top-menu-bar'
    const stop = (href) => `${bar} a.stop[href="${href}"]`
    const shot = (file, clip) => page.screenshot({ path: path.join(FRAMES, `${tag}-${file}.jpg`), type: 'jpeg', quality: 70, ...(clip ? { clip } : {}) })
    const touch = (selector) => (phone ? page.tap(selector) : page.click(selector))
    const toAlbums = async () => { await page.evaluate(() => window.router.navigate('/albums')); await page.waitForTimeout(1200); await page.evaluate(WORLD); await page.waitForTimeout(700) }
    const delay = (address, ms) => page.evaluate(({ address, ms }) => { window.__ask[address] = { delay: ms } }, { address, ms })
    const data = all[tag] = {}

    await page.goto(base + '/albums', { waitUntil: 'load' })
    await page.waitForFunction(() => window.router && window.albumLoadStore && document.querySelector('#app h1'), null, { timeout: 40000 })
    await page.waitForTimeout(1500)
    await page.evaluate(WORLD)
    await page.addStyleTag({ content: '#toast-container { visibility: hidden !important }' })
    await page.evaluate(() => {
        window.__ask = {}
        for (const address of ['/albums', '/blend', '/inventory', '/saved-playlists']) {
            const route = window.router.routes.get(address); if (!route) continue
            const real = route.viewFactory
            route.viewFactory = async () => { const ask = window.__ask[address] || {}; if (ask.delay) await new Promise(r => setTimeout(r, ask.delay)); return real() }
        }
    })
    await page.waitForTimeout(1000)

    if (!process.env.WIN) {
    // ---- UAT-325 · a real touch on each stop: the title takes the focus, no ring
    for (const [href, file] of [['/blend', 'blend'], ['/inventory', 'inventory'], ['/saved-playlists', 'playlists']]) {
        await touch(stop(href)); await page.waitForTimeout(1000)
        const f = await page.evaluate(() => { const a = document.activeElement; const s = getComputedStyle(a); return { el: `${a.tagName}${a.id ? '#' + a.id : ''}:${(a.textContent || '').trim().slice(0, 28)}`, focusVisible: a.matches(':focus-visible'), outline: `${s.outlineStyle} ${s.outlineWidth}`, shadow: s.boxShadow } })
        check(`UAT-325 · real touch → ${href}: the focus is on the title or the screen, no ring (outline none, no shadow ring)`, /^(H1|DIV#app|MAIN)/.test(f.el) && f.outline.startsWith('none') && f.shadow === 'none', JSON.stringify(f))
        await shot(`325-${file}-title`, { x: 0, y: 0, width, height: 320 })
    }
    if (!phone) {
        await page.focus(stop('/albums')); await page.keyboard.press('Tab'); await page.keyboard.press('Shift+Tab')
        const k = await page.evaluate(() => { const a = document.activeElement; const s = getComputedStyle(a); return { el: a.tagName + ':' + (a.textContent || '').trim().slice(0, 20), focusVisible: a.matches(':focus-visible'), outline: `${s.outlineStyle} ${s.outlineWidth}`, shadow: s.boxShadow.slice(0, 40) } })
        lines.push(`INFO  ${tag} · keyboard focus on a stop of the menu (the fix must not hide every ring): ${JSON.stringify(k)}`)
    }
    await toAlbums()

    // ---- UAT-326 · the fire: one Animation object, never set back, the lit stop changes once
    const judgeFire = (label, w, from, to) => {
        data[label] = w
        const real = w.fires.filter(f => f.from !== f.to)
        if (opt.reduce) check(`UAT-326 · ${label}: reduce, the fire does not travel`, real.length === 0, JSON.stringify(w.fires))
        else {
            check(`UAT-326 · ${label}: the fire runs once (one animation, 280 ms, never set back)`, real.length === 1 && real[0].duration === 280 && real[0].back === 0, JSON.stringify(w.fires.map(f => ({ id: f.id, at: f.seenAt, until: f.until, d: f.duration, back: f.back, from: f.from, to: f.to }))))
            check(`UAT-326 · ${label}: it starts with the touch (seen ≤ 100 ms) and is over ≤ 450 ms after it`, real[0] && real[0].seenAt <= 100 && real[0].until <= 450, real[0] ? `${real[0].seenAt}–${real[0].until} ms` : 'none')
        }
        const stops = w.lit.map(l => l[1]).filter(Boolean)
        check(`UAT-326 · ${label}: the lit stop goes ${from} → ${to} once and never back`, stops.length <= 2 && stops[stops.length - 1] === to && (stops.length === 1 || stops[0] === from), JSON.stringify(w.lit))
    }
    {
        const run = page.evaluate(({ bar }) => window.__watch(bar, 1300, 0), { bar }); await page.waitForTimeout(30)
        await touch(stop('/blend')); judgeFire('fast Álbuns→Mistura', await run, '/albums', '/blend')
        const back = page.evaluate(({ bar }) => window.__watch(bar, 1300, 0), { bar }); await page.waitForTimeout(30)
        await touch(stop('/albums')); judgeFire('fast Mistura→Álbuns', await back, '/blend', '/albums')
        await page.waitForTimeout(600); await page.evaluate(WORLD); await page.waitForTimeout(500)
    }
    for (const ms of [1200, 2400]) {
        await delay('/inventory', ms)
        const run = page.evaluate(({ bar }) => window.__watch(bar, 6000, 900), { bar }); await page.waitForTimeout(30)
        await touch(stop('/inventory'))
        await page.waitForTimeout(700)
        await shot(`326-329-waiting-${ms}`, phone ? null : { x: 0, y: 0, width, height: 320 })
        const w = await run
        judgeFire(`slow ${ms} ms Álbuns→Acervo`, w, '/albums', '/inventory')
        check(`slow ${ms} ms · the skeleton came and the screen «Minha coleção» arrived`, w.skeletonFrom !== null && w.skeletonUntil !== null && /Minha coleção/.test(w.title ?? ''), `skeleton ${w.skeletonFrom}–${w.skeletonUntil} ms; ${w.title}`)
        await shot(`326-arrived-${ms}`, phone ? { x: 0, y: 700, width, height: 144 } : { x: 0, y: 0, width, height: 200 })
        if (!phone) {
            const during = w.sub.filter(s => s[0] >= (w.skeletonFrom ?? 0) && s[0] < (w.skeletonUntil ?? 0)).map(s => s[1])
            const atSkeleton = [...w.sub].reverse().find(s => s[0] <= (w.skeletonFrom ?? 0))?.[1]
            check(`UAT-329 · slow ${ms} ms: no Albums line under the menu while the skeleton of Acervo is shown`, ![atSkeleton, ...during].some(t => /Por álbum/.test(t ?? '')), JSON.stringify(w.sub))
            check(`UAT-329 · slow ${ms} ms: the Albums line leaves with the touch (≤ 150 ms) and does not come back`, w.sub.length === 2 && w.sub[1][0] <= 150 && !/Por álbum/.test(w.sub[1][1] ?? ''), JSON.stringify(w.sub))
        }
        await delay('/inventory', 0)
        await toAlbums()
    }
    if (!phone) {
        await delay('/saved-playlists', 1500)
        const run = page.evaluate(({ bar }) => window.__watch(bar, 6000, 700), { bar }); await page.waitForTimeout(30)
        await touch(stop('/saved-playlists')); await page.waitForTimeout(700)
        await shot('329-waiting-playlists', { x: 0, y: 0, width, height: 320 })
        const w = await run; data.slowPlaylists = w
        const during = w.sub.filter(s => s[0] >= 150).map(s => s[1] ?? '')
        check('UAT-329 · slow Álbuns→Playlists: the line under the menu is the one of Playlists while waiting and after', w.sub.length >= 2 && [w.sub[w.sub.length - 1][1], ...during].every(t => /salvas/i.test(t) && !/Por álbum/.test(t)), JSON.stringify(w.sub))
        await delay('/saved-playlists', 0); await delay('/inventory', 1500)
        const run2 = page.evaluate(({ bar }) => window.__watch(bar, 6000, 700), { bar }); await page.waitForTimeout(30)
        await touch(stop('/inventory')); const w2 = await run2; data.slowFromPlaylists = w2
        check('UAT-329 · slow Playlists→Acervo: no line of Playlists while waiting', w2.sub[w2.sub.length - 1][0] <= 150 && !/salvas/i.test(w2.sub[w2.sub.length - 1][1] ?? ''), JSON.stringify(w2.sub))
        judgeFire('slow Playlists→Acervo', w2, '/saved-playlists', '/inventory')
        await delay('/inventory', 0)
    }
    // the browser's «back»: the menu is not left speaking of a screen that was gone to before
    await toAlbums(); await touch(stop('/blend')); await page.waitForTimeout(900)
    say(tag + ' back'); await page.evaluate(() => history.back()); await page.waitForTimeout(1500)
    const state = () => page.evaluate((bar) => ({ url: location.pathname, lit: document.querySelector(bar + ' a.stop.cur')?.getAttribute('href'), sub: document.querySelector('#top-menu-sub')?.textContent?.slice(0, 40) ?? null, h1: document.querySelector('#app h1')?.textContent?.trim(), skeleton: Boolean(document.querySelector('#app .screen-skeleton')), running: document.getAnimations().filter(a => a.effect?.target?.classList?.contains('eqtravel') && a.playState === 'running').length }), bar)
    const afterBack = await state()
    check('the browser\'s back (Mistura → Álbuns): the lit stop and the line under the menu are the ones of Álbuns', afterBack.url === '/albums' && afterBack.lit === '/albums' && (phone || /Por álbum/.test(afterBack.sub ?? '')), JSON.stringify(afterBack))
    await toAlbums(); await delay('/inventory', 2000)
    await touch(stop('/inventory')); await page.waitForTimeout(500); await touch(stop('/albums')); await page.waitForTimeout(2800)
    const afterReturn = await state()
    check('slow Acervo touched, then Álbuns again while waiting: the menu ends on Álbuns, nothing left running', afterReturn.url === '/albums' && afterReturn.lit === '/albums' && !afterReturn.skeleton && afterReturn.running === 0 && (phone || /Por álbum/.test(afterReturn.sub ?? '')), JSON.stringify(afterReturn))
    await delay('/inventory', 0)

    }
    // ---- UAT-328 · the album window, stopped at fixed ms of its growth
    await toAlbums()
    const coverSel = phone ? '.album-tile__cover, .album-row__main, [data-action="view-modal"]' : '[data-action="view-modal"]'
    const closeSel = phone ? '.album-window__close' : '.modal-header [data-action="close"]'
    const closeWindow = async () => { if (await page.locator('.modal-overlay.album-window').count()) { await page.locator(closeSel).first().click().catch(() => {}); await page.waitForTimeout(600) } if (await page.locator('.modal-overlay.album-window').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(600) } }
    const FACTS = `(() => {
        const overlay = document.querySelector('.modal-overlay.album-window')
        if (!overlay) return { window: false }
        const panel = overlay.querySelector('.modal-container')
        const box = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)] }
        const copy = overlay.querySelector(':scope > [aria-hidden="true"]')
        const place = panel.querySelector('.modal-header > :first-child')
        const hidden = [...document.querySelectorAll('#app *')].filter(e => e.style.visibility === 'hidden')
        const opacity = (e) => { let o = 1; for (let n = e; n && n !== document.documentElement; n = n.parentElement) o *= Number(getComputedStyle(n).opacity); return Math.round(o * 100) / 100 }
        const texts = [...panel.children].filter(c => c !== place?.parentElement).concat(place?.parentElement ? [...place.parentElement.children].filter(c => c !== place) : [])
        return { window: true, shadeOpacity: getComputedStyle(overlay).opacity, shade: getComputedStyle(overlay).backgroundColor, panelOpacity: opacity(panel), panelColour: getComputedStyle(panel).backgroundColor, clip: getComputedStyle(panel).clipPath.slice(0, 70),
            copy: box(copy), place: box(place), placeHidden: place ? getComputedStyle(place).visibility : null, touched: box(hidden[0]), hiddenInApp: hidden.length,
            text: texts.map(e => opacity(e)) }
    })()`
    if (await page.locator(coverSel).count()) {
        const frames = {}
        for (const at of opt.reduce ? [90] : [0, 45, 90, 100, 150, 200, 280]) {
            const f = await page.evaluate(({ coverSel, at }) => new Promise(resolve => {
                document.querySelector(coverSel).click()
                requestAnimationFrame(() => requestAnimationFrame(() => { const anims = document.getAnimations().filter(a => a.effect?.target?.closest?.('.modal-overlay')); anims.forEach(a => { try { a.pause(); a.currentTime = at } catch { /* none */ } }); window.__paused = anims
                    requestAnimationFrame(() => resolve({ animations: anims.length })) }))
            }), { coverSel, at })
            Object.assign(f, await page.evaluate(FACTS))
            frames[at] = f
            await page.waitForTimeout(60)
            await shot(`328-window-at-${String(at).padStart(3, '0')}ms`)
            await page.evaluate(() => { (window.__paused || []).forEach(a => { try { a.finish() } catch { /* none */ } }) })
            await page.waitForTimeout(450)
            if (at === 280 || opt.reduce) {
                const end = await page.evaluate(FACTS)
                frames.end = end
                check('UAT-328 · open, at rest: no flying copy left, no cover left hidden, the text and the window opaque', end.window && end.copy === null && end.placeHidden === 'visible' && end.hiddenInApp === 0 && end.text.every(o => o === 1) && end.panelOpacity === 1, JSON.stringify(end))
                await shot('328-window-open')
            }
            await closeWindow()
        }
        data.window = frames
        if (!opt.reduce) {
            const f0 = frames[0], f90 = frames[90], f150 = frames[150], f200 = frames[200]
            lines.push(`INFO  ${tag} · window frames: ${JSON.stringify(Object.fromEntries(Object.entries(frames).map(([k, f]) => [k, { copy: f.copy, touched: f.touched, place: f.place, text: f.text, shade: [f.shadeOpacity, f.shade], panel: [f.panelOpacity, f.panelColour], hidden: [f.placeHidden, f.hiddenInApp], clip: f.clip, n: f.animations }])))}`)
            check('UAT-328 · the cover flies: a copy starts on the touched cover (± 8 px) and has moved at 90 ms', f0.copy && f0.touched && Math.abs(f0.copy[0] - f0.touched[0]) <= 8 && Math.abs(f0.copy[1] - f0.touched[1]) <= 8 && Math.abs(f0.copy[2] - f0.touched[2]) <= 8 && f90.copy && (f90.copy[0] !== f0.copy[0] || f90.copy[1] !== f0.copy[1] || f90.copy[2] !== f0.copy[2]), JSON.stringify({ at0: f0.copy, touched: f0.touched, at90: f90.copy, at200: f200.copy, place: f200.place }))
            check('UAT-328 · meanwhile the two real covers are out of sight (no double cover)', [f0, f90, f200].every(f => f.placeHidden === 'hidden' && f.hiddenInApp === 1), JSON.stringify([f0, f90, f200].map(f => [f.placeHidden, f.hiddenInApp])))
            check('UAT-328 · the text is not there in the first third (0 at 0, 45 and 90 ms) and comes in after (at 150 and 200 ms)', [f0, frames[45], f90].every(f => f.text.length > 0 && f.text.every(o => o === 0)) && f150.text.every(o => o > 0 && o < 1) && f200.text.every((o, i) => o > f150.text[i]), JSON.stringify({ 0: f0.text, 45: frames[45].text, 90: f90.text, 100: frames[100].text, 150: f150.text, 200: f200.text }))
            check('UAT-328 · opaque from the start: the shade and the window are at opacity 1 at 0, 45 and 90 ms', [f0, frames[45], f90].every(f => f.shadeOpacity === '1' && f.panelOpacity === 1), JSON.stringify([f0, frames[45], f90].map(f => [f.shadeOpacity, f.panelOpacity, f.shade, f.panelColour])))
            // opened and closed at once: nothing left behind
            await page.evaluate((coverSel) => document.querySelector(coverSel).click(), coverSel)
            await page.waitForTimeout(110); await page.keyboard.press('Escape'); await page.waitForTimeout(140)
            await shot('328-closed-at-once-mid')
            await page.waitForTimeout(900)
            const left = await page.evaluate(() => ({ window: document.querySelectorAll('.modal-overlay.album-window').length, hidden: [...document.querySelectorAll('#app *')].filter(e => e.style.visibility === 'hidden').length, strays: document.querySelectorAll('[aria-hidden="true"][style*="absolute"][style*="transform-origin"]').length }))
            if (left.window) await closeWindow()
            check('UAT-328 · opened and closed at once (Esc at 110 ms): no cover left hidden, no stray copy', left.hidden === 0 && left.strays === 0, JSON.stringify(left))
            // the close, half way
            await page.evaluate((coverSel) => document.querySelector(coverSel).click(), coverSel); await page.waitForTimeout(700)
            await page.evaluate((closeSel) => new Promise(resolve => { document.querySelector(closeSel).click(); requestAnimationFrame(() => requestAnimationFrame(() => { document.getAnimations().forEach(a => { try { a.pause(); a.currentTime = 110 } catch { /* none */ } }); resolve() })) }), closeSel)
            await page.waitForTimeout(60); await shot('328-window-closing-at-110ms')
            await page.evaluate(() => document.getAnimations().forEach(a => { try { a.finish() } catch { /* none */ } })); await page.waitForTimeout(600); await closeWindow()
        }
    } else check('UAT-328 · a cover to touch', false, 'none')
    check('no error on the page', errors.length === 0, errors.slice(0, 3).join(' | '))
    } catch (error) { check('the run went to the end', false, String(error).slice(0, 400)) }
    await browser.close()
}
lines.push(`fixes: ${passed} of ${total} pass`)
fs.writeFileSync(path.join(RAW, process.env.WIN ? 'fixes-window.txt' : 'fixes.txt'), lines.join('\n') + '\n')
fs.writeFileSync(path.join(RAW, process.env.WIN ? 'fixes-window.json' : 'fixes.json'), JSON.stringify(all, null, 1))
console.log(lines.join('\n'))
server.close()
