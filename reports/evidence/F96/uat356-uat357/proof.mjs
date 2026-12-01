// F96 · UAT-356 (the caption's name cut inside a word under 367 px) and UAT-357 (the link of «Álbuns» after the illustration), on the BUILT site.
//   PW=<folder with node_modules/playwright> DIST=<built site> SIDE=<before|after> OUT=<folder> node proof.mjs
// Chromium as a phone with touch (isMobile, hasTouch, 2x) at 360 × 780, 375 × 812 and 390 × 844: visitor and a stand-in account (a local key the
// page reads, no sign-in anywhere), Portuguese and English, motion on and «reduce motion»; the caption alone also at 320, 344, 366 and 367; and
// the computer at 1280 × 800, visitor and account. No link is opened. Everything that is not the page, its fonts and the cover images
// (is1-ssl.mzstatic.com, GET, image) is aborted: Apple's and Spotify's pages and production Firebase never answer.
import { createRequire } from 'node:module'
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
const require = createRequire(path.join(process.env.PW, 'package.json'))
const { chromium } = require('playwright')
const OUT = process.env.OUT, DIST = path.resolve(process.env.DIST), SIDE = process.env.SIDE
fs.mkdirSync(OUT, { recursive: true })
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.ico': 'image/x-icon' }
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
let pass = 0, fail = 0
const say = (s) => { lines.push(s); console.log(s) }
const check = (name, what, ok, detail = '') => { ok ? pass++ : fail++; say(`${ok ? 'pass' : 'FAIL'} · ${name} · ${what}${detail ? ' · ' + detail : ''}`) }

const SIZES = { 360: 780, 375: 812, 390: 844 }
const CASES = []
for (const w of [360, 375, 390]) for (const signedIn of [false, true]) for (const lang of ['pt', 'en']) for (const reduce of [false, true]) CASES.push({ name: `${w}-${lang}-${signedIn ? 'in' : 'out'}${reduce ? '-reduce' : ''}`, width: w, height: SIZES[w], signedIn, lang, reduce, phone: true, shots: !reduce })
for (const w of [320, 344, 366, 367]) CASES.push({ name: `${w}-pt-out`, width: w, height: 780, lang: 'pt', phone: true, captionOnly: true, shots: w === 320 })
for (const signedIn of [false, true]) CASES.push({ name: `1280-pt-${signedIn ? 'in' : 'out'}`, width: 1280, height: 800, signedIn, lang: 'pt', phone: false, shots: true })

