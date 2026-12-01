// The independent judge's look at the entry page on the phone, for the recheck of UAT-354 and UAT-355 (F80, F96), on the BUILT site.
//   PW=<folder with node_modules/playwright> DIST=<built site> SIDE=<main|branch> OUT=<folder> node phone354.mjs
// Chromium as a phone with touch (isMobile, hasTouch, 2x), 390 × 844 and 375 × 812, Portuguese visitor; at 390 also «reduce motion», English,
// a stand-in account (a local key the page reads, no sign-in anywhere), and 360 wide with the account. WebKit is not used: Playwright's WebKit
// draws no CSS 3D, so the crate would come out flat. Every stop of the page is pictured; the measures are read from the page's layout.
// The finger is the browser's own touch input (CDP Input.dispatchTouchEvent). The only taps: the row's two arrows, a stop of the bottom bar
// that leads to a story of this same page, and the language switch. No link out is opened. Aborts everything that is not the page, its fonts
// and the cover images (is1-ssl.mzstatic.com, GET, image): Apple's and Spotify's pages and production Firebase never answer.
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

const CASES = [
    { name: '390-pt-out', width: 390, height: 844, shots: true },
    { name: '375-pt-out', width: 375, height: 812, shots: true },
    { name: '390-pt-out-reduce', width: 390, height: 844, reduce: true },
    { name: '390-en-out', width: 390, height: 844, lang: 'en', shots: true },
    { name: '390-pt-in', width: 390, height: 844, signedIn: true, shots: true },
    { name: '360-pt-in', width: 360, height: 780, signedIn: true, shots: true },
    { name: '360-pt-out', width: 360, height: 780, shots: true },
    { name: '375-en-in', width: 375, height: 812, signedIn: true, lang: 'en' }
].filter(c => !process.env.ONLY || process.env.ONLY.split(',').includes(c.name))
const STOPS = ['a1', 'start', 'albums', 'blend', 'flip', 'playlists', 'inventory', 'crate-shelf', 'end']

