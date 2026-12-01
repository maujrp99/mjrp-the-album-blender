// The entry page on the phone (F80, F96): the browser check, on a BUILT site (the owner, 2026-12-01: «verifique na versao mobile, pq tinha defeito tb»).
//   PW=<folder with node_modules/playwright> DIST=<built site> SIDE=<before|after> OUT=<folder> [ONLY=<part of a case name>] node phone.mjs
// Chromium as a phone with touch and WebKit as an iPhone, at 390x844 and 375x812, motion on and «reduce motion», with and without `?nogl`
// (16 cases, visitor, Portuguese), plus signed in and English at 390 on each engine.
// SAFETY. Serves the built site on 127.0.0.1; every context aborts Apple's and Spotify's hosts, every scheme that is not http(s)/data/blob,
// production Firebase and every other host that is not the page's fonts or the cover images (is1-ssl.mzstatic.com, GET, images).
// No link is clicked or opened: links are judged by their address. The only taps are on the page's own buttons (the row's two arrows, the
// language switch) and the only gestures are swipes of the finger (Chromium, through the browser's own touch input). The signed-in page is a
// stand-in record in the page's own storage (the key gate.js reads): no password, no account.
import { createRequire } from 'node:module'
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'

const require = createRequire(path.join(process.env.PW, 'package.json'))
const { chromium, webkit, devices } = require('playwright')
const OUT = process.env.OUT, DIST = path.resolve(process.env.DIST), SIDE = process.env.SIDE || 'after'
fs.mkdirSync(OUT, { recursive: true })
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.ico': 'image/x-icon' }
const MUSIC = /(^|\.)(apple\.com|itunes\.com|spotify\.com|scdn\.co|spotifycdn\.com)$/
const FONTS = new Set(['fonts.googleapis.com', 'fonts.gstatic.com'])
const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://x')
    let file = path.join(DIST, decodeURIComponent(url.pathname))
    if (url.pathname === '/') file = path.join(DIST, 'index.html')
    if (!file.startsWith(DIST) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' })
    fs.createReadStream(file).pipe(res)
})
await new Promise(r => server.listen(0, '127.0.0.1', r))
const base = `http://127.0.0.1:${server.address().port}`

const lines = [], blocked = new Set()
let passed = 0, failed = 0
const note = (name, what, ok, detail = '') => { if (ok) passed++; else failed++; lines.push(`${ok ? 'PASS' : 'FAIL'}  ${name}: ${what}${detail ? '\n      ' + String(detail).slice(0, 600) : ''}`) }
const STORIES = ['a1', 'start', 'albums', 'blend', 'flip', 'playlists', 'inventory', 'crate-shelf', 'end']

