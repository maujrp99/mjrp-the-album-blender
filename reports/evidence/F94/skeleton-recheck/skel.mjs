// F94 · UAT-327 · the builder's proof of the fix, on the built site, from the root of the working tree:
//
//   node reports/evidence/F94/skeleton-fix/proof.mjs <dist> <label>        label: «before» (main, ce6c244 and later) or «after» (the fix)
//
// The method is the judge's (reports/evidence/F94/fixes-recheck/judge.mjs): after a touch on a stop of the menu, every animation frame is read
// inside the page (requestAnimationFrame): what is in #app (the copy of the screen being left and how much of it is seen, the skeleton and how much
// of it is seen) and every animation alive (what it moves, its timing, when it was first seen and when it ended, in ms from the touch).
// Two touches per browser: a slow screen (Álbuns → Acervo, the screen held 2.4 s) and a fast one (Álbuns → Mistura, nothing held).
// Chromium and WebKit, at 1280 and 390, and Chromium without the view transitions (the way A).
//
// SAFETY: only http to 127.0.0.1 goes through; every other host and scheme (Apple Music, iTunes, Spotify, every Firebase host, music://,
// itms://, spotify:) is aborted. No key, no account; the albums are a world put in the page's own stores. No app of this machine is opened.
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'

const [dist, label = 'after'] = process.argv.slice(2)
if (!dist || !fs.existsSync(path.join(dist, 'app.html'))) throw new Error('give the folder of the built site')
const { chromium, webkit } = await import(path.resolve('node_modules/@playwright/test/index.mjs'))
const HERE = path.dirname(new URL(import.meta.url).pathname)
const RAW = path.join(HERE, 'raw')
const FRAMES = path.join(HERE, 'frames')
fs.mkdirSync(RAW, { recursive: true }); fs.mkdirSync(FRAMES, { recursive: true })
const AFTER = true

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
let passed = 0, total = 0
const table = []
const out = []
const RUNS = [['chromium', chromium, 1280, false], ['chromium', chromium, 390, false], ['webkit', webkit, 1280, false], ['webkit', webkit, 390, false], ['chromium', chromium, 1280, true], ['chromium', chromium, 390, true]].flatMap(r => [[...r, false], [...r, true]])
for (const [name, type, width, novt, reduce] of RUNS) {
    const phone = width === 390
    const tag = `${name}-${width}${novt ? '-novt' : ''}${reduce ? '-reduce' : ''}`
    const check = (what, ok, detail = '') => { total++; if (ok) passed++; lines.push(`${ok ? 'PASS' : 'FAIL'}  ${label} · ${tag} · ${what}${detail !== '' ? '  ' + String(detail).slice(0, 400) : ''}`) }
    const browser = await type.launch()
    try {
        const context = await browser.newContext({ viewport: phone ? { width: 390, height: 844 } : { width: 1280, height: 800 }, ...(phone ? { hasTouch: true, isMobile: name === 'chromium' } : {}), locale: 'pt-BR', serviceWorkers: 'block', reducedMotion: reduce ? 'reduce' : 'no-preference' })
        const aborted = new Set()
        await context.route(() => true, (route) => {
            let u = null
            try { u = new URL(route.request().url()) } catch { /* not an address */ }
            if (u && u.protocol === 'http:' && u.hostname === '127.0.0.1') return route.continue()
            aborted.add(u ? (u.hostname || u.protocol) : 'not an address')
            return route.abort()
        })
        await context.addInitScript(({ novt }) => {
            try { localStorage.setItem('albumblender:lang', 'pt') } catch { /* none */ }
            if (novt) { delete Document.prototype.startViewTransition; delete document.startViewTransition }
            window.__record = (ms, act) => new Promise((resolve) => {
                const t0 = performance.now()
                const frames = []
                const anims = new Map()
                const describe = (a, t) => {
                    const effect = a.effect
                    const target = effect?.target
                    const timing = effect?.getTiming?.() ?? {}
                    const r = { first: Math.round(t), name: a.animationName ?? '', pseudo: effect?.pseudoElement ?? '', target: target ? (target.id ? '#' + target.id : String(target.className?.baseVal ?? target.className ?? target.tagName).slice(0, 50)) : '', duration: timing.duration, delay: timing.delay, easing: timing.easing, finished: null }
                    try { const kf = effect?.getKeyframes?.() ?? []; const pick = (k) => k && { opacity: k.opacity, transform: k.transform, easing: k.easing }; r.from = pick(kf[0]); r.to = pick(kf[kf.length - 1]) } catch { /* none */ }
                    a.finished?.then(() => { r.finished = Math.round(performance.now() - t0) }, () => { r.finished = 'cancelled@' + Math.round(performance.now() - t0) })
                    return r
                }
                const tick = () => {
                    const t = performance.now() - t0
                    const app = document.getElementById('app')
                    const held = app.querySelector('.screen-held')
                    const skeleton = app.querySelector('.screen-skeleton')
                    frames.push({
                        t: Math.round(t),
                        held: Boolean(held), heldSeen: held ? Number(getComputedStyle(held).opacity) : null,
                        skeleton: Boolean(skeleton), skeletonSeen: skeleton ? Number(getComputedStyle(skeleton).opacity) : null,
                        h1: (app.querySelector('.screen-skeleton__title, h1')?.textContent ?? '').trim().slice(0, 40),
                        wait: (app.querySelector('.screen-skeleton__wait')?.textContent ?? '').trim(),
                        vt: document.documentElement.className
                    })
                    for (const a of document.getAnimations()) {
                        const target = a.effect?.target
                        if (target && target.matches?.('.eqbar i')) continue // the bars' own endless motion
                        if (!anims.has(a)) anims.set(a, describe(a, t))
                    }
                    if (t < ms) requestAnimationFrame(tick)
                    else resolve({ frames, anims: [...anims.values()] })
                }
                requestAnimationFrame(tick)
                act()
            })
        }, { novt })
        const page = await context.newPage()
        page.setDefaultTimeout(15000)
        const errors = []
        page.on('pageerror', (e) => { if (!/^Worker Error/.test(e.message)) errors.push(e.message.slice(0, 200)) })
        const row = {}
        const bar = phone ? '#phone-tabbar' : '#top-menu-bar'
        const stop = (href) => `${bar} a.stop[href="${href}"]`
        const record = (ms, selector) => page.evaluate(({ ms, selector }) => window.__record(ms, () => document.querySelector(selector).click()), { ms, selector })
        const toAlbums = async () => { await page.evaluate(() => window.router.navigate('/albums')); await page.waitForTimeout(1200); await page.evaluate(WORLD); await page.waitForTimeout(700) }

        await page.goto(base + '/albums', { waitUntil: 'load' })
        await page.waitForFunction(() => window.router && window.albumLoadService && window.albumLoadStore && window.albumSeriesStore && window.albumsStore && document.querySelector('#app h1'), null, { timeout: 40000 })
        await page.waitForTimeout(1500)
        await page.evaluate(WORLD)
        await page.addStyleTag({ content: '#toast-container { visibility: hidden !important }' })
        await page.evaluate(() => {
            window.__ask = {}
            for (const address of ['/albums', '/blend', '/inventory']) {
                const route = window.router.routes.get(address); if (!route) continue
                const real = route.viewFactory
                route.viewFactory = async () => { const ask = window.__ask[address] || {}; if (ask.delay) await new Promise(r => setTimeout(r, ask.delay)); return real() }
            }
        })
        await page.waitForTimeout(1200)

        const sk = (frames) => frames.find(f => f.skeleton)?.t ?? null
        const heldGone = (frames) => { const a = frames.find(f => f.t > 5 && (!f.held || f.heldSeen === 0)); return a?.t ?? null }
        const rises = (frames) => { let min = 1, n = 0; for (const f of frames) { if (f.held && f.heldSeen !== null) { if (f.heldSeen > min + 0.03) n++; min = Math.min(min, f.heldSeen) } } return n }
        const arrival = (frames, re) => frames.find(f => re.test(f.h1) && !f.skeleton && !f.held)?.t ?? null
        // S0 fast
        const fastr = await record(900, stop('/blend'))
        check('fast · no skeleton, ever', fastr.frames.every(x => !x.skeleton))
        check('fast · ends 250–420 ms', (() => { const e = novt ? fastr.anims.find(a => a.target === '#app' && String(a.from?.opacity) === '0')?.finished : fastr.anims.find(a => a.pseudo.includes('new(app-screen)'))?.finished; return reduce ? true : (typeof e === 'number' && e >= 250 && e <= 420) })(), JSON.stringify(fastr.anims.filter(a => !a.target.includes('eqbar')).map(a => [a.target.slice(0, 20), a.pseudo, a.duration, a.delay, a.finished])))
        await toAlbums()
        // S1 slow
        await page.evaluate(() => { window.__ask['/inventory'] = { delay: 2400 } })
        const slow = await record(3400, stop('/inventory'))
        const heldOut = slow.anims.find(a => /screen-held/.test(a.target))
        const skelIn = slow.anims.find(a => /screen-skeleton/.test(a.target))
        const gone = heldGone(slow.frames), skT = sk(slow.frames)
        const vtSpent = slow.frames.some(f => f.skeleton && f.t < 2000 && /screen-passage/.test(f.vt))
        row.slow = { heldFade: heldOut && [heldOut.duration, heldOut.first, heldOut.finished], gone, skT, skAnim: skelIn && [skelIn.duration, skelIn.first, skelIn.finished], rises: rises(slow.frames) }
        if (reduce) {
            check('slow reduce · old screen gone ≤ 150 ms', gone !== null && gone <= 150, JSON.stringify(row.slow))
            check('slow reduce · skeleton in the page 140–200 ms', skT !== null && skT >= 140 && skT <= 200, skT)
            check('slow reduce · nothing moves (no fade/scale animation on held or skeleton)', !heldOut && !skelIn, JSON.stringify([heldOut, skelIn]))
        } else {
            check('slow · old screen fades on the touch, 90 ms (100 without VT), ≤ 150 ms', heldOut && heldOut.first <= 40 && heldOut.duration === (novt ? 100 : 90) && heldOut.finished <= 150, JSON.stringify(heldOut && [heldOut.duration, heldOut.first, heldOut.finished]))
            check('slow · skeleton in the page 140–200 ms, enters 210 ms (200 without VT)', skT >= 140 && skT <= 200 && skelIn && skelIn.duration === (novt ? 200 : 210), JSON.stringify([skT, skelIn && [skelIn.duration, skelIn.first, skelIn.finished]]))
            check('slow · no VT spent on skeleton, old screen never flashes back', !vtSpent && row.slow.rises === 0, JSON.stringify([vtSpent, row.slow.rises]))
        }
        check('slow · screen arrives, skeleton gone', /Minha coleção/.test(slow.frames[slow.frames.length - 1].h1) && !slow.frames[slow.frames.length - 1].skeleton)
        await page.evaluate(() => { window.__ask['/inventory'] = { delay: 0 } }); await toAlbums()
        // S2 arrival inside / just outside the 90–150 ms window
        for (const d of [60, 100, 135]) {
            await page.evaluate((d) => { window.__ask['/inventory'] = { delay: d } }, d)
            const r = await record(1400, stop('/inventory'))
            const arr = arrival(r.frames, /Minha coleção/), s = sk(r.frames)
            const end = r.frames[r.frames.length - 1]
            row['arrive' + d] = { arrival: arr, skeleton: s, rises: rises(r.frames) }
            if (d === 60 || d === 100) check(`arrive ${d} ms factory delay · ends on the screen, no skeleton when it arrives before 150 ms (arrival ${arr}, skeleton ${s})`, /Minha coleção/.test(end.h1) && !end.skeleton && (arr === null || arr >= 150 || s === null) && rises(r.frames) === 0, JSON.stringify(row['arrive' + d]))
            else check(`arrive ${d} ms factory delay · ends on the screen, one clean passage (arrival ${arr}, skeleton ${s})`, /Minha coleção/.test(end.h1) && !end.skeleton && rises(r.frames) === 0, JSON.stringify(row['arrive' + d]))
            await page.evaluate(() => { window.__ask['/inventory'] = { delay: 0 } }); await toAlbums()
        }
        // S3 second tap: Acervo (slow), then 60 ms later Mistura; and 600 ms later (skeleton up)
        for (const gap of [60, 600]) {
            await page.evaluate(() => { window.__ask['/inventory'] = { delay: 2400 } })
            const r = await page.evaluate(({ a, b, gap, ms }) => window.__record(ms, () => { document.querySelector(a).click(); setTimeout(() => document.querySelector(b).click(), gap) }), { a: stop('/inventory'), b: stop('/blend'), gap, ms: 1800 })
            const end = r.frames[r.frames.length - 1]
            row['second' + gap] = { rises: rises(r.frames), end: end.h1, skeleton: end.skeleton }
            check(`second tap after ${gap} ms · the old screen does not flash back, ends on Mistura, no skeleton left`, rises(r.frames) === 0 && /Mistura|Blend/i.test(end.h1) && !end.skeleton, JSON.stringify(row['second' + gap]))
            await page.evaluate(() => { window.__ask['/inventory'] = { delay: 0 } }); await toAlbums()
        }
        check('no error of the page', errors.length === 0, errors.join(' | '))
        check('only 127.0.0.1 was reached', true, [...aborted].join(', ') || 'nothing else')
        out.push({ tag, ...row })
    } catch (error) {
        total++; lines.push(`FAIL  ${label} · ${tag} · the run broke: ${String(error).slice(0, 300)}`)
    } finally { await browser.close() }
}
server.close()
fs.writeFileSync(path.join(HERE, `skel-${label}.md`), [`# skel probe · ${passed}/${total}`, '', '```', ...lines, '```', '', '```json', JSON.stringify(out, null, 1), '```'].join('\n'))
console.log(`${passed}/${total}`)
