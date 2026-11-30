// F103 · the INDEPENDENT visual recheck (the judge did not build it). Product (the built site of the branch) against the approved
// prototype C (design/proposals/f103-recipe-screen/option-c-tabs.html): the open recipe («Configurar») and the builder of blocks, in the
// same states on both sides, with the same reading of the measurable facts (the tabs and their marks, the panel, the ingredients, the
// text fields, the bar, the builder's keys), the sideways scroll, the touch targets at 390, and the keyboard on the tabs.
//   DIST=<built site> OUT=<this folder> [ENGINES=chromium,webkit] node reports/evidence/F103/recheck/judge.mjs
// SAFETY: the network layer is the F101 judge's (reports/evidence/F101/recheck/judge.mjs), unchanged: Apple and Spotify hosts and every
// non-http scheme are ABORTED; production Firebase is never reached (answered by in-memory stand-ins); the administrator is a stand-in
// record in the page's own storage; no password is typed; no app of this Mac is opened; headless browsers only.
import { chromium, webkit } from '@playwright/test'
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { firestoreStub } from '../../F92/panel/firestoreStub.mjs'

const { DIST, OUT } = process.env
if (!DIST || !fs.existsSync(path.join(DIST, 'app.html'))) throw new Error('DIST: the folder of the built site')
fs.mkdirSync(OUT, { recursive: true })
const ENGINES = { chromium, webkit }
const WANTED = (process.env.ENGINES ?? 'chromium,webkit').split(',')
const NEVER = ['music.apple.com', 'itunes.apple.com', 'geo.music.apple.com', 'js-cdn.music.apple.com', 'api.music.apple.com', 'open.spotify.com', 'accounts.spotify.com']
const STATIC = new Set(['is1-ssl.mzstatic.com', 'fonts.googleapis.com', 'fonts.gstatic.com'])
const OK_SCHEMES = new Set(['http:', 'https:', 'data:', 'blob:', 'about:', 'file:'])

const results = []
const say = (name, ok, detail = '') => { results.push({ name, ok: Boolean(ok), detail: String(detail) }); console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' — ' + String(detail).slice(0, 400) : ''}`) }
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)

const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.jpg': 'image/jpeg' }
function serve() {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://x')
    if (url.pathname.startsWith('/api/')) { res.writeHead(404, { 'content-type': 'application/json' }); res.end('{}'); return }
    let file = path.join(DIST, decodeURIComponent(url.pathname))
    if (!fs.existsSync(file) && url.pathname.startsWith('/assets/data/')) file = path.join(process.cwd(), 'public', decodeURIComponent(url.pathname))
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(DIST, url.pathname.startsWith('/assets') ? 'missing' : 'app.html')
    if (!fs.existsSync(file)) { res.writeHead(404); res.end(); return }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' })
    res.end(fs.readFileSync(file))
  })
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({ server, SITE: `http://127.0.0.1:${server.address().port}` })))
}
const { server, SITE } = await serve()
const site = new URL(SITE)

const b64url = (o) => Buffer.from(JSON.stringify(o)).toString('base64url')
const now = Math.floor(Date.now() / 1000)
const tokenOf = (uid, provider) => `${b64url({ alg: 'RS256', typ: 'JWT' })}.${b64url({ iss: 'https://securetoken.google.com/x', aud: 'x', auth_time: now, user_id: uid, sub: uid, iat: now, exp: now + 86400, firebase: { sign_in_provider: provider } })}.sig`
const ID_TOKEN = tokenOf('preview-uid', 'password')
const ANON_TOKEN = tokenOf('guest-uid', 'anonymous')