/** Read from the page, at the place it is scrolled to: what is wider than the screen, what is too small to read, what is cut. */
const readView = () => {
    const W = document.documentElement.clientWidth, H = innerHeight
    const shown = (el) => { const s = getComputedStyle(el); const r = el.getBoundingClientRect(); return s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0.05 && r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < H }
    const clipped = (el) => { for (let p = el.parentElement; p; p = p.parentElement) { const s = getComputedStyle(p); if (/(hidden|clip|auto|scroll)/.test(s.overflowX)) return true } return false }
    const wide = [], small = [], cut = []
    for (const el of document.body.querySelectorAll('*')) {
        if (!shown(el) || el.matches('.skip, .sr, .s-q, .s-mask')) continue // the skip link and the screen-reader texts are off the screen by design; the search drawing types its text under a mask
        const r = el.getBoundingClientRect()
        if ((r.right > W + 0.5 || r.left < -0.5) && !clipped(el) && getComputedStyle(el).position !== 'fixed') wide.push(`${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}.${String(el.className).split(' ')[0]} ${Math.round(r.left)}..${Math.round(r.right)}`)
        const own = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())
        if (!own) continue
        const s = getComputedStyle(el)
        if (parseFloat(s.fontSize) < 12 && !el.closest('[aria-hidden=true]')) small.push(`${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]} ${s.fontSize} «${el.textContent.trim().slice(0, 30)}»`)
        if ((s.overflow !== 'visible' || s.textOverflow === 'ellipsis') && (el.scrollWidth > el.clientWidth + 1) && !el.closest('#shelf')) cut.push(`${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]} «${el.textContent.trim().slice(0, 40)}» ${el.scrollWidth}>${el.clientWidth}`)
    }
    return { W, page: document.documentElement.scrollWidth, body: document.body.scrollWidth, x: scrollX, wide, small, cut }
}
/** The bottom bar: where it is, its five stops, each label against the bars and against its neighbours. */
const readBar = () => {
    const bar = document.querySelector('.thread.pbar'); if (!bar) return null
    const R = (el) => { const r = el.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height } }
    const hit = (a, b) => a.l < b.r - 0.5 && b.l < a.r - 0.5 && a.t < b.b - 0.5 && b.t < a.b - 0.5
    const stops = [...bar.querySelectorAll('.stop')].filter(s => getComputedStyle(s).display !== 'none')
    const labels = stops.map(s => { const t = [...s.querySelectorAll('*')].find(e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) || s; return { text: s.textContent.trim(), r: R(t), stop: R(s), size: getComputedStyle(t).fontSize, href: s.getAttribute('href') } })
    const bars = [...bar.querySelectorAll('#eqbar i, .eqbar i')].filter(i => getComputedStyle(i).display !== 'none' && getComputedStyle(i).visibility !== 'hidden' && i.getBoundingClientRect().height > 0).map(R)
    let overBars = 0, overEach = 0
    for (const a of labels) { for (const b of bars) if (hit(a.r, b)) overBars++; for (const b of labels) if (a !== b && hit(a.r, b.r)) overEach++ }
    return { pos: getComputedStyle(bar).position, bar: R(bar), H: innerHeight, W: document.documentElement.clientWidth, labels, bars: bars.length, overBars, overEach }
}
const readCrate = () => {
    const crate = document.getElementById('crate-css'), box = document.getElementById('box'), stage = document.getElementById('stage'), scene = document.getElementById('scene')
    const R = (el) => { const r = el.getBoundingClientRect(); return { l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom) } }
    const sl = [...box.querySelectorAll('.sl')].filter(im => im.classList.contains('vis') || !document.documentElement.classList.contains('js'))
    const who = document.getElementById('who'), am = document.getElementById('am'), b = who.querySelector('b')
    return {
        live: stage.classList.contains('live'), canvas: !!document.querySelector('#stage canvas.gl, #gl canvas'), opacity: getComputedStyle(crate).opacity,
        yaw: getComputedStyle(crate).getPropertyValue('--yaw').trim(), boxTransform: getComputedStyle(box).transform.slice(0, 40),
        shown: sl.length, lifted: sl.filter(im => im.style.zIndex === '30').length, leaning: sl.filter(im => /rotateX\(-38deg\)/.test(im.style.transform)).length,
        transforms: sl.map(im => im.style.transform).join('|'), loaded: sl.filter(im => im.complete && im.naturalWidth > 0).length,
        scene: R(scene), front: R(crate.querySelector('.front')), sleeves: sl.map(R),
        who: who.textContent, name: b ? { size: getComputedStyle(b).fontSize, cut: b.scrollWidth > b.clientWidth + 1 || b.scrollHeight > b.clientHeight + 1, r: R(b) } : null,
        whoSize: getComputedStyle(who).fontSize, src: (() => { const s = document.querySelector('.caption .src'); return s ? `${s.textContent} ${getComputedStyle(s).fontSize}` : '' })(),
        am: am ? { ...R(am), h: am.getBoundingClientRect().height, shown: getComputedStyle(am).display !== 'none', text: am.textContent.trim(), href: am.getAttribute('href') } : null
    }
}
const readShelf = () => {
    const sec = document.getElementById('crate-shelf'), row = document.getElementById('shelf'); if (!sec || !row) return null
    const R = (el) => { const r = el.getBoundingClientRect(); return { l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height) } }
    const cards = [...row.querySelectorAll('.al')]
    const W = document.documentElement.clientWidth
    const title = sec.querySelector('h2, h3')
    return {
        title: title ? title.textContent.trim() : '', cards: cards.length, row: R(row), scrollW: row.scrollWidth, clientW: row.clientWidth, x: Math.round(row.scrollLeft),
        peek: cards.filter(c => { const r = c.getBoundingClientRect(); return r.left < W && r.right > W }).length,
        names: cards.slice(0, 3).map(c => c.querySelector('b').textContent),
        nameSizes: [...new Set(cards.map(c => getComputedStyle(c.querySelector('b')).fontSize))].join(','),
        nameCut: cards.filter(c => { const b = c.querySelector('b'); return b.scrollWidth > b.clientWidth + 1 }).length,
        nameLong: cards.map(c => c.querySelector('b')).filter(b => b.scrollHeight > b.clientHeight + 1).map(b => b.textContent),
        nameLines: Math.max(...cards.map(c => { const b = c.querySelector('b'); return Math.round(b.clientHeight / parseFloat(getComputedStyle(b).lineHeight)) })),
        buttons: cards.map(c => c.querySelector('a.am')).filter(Boolean).map(a => ({ h: a.getBoundingClientRect().height, w: a.getBoundingClientRect().width, fits: a.scrollWidth <= a.clientWidth + 1, size: getComputedStyle(a).fontSize, href: a.getAttribute('href') })),
        buttonTops: new Set(cards.map(c => c.querySelector('a.am')).filter(Boolean).map(a => Math.round(a.getBoundingClientRect().top))).size,
        covers: cards.map(c => c.querySelector('img')).filter(im => im && im.complete && im.naturalWidth > 0).length,
        arrows: ['shelf-prev', 'shelf-next'].map(id => { const b = document.getElementById(id); return { ...R(b), off: b.getAttribute('aria-disabled'), name: b.getAttribute('aria-label') } })
    }
}

