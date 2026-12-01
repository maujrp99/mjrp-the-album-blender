// The independent judge's look at the fixes of UAT-356 (the crate caption cut the album name inside a word under 367 px) and UAT-357 (the
// link of the step «Álbuns» came after the illustration), F96, on the BUILT site. The judge's own measures; nothing of the fixer's code runs.
//   PW=<folder with node_modules/playwright> DIST=<built site> SIDE=<before|after> OUT=<folder> node judge357.mjs
// Chromium as a phone with touch (isMobile, hasTouch, 2x) at 320 × 700, 360 × 780, 375 × 812 and 390 × 844: visitor and a stand-in account (a
// local key the page reads, no sign-in anywhere), Portuguese and English, motion on and «reduce motion»; the caption alone from 300 to 400 px,
// 2 by 2; the computer at 1280 × 800 and 1440 × 900, visitor and account. No link is opened; the only tap is the language switch (one case).
// Everything that is not the page, its fonts and the cover images (is1-ssl.mzstatic.com, GET, image) is aborted.
import { createRequire } from 'node:module'
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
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
const lines = [], blocked = new Set(), facts = {}
let pass = 0, fail = 0
const say = (s) => { lines.push(s); console.log(s) }
const check = (name, what, ok, detail = '') => { ok ? pass++ : fail++; say(`${ok ? 'pass' : 'FAIL'} · ${name} · ${what}${detail ? ' · ' + detail : ''}`) }

const H = { 320: 700, 360: 780, 375: 812, 390: 844 }
const CASES = []
for (const w of [320, 360, 375, 390]) for (const signedIn of [false, true]) for (const lang of ['pt', 'en']) for (const reduce of [false, true]) CASES.push({ name: `${w}-${lang}-${signedIn ? 'in' : 'out'}${reduce ? '-reduce' : ''}`, width: w, height: H[w], signedIn, lang, reduce, phone: true, shots: !reduce })
for (let w = 300; w <= 400; w += 2) if (!H[w]) CASES.push({ name: `sweep-${w}`, width: w, height: 780, lang: w % 4 ? 'en' : 'pt', signedIn: w % 8 < 4, phone: true, captionOnly: true })
for (const [w, h] of [[1280, 800], [1440, 900]]) for (const signedIn of [false, true]) CASES.push({ name: `${w}-pt-${signedIn ? 'in' : 'out'}`, width: w, height: h, signedIn, lang: 'pt', phone: false, shots: true })
const only = process.env.ONLY && process.env.ONLY.split(',')