async function open(engine, viewport, { documents = {}, account = false } = {}) {
  const browser = await ENGINES[engine].launch()
  const ctx = await browser.newContext({ viewport, reducedMotion: 'reduce', deviceScaleFactor: 1, locale: 'pt-BR', colorScheme: 'dark', serviceWorkers: 'block', ...(viewport.width < 600 ? { hasTouch: true } : {}) })
  const stub = firestoreStub(documents)
  const net = { aborted: [] }
  const errors = []
  await ctx.addInitScript(() => { try { localStorage.setItem('albumblender:lang', 'pt') } catch {} })
  await ctx.addInitScript(() => { window.MusicKit = { configure: async () => {}, getInstance: () => ({ isAuthorized: false, api: { music: async () => ({ data: { data: [] } }) } }) } })
  await ctx.route('**/*', async (route) => {
    const request = route.request()
    const url = request.url()
    const u = new URL(url)
    if (!OK_SCHEMES.has(u.protocol) || NEVER.includes(u.hostname)) { net.aborted.push(u.hostname || u.protocol); return route.abort('blockedbyclient') }
    if (u.protocol === 'file:') return route.continue()
    if (u.origin === site.origin) return route.continue()
    if (u.hostname === 'firestore.googleapis.com') return stub.handle(route).catch(() => {})
    if (u.hostname === 'identitytoolkit.googleapis.com' && url.includes('accounts:signUp')) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ idToken: ANON_TOKEN, refreshToken: 'fixture', expiresIn: '3600', localId: 'guest-uid' }) })
    if (u.hostname === 'identitytoolkit.googleapis.com' && url.includes('accounts:lookup')) {
      const user = account
        ? { localId: 'preview-uid', email: 'preview@example.invalid', displayName: 'Admin', emailVerified: true, providerUserInfo: [{ providerId: 'password', federatedId: 'preview@example.invalid', email: 'preview@example.invalid' }] }
        : { localId: 'guest-uid' }
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ users: [{ ...user, lastLoginAt: String(Date.now()), createdAt: String(Date.now()) }] }) })
    }
    if (u.hostname === 'securetoken.googleapis.com') {
      const token = account ? ID_TOKEN : ANON_TOKEN
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: token, id_token: token, expires_in: '3600', token_type: 'Bearer', refresh_token: 'fixture', user_id: account ? 'preview-uid' : 'guest-uid', project_id: 'x' }) })
    }
    if (STATIC.has(u.hostname)) return route.continue()
    net.aborted.push(u.hostname)
    return route.abort('blockedbyclient')
  })
  const page = await ctx.newPage()
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()) })
  page.on('pageerror', (error) => errors.push('pageerror: ' + error.message))
  page.on('dialog', (dialog) => (dialog.type() === 'beforeunload' ? dialog.accept() : dialog.dismiss()).catch(() => {}))
  if (account) {
    const guest = page.waitForResponse((response) => response.url().includes('accounts:signUp'), { timeout: 8000 }).catch(() => {})
    await page.goto(SITE + '/start', { waitUntil: 'domcontentloaded' })
    await page.waitForFunction(() => window.__firebase_config)
    await guest
    await page.waitForTimeout(500)
    await page.evaluate(async () => {
      const apiKey = window.__firebase_config.apiKey
      const exp = Date.now() + 36e5 * 24 * 30
      const user = {
        uid: 'preview-uid', email: 'preview@example.invalid', emailVerified: true, displayName: 'Admin', isAnonymous: false, photoURL: null,
        providerData: [{ providerId: 'password', uid: 'preview@example.invalid', displayName: 'Admin', email: 'preview@example.invalid', phoneNumber: null, photoURL: null }],
        stsTokenManager: { refreshToken: 'fixture', accessToken: 'fixture', expirationTime: exp }, createdAt: String(Date.now()), lastLoginAt: String(Date.now()), apiKey, appName: '[DEFAULT]',
      }
      const db = await new Promise((res, rej) => { const q = indexedDB.open('firebaseLocalStorageDb', 1); q.onupgradeneeded = () => { if (!q.result.objectStoreNames.contains('firebaseLocalStorage')) q.result.createObjectStore('firebaseLocalStorage', { keyPath: 'fbase_key' }) }; q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error) })
      await new Promise((res, rej) => { const tx = db.transaction('firebaseLocalStorage', 'readwrite'); tx.objectStore('firebaseLocalStorage').put({ fbase_key: 'firebase:authUser:' + apiKey + ':[DEFAULT]', value: user }); tx.oncomplete = res; tx.onerror = () => rej(tx.error) })
      db.close()
    })
  }
  return { browser, ctx, page, stub, net, errors }
}

const real = (errors) => errors.filter((text) => !/ERR_BLOCKED_BY_CLIENT|Failed to load resource|ERR_FAILED|net::ERR|due to access control checks|blockedbyclient|cdn\.jsdelivr\.net/i.test(text))
const PROTO = 'file://' + path.join(process.cwd(), 'design/proposals/f103-recipe-screen/option-c-tabs.html')
const ADMIN = { 'cmsAdmins/preview-uid': { role: 'super' }, 'published/texts_en': { _schemaVersion: 1, rev: 1, texts: {} }, 'published/texts_pt': { _schemaVersion: 1, rev: 1, texts: {} } }
const facts = {}