/** In the page: the caption of the crate. */
const caption = () => {
    const c = document.getElementById('caption'), who = c.querySelector('.who'), b = c.querySelector('.who b'), am = c.querySelector('a.am')
    const r = (el) => { const q = el.getBoundingClientRect(); return { l: +q.left.toFixed(1), t: +q.top.toFixed(1), r: +q.right.toFixed(1), b: +q.bottom.toFixed(1), w: +q.width.toFixed(1), h: +q.height.toFixed(1) } }
    // each word of the name: on how many lines it is drawn, and each line of the name as it is read
    const node = b.firstChild, text = node.textContent, words = [], rows = new Map()
    for (const m of text.matchAll(/\S+/g)) {
        const range = document.createRange(); range.setStart(node, m.index); range.setEnd(node, m.index + m[0].length)
        const rects = [...range.getClientRects()]
        words.push({ word: m[0], pieces: new Set(rects.map(q => Math.round(q.top))).size, w: +Math.max(...rects.map(q => q.width)).toFixed(1) })
        const top = Math.round(rects[0].top); rows.set(top, [...(rows.get(top) || []), m[0]])
    }
    const s = getComputedStyle(b)
    return { name: text, lines: [...rows.values()].map(w => w.join(' ')), words, cutW: b.scrollWidth > b.clientWidth + 1, cutH: b.scrollHeight > b.clientHeight + 1, need: b.scrollWidth, has: b.clientWidth, font: s.fontSize, c: r(c), who: r(who), b: r(b), am: am && !am.hidden ? { ...r(am), text: am.innerText.replace(/\s+/g, ' ').trim() } : null, said: c.innerText.replace(/\s+/g, ' ').trim(), pageW: document.documentElement.scrollWidth, W: innerWidth }
}
/** In the page: each step of «Como funciona», what it shows and in what order (top to bottom), and the order in the document. */
const steps = () => {
    const shown = (el) => { const s = getComputedStyle(el); return s.display !== 'none' && s.visibility !== 'hidden' && el.getClientRects().length > 0 }
    const kind = (el) => el.classList.contains('kicker') ? 'label' : el.classList.contains('t') ? 'title' : el.classList.contains('door') ? 'link' : el.classList.contains('v4-lead') || el.classList.contains('ranked') ? 'art' : 'text'
    return [...document.querySelectorAll('main section.step')].map(s => {
        const kids = [...s.querySelectorAll('.kicker, .t, p:not(.kicker), .door, .v4-lead, .ranked')].filter(el => shown(el) && (el.classList.contains('ranked') || !el.closest('.ranked')))
        const door = s.querySelector('.door')
        return { id: s.id, read: kids.map(kind), seen: [...kids].sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top).map(kind), tops: kids.map(el => Math.round(el.getBoundingClientRect().top + scrollY)), bottoms: kids.map(el => Math.round(el.getBoundingClientRect().bottom + scrollY)), link: door && shown(door) ? { text: door.innerText.replace(/\s+/g, ' ').trim(), href: door.getAttribute('href'), h: Math.round(door.getBoundingClientRect().height) } : null, h: Math.round(s.getBoundingClientRect().height) }
    })
}
/** In the page: where every shown element of the page is (a fingerprint of the layout), each step apart. */
const layout = () => {
    const out = {}
    const add = (key, el) => { const q = el.getBoundingClientRect(); if (!q.width && !q.height) return; (out[key] = out[key] || []).push(`${el.tagName}.${typeof el.className === 'string' ? el.className : ''}#${el.id} ${Math.round(q.left)},${Math.round(q.top + scrollY)},${Math.round(q.width)},${Math.round(q.height)}`) }
    for (const el of document.querySelectorAll('header.top, header.top *, footer, footer *, .pbar, .pbar *')) add('frame', el)
    for (const sec of document.querySelectorAll('main > *, main .story > *')) { if (sec.classList.contains('story')) continue; const key = sec.id || sec.className; add(key, sec); for (const el of sec.querySelectorAll('*')) { if (el.closest('#crate-css') || el.closest('canvas')) continue; add(key, el) } }
    return { parts: out, pageH: document.documentElement.scrollHeight, pageW: document.documentElement.scrollWidth }
}
const look = () => {
    const W = innerWidth, cut = [], out = []
    for (const el of document.querySelectorAll('main *, header *, footer *')) {
        const s = getComputedStyle(el); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity === 0) continue
        const q = el.getBoundingClientRect(); if (!q.width || !q.height) continue
        if (q.width <= 1 && q.height <= 1) continue // kept for screen readers only (the title «Como funciona» on the computer)
        if (el.closest('.sr') || el.closest('[aria-hidden=true]') || el.closest('#crate-css') || el.closest('svg')) continue
        if (!el.closest('#shelf') && (q.right > W + 0.5 || q.left < -0.5)) out.push(`${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]} ${Math.round(q.left)}..${Math.round(q.right)}`)
        if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue
        if ((s.overflow !== 'visible' || s.textOverflow === 'ellipsis') && (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1)) cut.push(`${el.tagName.toLowerCase()} «${el.textContent.trim().slice(0, 40)}» ${el.scrollWidth}x${el.scrollHeight} in ${el.clientWidth}x${el.clientHeight}`)
    }
    return { cut, out, pageW: document.documentElement.scrollWidth, W }
}