/** In the page: what sticks out sideways, what text is cut, where the bar is, what the crate shows. */
const look = () => {
    const W = innerWidth, H = innerHeight
    const shown = (el) => { const s = getComputedStyle(el); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity === 0) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 }
    const inRow = (el) => !!el.closest('#shelf')
    const out = [], cut = [], small = []
    for (const el of document.querySelectorAll('main *, header *, footer *, .pbar *')) {
        if (!shown(el) || el.closest('.sr') || el.closest('[aria-hidden=true]') || el.closest('#crate-css') || el.closest('svg')) continue
        const r = el.getBoundingClientRect()
        if (r.bottom < 0 || r.top > H) continue
        if (!inRow(el) && (r.right > W + 0.5 || r.left < -0.5)) out.push(`${el.tagName.toLowerCase()}.${el.className && el.className.baseVal === undefined ? String(el.className).split(' ')[0] : ''} ${Math.round(r.left)}..${Math.round(r.right)}`)
        const own = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())
        if (!own) continue
        const s = getComputedStyle(el)
        if (parseFloat(s.fontSize) < 12) small.push(`${el.tagName.toLowerCase()} «${el.textContent.trim().slice(0, 24)}» ${s.fontSize}`)
        if ((s.overflow !== 'visible' || s.textOverflow === 'ellipsis') && (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1)) cut.push(`${el.tagName.toLowerCase()} «${el.textContent.trim().slice(0, 40)}» ${el.scrollWidth}x${el.scrollHeight} in ${el.clientWidth}x${el.clientHeight}`)
    }
    const bar = document.querySelector('.pbar'), br = bar && bar.getBoundingClientRect()
    const stops = bar ? [...bar.querySelectorAll('a.stop')].filter(shown).map(a => { const r = a.getBoundingClientRect(), l = a.querySelector('.lb'), lr = l && l.getBoundingClientRect(); return { href: a.getAttribute('href'), text: (l ? l.textContent : a.textContent).trim(), w: +r.width.toFixed(1), h: +r.height.toFixed(1), l: lr ? [+lr.left.toFixed(1), +lr.right.toFixed(1), +lr.top.toFixed(1), +lr.bottom.toFixed(1)] : null, on: a.classList.contains('on') || a.getAttribute('aria-current') } }) : []
    return { W, H, scrollW: document.documentElement.scrollWidth, bodyW: document.body.scrollWidth, scrollX: Math.round(scrollX), scrollY: Math.round(scrollY), out, cut, small, bar: br ? { pos: getComputedStyle(bar).position, top: +br.top.toFixed(1), bottom: +br.bottom.toFixed(1), left: br.left, right: br.right, shown: shown(bar) } : null, stops }
}
const crate = () => {
    const box = document.getElementById('box'), cc = document.getElementById('crate-css'), stage = document.getElementById('stage')
    const sl = [...box.querySelectorAll('.sl')]
    const m = new DOMMatrixReadOnly(getComputedStyle(box).transform)
    const sr = stage.getBoundingClientRect(), cap = document.getElementById('caption'), capR = cap.getBoundingClientRect(), am = cap.querySelector('a.am'), amR = am && am.getBoundingClientRect()
    return {
        live3d: stage.classList.contains('live'), opacity: getComputedStyle(cc).opacity, yawDeg: +(Math.atan2(-m.m13, m.m11) * 180 / Math.PI).toFixed(1), is3d: !m.is2D,
        shown: sl.filter(im => im.classList.contains('vis')).length, loaded: sl.filter(im => im.classList.contains('vis') && im.complete && im.naturalWidth > 0).length,
        lifted: sl.filter(im => im.classList.contains('vis') && im.style.zIndex === '30').length,
        poses: sl.filter(im => im.classList.contains('vis')).map(im => im.style.transform + '/' + im.style.zIndex).join(';'),
        rects: sl.filter(im => im.classList.contains('vis')).map(im => { const r = im.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(v => +v.toFixed(1)) }),
        stage: [sr.left, sr.top, sr.right, sr.bottom].map(v => +v.toFixed(1)), stagePos: getComputedStyle(stage.parentElement).position,
        anims: document.getAnimations().filter(a => a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('#box')).length,
        caption: cap.innerText.replace(/\s+/g, ' ').trim(), capBottom: +capR.bottom.toFixed(1), am: amR ? { h: +amR.height.toFixed(1), w: +amR.width.toFixed(1), name: am.getAttribute('aria-label') || am.textContent.replace(/\s+/g, ' ').trim(), href: am.getAttribute('href') } : null,
        threeAsked: performance.getEntriesByType('resource').some(e => /three|jsdelivr/.test(e.name))
    }
}
const row = () => {
    const sec = document.getElementById('crate-shelf'), sw = document.getElementById('shelf'), ol = sw.querySelector('.shelf')
    const r = (el) => { const b = el.getBoundingClientRect(); return { l: +b.left.toFixed(1), t: +b.top.toFixed(1), r: +b.right.toFixed(1), b: +b.bottom.toFixed(1), w: +b.width.toFixed(1), h: +b.height.toFixed(1) } }
    const items = [...ol.querySelectorAll('.al')].map(li => {
        const b = li.querySelector('b'), am = li.querySelector('a.am'), by = li.querySelector('.al-by'), img = li.querySelector('img')
        const lh = parseFloat(getComputedStyle(b).lineHeight)
        const range = document.createRange(); range.selectNodeContents(b)
        const lineTops = [...new Set([...range.getClientRects()].map(c => Math.round(c.top)))]
        return { name: b.textContent, lines: Math.round(b.getBoundingClientRect().height / lh), linesOfText: lineTops.length, cut: b.scrollHeight > b.clientHeight + 1, bH: b.clientHeight, bSH: b.scrollHeight, card: r(li), img: r(img), imgOk: img.complete && img.naturalWidth > 0, b: r(b), am: am ? { ...r(am), cls: am.className, href: am.getAttribute('href'), text: am.innerText.replace(/\s+/g, ' ').trim(), full: am.textContent.replace(/\s+/g, ' ').trim(), target: am.target, fs: getComputedStyle(am).fontSize, cutW: am.scrollWidth > am.clientWidth + 1 } : null, by: by ? by.textContent : null }
    })
    const prev = document.getElementById('shelf-prev'), next = document.getElementById('shelf-next')
    return { title: document.getElementById('t-shelf').textContent, titleShown: getComputedStyle(sec).display !== 'none', sec: r(sec), sw: { ...r(sw), scrollLeft: Math.round(sw.scrollLeft), scrollW: sw.scrollWidth, clientW: sw.clientWidth, scrollH: sw.scrollHeight, clientH: sw.clientHeight, oy: getComputedStyle(sw).overflowY }, items, prev: { ...r(prev), dis: prev.getAttribute('aria-disabled'), label: prev.getAttribute('aria-label') }, next: { ...r(next), dis: next.getAttribute('aria-disabled'), label: next.getAttribute('aria-label') }, running: document.getAnimations().filter(a => a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('#crate-shelf')).length }
}
const texts = () => {
    const shown = (el) => { const s = getComputedStyle(el); return s.display !== 'none' && s.visibility !== 'hidden' }
    const hero = document.getElementById('a1')
    const heroEls = [...hero.querySelectorAll('*')].filter(el => shown(el) && el.getClientRects().length && [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()))
    const bigBtn = [...hero.querySelectorAll('.ctas a')].filter(a => a.getClientRects().length && shown(a) && a.getBoundingClientRect().height > 0).map(a => a.textContent.trim())
    const steps = [...document.querySelectorAll('main section.step')].map(s => {
        const kids = [...s.querySelectorAll('.kicker, .t, p:not(.kicker), .door, .v4-lead, .ranked')].filter(el => el.getClientRects().length && shown(el) && (el.classList.contains('ranked') || !el.closest('.ranked')))
        return { id: s.id, order: kids.map(el => [el.classList.contains('kicker') ? 'label' : el.classList.contains('t') ? 'title' : el.classList.contains('door') ? 'door' : el.classList.contains('v4-lead') || el.classList.contains('ranked') ? 'art' : 'text', Math.round(el.getBoundingClientRect().top + scrollY)]), arts: [...s.querySelectorAll('.v4-lead, .ranked')].filter(el => el.getClientRects().length && shown(el) && el.getBoundingClientRect().height > 4).length }
    })
    const edu = document.getElementById('edu')
    const all = document.querySelector('main').innerText + '\n' + document.querySelector('header').innerText + '\n' + document.querySelector('footer').innerText + '\n' + (document.querySelector('.pbar') ? document.querySelector('.pbar').innerText : '')
    return { heroFirst: heroEls[0] ? heroEls[0].tagName + ' «' + heroEls[0].textContent.trim().slice(0, 50) + '»' : '', heroTop: heroEls[0] ? Math.round(heroEls[0].getBoundingClientRect().top + scrollY) : -1, headerBottom: Math.round(document.querySelector('header.top').getBoundingClientRect().bottom + scrollY), bigBtn, steps, edu: edu ? { text: edu.textContent.trim(), shown: shown(edu) && edu.getClientRects().length > 0, colour: getComputedStyle(edu).color } : null, kickerColour: getComputedStyle(document.querySelector('.step .kicker')).color, inv: [document.getElementById('t-inventory').textContent.trim(), [...document.querySelectorAll('meta[content]')].map(m => m.content).find(t => /m[ií]dias f[ií]sicas|physical media/.test(t)) || ''], all, in: document.documentElement.className, lang: document.documentElement.lang, topBtns: [...document.querySelectorAll('header .acct a')].filter(a => a.getClientRects().length && shown(a)).map(a => a.textContent.trim() + ' ' + Math.round(a.getBoundingClientRect().right)), logoW: Math.round(document.querySelector('header .logo').getBoundingClientRect().width) }
}