/** In the page: the caption, word by word (the lines each word is drawn on), and its button. */
const caption = () => {
    const c = document.getElementById('caption'), who = c.querySelector('.who'), b = c.querySelector('.who b'), am = c.querySelector('a.am')
    const R = (el) => { const q = el.getBoundingClientRect(); return { l: +q.left.toFixed(1), t: +q.top.toFixed(1), r: +q.right.toFixed(1), b: +q.bottom.toFixed(1), w: +q.width.toFixed(1), h: +q.height.toFixed(1) } }
    const texts = []
    const walk = document.createTreeWalker(who, NodeFilter.SHOW_TEXT)
    let brokenWords = [], rows = {}, clipped = []
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
        const holder = n.parentElement, key = holder === b ? 'name' : 'rest'
        for (const m of n.textContent.matchAll(/\S+/g)) {
            const range = document.createRange(); range.setStart(n, m.index); range.setEnd(n, m.index + m[0].length)
            const rects = [...range.getClientRects()].filter(q => q.width > 0)
            const tops = new Set(rects.map(q => Math.round(q.top)))
            if (tops.size > 1) brokenWords.push(m[0])
            const hr = holder.getBoundingClientRect()
            if (rects.some(q => q.right > hr.right + 1 || q.bottom > hr.bottom + 2 || q.left < hr.left - 1)) clipped.push(m[0])
            if (key === 'name') { const t = Math.round(rects[0].top); (rows[t] = rows[t] || []).push(m[0]) }
            texts.push(m[0])
        }
    }
    const s = getComputedStyle(b)
    const hit = am && !am.hidden ? document.elementFromPoint((am.getBoundingClientRect().left + am.getBoundingClientRect().right) / 2, (am.getBoundingClientRect().top + am.getBoundingClientRect().bottom) / 2) : null
    return { name: b.textContent, lines: Object.keys(rows).sort((x, y) => x - y).map(k => rows[k].join(' ')), brokenWords, clipped, overW: b.scrollWidth - b.clientWidth, overH: b.scrollHeight - b.clientHeight, ellipsis: s.textOverflow, ws: s.whiteSpace, font: s.fontSize,
        c: R(c), who: R(who), b: R(b), am: am && !am.hidden ? { ...R(am), text: am.innerText.replace(/\s+/g, ' ').trim(), href: am.getAttribute('href'), onTop: !!hit && (hit === am || am.contains(hit)) } : null,
        wrap: getComputedStyle(c).flexWrap, held: c.classList.contains('held'), inView: c.getBoundingClientRect().top >= 0 && c.getBoundingClientRect().bottom <= innerHeight, pageW: document.documentElement.scrollWidth, W: innerWidth, said: c.innerText.replace(/\s+/g, ' ').trim() }
}
/** In the page: each step, what it shows in document order and top to bottom; the link's box and the gaps around it. */
const steps = () => {
    const shown = (el) => { const s = getComputedStyle(el); return s.display !== 'none' && s.visibility !== 'hidden' && el.getClientRects().length > 0 }
    const kind = (el) => el.classList.contains('kicker') ? 'label' : el.classList.contains('t') ? 'title' : el.classList.contains('door') ? 'link' : el.matches('p') ? 'text' : 'art'
    return [...document.querySelectorAll('main section.step')].map(sec => {
        const kids = [...sec.children].filter(shown)
        const box = (el) => { const q = el.getBoundingClientRect(); return { k: kind(el), cls: String(el.className).split(' ').slice(0, 2).join('.'), l: Math.round(q.left), t: Math.round(q.top + scrollY), r: Math.round(q.right), b: Math.round(q.bottom + scrollY), w: Math.round(q.width), h: Math.round(q.height) } }
        const B = kids.map(box), door = B.find(x => x.k === 'link'), art = B.filter(x => x.k === 'art'), text = B.filter(x => x.k === 'text').pop()
        const sr = sec.getBoundingClientRect(), d = sec.querySelector('.door'), ds = d && getComputedStyle(d)
        return { id: sec.id, read: B.map(x => x.k), seen: [...B].sort((a, b) => a.t - b.t || a.l - b.l).map(x => x.k), boxes: B, h: Math.round(sr.height), top: Math.round(sr.top + scrollY), left: Math.round(sr.left), right: Math.round(sr.right),
            link: door ? { text: d.innerText.replace(/\s+/g, ' ').trim(), href: d.getAttribute('href'), h: door.h, l: door.l, gapAbove: text ? door.t - text.b : null, gapBelow: art.length ? Math.min(...art.map(a => a.t)) - door.b : null, sideBySide: art.some(a => a.t < door.b && a.b > door.t), color: ds.color, font: ds.fontSize + ' ' + ds.fontWeight, deco: ds.textDecorationLine } : null,
            artTop: art.length ? Math.min(...art.map(a => a.t)) : null, artGapFromText: art.length && text ? Math.min(...art.map(a => a.t)) - text.b : null }
    })
}
/** In the page: where every shown element is (the layout's fingerprint), the moving equalizer bars and the crate left out. */
const layout = () => {
    const rows = []
    for (const el of document.querySelectorAll('body *')) {
        if (el.closest('#crate-css') || el.closest('canvas') || el.tagName === 'I' || el.tagName === 'SCRIPT' || el.tagName === 'STYLE') continue
        const q = el.getBoundingClientRect(); if (!q.width && !q.height) continue
        const sec = el.closest('section, header, footer, figure, nav'), where = sec ? (sec.id || sec.tagName.toLowerCase() + '.' + String(sec.className).split(' ')[0]) : 'body'
        rows.push(`${where} | ${el.tagName}.${typeof el.className === 'string' ? el.className : ''}#${el.id} ${Math.round(q.left)},${Math.round(q.top + scrollY)},${Math.round(q.width)},${Math.round(q.height)}`)
    }
    return { rows, pageH: document.documentElement.scrollHeight, pageW: document.documentElement.scrollWidth }
}
/** In the page: any text cut or anything out of the screen sideways. */
const look = () => {
    const W = innerWidth, cut = [], out = []
    for (const el of document.querySelectorAll('main *, header *, footer *, .pbar *')) {
        const s = getComputedStyle(el); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity === 0) continue
        const q = el.getBoundingClientRect(); if (q.width <= 1 || q.height <= 1) continue
        if (el.closest('.sr') || el.closest('[aria-hidden=true]') || el.closest('#crate-css') || el.closest('svg')) continue
        if (!el.closest('#shelf') && (q.right > W + 0.5 || q.left < -0.5)) out.push(`${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]} ${Math.round(q.left)}..${Math.round(q.right)}`)
        if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue
        if ((s.overflow !== 'visible' || s.textOverflow === 'ellipsis') && (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1)) cut.push(`${el.tagName.toLowerCase()} «${el.textContent.trim().slice(0, 40)}» ${el.scrollWidth}x${el.scrollHeight} in ${el.clientWidth}x${el.clientHeight}`)
    }
    return { cut, out, pageW: document.documentElement.scrollWidth, W }
}