const CASES = []
for (const engine of ['chromium', 'webkit']) for (const [width, height] of [[390, 844], [375, 812]]) for (const reduce of [false, true]) for (const query of ['', '?nogl']) {
    CASES.push({ engine, width, height, reduce, query, lang: 'pt', signedIn: false })
}
for (const engine of ['chromium', 'webkit']) {
    CASES.push({ engine, width: 390, height: 844, reduce: false, query: '', lang: 'en', signedIn: true })
    CASES.push({ engine, width: 390, height: 844, reduce: false, query: '', lang: 'pt', signedIn: true })
    CASES.push({ engine, width: 375, height: 812, reduce: false, query: '', lang: 'en', signedIn: false })
}
const SHOTS = (c) => c.width === 390 && !c.reduce && !c.query || (c.width === 375 && !c.reduce && !c.query && !c.signedIn) || (c.reduce && c.width === 390 && !c.query)

for (const c of CASES) {
    const name = `${c.engine}-${c.width}-${c.lang}-${c.signedIn ? 'in' : 'out'}${c.reduce ? '-reduce' : ''}${c.query ? '-nogl' : ''}`
    if (process.env.ONLY && !name.includes(process.env.ONLY)) continue
    const browser = await (c.engine === 'webkit' ? webkit : chromium).launch()
    const device = c.engine === 'webkit' ? devices['iPhone 14'] : devices['Pixel 7']
    const ctx = await browser.newContext({ ...device, viewport: { width: c.width, height: c.height }, reducedMotion: c.reduce ? 'reduce' : 'no-preference', locale: 'pt-BR', colorScheme: 'dark' })
    await ctx.route('**/*', (route) => {
        const req = route.request()
        let u
        try { u = new URL(req.url()) } catch { return route.abort() }
        if (u.protocol === 'data:' || u.protocol === 'blob:') return route.continue()
        if (u.protocol !== 'http:' && u.protocol !== 'https:') { blocked.add(u.protocol); return route.abort() }
        if (MUSIC.test(u.hostname)) { blocked.add(u.hostname); return route.abort() }
        if (u.hostname === '127.0.0.1' || FONTS.has(u.hostname)) return route.continue()
        if (u.hostname === 'is1-ssl.mzstatic.com' && req.method() === 'GET' && req.resourceType() === 'image') return route.continue()
        blocked.add(u.hostname); return route.abort()
    })
    if (c.lang === 'en') await ctx.addInitScript(() => { try { localStorage.setItem('albumblender:lang', 'en') } catch { /* Portuguese */ } })
    if (c.signedIn) await ctx.addInitScript(() => { try { localStorage.setItem('firebase:authUser:AIzaStandIn:[DEFAULT]', JSON.stringify({ uid: 'stand-in', isAnonymous: false })) } catch { /* visitor */ } })
    const page = await ctx.newPage()
    const errs = [], asked3d = []
    page.on('pageerror', e => errs.push(String(e)))
    page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR_FAILED|blocked|access control/i.test(m.text())) errs.push(m.text()) })
    page.on('request', r => { if (/three|crate3d/.test(r.url())) asked3d.push(r.url().split('/').pop()) })
    await page.goto(base + '/' + c.query, { waitUntil: 'load' })
    await page.waitForFunction(() => document.documentElement.classList.contains('js'))
    await page.waitForTimeout(4500) // the account answers within 600 ms; the read of the published crate (aborted here) gives up and the fixed set stays
    const shot = async (label) => { if (SHOTS(c)) await page.screenshot({ path: path.join(OUT, `${SIDE}-${name}-${label}.png`) }) }

    note(name, 'no error on the page', errs.length === 0, errs.join(' | '))
    note(name, 'the 3D crate is never asked for on the phone', asked3d.length === 0, asked3d.join(', '))
    const state = await page.evaluate(() => ({ lang: document.documentElement.lang, in: document.documentElement.classList.contains('in'), phone: window.__splash.phone, reduce: window.__splash.reduce, h1: document.getElementById('h1').textContent.trim() }))
    note(name, `the page is the phone's, ${c.lang}, ${c.signedIn ? 'signed in' : 'visitor'}`, state.phone && state.in === c.signedIn && (c.lang === 'en' ? state.lang === 'en' : state.lang === 'pt-BR') && state.reduce === c.reduce, JSON.stringify(state))

    // the opening: the top bar, the crate, the caption
    const top = await page.evaluate(() => { const W = document.documentElement.clientWidth; return [...document.querySelectorAll('.top .wrap > *, .top .acct > *')].filter(e => getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0).map(e => { const r = e.getBoundingClientRect(); return { el: e.tagName.toLowerCase() + '.' + String(e.className).split(' ')[0], l: Math.round(r.left), r: Math.round(r.right), h: Math.round(r.height), out: r.right > W + 0.5 || r.left < -0.5 } }) })
    note(name, 'the top bar ends inside the screen', top.every(t => !t.out), top.map(t => `${t.el} ${t.l}..${t.r}`).join(', '))
    const big = await page.evaluate(() => [...document.querySelectorAll('.hero .btn')].filter(b => getComputedStyle(b).display !== 'none' && b.getBoundingClientRect().height > 0).map(b => b.textContent.trim()))
    note(name, 'the opening has no big button (UAT-294, UAT-297)', big.length === 0, big.join(', '))
    const kicker = await page.evaluate(() => [...document.querySelectorAll('.hero .kicker')].filter(k => getComputedStyle(k).display !== 'none' && k.textContent.trim()).map(k => k.textContent.trim()))
    note(name, 'no orange line above the title (UAT-292)', kicker.length === 0, kicker.join(', '))
    const crate = await page.evaluate(readCrate)
    note(name, 'the crate is the CSS one, shown, on a diagonal, its covers loaded, none lifted and none leaning (UAT-293, UAT-297)', !crate.live && crate.opacity === '1' && crate.shown >= 5 && crate.loaded === crate.shown && crate.lifted === 0 && crate.leaning === 0 && /deg/.test(crate.yaw) && crate.yaw !== '0deg', `yaw ${crate.yaw}, box ${crate.boxTransform}, shown ${crate.shown}, loaded ${crate.loaded}, lifted ${crate.lifted}, leaning ${crate.leaning}`)
    note(name, 'the crate and its front board are inside the screen sideways and the board inside the scene (the scene cuts the top of the covers at the back, as in the approved opening of F96)', crate.front.l >= 0 && crate.front.r <= c.width && crate.front.b <= crate.scene.b + 1 && crate.sleeves.every(s => s.l >= 0 && s.r <= c.width), `scene ${JSON.stringify(crate.scene)} board ${JSON.stringify(crate.front)} sleeves top ${Math.min(...crate.sleeves.map(s => s.t))} left ${Math.min(...crate.sleeves.map(s => s.l))} right ${Math.max(...crate.sleeves.map(s => s.r))}`)
    note(name, 'the caption says the album and the year, whole, 12 px or more, with the 44 px button inside the screen (UAT-290)', crate.name && !crate.name.cut && parseFloat(crate.name.size) >= 12 && parseFloat(crate.whoSize) >= 12 && /\d{4}$/.test(crate.who) && !/ · /.test(crate.who) && crate.am && crate.am.shown && crate.am.h >= 44 && crate.am.l >= 0 && crate.am.r <= c.width && /^https:\/\/music\.apple\.com\/[a-z]{2}\/album\//.test(crate.am.href), `${crate.who} | name ${JSON.stringify(crate.name)} | ${crate.src} | button ${JSON.stringify(crate.am)}`)
    await shot('1-opening')

    // every story, in order: nothing wider than the screen, nothing too small, nothing cut; the crate stays as it opened
    const order = await page.evaluate((ids) => ids.map(id => { const el = document.getElementById(id); return el ? Math.round(el.getBoundingClientRect().top + scrollY) : -1 }), ['a1', 'scene', 'caption', 'edu', 'start', 'albums', 'blend', 'flip', 'playlists', 'inventory', 'crate-shelf', 'end'])
    note(name, 'opening, crate, caption, «Como funciona», the five steps, the row of albums, the invitation, in this order', order.every((v, i) => v >= 0 && (i === 0 || v >= order[i - 1])), order.join(' < '))
    const eduTitle = await page.evaluate(() => { const e = document.getElementById('edu'); return `${e.textContent.trim()} ${getComputedStyle(e).color} ${getComputedStyle(e).fontSize}` })
    note(name, 'the part that teaches opens with «Como funciona» / «How it works» (UAT-298)', eduTitle.startsWith(c.lang === 'en' ? 'How it works' : 'Como funciona'), eduTitle)
    let worstWide = [], worstSmall = [], worstCut = [], pageWide = 0, crateMoved = 0
    for (const id of STORIES) {
        await page.evaluate((id) => { document.getElementById(id).scrollIntoView({ block: 'start' }); dispatchEvent(new Event('scroll')) }, id)
        await page.waitForTimeout(c.reduce ? 350 : 900)
        const v = await page.evaluate(readView)
        if (v.page > v.W || v.body > v.W || v.x !== 0) pageWide = Math.max(pageWide, v.page, v.body)
        worstWide.push(...v.wide.map(w => `${id}: ${w}`)); worstSmall.push(...v.small.map(w => `${id}: ${w}`)); worstCut.push(...v.cut.map(w => `${id}: ${w}`))
        const now = await page.evaluate(readCrate)
        if (now.transforms !== crate.transforms || now.lifted || now.leaning) crateMoved++
        await shot(`2-${String(STORIES.indexOf(id)).padStart(2, '0')}-${id}`)
    }
    note(name, 'at every story the page is exactly as wide as the screen', pageWide === 0, `widest ${pageWide || c.width} of ${c.width}`)
    note(name, 'nothing shown sticks out of the screen sideways', worstWide.length === 0, [...new Set(worstWide)].join(' ; '))
    note(name, 'every text is 12 px or more', worstSmall.length === 0, [...new Set(worstSmall)].join(' ; '))
    note(name, 'no text is cut', worstCut.length === 0, [...new Set(worstCut)].join(' ; '))
    note(name, 'no story moves the crate on the phone: no record is lifted, none leans, none crosses another', crateMoved === 0, `stories where it changed: ${crateMoved}`)

    // each step: label, title, text, then one illustration; no cover and no Apple Music button inside it (UAT-285, UAT-286, UAT-291, UAT-298)
    const steps = await page.evaluate(() => ['start', 'albums', 'blend', 'playlists', 'inventory'].map(id => {
        const s = document.getElementById(id), y = (sel) => { const e = s.querySelector(sel); return e && getComputedStyle(e).display !== 'none' ? Math.round(e.getBoundingClientRect().top + scrollY) : -1 }
        return { id, at: [y('.kicker'), y(`#t-${id}`), y(`[data-i18n="p.${id}"]`), y(id === 'albums' ? '.ranked' : '.v4-lead')], covers: s.querySelectorAll('img').length, am: s.querySelectorAll('a.am').length, title: s.querySelector(`#t-${id}`).textContent.trim(), text: s.querySelector(`[data-i18n="p.${id}"]`).textContent.trim() }
    }))
    note(name, 'in each step the label, the title and the text come before its one illustration; no cover and no Apple Music button inside a step (UAT-285, UAT-286, UAT-291, UAT-298)', steps.every(s => s.at.every((v, i) => v >= 0 && (i === 0 || v > s.at[i - 1])) && s.covers === 0 && s.am === 0), steps.map(s => `${s.id}: ${s.at.join(' < ')}`).join(' | '))
    const words = steps.map(s => `${s.title} ${s.text}`).join(' ')
    note(name, 'the texts say «The Album Blender» whole, «Catalogue» in the inventory step and, in Portuguese, never «disco» (UAT-288, UAT-295, UAT-296)', !/(^|[^m] )Blender/.test(words.replace(/The Album Blender/g, '')) && /^Catalogue /.test(steps[4].title) && (c.lang === 'en' || !/\bdiscos?\b/i.test(words)), steps[4].title)

    // the bottom bar
    await page.evaluate(() => { document.getElementById('albums').scrollIntoView({ block: 'start' }); dispatchEvent(new Event('scroll')) })
    await page.waitForTimeout(600)
    const bar = await page.evaluate(readBar)
    note(name, 'the bottom bar is fixed at the foot of the screen, as wide as it', bar && bar.pos === 'fixed' && Math.abs(bar.bar.b - bar.H) <= 1 && bar.bar.l >= -0.5 && bar.bar.r <= bar.W + 0.5, bar && JSON.stringify({ pos: bar.pos, bar: bar.bar, H: bar.H }))
    note(name, 'its five stops are inside the screen, 44 px or more to tap, their labels 11 px or more', bar && bar.labels.length === 5 && bar.labels.every(l => l.stop.l >= -0.5 && l.stop.r <= bar.W + 0.5 && l.stop.h >= 44 && parseFloat(l.size) >= 11), bar && bar.labels.map(l => `${l.text} ${Math.round(l.stop.l)}..${Math.round(l.stop.r)} h${Math.round(l.stop.h)} ${l.size}`).join(', '))
    note(name, 'no label sits over the bars nor over another label', bar && bar.overBars === 0 && bar.overEach === 0, bar && `bars ${bar.bars}, labels over bars ${bar.overBars}, over each other ${bar.overEach}`)
    if (!c.signedIn) note(name, 'for a visitor «Criar» opens the app and the other four go to their steps (UAT-300)', bar && bar.labels[0].href === '/start' && bar.labels.slice(1).every(l => /^#/.test(l.href)), bar && bar.labels.map(l => l.href).join(' '))
    else note(name, 'signed in, each stop goes to its screen of the app', bar && bar.labels.every(l => /^\//.test(l.href)), bar && bar.labels.map(l => l.href).join(' '))
    const last = await page.evaluate(() => { document.querySelector('footer').scrollIntoView({ block: 'end' }); scrollTo(0, document.documentElement.scrollHeight); const bar = document.querySelector('.thread.pbar').getBoundingClientRect(); const els = [...document.querySelectorAll('footer a, footer p, footer span')].filter(e => e.getBoundingClientRect().height > 0); return { barTop: bar.top, lowest: Math.max(...els.map(e => e.getBoundingClientRect().bottom)) } })
    note(name, 'at the end of the page the footer is not under the bottom bar', last.lowest <= last.barTop + 0.5, JSON.stringify(last))
    await shot('3-footer')

    // the row of albums
    await page.evaluate(() => { document.getElementById('crate-shelf').scrollIntoView({ block: 'start' }); dispatchEvent(new Event('scroll')) })
    await page.waitForTimeout(900)
    await page.evaluate(() => { const r = document.getElementById('shelf'); r.scrollTo({ left: r.scrollWidth, behavior: 'auto' }) }); await page.waitForTimeout(1200) // the covers further along the row load when they come near
    await page.evaluate(() => { document.getElementById('shelf').scrollTo({ left: 0, behavior: 'auto' }) }); await page.waitForTimeout(700)
    const sh = await page.evaluate(readShelf)
    note(name, 'the row is «Na caixa do The Album Blender» / «In The Album Blender\'s crate», 15 albums with their covers (UAT-299)', sh && sh.cards === 15 && sh.covers === 15 && sh.title === (c.lang === 'en' ? 'In The Album Blender\'s crate' : 'Na caixa do The Album Blender'), sh && `${sh.title}; ${sh.cards} cards; ${sh.covers} covers; ${sh.names.join(', ')}`)
    note(name, 'the row is wider than the screen and stays inside it; the next album\'s edge is in sight', sh && sh.scrollW > sh.clientW && sh.row.l >= 0 && sh.row.r <= c.width && sh.peek >= 1, sh && `row ${sh.clientW} of ${sh.scrollW}; cut by the right edge: ${sh.peek}`)
    note(name, 'every album has its name whole, on three lines at most (12 px or more; UAT-355), and a 44 px button to the album\'s own Apple Music page, its text inside it (UAT-285, UAT-287)', sh && sh.nameCut === 0 && sh.nameLines <= 3 && sh.nameLong.length === 0 && sh.buttonTops === 1 && sh.nameSizes.split(',').every(s => parseFloat(s) >= 12) && sh.buttons.length === 15 && sh.buttons.every(b => b.h >= 44 && b.fits && parseFloat(b.size) >= 12 && /^https:\/\/music\.apple\.com\/[a-z]{2}\/album\//.test(b.href)), sh && `names ${sh.nameSizes}, cut sideways ${sh.nameCut}, cut after the last line: ${sh.nameLong.join(' / ') || 'none'}, lines at most ${sh.nameLines}, buttons in one line: ${sh.buttonTops === 1}; buttons ${sh.buttons.length}, lowest ${Math.min(...sh.buttons.map(b => b.h))} px, not fitting ${sh.buttons.filter(b => !b.fits).length}, not an album page ${sh.buttons.filter(b => !/\/album\//.test(b.href)).length}`)
    note(name, 'two arrows to tap, 44 px, named, inside the screen; at the start the first is off', sh && sh.arrows.every(a => a.w >= 44 && a.h >= 44 && a.name && a.l >= 0 && a.r <= c.width) && sh.arrows[0].off === 'true' && sh.arrows[1].off === 'false', sh && JSON.stringify(sh.arrows))
    await shot('4-row')
    const rowX = () => page.evaluate(() => Math.round(document.getElementById('shelf').scrollLeft))
    const settle = async () => { let a = -1, b = await rowX(); for (let i = 0; i < 20 && a !== b; i++) { await page.waitForTimeout(150); a = b; b = await rowX() } return b }
    await page.tap('#shelf-next'); const x1 = await settle()
    await page.tap('#shelf-next'); const x2 = await settle()
    await page.tap('#shelf-prev'); const x3 = await settle()
    note(name, 'a tap on the second arrow moves the row one album, the first brings it back', x1 > 0 && x2 > x1 && x3 === x1, `${x1}, ${x2}, back to ${x3}`)
    if (c.engine === 'chromium') {
        // the finger: sideways over the row moves the row and not the page; down over the row moves the page and not the row
        const cdp = await ctx.newCDPSession(page)
        const swipe = async (x0, y0, x1, y1) => {
            await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0 }] })
            for (let i = 1; i <= 12; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + (x1 - x0) * i / 12, y: y0 + (y1 - y0) * i / 12 }] }); await page.waitForTimeout(16) }
            await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
            await page.waitForTimeout(900)
        }
        const mid = await page.evaluate(() => { const r = document.getElementById('shelf').getBoundingClientRect(); return { y: r.top + r.height * 0.3 } })
        const before = { x: await rowX(), page: await page.evaluate(() => ({ x: scrollX, y: Math.round(scrollY) })) }
        await swipe(320, mid.y, 80, mid.y)
        const afterSide = { x: await settle(), page: await page.evaluate(() => ({ x: scrollX, y: Math.round(scrollY) })) }
        note(name, 'a finger passed sideways over the row moves the row, and the page stays where it is', afterSide.x > before.x + 100 && afterSide.page.x === 0 && Math.abs(afterSide.page.y - before.page.y) <= 2, `row ${before.x} -> ${afterSide.x}; page ${JSON.stringify(before.page)} -> ${JSON.stringify(afterSide.page)}`)
        await swipe(200, mid.y + 60, 200, mid.y - 140)
        const afterDown = { x: await rowX(), page: await page.evaluate(() => ({ x: scrollX, y: Math.round(scrollY) })) }
        note(name, 'a finger passed up over the row scrolls the page, and the row does not change album', afterDown.page.y > afterSide.page.y + 80 && Math.abs(afterDown.x - afterSide.x) <= 4 && afterDown.page.x === 0, `page y ${afterSide.page.y} -> ${afterDown.page.y}; row ${afterSide.x} -> ${afterDown.x}`)
        await page.evaluate(() => { document.getElementById('blend').scrollIntoView({ block: 'start' }) })
        await page.waitForTimeout(500)
        const y0 = await page.evaluate(() => Math.round(scrollY))
        await swipe(330, 420, 60, 430)
        const side = await page.evaluate(() => ({ x: scrollX, y: Math.round(scrollY), w: document.documentElement.scrollWidth }))
        note(name, 'a finger passed sideways over a story does not push the page sideways', side.x === 0 && side.w <= c.width && Math.abs(side.y - y0) <= 30, `${JSON.stringify(side)} from y ${y0}`)
        await swipe(200, 600, 200, 250)
        const down = await page.evaluate(() => ({ x: scrollX, y: Math.round(scrollY) }))
        note(name, 'a finger passed up over a story scrolls the page down', down.y > side.y + 150 && down.x === 0, `y ${side.y} -> ${down.y}`)
    }
    await page.evaluate(() => { const r = document.getElementById('shelf'); r.scrollTo({ left: r.scrollWidth, behavior: 'auto' }) })
    await page.waitForTimeout(500)
    const end = await page.evaluate(() => ({ next: document.getElementById('shelf-next').getAttribute('aria-disabled'), page: document.documentElement.scrollWidth, x: scrollX }))
    note(name, 'at the end of the row the second arrow is off and the page is still as wide as the screen', end.next === 'true' && end.page <= c.width && end.x === 0, JSON.stringify(end))
    await shot('5-row-end')

    // the language switch, tapped (the page's own button), then put back
    const other = c.lang === 'en' ? 'pt' : 'en'
    await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(400)
    await page.tap(`[data-lang="${other}"]`); await page.waitForTimeout(500)
    const sw = await page.evaluate(readView)
    const swTop = await page.evaluate(() => { const W = document.documentElement.clientWidth; return [...document.querySelectorAll('.top .acct > *')].filter(e => getComputedStyle(e).display !== 'none').every(e => e.getBoundingClientRect().right <= W + 0.5) })
    note(name, `in ${other} too the opening is as wide as the screen, the top bar inside it, no text cut (UAT-301)`, sw.page <= sw.W && sw.wide.length === 0 && sw.cut.length === 0 && swTop, `page ${sw.page} of ${sw.W}; ${sw.wide.join(' ; ')} ${sw.cut.join(' ; ')}`)
    await shot(`6-opening-${other}`)
    lines.push(`      ${name}: aborted so far: ${[...blocked].sort().join(', ') || 'none asked'}`)
    await ctx.close()
    await browser.close()
}
server.close()
lines.push('', `${passed} passed, ${failed} failed. Aborted (hosts and schemes): ${[...blocked].sort().join(', ') || 'none asked'}`)
fs.writeFileSync(path.join(OUT, `results-${SIDE}${process.env.ONLY ? '-' + process.env.ONLY : ''}.txt`), lines.join('\n') + '\n')
console.log(lines.filter(l => l.startsWith('FAIL') || /^\d+ passed/.test(l)).join('\n'))
console.log(lines.filter((l, i) => i > 0 && lines[i - 1].startsWith('FAIL') && l.startsWith('      ')).join('\n'))