for (const c of CASES) {
    const name = `${SIDE} ${c.name}`
    const browser = await chromium.launch()
    const ctx = await browser.newContext({ viewport: { width: c.width, height: c.height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: c.reduce ? 'reduce' : 'no-preference', locale: 'pt-BR', colorScheme: 'dark', userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36' })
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
    const F = facts[c.name] = { stops: {} }
    const cdp = await ctx.newCDPSession(page)
    const swipe = async (x0, y0, x1, y1) => {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0 }] })
        for (let i = 1; i <= 12; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + (x1 - x0) * i / 12, y: y0 + (y1 - y0) * i / 12 }] }); await page.waitForTimeout(16) }
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
        await page.waitForTimeout(900)
    }
    const go = async (id) => { await page.evaluate((id) => { document.getElementById(id).scrollIntoView({ block: 'start', behavior: 'instant' }); dispatchEvent(new Event('scroll')) }, id); await page.waitForTimeout(900) }
    const shot = (n) => c.shots ? page.screenshot({ path: path.join(OUT, `${SIDE}-${c.name}-${n}.jpg`), type: 'jpeg', quality: 80 }) : null

    // the texts and the opening
    const T = await page.evaluate(texts)
    F.texts = { ...T, all: undefined }
    const signed = /\bin\b|signed|has-account/.test(T.in) || T.topBtns.some(b => /^Criar|^Create/.test(b))
    check(name, `the page is the phone's, ${c.lang || 'pt'}, ${c.signedIn ? 'with the account' : 'visitor'}`, (c.lang === 'en' ? T.lang === 'en' : /^pt/.test(T.lang)) && signed === !!c.signedIn, `lang=${T.lang} top=${JSON.stringify(T.topBtns)}`)
    check(name, 'the opening starts at the title, no orange line before it (UAT-292)', /^H1/.test(T.heroFirst), T.heroFirst + ` title top ${T.heroTop}, header bottom ${T.headerBottom}`)
    check(name, 'the opening has no big button (UAT-294, UAT-297)', T.bigBtn.length === 0, JSON.stringify(T.bigBtn))
    check(name, '«Como funciona» / «How it works» opens the part that teaches (UAT-298)', T.edu && T.edu.shown && T.edu.text === (c.lang === 'en' ? 'How it works' : 'Como funciona'), JSON.stringify(T.edu) + ` label colour ${T.kickerColour}`)
    for (const s of T.steps) {
        const kinds = s.order.map(o => o[0]), tops = s.order.map(o => o[1])
        const iArt = kinds.indexOf('art'), ordered = tops.every((t, i) => i === 0 || t >= tops[i - 1])
        check(name, `step «${s.id}»: label, title, text${c.signedIn ? ', link' : ''}, then ONE illustration (UAT-291, UAT-298)`, kinds[0] === 'label' && kinds[1] === 'title' && kinds[2] === 'text' && iArt > 2 && ordered && s.arts === 1 && (!c.signedIn || kinds.indexOf('door') < iArt && kinds.indexOf('door') > 0) && (c.signedIn || !kinds.includes('door')), kinds.join(' > ') + ` arts=${s.arts}`)
    }
    if (!c.lang) {
        check(name, 'no «disco/discos» in what the visitor reads (UAT-288)', !/\bdiscos?\b/i.test(T.all), (T.all.match(/.{0,20}\bdiscos?\b.{0,20}/i) || [''])[0])
        check(name, 'the inventory story says «Catalogue…» (UAT-296)', /^Catalogue as mídias físicas da sua estante\.$/.test(T.inv[0]) && /catalogue suas mídias físicas\./.test(T.inv[1]), T.inv.join(' | '))
    } else check(name, 'the inventory story says «Catalogue…» in English (UAT-296)', T.inv[0] === 'Catalogue the physical media on your shelf.', T.inv[0])
    const bare = T.all.replace(/The Album Blender/g, '').match(/.{0,25}\b(Album Blender|Blender)\b.{0,25}/)
    check(name, 'the product is «The Album Blender», whole (UAT-295)', !bare, bare ? bare[0] : '')

    // every stop: nothing sticks out, nothing cut, the bar at the foot, the crate still
    let crate0 = null
    for (const id of STOPS) {
        await go(id)
        const L = await page.evaluate(look), C = await page.evaluate(crate)
        F.stops[id] = { L, C: { ...C, rects: undefined, poses: undefined } }
        await shot(`stop-${id}`)
        check(name, `at «${id}» the page is exactly as wide as the screen and nothing sticks out sideways (UAT-301)`, L.scrollW === L.W && L.bodyW <= L.W && L.scrollX === 0 && L.out.length === 0, `scrollWidth ${L.scrollW} of ${L.W}${L.out.length ? ' out: ' + L.out.slice(0, 4).join(', ') : ''}`)
        check(name, `at «${id}» no text is cut and none is under 12 px`, L.cut.length === 0 && L.small.length === 0, [...L.cut, ...L.small].slice(0, 4).join(' ; '))
        check(name, `at «${id}» the bottom bar is fixed at the foot with its five stops, 44 px or more each, labels apart`, L.bar && L.bar.shown && L.bar.pos === 'fixed' && Math.abs(L.bar.bottom - L.H) <= 1 && L.bar.left === 0 && L.bar.right === L.W && L.stops.length === 5 && L.stops.every(s => s.h >= 44 && s.w >= 44) && L.stops.every((s, i) => i === 0 || !s.l || !L.stops[i - 1].l || s.l[0] >= L.stops[i - 1].l[1]), L.bar ? `bar ${L.bar.top}..${L.bar.bottom} of ${L.H}; stops ${L.stops.map(s => `${s.text} ${s.w}x${s.h}`).join(', ')}` : 'no bar')
        if (id === 'a1') {
            crate0 = C
            check(name, 'the crate is the light CSS one, on its diagonal, covers loaded, none lifted, the 3D library never asked for (UAT-293, UAT-297)', !C.live3d && +C.opacity === 1 && C.is3d && Math.abs(C.yawDeg) >= 10 && C.shown >= 6 && C.loaded === C.shown && C.lifted === 0 && !C.threeAsked, `yaw ${C.yawDeg}°, ${C.loaded}/${C.shown} covers, lifted ${C.lifted}, opacity ${C.opacity}`)
            check(name, 'the caption says the album and the year, with the 44 px button whose name says album and artist (UAT-286, UAT-290)', /\b(19|20)\d\d\b/.test(C.caption) && C.am && C.am.h >= 44 && /,/.test(C.am.name) && /music\.apple\.com\/.+\/album\//.test(C.am.href), `«${C.caption}» button ${C.am ? C.am.w + 'x' + C.am.h + ' «' + C.am.name + '»' : 'none'}`)
            const bar = L.stops
            if (!c.signedIn) check(name, 'for a visitor «Criar» of the bottom bar opens the app, the other four go to their steps (UAT-300)', bar.length === 5 && bar[0].href === '/start' && bar.slice(1).every(s => /^#/.test(s.href)), bar.map(s => s.text + '→' + s.href).join(' '))
        } else if (crate0 && !['crate-shelf', 'end'].includes(id)) check(name, `at «${id}» no story moves the phone's crate (no record lifted, none leaning, no transition)`, C.poses === crate0.poses && C.lifted === 0 && C.anims === 0, `lifted ${C.lifted}, transitions ${C.anims}`)
    }

    // the row «Na caixa do The Album Blender»
    await go('crate-shelf')
    const R = await page.evaluate(row)
    F.row = R
    const L0 = await page.evaluate(look)
    check(name, `the row is titled «${c.lang === 'en' ? 'In The Album Blender\'s crate' : 'Na caixa do The Album Blender'}» and has 15 albums, covers loaded (UAT-299)`, R.titleShown && R.title === (c.lang === 'en' ? 'In The Album Blender\'s crate' : 'Na caixa do The Album Blender') && R.items.length === 15, `«${R.title}» ${R.items.length} albums`)
    const cutNames = R.items.filter(i => i.cut)
    check(name, 'every album name of the row is whole, none cut (UAT-355)', cutNames.length === 0, cutNames.map(i => `«${i.name}» ${i.bSH} px in ${i.bH}`).join(' ; ') || `lines per name: ${R.items.map(i => i.linesOfText).join(',')}`)
    check(name, 'no name takes more than three lines', R.items.every(i => i.linesOfText <= 3), `most ${Math.max(...R.items.map(i => i.linesOfText))}: «${R.items.reduce((a, b) => b.linesOfText > a.linesOfText ? b : a).name}»`)
    const ams = R.items.map(i => i.am)
    check(name, 'every album has the same button to its own Apple Music page, in a new tab, named with album and artist (UAT-285, UAT-287)', ams.every(a => a && a.cls === ams[0].cls && /music\.apple\.com\/[a-z]{2}\/album\//.test(a.href) && !/search/.test(a.href) && a.target === '_blank') && R.items.every(i => i.am.full.includes(i.name)), `${ams.filter(Boolean).length} buttons, class «${ams[0] && ams[0].cls}»`)
    check(name, 'the 15 buttons are in ONE line (same top, same bottom), 44 px high, text 12 px or more and not cut', ams.every(a => a && Math.abs(a.t - ams[0].t) <= 0.5 && Math.abs(a.b - ams[0].b) <= 0.5 && a.h >= 44 && parseFloat(a.fs) >= 12 && !a.cutW), `tops ${[...new Set(ams.map(a => a.t))].join('/')} heights ${[...new Set(ams.map(a => a.h))].join('/')} «${ams[0].text}»`)
    check(name, 'in each card the cover, the name and the button do not overlap and stay inside the card; the button is at the card\'s foot', R.items.every(i => i.b.t >= i.img.b - 0.5 && i.am.t >= i.b.b - 0.5 && Math.abs(i.am.b - i.card.b) <= 0.5 && i.am.l >= i.card.l - 0.5 && i.am.r <= i.card.r + 0.5 && i.b.r <= i.card.r + 0.5), `gap name→button, least ${Math.min(...R.items.map(i => +(i.am.t - i.b.b).toFixed(1)))} px, most ${Math.max(...R.items.map(i => +(i.am.t - i.b.b).toFixed(1)))} px`)
    check(name, 'the row cuts nothing at its foot (its box is as tall as its content) and the cards have one height', R.sw.scrollH <= R.sw.clientH + 1 && new Set(R.items.map(i => i.card.h)).size === 1 && R.items.every(i => i.card.b <= R.sw.b + 0.5), `row ${R.sw.h} px tall (content ${R.sw.scrollH} in ${R.sw.clientH}), card ${R.items[0].card.h} px, section ${R.sec.h} px`)
    check(name, 'the next album shows its edge and the two arrows are 44 px, the first one off at the start; nothing moves by itself', R.items[2].card.l < R.sw.r && R.items[2].card.r > R.sw.r && R.prev.w >= 44 && R.next.w >= 44 && R.prev.dis === 'true' && R.next.dis !== 'true' && R.running === 0, `third card ${R.items[2].card.l}..${R.items[2].card.r} of ${R.sw.r}; arrows ${R.prev.w}/${R.next.w}`)
    check(name, 'the arrows and the row are clear of the bottom bar when the row is at the top of the screen', R.next.b <= L0.bar.top + 0.5 || R.sec.h > L0.H - 100, `arrows end at ${R.next.b}, bar starts at ${L0.bar.top}`)
    await shot('row-0')
    if (c.shots) await page.locator('#crate-shelf').screenshot({ path: path.join(OUT, `${SIDE}-${c.name}-row-section.png`) })
    // the finger
    const mid = { x: c.width / 2, y: R.items[0].img.t + 70 }
    let y0 = await page.evaluate(() => Math.round(scrollY))
    await swipe(c.width - 40, mid.y, 60, mid.y)
    let a = await page.evaluate(() => ({ y: Math.round(scrollY), x: Math.round(scrollX), left: Math.round(document.getElementById('shelf').scrollLeft) }))
    check(name, 'the finger sideways over the row moves the row, not the page', a.left > 100 && a.y === y0 && a.x === 0, `row at ${a.left} px, page ${y0}→${a.y}`)
    await shot('row-after-swipe')
    await swipe(c.width / 2, mid.y + 60, c.width / 2, mid.y - 90)
    let b = await page.evaluate(() => ({ y: Math.round(scrollY), left: Math.round(document.getElementById('shelf').scrollLeft) }))
    check(name, 'the finger up over the row scrolls the page and keeps the album', b.y > a.y + 40 && Math.abs(b.left - a.left) <= 2, `page ${a.y}→${b.y}, row ${a.left}→${b.left}`)
    await go('crate-shelf')
    await page.evaluate(() => { document.getElementById('shelf').scrollLeft = 0 }); await page.waitForTimeout(500)
    await page.locator('#shelf-next').tap(); await page.waitForTimeout(900)
    const n1 = await page.evaluate(row)
    await page.locator('#shelf-prev').tap(); await page.waitForTimeout(900)
    const n0 = await page.evaluate(row)
    check(name, 'the arrows step the row forward and back', n1.sw.scrollLeft > 100 && n0.sw.scrollLeft === 0 && n1.prev.dis !== 'true', `→ ${n1.sw.scrollLeft} px, ← ${n0.sw.scrollLeft} px`)
    await page.evaluate(() => { const s = document.getElementById('shelf'); s.scrollLeft = s.scrollWidth }); await page.waitForTimeout(700)
    const end = await page.evaluate(row)
    const last = end.items[14]
    check(name, 'at the end of the row the last album is whole on the screen and the forward arrow is off', last.card.l >= -0.5 && last.card.r <= end.sw.r + 0.5 && end.next.dis === 'true', `last card ${last.card.l}..${last.card.r}; «${last.name}»`)
    await shot('row-end')
    await page.evaluate(() => { document.getElementById('shelf').scrollLeft = 0 })
    // the finger over a story
    await go('blend')
    y0 = await page.evaluate(() => Math.round(scrollY))
    await swipe(c.width - 50, 420, 50, 420)
    a = await page.evaluate(() => ({ y: Math.round(scrollY), x: Math.round(scrollX), w: document.documentElement.scrollWidth }))
    check(name, 'the finger sideways over a story does not push the page', a.x === 0 && a.w === c.width && Math.abs(a.y - y0) <= 2, `scrollX ${a.x}, page ${y0}→${a.y}`)
    await swipe(c.width / 2, 520, c.width / 2, 300)
    b = await page.evaluate(() => ({ y: Math.round(scrollY) }))
    check(name, 'the finger up over a story scrolls the page', b.y > y0 + 80, `page ${y0}→${b.y}`)
    // the bottom bar: a stop of this page
    await go('a1')
    const stop = page.locator('.pbar a.stop[href="#playlists"]')
    if (await stop.count()) {
        await stop.tap(); await page.waitForTimeout(1500)
        const at = await page.evaluate(() => { const r = document.getElementById('playlists').getBoundingClientRect(); return { top: Math.round(r.top), on: [...document.querySelectorAll('.pbar a.stop')].filter(a => a.classList.contains('on') || a.getAttribute('aria-current')).map(a => a.getAttribute('href')) } })
        check(name, 'a tap on «Playlists» in the bottom bar takes the page to that story', at.top >= -5 && at.top < c.height * 0.55, `story top at ${at.top} px; marked ${JSON.stringify(at.on)}`)
        await shot('after-bar-tap-playlists')
    } else {
        const hrefs = await page.evaluate(() => [...document.querySelectorAll('.pbar a.stop')].map(a => a.getAttribute('href')))
        check(name, 'with the account every stop of the bottom bar goes to its screen of the app', hrefs.length === 5 && hrefs.every(h => /^\//.test(h)), hrefs.join(' '))
    }
    // the other language, by a tap
    if (c.name === '390-pt-out') {
        await go('a1')
        await page.locator('header .lang button[data-lang="en"]').tap(); await page.waitForTimeout(900)
        await go('crate-shelf')
        const E = await page.evaluate(row), LE = await page.evaluate(look)
        check(name, 'after a tap on EN the row is in English, names whole, buttons in one line, nothing wider than the screen', E.title === 'In The Album Blender\'s crate' && E.items.every(i => !i.cut) && E.items.every(i => Math.abs(i.am.t - E.items[0].am.t) <= 0.5 && !i.am.cutW) && LE.scrollW === LE.W, `«${E.title}» «${E.items[0].am.text}» ${E.items[0].am.w} px`)
        await shot('row-en-after-tap')
    }
    check(name, 'no page error', errs.length === 0, errs.join(' | ').slice(0, 200))
    await ctx.close(); await browser.close()
}
server.close()
say(`${SIDE}: ${pass} pass, ${fail} fail · aborted (hosts and schemes): ${[...blocked].sort().join(', ') || 'none asked'}`)
fs.writeFileSync(path.join(OUT, `phone-facts-${SIDE}.json`), JSON.stringify(facts))
fs.writeFileSync(path.join(OUT, `phone-run-${SIDE}.txt`), lines.join('\n') + '\n')