const browser = await chromium.launch()
for (const c of CASES) {
    if (only && !only.some(o => c.name.startsWith(o))) continue
    const name = `${SIDE} ${c.name}`
    const ctx = await browser.newContext({ viewport: { width: c.width, height: c.height }, deviceScaleFactor: c.phone ? 2 : 1, isMobile: c.phone, hasTouch: c.phone, reducedMotion: c.reduce ? 'reduce' : 'no-preference', locale: 'pt-BR', colorScheme: 'dark', ...(c.phone ? { userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36' } : {}) })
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
    await page.waitForTimeout(c.captionOnly ? 1500 : 2600)
    await page.evaluate(() => document.fonts.ready)
    const F = facts[c.name] = {}
    const st = await page.evaluate(() => ({ lang: document.documentElement.lang, in: document.documentElement.classList.contains('in'), reduce: matchMedia('(prefers-reduced-motion: reduce)').matches, touch: navigator.maxTouchPoints }))
    check(name, `the case is what it says (${c.lang}, ${c.signedIn ? 'account' : 'visitor'}${c.reduce ? ', reduce motion' : ''}${c.phone ? ', touch' : ', computer'})`, (c.lang === 'en' ? st.lang === 'en' : /^pt/.test(st.lang)) && st.in === !!c.signedIn && st.reduce === !!c.reduce && (c.phone ? st.touch > 0 : true), JSON.stringify(st))

    await page.evaluate(() => { document.getElementById('caption').scrollIntoView({ block: 'center', behavior: 'instant' }) }); await page.waitForTimeout(400)
    const C = F.caption = await page.evaluate(caption)
    const beside = C.am ? C.am.t < C.who.b - 0.5 && C.am.b > C.who.t + 0.5 : null
    const overlap = C.am && beside ? C.who.r > C.am.l + 0.5 : false
    check(name, 'caption · every word of the name and of the line under it on one line, nothing clipped, no «…»', C.brokenWords.length === 0 && C.clipped.length === 0 && C.overW <= 1 && C.overH <= 1, `«${C.lines.join(' / ')}»${C.brokenWords.length ? ' · BROKEN: ' + C.brokenWords.join(', ') : ''}${C.clipped.length ? ' · CLIPPED: ' + C.clipped.join(', ') : ''} · over ${C.overW}/${C.overH} px · ${C.font}`)
    check(name, 'caption · inside the screen, the button whole, 44 px or more, not over the name, on top at its centre', C.pageW === C.W && C.c.l >= -0.5 && C.c.r <= C.W + 0.5 && C.who.l >= 0 && C.who.r <= C.W + 0.5 && (!C.am || (C.am.h >= 44 && C.am.l >= 0 && C.am.r <= C.W + 0.5 && C.am.b <= C.c.b + 0.5 && !overlap && (C.am.onTop || !C.inView))), `caption ${C.c.w}×${C.c.h} · name column ${C.who.l}..${C.who.r} · button ${C.am ? `${C.am.l}..${C.am.r} × ${C.am.t - C.c.t}..${C.am.b - C.c.t}, ${C.am.w}×${C.am.h} «${C.am.text}» ${beside ? 'BESIDE' : 'UNDER'} the name` : 'none'}`)
    if (c.shots && c.phone) { await page.locator('#caption').screenshot({ path: path.join(OUT, `${SIDE}-${c.name}-caption.png`) }); await page.screenshot({ path: path.join(OUT, `${SIDE}-${c.name}-opening.png`) }) }

    if (!c.captionOnly) {
        const S = F.steps = await page.evaluate(steps)
        check(name, 'five steps', S.length === 5, S.map(s => s.id).join(', '))
        const want = c.signedIn ? ['label', 'title', 'text', 'link', 'art'] : ['label', 'title', 'text', 'art']
        for (const s of S) {
            // on the computer a step may put its illustration beside the text: there the order that counts is the document's
            const seenOk = c.phone ? JSON.stringify(s.seen) === JSON.stringify(want) : true
            check(name, `step «${s.id}» reads label, title, text${c.signedIn ? ', link' : ''}, illustration${c.phone ? ', and is seen so top to bottom' : ' (document order)'}`, JSON.stringify(s.read) === JSON.stringify(want) && seenOk && (!c.signedIn || (s.link && s.link.h >= 44)), `read ${s.read.join(' > ')} · seen ${s.seen.join(' > ')}${s.link ? ` · «${s.link.text}» → ${s.link.href} ${s.link.h} px, left ${s.link.l}, ${s.link.gapAbove} px under the text, ${s.link.gapBelow} px over the illustration${s.link.sideBySide ? ' (BESIDE it)' : ''} · ${s.link.color} ${s.link.font} ${s.link.deco}` : ` · illustration ${s.artGapFromText} px under the text`} · step ${s.h} px`)
        }
        const L = await page.evaluate(look)
        check(name, 'whole page · no text cut, nothing out sideways, the page as wide as the screen', L.cut.length === 0 && L.out.length === 0 && L.pageW === L.W, [...L.cut, ...L.out].slice(0, 4).join(' ; ') || `${L.pageW} px`)
        F.layout = await page.evaluate(layout)
        say(`note · ${name} · page ${F.layout.pageW} × ${F.layout.pageH} px · ${F.layout.rows.length} elements`)
        if (c.shots) {
            // every step, pictured: the section itself
            for (const id of ['start', 'albums', 'blend', 'playlists', 'inventory']) {
                if (c.phone && id !== 'albums' && !(c.width === 360 && c.signedIn && c.lang === 'pt')) continue
                await page.evaluate((i) => { document.getElementById(i).scrollIntoView({ block: 'start', behavior: 'instant' }); dispatchEvent(new Event('scroll')) }, id); await page.waitForTimeout(700)
                await page.screenshot({ path: path.join(OUT, `${SIDE}-${c.name}-step-${id}.png`) })
            }
        }
    }
    // the hands: at 360, the visitor switches the language on the page itself and the caption is measured again
    if (c.name === '360-pt-out' || c.name === '320-pt-out') {
        const sw = page.locator('[data-lang="en"], button:has-text("EN"), a:has-text("EN")').first()
        if (await sw.count()) {
            await sw.scrollIntoViewIfNeeded(); await sw.tap(); await page.waitForTimeout(600)
            await page.evaluate(() => { document.getElementById('caption').scrollIntoView({ block: 'center', behavior: 'instant' }) }); await page.waitForTimeout(300)
            const C2 = await page.evaluate(caption), lang2 = await page.evaluate(() => document.documentElement.lang)
            check(name, 'after a tap on «EN» the caption is still whole and inside the screen', lang2 === 'en' && C2.brokenWords.length === 0 && C2.clipped.length === 0 && C2.overW <= 1 && C2.overH <= 1 && C2.pageW === C2.W && (!C2.am || (C2.am.r <= C2.W + 0.5 && C2.am.h >= 44)), `lang ${lang2} · «${C2.lines.join(' / ')}» · button «${C2.am && C2.am.text}» ${C2.am ? `${C2.am.l}..${C2.am.r}` : ''} · caption ${C2.c.w}×${C2.c.h}`)
            await page.locator('#caption').screenshot({ path: path.join(OUT, `${SIDE}-${c.name}-caption-after-EN-tap.png`) })
        } else check(name, 'the language switch was found', false)
    }
    check(name, 'no page error', errs.length === 0, errs.join(' | ').slice(0, 200))
    await ctx.close()
}
await browser.close(); server.close()
say(`${SIDE}: ${pass} pass, ${fail} fail · aborted (hosts and schemes): ${[...blocked].sort().join(', ') || 'none asked'}`)
fs.writeFileSync(path.join(OUT, `facts-${SIDE}.json`), JSON.stringify(facts))
fs.writeFileSync(path.join(OUT, `results-${SIDE}.txt`), lines.join('\n') + '\n')