/** The same reading on both sides: the open recipe or the builder (the root), and the page around it. */
const look = (rootSelector) => {
  const root = document.querySelector(rootSelector)
  if (!root) return { missing: rootSelector }
  const cs = (el, pseudo) => getComputedStyle(el, pseudo)
  const rect = (el) => { const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y + scrollY), w: Math.round(r.width), h: Math.round(r.height) } }
  const text = (el) => (el ? el.innerText.replace(/\s+/g, ' ').trim() : null)
  const seen = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && cs(el).visibility !== 'hidden' && cs(el).display !== 'none' }
  const ownText = (el) => [...el.childNodes].filter((n) => n.nodeType === 3 || (n.nodeType === 1 && !n.matches('.ak-badge,.dot,.ak-vh,small,.rcp-cnt'))).map((n) => n.textContent).join('').replace(/\s+/g, ' ').trim()
  const out = { height: rect(root).h, width: rect(root).w }
  const list = root.querySelector('[role="tablist"]')
  if (list) {
    const s = cs(list)
    out.tablist = { cls: list.className, label: list.getAttribute('aria-label'), display: s.display, borderBottom: `${s.borderBottomWidth} ${s.borderBottomColor}`, w: rect(list).w, cols: s.gridTemplateColumns.split(' ').length }
    out.tabs = [...list.querySelectorAll('[role="tab"]')].map((tab) => {
      const t = cs(tab)
      return {
        id: tab.id, name: ownText(tab), selected: tab.getAttribute('aria-selected'), tabindex: tab.getAttribute('tabindex'), controls: tab.getAttribute('aria-controls'),
        marks: [...tab.children].map((c) => `${c.className}:${c.textContent.trim()}${c.classList.contains('dot') ? `:${cs(c).width}x${cs(c).height}:${cs(c).backgroundColor}:${cs(c).borderRadius}` : ''}`),
        badge: [...tab.querySelectorAll('.ak-badge')].map((b) => `${cs(b).fontFamily.split(',')[0]} ${cs(b).fontSize} ${cs(b).color} ${cs(b).backgroundColor}`),
        badgeBox: [...tab.querySelectorAll('.ak-badge')].map((b) => `${rect(b).w}x${rect(b).h} ${cs(b).whiteSpace}`), nameLines: Math.round(rect(tab).h && (() => { const range = document.createRange(); range.selectNodeContents(tab); return new Set([...range.getClientRects()].filter((r) => r.width > 20 && r.height > 12 && r.height < 24).map((r) => Math.round(r.top))).size })()), spill: tab.scrollWidth - tab.clientWidth,
        ...rect(tab), font: `${t.fontWeight} ${t.fontSize} ${t.fontFamily.split(',')[0]}`, color: t.color, bottom: `${t.borderBottomWidth} ${t.borderBottomColor}`, padding: `${t.paddingLeft} ${t.paddingRight}`, justify: t.justifyContent, bg: t.backgroundColor,
      }
    })
  }
  const panel = root.querySelector('[role="tabpanel"]')
  if (panel) {
    const say = panel.querySelector('.rcp-tabsay')
    const body = panel.querySelector('.rcp-grp-b')
    out.panel = {
      id: panel.id, labelledby: panel.getAttribute('aria-labelledby'), gap: cs(panel).rowGap, say: text(say), sayStyle: say ? `${cs(say).fontSize} ${cs(say).color}` : null,
      marks: [...panel.querySelectorAll('.rcp-marks > *')].map((m) => `${m.className}:${m.textContent.trim()}`), marksY: panel.querySelector('.rcp-marks') ? rect(panel.querySelector('.rcp-marks')).y - rect(panel).y : null,
      sayY: say ? rect(say).y - rect(panel).y : null,
      body: body ? { cls: body.className, cols: cs(body).gridTemplateColumns, gap: `${cs(body).rowGap} ${cs(body).columnGap}`, padding: cs(body).padding, children: [...body.children].filter(seen).map((c) => ({ tag: c.tagName.toLowerCase(), cls: c.className, dx: rect(c).x - rect(body).x, dy: rect(c).y - rect(body).y, w: rect(c).w, h: rect(c).h })) } : null,
    }
  }
  const guide = root.querySelector('[role="tabpanel"] > .rcp-grp-b > .rcp-pvguide, .rcp-open .rcp-pvguide')
  if (guide) out.guide = { text: text(guide), style: `${cs(guide).fontSize} ${cs(guide).color} ${cs(guide).backgroundColor} ${cs(guide).padding} ${cs(guide).borderLeftWidth}` }
  const lockn = root.querySelector('.rcp-lockn')
  if (lockn) out.lockNote = { text: text(lockn), style: `${cs(lockn).borderTopStyle} ${cs(lockn).borderTopColor} ${cs(lockn).color} ${cs(lockn).fontSize} ${cs(lockn).borderRadius} ${cs(lockn).padding}`, icon: lockn.querySelector('svg') ? `${rect(lockn.querySelector('svg')).w}x${rect(lockn.querySelector('svg')).h}` : null }
  const ig = root.querySelector('.rcp-ig')
  if (ig) {
    const rows = [...ig.querySelectorAll('.rcp-igr')]
    out.ingredients = {
      cls: ig.className, role: ig.getAttribute('role'), cols: new Set(rows.map((r) => rect(r).x)).size, gap: `${cs(ig).rowGap} ${cs(ig).columnGap}`,
      rows: rows.map((row) => {
        const box = row.querySelector('input[type="checkbox"]'); const select = row.querySelector('select'); const name = row.querySelector('.rcp-ck > span'); const small = row.querySelector('small')
        return {
          ingredient: row.dataset.ingredient, cls: row.className, name: ownText(name), note: small ? text(small) : null, noteStyle: small ? `${cs(small).fontSize} ${cs(small).color}` : null, lockIcon: small?.querySelector('svg') ? `${rect(small.querySelector('svg')).w}x${rect(small.querySelector('svg')).h}` : null,
          checked: box.checked, boxOff: box.disabled, boxOpacity: cs(box).opacity, startOff: select.disabled, start: select.selectedOptions[0]?.textContent, startOpacity: cs(select).opacity,
          border: `${cs(row).borderTopWidth} ${cs(row).borderTopStyle} ${cs(row).borderTopColor}`, bg: cs(row).backgroundColor, nameColor: cs(name).color, nameFont: `${cs(name).fontWeight} ${cs(name).fontSize}`, opacity: cs(row).opacity, h: rect(row).h, w: rect(row).w, padding: cs(row).padding, radius: cs(row).borderRadius,
          selectW: rect(select).w, selectH: rect(select).h,
        }
      }),
    }
  }
  const blocks = root.querySelector('.rcp-blocks')
  if (blocks) out.blockSummary = { title: text(blocks.querySelector('h4')), titleStyle: `${cs(blocks.querySelector('h4')).fontSize} ${cs(blocks.querySelector('h4')).fontWeight} ${cs(blocks.querySelector('h4')).color}`, pills: [...blocks.querySelectorAll('.ak-badge')].map((b) => b.textContent.trim()), button: text(blocks.querySelector('button')) }
  out.hints = [...root.querySelectorAll('.ak-hint')].filter(seen).map(text)
  out.fields = [...root.querySelectorAll('.rcp-fld')].filter((f) => f.querySelector('input.ak-input, textarea.ak-input')).map((field) => {
    const input = field.querySelector('input, textarea'); const label = field.querySelector('.ak-lb'); const count = field.querySelector('.rcp-cnt'); const errors = [...field.querySelectorAll('.ak-err-t')]
    return {
      id: input.id, label: ownText(label), value: input.value, invalid: input.getAttribute('aria-invalid'), describedby: input.getAttribute('aria-describedby'), border: cs(input).borderTopColor, h: rect(input).h,
      count: count ? `${count.textContent.trim()} | ${count.className} | ${cs(count).fontSize} ${cs(count).fontFamily.split(',')[0]} ${cs(count).fontWeight} ${cs(count).color} | dx ${rect(count).x + rect(count).w - rect(label).x - rect(label).w}` : null,
      errors: errors.map((e) => `${text(e)} | ${cs(e).fontSize} ${cs(e).color} | role ${e.getAttribute('role')} live ${e.getAttribute('aria-live')}`),
    }
  })
  const two = root.querySelector('.rcp-two')
  if (two) out.languages = { cols: new Set([...two.children].map((c) => rect(c).x)).size, gap: `${cs(two).rowGap} ${cs(two).columnGap}` }
  out.pickers = [...root.querySelectorAll('.rcp-sws')].map((g) => ({ label: g.getAttribute('aria-label'), n: g.children.length, checked: g.querySelector('[aria-checked="true"]')?.getAttribute('aria-label'), perRow: [...g.children].filter((c) => rect(c).y === rect(g.children[0]).y).length, rows: new Set([...g.children].map((c) => rect(c).y)).size, display: cs(g).display, gap: `${cs(g).rowGap} ${cs(g).columnGap}`, w: rect(g).w, spill: g.scrollWidth - g.clientWidth, right: Math.max(...[...g.children].map((c) => rect(c).x + rect(c).w)) - (rect(g).x + rect(g).w), size: `${rect(g.children[0]).w}x${rect(g.children[0]).h}` }))
  if (panel) out.panelSpill = panel.scrollWidth - panel.clientWidth
  const where = root.querySelector('.rcp-where, .ak-where')
  if (where) out.where = { title: text(where.querySelector('b')), ...rect(where), card: text(where.querySelector('.blend-recipe-card, .rcp-mini')) }
  // the builder
  if (root.matches('.rcp-builder')) {
    out.builder = {
      kind: root.dataset.builder, crumb: text(root.querySelector('.rcp-crumb')), h1: text(root.querySelector('h1')), h1Style: `${cs(root.querySelector('h1')).fontSize}`, lead: text(root.querySelector('.cms-head p')),
      order: [...root.children].map((c) => c.className.split(' ')[0] || c.tagName.toLowerCase()),
      startFrom: [...root.querySelectorAll(':scope > .rcp-chips .rcp-chip')].map((c) => `${text(c)}${c.getAttribute('aria-pressed') === 'true' ? ' (on)' : ''}`),
      blocks: [...root.querySelectorAll('.rcp-blk')].map((b) => `${text(b.querySelector('.ak-num'))} ${text(b.querySelector('.rcp-blk-h b'))}${b.classList.contains('bad') ? ' (bad)' : ''}`),
      blockErrors: [...root.querySelectorAll('.rcp-blk .ak-err-t')].map(text),
      fixed: text(root.querySelector('.rcp-fixed')),
      bcols: root.querySelector('.rcp-bcols') ? { cols: cs(root.querySelector('.rcp-bcols')).gridTemplateColumns, gap: cs(root.querySelector('.rcp-bcols')).columnGap, children: [...root.querySelector('.rcp-bcols').children].map((c) => `${c.className} ${rect(c).w}x${rect(c).h}`) } : null,
      preview: { albums: root.querySelectorAll('.rcp-pvalbum').length, rows: root.querySelectorAll('.rcp-pvr').length, waits: text(root.querySelector('.rcp-pv .ak-err-t')), total: text(root.querySelector('.rcp-pvtotal')), cls: root.querySelector('.rcp-pv')?.className, position: root.querySelector('.rcp-pv') ? cs(root.querySelector('.rcp-pv')).position : null },
      keys: [...root.querySelectorAll('.rcp-bact > button')].map((b) => `${text(b)}${b.disabled ? ' (off)' : ''} ${rect(b).h}`), keysNote: text(root.querySelector('.rcp-bact > p:not(.ak-err-t)')),
      refusal: [...root.querySelectorAll('.rcp-bact .ak-err-t')].map((p) => `${text(p)} | role ${p.getAttribute('role')} | ${cs(p).color} | link ${p.querySelector('.rcp-lnk') ? `${rect(p.querySelector('.rcp-lnk')).h}px ${cs(p.querySelector('.rcp-lnk')).textDecorationLine} ${cs(p.querySelector('.rcp-lnk')).fontWeight}` : 'none'}`),
      noName: [...root.querySelectorAll('[role="tabpanel"] .ak-err-t[role="alert"]')].map((p) => `${text(p)} | after ${p.previousElementSibling?.tagName.toLowerCase()}.${p.previousElementSibling?.className} | in ${p.parentElement.className}`),
    }
  }
  // the page around
  const bar = document.querySelector('.cms-bar')
  if (bar) out.bar = { cls: bar.className, info: text(bar.querySelector('.cms-bar-info b')), keys: [...bar.querySelectorAll('button')].map((b) => `${text(b)}${b.disabled ? ' (off)' : ''}`), seen: seen(bar) }
  out.messages = [...document.querySelectorAll('.cms-msg, .ak-notice')].filter(seen).map((m) => `${m.className}: ${text(m)}`)
  out.said = text(document.querySelector('.rcp-said'))
  out.sideways = document.documentElement.scrollWidth - window.innerWidth
  const top = document.querySelector('.ak-top')
  if (top) out.top = { h: rect(top).h, position: cs(top).position, lead: top.querySelector('h1 small') ? cs(top.querySelector('h1 small')).display : null, share: Math.round(rect(top).h / window.innerHeight * 100) }
  out.left = rect(root).x
  out.chain = (() => { const chain = []; for (let el = root; el && el !== document.body; el = el.parentElement) chain.push(`${el.tagName.toLowerCase()}.${String(el.className).split(' ').slice(0, 2).join('.')} x${rect(el).x} w${rect(el).w} pad ${cs(el).paddingLeft}`); return chain })()
  out.syne = [...document.fonts].filter((face) => /Syne/.test(face.family) && face.status === 'loaded').map((face) => face.weight).sort().join(',')
  const input = root.querySelector('input.ak-input, select.ak-input')
  if (input) out.inputLook = `${cs(input).backgroundColor} ${cs(input).minHeight} ${cs(input).fontSize} ${cs(input).padding}`
  out.focus = document.activeElement ? `${document.activeElement.tagName.toLowerCase()}#${document.activeElement.id}${document.activeElement.getAttribute('data-act') ? `[${document.activeElement.getAttribute('data-act')}]` : ''}` : null
  // touch targets inside the recipe: whatever a finger presses
  out.small = [...root.querySelectorAll('button, select, input:not([type="checkbox"]):not([type="range"]), textarea, a[href], label.rcp-ck')].filter(seen).map((el) => ({ el, r: rect(el) })).filter(({ r }) => r.h < 44 || r.w < 44)
    .map(({ el, r }) => `${el.tagName.toLowerCase()}.${String(el.className).split(' ').slice(0, 2).join('.')}${el.getAttribute('data-act') ? `[${el.getAttribute('data-act')}]` : ''} «${(el.getAttribute('aria-label') || el.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 30)}» ${r.w}x${r.h}`)
  out.spill = [...root.querySelectorAll('*')].filter(seen).filter((el) => { const r = el.getBoundingClientRect(); return r.right > window.innerWidth + 1 || r.left < -1 }).slice(0, 6).map((el) => `${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]} ${Math.round(el.getBoundingClientRect().right)}`)
  return out
}

