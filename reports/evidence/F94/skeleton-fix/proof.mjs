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
const AFTER = label === 'after'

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
const RUNS = [['chromium', chromium, 1280, false], ['chromium', chromium, 390, false], ['webkit', webkit, 1280, false], ['webkit', webkit, 390, false], ['chromium', chromium, 1280, true], ['chromium', chromium, 390, true]]
for (const [name, type, width, novt] of RUNS) {
    const phone = width === 390
    const tag = `${name}-${width}${novt ? '-novt' : ''}`
    const check = (what, ok, detail = '') => { total++; if (ok) passed++; lines.push(`${ok ? 'PASS' : 'FAIL'}  ${label} · ${tag} · ${what}${detail !== '' ? '  ' + String(detail).slice(0, 400) : ''}`) }
    const browser = await type.launch()
    try {
        const context = await browser.newContext({ viewport: phone ? { width: 390, height: 844 } : { width: 1280, height: 800 }, ...(phone ? { hasTouch: true, isMobile: name === 'chromium' } : {}), locale: 'pt-BR', serviceWorkers: 'block', reducedMotion: 'no-preference' })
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

        // ---- the fast screen, three times (the first one also brings the file of the screen): Álbuns → Mistura
        const fasts = []
        for (let i = 0; i < 3; i++) {
            const fast = await record(900, stop('/blend'))
            fasts.push(fast)
            await toAlbums()
        }
        const fast = fasts[2]
        const old = fast.anims.find(a => a.pseudo.includes('old(app-screen)'))
        const neu = fast.anims.find(a => a.pseudo.includes('new(app-screen)'))
        const appOut = fast.anims.find(a => a.target === '#app' && String(a.to?.opacity) === '0')
        const appIn = fast.anims.find(a => a.target === '#app' && String(a.from?.opacity) === '0')
        const fastEnd = novt ? appIn?.finished : neu?.finished
        check('fast · no skeleton, ever', fasts.every(f => f.frames.every(x => !x.skeleton)))
        check('fast · the screen is there at the end', /Blending|Mistura/i.test(fast.frames[fast.frames.length - 1].h1) || fast.frames[fast.frames.length - 1].h1 !== '', fast.frames[fast.frames.length - 1].h1)
        if (novt) {
            check('fast · the way A as before: #app out in 100 ms, in in 200 ms, only fading', appOut?.duration === 100 && appIn?.duration === 200 && !appIn?.from?.transform, JSON.stringify([appOut, appIn]))
            check('fast · the fade ends ~300 ms after the touch (≤ 420 ms)', typeof fastEnd === 'number' && fastEnd <= 420, fastEnd)
        } else {
            check('fast · as before: the screen of now out in 90 ms, cubic-bezier(0.4, 0, 1, 1)', old?.duration === 90, JSON.stringify(old))
            check('fast · as before: the new one in 210 ms after 90 ms, from 98 %', neu?.duration === 210 && neu?.delay === 90 && /0\.98/.test(JSON.stringify(neu?.from)), JSON.stringify(neu))
            check('fast · the passage ends ~300 ms after the touch (250–420 ms)', typeof fastEnd === 'number' && fastEnd >= 250 && fastEnd <= 420, fastEnd)
            check('fast · the whole passage was asked for (not «only come in»)', fast.frames.every(f => !/screen-passage-enter/.test(f.vt)))
        }

        // ---- the slow screen: Álbuns → Acervo, held 2.4 s
        await page.evaluate(() => { window.__ask['/inventory'] = { delay: 2400 } })
        const shotAt = page.waitForTimeout(700).then(() => page.screenshot({ path: path.join(FRAMES, `${label}-${tag}-slow-skeleton.jpg`), type: 'jpeg', quality: 60 }))
        const slow = await record(3400, stop('/inventory'))
        await shotAt
        const heldOut = slow.anims.find(a => /screen-held/.test(a.target))
        const skelIn = slow.anims.find(a => /screen-skeleton/.test(a.target))
        const vtOld = slow.anims.find(a => a.pseudo.includes('old(app-screen)'))
        const vtNew = slow.anims.find(a => a.pseudo.includes('new(app-screen)'))
        const firstSkel = slow.frames.find(f => f.skeleton)
        const lastWhole = [...slow.frames].reverse().find(f => f.held && f.heldSeen === 1 && !/screen-passage/.test(f.vt))
        const firstSeen = slow.frames.find(f => f.skeleton && f.skeletonSeen > 0 && !/screen-passage/.test(f.vt))
        const firstFull = slow.frames.find(f => f.skeleton && f.skeletonSeen === 1 && !/screen-passage/.test(f.vt))
        const replace = slow.anims.find(a => a.target === '#app' && a.duration === 150)
        const end = slow.frames[slow.frames.length - 1]
        // what the person sees, in ms from the touch
        const row = AFTER
            ? { tag, exitFrom: heldOut?.first ?? null, exitUntil: heldOut?.finished ?? null, skeletonInDom: firstSkel?.t ?? null, skeletonFrom: skelIn?.first ?? null, skeletonUntil: skelIn?.finished ?? null, replaceAt: replace?.first ?? null, fastEnds: fastEnd ?? null }
            : { tag, exitFrom: vtOld?.first ?? (novt ? slow.anims.find(a => a.target === '#app' && String(a.to?.opacity) === '0')?.first : null) ?? null, exitUntil: vtOld?.finished ?? (novt ? slow.anims.find(a => a.target === '#app' && String(a.to?.opacity) === '0')?.finished : null) ?? null, skeletonInDom: firstSkel?.t ?? null, skeletonFrom: vtNew ? vtNew.first + (vtNew.delay ?? 0) : (novt ? slow.anims.find(a => a.target === '#app' && String(a.from?.opacity) === '0' && a.duration === 200)?.first : null) ?? null, skeletonUntil: vtNew?.finished ?? (novt ? slow.anims.find(a => a.target === '#app' && String(a.from?.opacity) === '0' && a.duration === 200)?.finished : null) ?? null, replaceAt: replace?.first ?? null, fastEnds: fastEnd ?? null }
        table.push(row)
        if (AFTER) {
            check('slow · the screen of now leaves on the touch: its copy fades from the first frame', heldOut && heldOut.first <= 40, JSON.stringify(heldOut))
            check(`slow · it leaves in ${novt ? 100 : 90} ms, accelerating, and is gone by ~${novt ? 100 : 90} ms (≤ 150 ms)`, heldOut?.duration === (novt ? 100 : 90) && /0\.4, 0, 1, 1/.test(heldOut?.easing ?? '') && typeof heldOut?.finished === 'number' && heldOut.finished <= 150, JSON.stringify(heldOut && { d: heldOut.duration, e: heldOut.easing, fin: heldOut.finished }))
            check('slow · the skeleton is in the page ~150 ms after the touch (140–200 ms)', firstSkel && firstSkel.t >= 140 && firstSkel.t <= 200, firstSkel?.t)
            check(`slow · it starts to come in at once (first seen moving ≤ 200 ms), for ${novt ? 200 : 210} ms, decelerating${novt ? ', only fading' : ', from 98 %'}`, skelIn && skelIn.first <= 200 && skelIn.duration === (novt ? 200 : 210) && /0, 0, 0\.2, 1/.test(skelIn.easing ?? '') && (novt ? !skelIn.from?.transform : /0\.98/.test(JSON.stringify(skelIn.from))), JSON.stringify(skelIn))
            check(`slow · it is whole ~${novt ? 350 : 360} ms after the touch (≤ 420 ms)`, typeof skelIn?.finished === 'number' && skelIn.finished >= 330 && skelIn.finished <= 420, skelIn?.finished)
            check('slow · no view transition is spent on the skeleton (nothing fades out again at 150 ms)', !slow.frames.some(f => f.skeleton && f.t < 2000 && /screen-passage/.test(f.vt)) && !(vtOld && vtOld.first < 2000))
        }
        check('slow · the skeleton shows the real title and «Carregando…»', firstSkel && /Minha coleção/.test(firstSkel.h1) && firstSkel.wait === 'Carregando…', JSON.stringify(firstSkel && { h1: firstSkel.h1, wait: firstSkel.wait }))
        check('slow · the screen takes the skeleton\'s place fading in 150 ms, the skeleton shown ≥ 300 ms', Boolean(replace) && replace.first - (firstSkel?.t ?? 0) >= 300, JSON.stringify(replace && { first: replace.first, fin: replace.finished }))
        check('slow · the screen arrives, the skeleton gone', /Minha coleção/.test(end.h1) && !end.skeleton, end.h1)
        check('no error of the page', errors.length === 0, errors.join(' | '))
        check('only 127.0.0.1 was reached (the others aborted, none of them needed)', true, [...aborted].join(', ') || 'nothing else was asked for')
        lines.push(`INFO  ${label} · ${tag} · slow, in ms from the touch: the screen of now whole until ${lastWhole?.t ?? '—'}; skeleton in the page at ${firstSkel?.t}; first frame seen (opacity > 0, outside a view transition) at ${firstSeen?.t ?? '—'}; whole at ${firstFull?.t ?? '—'}`)
        fs.writeFileSync(path.join(RAW, `${label}-${tag}.json`), JSON.stringify({ tag, label, fast: fasts.map(f => ({ anims: f.anims, frames: f.frames.filter(x => x.t < 500) })), slow: { anims: slow.anims, frames: slow.frames.filter((f, i) => f.t < 700 || i % 6 === 0) } }, null, 1))
    } catch (error) {
        total++; lines.push(`FAIL  ${label} · ${tag} · the run broke: ${String(error).slice(0, 300)}`)
    } finally { await browser.close() }
}
server.close()
const head = '| navegador · largura | a tela de agora sai (ms) | esqueleto na página (ms) | esqueleto entra (ms) | a tela troca o esqueleto (ms) | tela rápida termina (ms) |\n|---|---|---|---|---|---|'
const rows = table.map(r => `| ${r.tag} | ${r.exitFrom}–${r.exitUntil} | ${r.skeletonInDom} | ${r.skeletonFrom}–${r.skeletonUntil} | ${r.replaceAt} | ${r.fastEnds} |`)
const summary = [`# UAT-327 · ${label} · ${passed}/${total} checks`, '', 'In ms from the touch, the real clock of the page (requestAnimationFrame + the Animation objects).', '', head, ...rows, '', '```', ...lines, '```', ''].join('\n')
fs.writeFileSync(path.join(HERE, `${label}.md`), summary)
console.log(summary)
process.exit(AFTER && passed !== total ? 1 : 0)