const facts = {}
const browser = await chromium.launch()
for (const c of CASES) {
    const name = `${SIDE} ${c.name}`
    const ctx = await browser.newContext({ viewport: { width: c.width, height: c.height }, deviceScaleFactor: 2, isMobile: c.phone, hasTouch: c.phone, reducedMotion: c.reduce ? 'reduce' : 'no-preference', locale: 'pt-BR', colorScheme: 'dark', ...(c.phone ? { userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36' } : {}) })
    await ctx.route('**/*', (route) => {
        const req = route.request()
        let u
        try { u = new URL(req.url()) } catch { return route.abort() }
        if (u.protocol === 'data:' || u.protocol === 'blob:') return route.continue()
        if (u.protocol !== 'http:' && u.protocol !== 'https:') { blocked.add(u.protocol); return route.abort() }
        if (u.hostname === '127.0.0.1' || u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') return route.continue()
        if (u.hostname === 'is1-ssl.mzstatic.com' && req.method() === 'GET' && req.resourceType() === 'image') return route.continue()
        blocked.add(u.hostname); return route.abort()
    })
    if (c.lang === 'en') await ctx.addInitScript(() => { try { localStorage.setItem('albumblender:lang', 'en') } catch { /* stays Portuguese */ } })
    if (c.signedIn) await ctx.addInitScript(() => { try { localStorage.setItem('firebase:authUser:AIzaStandIn:[DEFAULT]', JSON.stringify({ uid: 'stand-in', isAnonymous: false })) } catch { /* stays a visitor */ } })
    const page = await ctx.newPage()
    const errs = []
    page.on('pageerror', e => errs.push(String(e)))
    await page.goto(base + '/', { waitUntil: 'load' })
    await page.waitForTimeout(2800)
    await page.evaluate(() => document.fonts.ready)
    const F = facts[c.name] = {}
    const state = await page.evaluate(() => ({ lang: document.documentElement.lang, in: document.documentElement.classList.contains('in'), reduce: matchMedia('(prefers-reduced-motion: reduce)').matches, touch: navigator.maxTouchPoints }))
    check(name, `the page is ${c.lang}, ${c.signedIn ? 'with the account' : 'visitor'}${c.reduce ? ', «reduce motion»' : ''}${c.phone ? ', touch' : ', computer'}`, (c.lang === 'en' ? state.lang === 'en' : /^pt/.test(state.lang)) && state.in === !!c.signedIn && state.reduce === !!c.reduce && (c.phone ? state.touch > 0 : true), JSON.stringify(state))

    // the caption
    await page.evaluate(() => { document.getElementById('caption').scrollIntoView({ block: 'center', behavior: 'instant' }) }); await page.waitForTimeout(500)
    const C = F.caption = await page.evaluate(caption)
    const split = C.words.filter(w => w.pieces > 1)
    check(name, 'UAT-356 · the caption\'s album name is whole: no word cut, no «…», every word on one line', !C.cutW && !C.cutH && split.length === 0, `«${C.lines.join(' / ')}» · needs ${C.need} px, has ${C.has} px · widest word «${C.words.reduce((a, b) => b.w > a.w ? b : a).word}» ${Math.max(...C.words.map(w => w.w))} px`)
    check(name, 'the caption stays inside the screen, its button 44 px high and whole', C.pageW === C.W && C.c.l >= -0.5 && C.c.r <= C.W + 0.5 && C.who.r <= C.c.r + 0.5 && (!C.am || (C.am.h >= 44 && C.am.r <= C.W - 0.5 && C.am.l >= 0)), `caption ${C.c.w}x${C.c.h} · name column ${C.who.l}..${C.who.r} (${C.who.w} px) · button ${C.am ? `${C.am.l}..${C.am.r}, top ${(C.am.t - C.c.t).toFixed(1)} «${C.am.text}»` : 'none'} · ${C.am && C.am.t >= C.who.b - 0.5 ? 'button UNDER the name' : 'button BESIDE the name'}`)
    if (c.shots) await page.locator('#caption').screenshot({ path: path.join(OUT, `${SIDE}-${c.name}-caption.png`) })
    if (c.shots && c.phone) await page.screenshot({ path: path.join(OUT, `${SIDE}-${c.name}-opening.jpg`), type: 'jpeg', quality: 80 })

    if (!c.captionOnly) {
        // the steps
        const S = F.steps = await page.evaluate(steps)
        for (const s of S) {
            const want = c.signedIn ? ['label', 'title', 'text', 'link', 'art'] : ['label', 'title', 'text', 'art']
            check(name, `UAT-357 · step «${s.id}»: label, title, text${c.signedIn ? ', link' : ''}, then the illustration, as seen and as read`, JSON.stringify(s.seen) === JSON.stringify(want) && JSON.stringify(s.read) === JSON.stringify(want) && (!c.signedIn || (s.link && s.link.h >= 44 && /^\//.test(s.link.href))), `seen ${s.seen.join(' > ')}${s.link ? ` · «${s.link.text}» → ${s.link.href}, ${s.link.h} px` : ''} · step ${s.h} px`)
        }
        if (c.shots) {
            await page.evaluate(() => { document.getElementById('albums').scrollIntoView({ block: 'start', behavior: 'instant' }); dispatchEvent(new Event('scroll')) }); await page.waitForTimeout(900)
            await page.screenshot({ path: path.join(OUT, `${SIDE}-${c.name}-step-albums.jpg`), type: 'jpeg', quality: 80 })
        }
        // the whole page: nothing cut, nothing out
        const L = await page.evaluate(look)
        check(name, 'in the whole page no text is cut and nothing sticks out sideways', L.cut.length === 0 && L.out.length === 0 && L.pageW === L.W, [...L.cut, ...L.out].slice(0, 4).join(' ; ') || `page ${L.pageW} px wide`)
        const Y = await page.evaluate(layout)
        F.layout = { pageH: Y.pageH, pageW: Y.pageW, parts: Object.fromEntries(Object.entries(Y.parts).map(([k, v]) => [k, { n: v.length, hash: crypto.createHash('sha1').update(v.join('\n')).digest('hex').slice(0, 12) }])) }
        F.layoutFull = Y.parts
        say(`note · ${name} · page ${Y.pageW} × ${Y.pageH} px · ${Object.entries(F.layout.parts).map(([k, v]) => `${k}:${v.hash}`).join(' ')}`)
    }
    check(name, 'no page error', errs.length === 0, errs.join(' | ').slice(0, 200))
    await ctx.close()
}
await browser.close(); server.close()
say(`${SIDE}: ${pass} pass, ${fail} fail · aborted (hosts and schemes): ${[...blocked].sort().join(', ') || 'none asked'}`)
fs.writeFileSync(path.join(OUT, `facts-${SIDE}.json`), JSON.stringify(facts))
fs.writeFileSync(path.join(OUT, `results-${SIDE}.txt`), lines.join('\n') + '\n')