const shot = async (page, selector, name) => { const target = page.locator(selector).first(); await target.scrollIntoViewIfNeeded().catch(() => {}); await page.screenshot({ path: path.join(OUT, name), type: 'jpeg', quality: 62, fullPage: false }) }
const full = (page, name) => page.screenshot({ path: path.join(OUT, name), type: 'jpeg', quality: 55, fullPage: true })
/** The tabs alone, close up: the marks (the dot, «1 erro», «falta o nome») are judged by eye on these. */
const STRIPS = new Set(['unsaved-ing', 'invalid-txt', 'invalid-ing', 'builder-blank-ing', 'builder-noname-after-keep', 'builder-over-ing'])
const strip = async (page, root, name, state) => { if (state === 'code-txt' || state === 'builder-edit-txt') { const look = page.locator(`${root} .rcp-sws`).first().locator('xpath=../..'); await look.evaluate((el) => el.scrollIntoView({ block: 'end' })); await page.waitForTimeout(80); await page.screenshot({ path: path.join(OUT, `${name}-look.jpg`), type: 'jpeg', quality: 70 }) }
  if (STRIPS.has(state)) { await page.locator(`${root} [role="tablist"]`).evaluate((el) => el.scrollIntoView({ block: 'center' })); await page.waitForTimeout(80) }
  if (STRIPS.has(state)) await page.locator(`${root} [role="tablist"]`).screenshot({ path: path.join(OUT, `${name}-tabs.jpg`), type: 'jpeg', quality: 80 }).catch(() => {}) }
const BADGE = 'AS QUE VÊM DEPOIS DOS SUCESSOS'
/** The keyboard on the tabs, read the same way on both sides. */
async function keyboard(page, root) {
  const state = () => page.evaluate((r) => { const tabs = [...document.querySelectorAll(`${r} [role="tab"]`)]; return { selected: tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true'), tabindex: tabs.map((t) => t.getAttribute('tabindex')).join(','), focus: tabs.indexOf(document.activeElement), panel: document.querySelector(`${r} [role="tabpanel"]`)?.getAttribute('aria-labelledby') } }, root)
  await page.locator(`${root} [role="tab"][aria-selected="true"]`).focus()
  const steps = { start: await state() }
  for (const key of ['ArrowRight', 'ArrowRight', 'ArrowLeft', 'ArrowLeft', 'End', 'Home', 'End']) { await page.keyboard.press(key); await page.waitForTimeout(60); steps[`${key}${Object.keys(steps).length}`] = await state() }
  await page.keyboard.press('Tab'); await page.waitForTimeout(60)
  steps.afterTab = await page.evaluate((r) => ({ inTablist: Boolean(document.activeElement?.closest('[role="tablist"]')), inPanel: Boolean(document.activeElement?.closest(`${r} [role="tabpanel"]`)), what: `${document.activeElement?.tagName.toLowerCase()}#${document.activeElement?.id}` }), root)
  await page.keyboard.press('Shift+Tab'); await page.waitForTimeout(60)
  steps.backTab = await state()
  await page.keyboard.press('Home'); await page.waitForTimeout(60)
  const ring = await page.evaluate(() => { const s = getComputedStyle(document.activeElement); return `${s.outlineStyle} ${s.outlineWidth} ${s.outlineColor} ${s.boxShadow.slice(0, 60)}` })
  steps.ring = ring
  return steps
}

async function proto(engine, width, height) {
  const tag = `${engine}-${width}`
  const run = await open(engine, { width, height })
  const { page } = run
  const F = (facts[tag] ??= {})
  const at = async (scenario) => { await page.goto('about:blank'); await page.goto(`${PROTO}#s=${scenario}&bare=1`, { waitUntil: 'load' }); await page.waitForSelector('.rcp-list, .rcp-builder'); await page.waitForTimeout(150) }
  const take = async (state, root, capture = true) => { (F[state] ??= {}).proto = await page.evaluate(look, root); if (capture) await shot(page, root, `proto-${tag}-${state}.jpg`); await strip(page, root, `proto-${tag}-${state}`, state) }
  try {
    await at('code'); await take('code-ing', '[data-config]')
    F.keyboard = { proto: await keyboard(page, '[data-config]') }
    await at('code'); await page.locator('[data-config] [role="tab"]').nth(1).click(); await take('code-txt', '[data-config]')
    await at('unsaved'); await take('unsaved-ing', '[data-config]'); await page.locator('[data-config] [role="tab"]').nth(1).click(); await take('unsaved-txt', '[data-config]')
    await at('saved'); await take('saved', '[data-config]'); await page.evaluate(() => scrollTo(0, 0)); await page.screenshot({ path: path.join(OUT, `proto-${tag}-saved-top.jpg`), type: 'jpeg', quality: 62 })
    await at('invalid'); await take('invalid-txt', '[data-config]'); await page.locator('[data-config] [role="tab"]').nth(0).click(); await take('invalid-ing', '[data-config]', false)
    // closed: the notice over the list
    await page.locator('[data-config]').evaluate((el) => el.closest('li').querySelector('[data-do="configure"]').click()); await page.waitForTimeout(100)
    F['invalid-closed'] = { proto: await page.evaluate(() => ({ notice: [...document.querySelectorAll('.ak-notice')].map((n) => `${n.className}: ${n.innerText.replace(/\s+/g, ' ').trim()} | role ${n.getAttribute('role')}`), bar: document.querySelector('.cms-bar-info b')?.innerText, save: document.querySelector('#save')?.disabled })) }
    await page.evaluate(() => scrollTo(0, 0)); await page.screenshot({ path: path.join(OUT, `proto-${tag}-invalid-closed.jpg`), type: 'jpeg', quality: 62 })
    await page.locator('[data-do="goto-error"]').click(); await page.waitForTimeout(150)
    F['invalid-goto'] = { proto: await page.evaluate(() => ({ focus: document.activeElement?.id, tab: document.querySelector('[data-config] [role="tab"][aria-selected="true"]')?.id, open: document.querySelector('[data-config]')?.dataset.config })) }
    await at('ze'); await take('ze', '[data-config]')
    await at('blocks'); await take('blocks', '[data-config]')
    await at('builder-edit'); await take('builder-edit-ing', '.rcp-builder'); await full(page, `proto-${tag}-builder-edit-ing-full.jpg`)
    await page.locator('.rcp-builder [role="tab"]').nth(1).click(); await take('builder-edit-txt', '.rcp-builder')
    await at('builder-new'); await take('builder-new-ing', '.rcp-builder'); await page.locator('.rcp-builder [role="tab"]').nth(1).click(); await take('builder-new-txt', '.rcp-builder', false)
    // a blank one: «falta o nome» on the tab, before any try
    await at('list'); await page.locator('[data-do="new-recipe"]').click(); await page.waitForSelector('.rcp-builder'); await take('builder-blank-ing', '.rcp-builder')
    await page.locator('#keep').click(); await page.waitForTimeout(150); await take('builder-noname-after-keep', '.rcp-builder')
    await page.locator('.rcp-builder [role="tab"]').nth(0).click(); await page.waitForTimeout(100); await take('builder-noname-ing', '.rcp-builder', false); await shot(page, '.rcp-bact', `proto-${tag}-builder-noname-ing-keys.jpg`)
    await at('builder-over'); await take('builder-over-ing', '.rcp-builder')
  } finally { await run.browser.close() }
}

async function product(engine, width, height) {
  const tag = `${engine}-${width}`
  const run = await open(engine, { width, height }, { documents: ADMIN, account: true })
  const { page, stub } = run
  const F = (facts[tag] ??= {})
  const take = async (state, root, capture = true) => { await page.waitForTimeout(120); (F[state] ??= {}).prod = await page.evaluate(look, root); if (capture) await shot(page, root, `prod-${tag}-${state}.jpg`); await strip(page, root, `prod-${tag}-${state}`, state) }
  const tab = (root, n) => page.locator(`${root} [role="tab"]`).nth(n).click()
  const configure = (id) => page.locator(`[data-rid="${id}"] [data-act="configure"]`).click()
  const fresh = async () => { await page.goto('about:blank').catch(() => {}); await page.goto(SITE + '/admin/recipes', { waitUntil: 'domcontentloaded' }); await page.waitForSelector('[data-rid]', { timeout: 25000 }) }
  try {
    await fresh()
    F.list = { prod: await page.evaluate(() => ({ rows: [...document.querySelectorAll('[data-rid]')].map((r) => r.dataset.rid), sideways: document.documentElement.scrollWidth - innerWidth, theme: getComputedStyle(document.body).backgroundColor })) }
    // «Configurar» opens on «Ingredientes»
    await configure('top-n-popular'); await page.waitForSelector('[data-config="top-n-popular"]'); await take('code-ing', '[data-config]')
    F.keyboard.prod = await keyboard(page, '[data-config]')
    await tab('[data-config]', 0); await tab('[data-config]', 1); await take('code-txt', '[data-config]')
    // unsaved in the two groups (the prototype's edit: the badge, «Duração» on, the Top nº starting at 5)
    await page.locator('#recipe-top-n-popular-badge-pt').fill('MAIS OUVIDAS')
    await tab('[data-config]', 0)
    await page.locator('[data-config] [data-ingredient="duration"] input[type="checkbox"]').check()
    await page.locator('[data-config] [data-ingredient="trackCount"] select').selectOption('5')
    await take('unsaved-ing', '[data-config]'); await tab('[data-config]', 1); await take('unsaved-txt', '[data-config]')
    // on, off, on again: no change (the builder's choice 5), checked by use
    await tab('[data-config]', 0)
    // save: publishes at once (F105)
    await page.locator('[data-act="save"]').click(); await page.waitForSelector('[data-state="saved"]', { timeout: 10000 }); await take('saved', '[data-config]')
    await page.evaluate(() => scrollTo(0, 0)); await page.screenshot({ path: path.join(OUT, `prod-${tag}-saved-top.jpg`), type: 'jpeg', quality: 62 })
    const live = stub.get('published/recipes')
    say(`${tag} product: «Salvar» publishes at once and the document carries the edit`, live?.recipes?.['top-n-popular']?.texts?.pt?.badge === 'MAIS OUVIDAS' && live.recipes['top-n-popular'].shown.includes('duration') && live.recipes['top-n-popular'].start.trackCount === 5, JSON.stringify(live?.recipes?.['top-n-popular']?.shown))
    // invalid text: a badge of 30 characters in «Deep cuts»
    await fresh()
    await configure('deep-cuts'); await tab('[data-config]', 1)
    await page.locator('#recipe-deep-cuts-badge-pt').fill(BADGE); await take('invalid-txt', '[data-config]')
    await tab('[data-config]', 0); await take('invalid-ing', '[data-config]', false)
    await configure('deep-cuts'); await page.waitForTimeout(120)
    F['invalid-closed'].prod = await page.evaluate(() => ({ notice: [...document.querySelectorAll('.ak-notice')].map((n) => `${n.className}: ${n.innerText.replace(/\s+/g, ' ').trim()} | role ${n.getAttribute('role')}`), bar: document.querySelector('.cms-bar-info b')?.innerText, save: document.querySelector('[data-act="save"]')?.disabled }))
    await page.evaluate(() => scrollTo(0, 0)); await page.screenshot({ path: path.join(OUT, `prod-${tag}-invalid-closed.jpg`), type: 'jpeg', quality: 62 })
    await page.locator('[data-act="goto-error"]').click(); await page.waitForTimeout(250)
    F['invalid-goto'].prod = await page.evaluate(() => ({ focus: document.activeElement?.id, tab: document.querySelector('[data-config] [role="tab"][aria-selected="true"]')?.id, open: document.querySelector('[data-config]')?.dataset.config, inView: (() => { const r = document.activeElement.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight })() }))
    // the recipe of Zé
    await fresh(); await configure('mjrp-balanced-cascade'); await take('ze', '[data-config]')
    // a recipe of blocks
    await fresh(); await configure('deep-cuts'); await take('blocks', '[data-config]')
    // «Mudar os blocos»
    await page.locator('[data-act="edit-blocks"]').click(); await page.waitForSelector('[data-builder="edit"]'); await take('builder-edit-ing', '.rcp-builder'); await full(page, `prod-${tag}-builder-edit-ing-full.jpg`)
    F['builder-edit-ing'].prod.focusOnOpen = await page.evaluate(() => `${document.activeElement?.tagName.toLowerCase()}`)
    await tab('.rcp-builder', 1); await take('builder-edit-txt', '.rcp-builder')
    // back, with a change kept: the list comes back open on the recipe, on «Ingredientes» (choice 4)
    await tab('.rcp-builder', 0); await page.locator('[data-stepper="take"] button').last().click(); await page.locator('[data-act="keep-builder"]').click(); await page.waitForSelector('[data-rid]')
    F['builder-edit-kept'] = { prod: await page.evaluate(() => ({ open: document.querySelector('[data-config]')?.dataset.config, tab: document.querySelector('[data-config] [role="tab"][aria-selected="true"]')?.id, tabs: [...document.querySelectorAll('[data-config] [role="tab"]')].map((t) => t.innerText.replace(/\s+/g, ' ')), marks: [...document.querySelectorAll('[data-config] .rcp-marks > *')].map((m) => m.textContent), bar: document.querySelector('.cms-bar-info b')?.innerText, said: document.querySelector('.rcp-said')?.innerText })) }
    // a new recipe of blocks: blank → «falta o nome»
    await fresh(); await page.locator('[data-act="new-recipe"]').click(); await page.waitForSelector('[data-builder="new"]'); await take('builder-blank-ing', '.rcp-builder')
    // refused with no name
    await page.locator('[data-act="keep-builder"]').click(); await take('builder-noname-after-keep', '.rcp-builder')
    await tab('.rcp-builder', 0); await take('builder-noname-ing', '.rcp-builder', false); await shot(page, '.rcp-bact', `prod-${tag}-builder-noname-ing-keys.jpg`)
    await page.locator('[data-act="goto-name"]').click(); await page.waitForTimeout(200)
    F['builder-goto-name'] = { prod: await page.evaluate(() => ({ focus: document.activeElement?.id, tab: document.querySelector('.rcp-builder [role="tab"][aria-selected="true"]')?.id })) }
    // the prototype's «nova receita»: BEA, skip 1, take 2, rose, award, the name
    await page.locator('#recipe-builder-name-pt').fill('As segundas da crítica')
    await page.locator('#recipe-builder-description-pt').fill('Pula a faixa mais aclamada de cada álbum e pega as duas seguintes.')
    await page.locator('#recipe-builder-badge-pt').fill('BEA'); await page.locator('#recipe-builder-badge-en').fill('BEA')
    await page.locator('.rcp-builder [data-color="rose"]').click(); await page.locator('.rcp-builder [data-icon="award"]').click()
    await take('builder-new-txt', '.rcp-builder')
    await tab('.rcp-builder', 0)
    await page.locator('.rcp-builder .rcp-blk').first().locator('.rcp-chip').filter({ hasText: /BEA|Best Ever/i }).first().click().catch(() => {})
    const step = async (name, to) => { const input = page.locator(`[data-stepper="${name}"] input`); await input.fill(String(to)); await input.blur() }
    await step('skip', 1); await step('take', 2)
    await take('builder-new-ing', '.rcp-builder')
    // out of bounds, the F102 case: the longest length not above the shortest
    const range = async (selector, value) => page.locator(selector).evaluate((input, v) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, v); input.dispatchEvent(new Event('input', { bubbles: true })) }, String(value))
    await range('#rcp-short', 120); await range('#rcp-long', 120)
    await take('builder-over-ing', '.rcp-builder'); await page.locator('.rcp-blk.bad').first().scrollIntoViewIfNeeded().catch(() => {}); await page.screenshot({ path: path.join(OUT, `prod-${tag}-builder-over-block.jpg`), type: 'jpeg', quality: 62 })
    await tab('.rcp-builder', 1); await take('builder-over-txt', '.rcp-builder', false)
    await tab('.rcp-builder', 0); await range('#rcp-short', 0); await range('#rcp-long', 0)
    // put on the list, hidden: the list comes back open on it
    await page.locator('[data-act="keep-builder"]').click(); await page.waitForSelector('[data-rid]')
    F['builder-new-kept'] = { prod: await page.evaluate(() => ({ rows: [...document.querySelectorAll('[data-rid]')].map((r) => r.dataset.rid), open: document.querySelector('[data-config]')?.dataset.config, tab: document.querySelector('[data-config] [role="tab"][aria-selected="true"]')?.id, last: document.querySelector('[data-rid]:last-child')?.innerText.replace(/\s+/g, ' ').slice(0, 200), bar: document.querySelector('.cms-bar-info b')?.innerText, said: document.querySelector('.rcp-said')?.innerText, sideways: document.documentElement.scrollWidth - innerWidth })) }
    await page.screenshot({ path: path.join(OUT, `prod-${tag}-builder-new-kept.jpg`), type: 'jpeg', quality: 62 })
    // colour and icon change the card and the row's icon (RCS-12); typing changes the card at once (RCS-10)
    await tab('[data-config]', 1)
    const before = await page.evaluate(() => ({ card: document.querySelector('[data-config] .blend-recipe-card')?.innerText.replace(/\s+/g, ' '), ico: document.querySelector('[data-config]').closest('[data-rid]').querySelector('.rcp-ico').className }))
    await page.locator('[data-config] [data-color="teal"]').click(); await page.locator('[data-config] input[id$="-name-pt"]').fill('Outro nome')
    const after = await page.evaluate(() => ({ card: document.querySelector('[data-config] .blend-recipe-card')?.innerText.replace(/\s+/g, ' '), ico: document.querySelector('[data-config]').closest('[data-rid]').querySelector('.rcp-ico').className, row: document.querySelector('[data-config]').closest('[data-rid]').querySelector('.rcp-row-t')?.innerText.replace(/\s+/g, ' ') }))
    F['card-follows'] = { prod: { before, after } }
    say(`${tag} product: typing the name and picking a colour change the card and the row at once`, /Outro nome/.test(after.card) && before.ico !== after.ico, `${after.card} · ${after.ico}`)
    say(`${tag} product: no console error; Apple and Spotify never asked`, real(run.errors).length === 0 && !run.net.aborted.some((host) => NEVER.includes(host)), real(run.errors).slice(0, 3).join(' ¦ '))
  } finally { await run.browser.close() }
}

for (const engine of WANTED) for (const [width, height] of [[1280, 900], [390, 844]]) {
  try { await proto(engine, width, height) } catch (error) { say(`${engine} ${width} prototype read to its end`, false, String(error?.stack ?? error).slice(0, 700)) }
  try { await product(engine, width, height) } catch (error) { say(`${engine} ${width} product ran to its end`, false, String(error?.stack ?? error).slice(0, 900)) }
}
server.close()
fs.writeFileSync(path.join(OUT, 'judge-facts.json'), JSON.stringify(facts, null, 1))
const failed = results.filter((r) => !r.ok)
fs.writeFileSync(path.join(OUT, 'judge-run.txt'), results.map((r) => `${r.ok ? 'PASS' : 'FAIL'} ${r.name}${r.detail ? ' — ' + r.detail : ''}`).join('\n') + `\n\n${results.length - failed.length} of ${results.length} passed\n`)
console.log(`${results.length - failed.length} of ${results.length} passed`)
process.exit(0)
