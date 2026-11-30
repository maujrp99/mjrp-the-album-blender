// F106 · the INDEPENDENT visual recheck (the judge did not build it). The built site of the branch against the approved v2 prototypes
// (design/proposals/f106-ingredients-and-seasonings/blend-option-a-v2-fewer-words-chips.html and panel-…-v2-his-questions.html):
// the Blend screen (steps 3, 4, 5) and the Painel («Receitas da Mistura»: the rule, «Configurar», the builder), same states on both sides.
//   DIST=<built site> OUT=<folder for the captures> [ENGINES=chromium,webkit] node reports/evidence/F106/recheck/judge.mjs
// SAFETY (the F103 judge's network layer, unchanged): Apple and Spotify hosts and every non-http scheme are ABORTED; production Firebase
// is never reached (in-memory stand-ins); the administrator is a stand-in record, no password typed; headless browsers only.
import { chromium, webkit } from '@playwright/test'
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { firestoreStub } from '../../F92/panel/firestoreStub.mjs'

const { DIST, OUT } = process.env
if (!DIST || !fs.existsSync(path.join(DIST, 'app.html'))) throw new Error('DIST: the folder of the built site')
fs.mkdirSync(OUT, { recursive: true })
const ENGINES = { chromium, webkit }
const WANTED = (process.env.ENGINES ?? 'chromium').split(',')
const NEVER = ['music.apple.com', 'itunes.apple.com', 'geo.music.apple.com', 'js-cdn.music.apple.com', 'api.music.apple.com', 'open.spotify.com', 'accounts.spotify.com', 'api.spotify.com']
const STATIC = new Set(['is1-ssl.mzstatic.com', 'fonts.googleapis.com', 'fonts.gstatic.com'])
const OK_SCHEMES = new Set(['http:', 'https:', 'data:', 'blob:', 'about:', 'file:'])

const results = []
const say = (name, ok, detail = '') => { results.push({ name, ok: Boolean(ok), detail: String(detail) }); console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' — ' + String(detail).slice(0, 600) : ''}`) }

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
    if (!OK_SCHEMES.has(u.protocol) || NEVER.includes(u.hostname) || /(^|\.)apple\.com$|(^|\.)spotify\.com$/.test(u.hostname)) { net.aborted.push(u.hostname || u.protocol); return route.abort('blockedbyclient') }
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

const DIR = 'design/proposals/f106-ingredients-and-seasonings/'
const PROTO_BLEND = 'file://' + path.join(process.cwd(), DIR, 'blend-option-a-v2-fewer-words-chips.html')
const PROTO_PANEL = 'file://' + path.join(process.cwd(), DIR, 'panel-ingredients-and-seasonings-v2-his-questions.html')
const SERIES = { name: 'Rock dos anos 90', albumQueries: [] }
const SERIES_DOCS = { 'artifacts/mjrp-albums/users/guest-uid/curator/data/series/proof-series': SERIES, 'artifacts/mjrp-albums/users/preview-uid/curator/data/series/proof-series': SERIES }
const ADMIN = { ...SERIES_DOCS, 'cmsAdmins/preview-uid': { role: 'super' }, 'published/texts_en': { _schemaVersion: 1, rev: 1, texts: {} }, 'published/texts_pt': { _schemaVersion: 1, rev: 1, texts: {} } }
const facts = {}
const published = {} // what the Painel saved, by state: fed to the Blend screen
const OLD = ['Escolha o seu Top nº', 'Fonte do ranking', 'Agrupamento das faixas', 'Estrutura da playlist', 'Duração alvo', 'Pegar, em cada álbum', 'Pular, em cada álbum', 'Do topo (as mais)', 'Do fim (as menos)', 'De onde começar', 'Tirar as faixas', 'Tirar faixas', 'Duração máxima', 'duração máxima', 'duração mínima', 'sem máxima', 'sem mínima', 'Uma ou várias Playlists', 'Quantas por álbum', 'Escolha quantas das melhores', 'Quanto tempo cada volume', 'A base da receita:', 'Opcionais: começam']

/* ---------- in-page readers (the same code on both sides; the selectors differ) ---------- */
const readBlend = (sel) => {
  const cs = (el, p) => getComputedStyle(el, p)
  const rect = (el) => { const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y + scrollY), w: Math.round(r.width), h: Math.round(r.height) } }
  const seen = (el) => { const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1 && cs(el).visibility !== 'hidden' && cs(el).display !== 'none' }
  const hidden = [...document.querySelectorAll('.vh, .sr-only')]
  const lines = (el) => { if (!el) return null; hidden.forEach((h) => { h.dataset.jd = h.style.display; h.style.display = 'none' }); const out = el.innerText.split('\n').map((s) => s.replace(/\s+/g, ' ').trim()).filter(Boolean); hidden.forEach((h) => { h.style.display = h.dataset.jd }); return out }
  const q = (s, root = document) => (s ? root.querySelector(s) : null)
  const out = {}
  const stepper = q(sel.stepper)
  out.stepper = stepper ? { labels: lines(stepper), ...rect(stepper), marks: stepper.querySelectorAll(sel.stepMark).length, labelFont: (() => { const l = stepper.querySelector(sel.stepLabel); return l ? `${cs(l).fontSize}` : null })() } : null
  for (const key of ['step3', 'step4', 'go']) {
    const el = q(sel[key])
    if (!el) { out[key] = null; continue }
    const h2 = el.querySelector('h2, h3')
    const o = { lines: lines(el), ...rect(el), title: h2 ? h2.innerText.trim() : null, titleFont: h2 ? `${cs(h2).fontSize} ${cs(h2).fontWeight}` : null, display: cs(el).display }
    o.ready = [...el.querySelectorAll(sel.ready)].map((r) => {
      const b = r.querySelector('b'); const ul = r.querySelector('ul'); const lis = [...r.querySelectorAll('li')]
      return {
        title: b.innerText.trim(), titleStyle: `${cs(b).fontSize} ${cs(b).fontWeight} ${cs(b).color}`, h: rect(r).h, rows: new Set(lis.map((li) => rect(li).y)).size, titleRow: rect(b).y < rect(lis[0]).y - 10 ? 'above' : 'beside', labelledby: ul.getAttribute('aria-labelledby') === b.id,
        chips: lis.map((li) => { const svg = li.querySelector('svg'); const sr = li.querySelector('.vh, .sr-only'); const s = cs(li); return { text: [...li.childNodes].filter((n) => n.nodeType === 3 || (n.nodeType === 1 && !n.matches('svg, .vh, .sr-only'))).map((n) => n.textContent).join('').trim(), sr: sr ? sr.textContent.trim() : null, w: rect(li).w, h: rect(li).h, bg: s.backgroundColor, color: s.color, radius: s.borderTopLeftRadius, font: `${s.fontSize} ${s.fontWeight} ${s.lineHeight}`, pad: `${s.paddingTop} ${s.paddingRight} ${s.paddingBottom} ${s.paddingLeft}`, gap: s.columnGap, border: s.borderTopWidth, ws: s.whiteSpace, icon: svg ? `${Math.round(svg.getBoundingClientRect().width)}x${Math.round(svg.getBoundingClientRect().height)} ${cs(svg).color}` : null, mark: cs(li.querySelector('.pp2') || li, '::after').content, spill: li.scrollWidth - li.clientWidth } }),
        listGap: `${cs(ul).rowGap} ${cs(ul).columnGap}`, gap: `${cs(r).rowGap} ${cs(r).columnGap}`,
      }
    })
    o.asks = [...el.querySelectorAll(sel.ask)].filter(seen).map((a) => { const unit = a.querySelector(sel.unit); const s = cs(a); return { text: [...a.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim(), tag: a.tagName.toLowerCase(), font: `${s.fontSize} ${s.fontWeight} ${s.color}`, mb: s.marginBottom, icon: a.querySelector('svg') ? `${Math.round(a.querySelector('svg').getBoundingClientRect().width)}` : null, unit: unit ? `${unit.innerText.trim()} | ${cs(unit).fontSize} ${cs(unit).fontWeight} ${cs(unit).color}` : null, sameLine: unit ? Math.abs(unit.getBoundingClientRect().top - a.getBoundingClientRect().top) < 12 : null, h: rect(a).h } })
    o.groups = [...el.querySelectorAll('[role="group"]')].map((g) => ({ label: g.getAttribute('aria-label'), buttons: [...g.querySelectorAll('button')].map((b) => `${b.innerText.replace(/\s+/g, ' ').trim()}${b.getAttribute('aria-pressed') === 'true' ? ' (on)' : ''}`), cols: new Set([...g.querySelectorAll('button')].map((b) => rect(b).x)).size, btn: (() => { const b = g.querySelector('button'); return `${rect(b).w}x${rect(b).h}` })(), gap: `${cs(g).rowGap} ${cs(g).columnGap}` }))
    o.sliders = [...el.querySelectorAll('input[type="range"]')].map((i) => ({ id: i.id, min: i.min, max: i.max, value: i.value, valuetext: i.getAttribute('aria-valuetext'), h: rect(i).h, w: rect(i).w }))
    o.strip = [...el.querySelectorAll(sel.stripCell)].map((c) => (/skipped|^s/.test(c.className + ' ' + (c.dataset.cell || '')) && !/taken|rest/.test(c.className) ? 's' : /taken|^t/.test(c.className + ' ' + (c.dataset.cell || '')) ? 't' : 'r')).join('')
    o.stripRaw = [...el.querySelectorAll(sel.stripCell)].map((c) => c.dataset.cell || c.className).join(',')
    const leg = el.querySelector(sel.legend)
    o.legend = leg ? { text: leg.innerText.replace(/\s+/g, ' ').trim(), font: cs(leg).fontSize } : null
    o.gapY = (() => { const body = el.querySelector(sel.body); return body ? [...body.children].filter(seen).map((c, i, all) => (i ? rect(c).y - rect(all[i - 1]).y - rect(all[i - 1]).h : 0)) : null })()
    o.small = [...el.querySelectorAll('button, input[type="range"], select, a[href]')].filter(seen).map((b) => ({ b, r: rect(b) })).filter(({ r }) => r.h < 44 || r.w < 44).map(({ b, r }) => `${b.tagName.toLowerCase()}#${b.id} «${(b.innerText || '').trim().slice(0, 20)}» ${r.w}x${r.h}`)
    out[key] = o
  }
  const bar = q(sel.bar)
  out.bar = bar && seen(bar) ? { lines: lines(bar), ...rect(bar), position: cs(bar).position, btn: (() => { const b = bar.querySelector('button'); return b ? `${rect(b).w}x${rect(b).h}` : null })() } : null
  out.cards = [...document.querySelectorAll(sel.card)].map((c) => `${(c.querySelector('h4')?.innerText || '').trim()}${c.getAttribute('aria-pressed') === 'true' ? ' (on)' : ''}`)
  out.cardBox = (() => { const c = document.querySelector(sel.card); return c ? `${rect(c).w}x${rect(c).h}` : null })()
  out.sideways = document.documentElement.scrollWidth - window.innerWidth
  out.pageText = document.body.innerText
  out.syne = [...document.fonts].filter((f) => /Syne/.test(f.family) && f.status === 'loaded').map((f) => f.weight).sort().join(',')
  out.clip = (() => { const a = q(sel.step3); const b = q(sel.go); if (!a || !b) return null; const top = rect(a).y - 8; return { x: 0, y: top, width: window.innerWidth, height: rect(b).y + rect(b).h - top + 8 } })()
  return out
}
const SEL_PROTO = { stepper: '.stp', stepMark: '.stp-m', stepLabel: '.stp-m span', step3: '#step3', step4: '#step4', go: '.glass.go', bar: '.bar', ready: '.rdy', ask: '.ig-l', unit: '.unit', stripCell: '.strip span', legend: '.leg', body: '.igs', card: '.rc' }
const SEL_PROD = { stepper: '.blend-stepper', stepMark: '.blend-stepper__mark', stepLabel: '.blend-stepper__label', step3: '[data-step="ingredients"]', step4: '[data-step="seasonings"]', go: 'section:has(#blend-generate-section)', bar: '.blend-bar', ready: '.blend-ready', ask: '.blend-ask', unit: '.blend-ask__unit', stripCell: '#blend-skip-strip [data-cell]', legend: '#blend-skip-strip + *', body: '#blend-ingredients-panel > div, #blend-seasonings-panel > div', card: '.blend-recipe-card' }

const readPanel = (rootSelector) => {
  const cs = (el, p) => getComputedStyle(el, p)
  const rect = (el) => { const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y + scrollY), w: Math.round(r.width), h: Math.round(r.height) } }
  const seen = (el) => { const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1 && cs(el).visibility !== 'hidden' && cs(el).display !== 'none' }
  const text = (el) => (el ? el.innerText.replace(/\s+/g, ' ').trim() : null)
  const root = document.querySelector(rootSelector)
  const out = { root: rootSelector, found: Boolean(root) }
  const hidden = [...document.querySelectorAll('.vh, .sr-only, .ak-vh')]
  if (root) { hidden.forEach((h) => { h.dataset.jd = h.style.display; h.style.display = 'none' }); out.lines = root.innerText.split('\n').map((s) => s.replace(/\s+/g, ' ').trim()).filter(Boolean); hidden.forEach((h) => { h.style.display = h.dataset.jd }) }
  const rule = document.querySelector('.rcp-rule')
  if (rule && seen(rule)) {
    const top = document.querySelector('.ak-top'); const strong = rule.querySelector('strong'); const k = rule.querySelector('.rcp-rule-k'); const em = rule.querySelector('em')
    const before = getComputedStyle(rule, '::before')
    out.rule = { text: text(rule), ...rect(rule), paragraphs: [...rule.querySelectorAll('p')].map((p) => `${text(p)} @${rect(p).x},${rect(p).y - rect(rule).y} w${rect(p).w}`), strong: strong ? `${cs(strong).fontWeight} ${cs(strong).fontSize} ${cs(strong).color}` : null, k: k ? `${text(k)} | ${cs(k).fontSize} ${cs(k).fontWeight} ${cs(k).textTransform} ${cs(k).color}` : null, em: em ? cs(em).color : null, bg: `${cs(rule).backgroundColor} / before ${before.content !== 'none' ? before.backgroundColor : '-'}`, borderBottom: `${cs(rule).borderBottomWidth} / before ${before.content !== 'none' ? before.borderBottomWidth : '-'}`, afterTop: top ? rect(rule).y - (rect(top).y + rect(top).h) : null, role: rule.getAttribute('role'), cols: new Set([...rule.querySelectorAll('p')].map((p) => rect(p).x)).size, pad: cs(rule).padding }
  }
  if (root) {
    out.tabs = [...root.querySelectorAll('[role="tab"]')].map((t) => `${[...t.childNodes].filter((n) => n.nodeType === 3 || (n.nodeType === 1 && !n.matches('.ak-badge,.dot,.ak-vh,small,.rcp-cnt'))).map((n) => n.textContent).join('').replace(/\s+/g, ' ').trim()}${t.getAttribute('aria-selected') === 'true' ? ' (on)' : ''} ${rect(t).w}x${rect(t).h}`)
    out.groups = [...root.querySelectorAll('.rcp-sg')].map((g) => {
      const h = g.querySelector('.rcp-sgh h2, .rcp-sgh h3'); const sgh = g.querySelector('.rcp-sgh')
      return {
        title: text(h), tag: h?.tagName, titleFont: h ? `${cs(h).fontSize} ${cs(h).fontWeight} ${cs(h).fontFamily.split(',')[0]}` : null, head: text(sgh), ...rect(g), pad: cs(g).padding, border: `${cs(g).borderTopWidth} ${cs(g).borderTopStyle}`, bg: cs(g).backgroundColor, gap: cs(g).rowGap,
        rows: [...g.querySelectorAll('.rcp-igr')].map((row) => {
          const box = row.querySelector('input[type="checkbox"]'); const select = row.querySelector('select'); const s = cs(row)
          return { text: text(row).slice(0, 260), fixed: /fixed/.test(row.className), checked: box ? box.checked : null, boxOff: box ? box.disabled : null, start: select ? select.selectedOptions[0]?.textContent : null, options: select ? [...select.options].map((o) => o.textContent).join('|') : null, startOff: select ? select.disabled : null, border: `${s.borderTopWidth} ${s.borderTopStyle}`, bg: s.backgroundColor, w: rect(row).w, h: rect(row).h, cols: s.gridTemplateColumns, position: s.position, selectBox: select ? `${rect(select).w}x${rect(select).h}` : null, pad: s.padding }
        }),
      }
    })
    out.groupsCols = new Set([...root.querySelectorAll('.rcp-sg')].map((g) => rect(g).x)).size
    const blocks = root.querySelector('.rcp-blocks')
    if (blocks) out.blockSummary = { lines: blocks.innerText.split('\n').map((s) => s.trim()).filter(Boolean), pills: [...blocks.querySelectorAll('.ak-badge')].map((b) => b.textContent.trim()), h: rect(blocks).h, heads: [...blocks.querySelectorAll('h2,h3,h4,h5,b')].map((h) => `${h.tagName} ${text(h)}`) }
    out.subheads = [...root.querySelectorAll('.rcp-sgh.blk')].map((h) => `${text(h)} | ${h.querySelector('h2,h3')?.tagName} | y${rect(h).y - rect(root).y}`)
    out.blocks = [...root.querySelectorAll('.rcp-blk')].map((b) => ({ n: text(b.querySelector('.ak-num')), title: text(b.querySelector('.rcp-blk-h b')), hint: text(b.querySelector('.rcp-blk-h p')), chips: [...b.querySelectorAll('.rcp-chip')].map((c) => `${text(c)}${c.getAttribute('aria-pressed') === 'true' || c.getAttribute('aria-checked') === 'true' ? ' (on)' : ''}`), rest: [...b.querySelectorAll('label, .rcp-len, .rcp-rng output, .rcp-rng b, .rcp-rng span')].filter(seen).map(text).filter(Boolean).join(' ¦ ').slice(0, 300), y: rect(b).y - rect(root).y, w: rect(b).w, h: rect(b).h, bad: b.classList.contains('bad') }))
    out.fixedNote = text(root.querySelector('.rcp-fixed'))
    out.preview = root.querySelector('.rcp-pv') ? { lines: root.querySelector('.rcp-pv').innerText.split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 14), w: rect(root.querySelector('.rcp-pv')).w } : null
    out.keys = [...root.querySelectorAll('.rcp-bact > button')].map((b) => `${text(b)}${b.disabled ? ' (off)' : ''} ${rect(b).h}`)
    out.h1 = text(root.querySelector('h1'))
    out.small = [...root.querySelectorAll('button, select, input:not([type="checkbox"]):not([type="range"]), textarea, a[href], label.rcp-ck')].filter(seen).map((el) => ({ el, r: rect(el) })).filter(({ r }) => r.h < 44 || r.w < 44).map(({ el, r }) => `${el.tagName.toLowerCase()}.${String(el.className).split(' ').slice(0, 2).join('.')} «${(el.getAttribute('aria-label') || el.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 30)}» ${r.w}x${r.h}`)
    out.spill = [...root.querySelectorAll('*')].filter(seen).filter((el) => { const r = el.getBoundingClientRect(); return r.right > window.innerWidth + 1 || r.left < -1 }).slice(0, 6).map((el) => `${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]} ${Math.round(el.getBoundingClientRect().right)}`)
    out.dashed = [...root.querySelectorAll('*')].filter(seen).filter((el) => /dashed/.test(cs(el).textDecorationStyle) && /underline/.test(cs(el).textDecorationLine)).length
    out.box = rect(root)
  }
  const bar = document.querySelector('.cms-bar')
  if (bar) out.bar = { info: text(bar.querySelector('.cms-bar-info')), keys: [...bar.querySelectorAll('button')].map((b) => `${text(b)}${b.disabled ? ' (off)' : ''}`), ...rect(bar), position: cs(bar).position }
  const top = document.querySelector('.ak-top')
  if (top) out.top = { h: rect(top).h, position: cs(top).position, text: text(top).slice(0, 200) }
  out.pageHead = text(document.querySelector('.cms-head'))
  out.sideways = document.documentElement.scrollWidth - window.innerWidth
  out.pageText = document.body.innerText
  return out
}

const clipShot = async (page, clip, name) => { if (!clip) return; const whole = await page.evaluate(() => ({ w: document.documentElement.scrollWidth, h: document.documentElement.scrollHeight })); const c = { x: 0, y: Math.max(0, clip.y), width: Math.min(clip.width, whole.w), height: Math.min(clip.height, whole.h - Math.max(0, clip.y)) }; await page.screenshot({ path: path.join(OUT, name), type: 'jpeg', quality: 70, fullPage: true, clip: c }).catch((e) => console.log('shot failed', name, String(e).slice(0, 120))) }
const viewShot = (page, name) => page.screenshot({ path: path.join(OUT, name), type: 'jpeg', quality: 70 })
const ring = (page) => page.evaluate(() => { const a = document.activeElement; const s = getComputedStyle(a); return `${a.tagName.toLowerCase()}#${a.id}.${String(a.className).split(' ')[0]} outline ${s.outlineStyle} ${s.outlineWidth} ${s.outlineColor} offset ${s.outlineOffset} shadow ${s.boxShadow.slice(0, 70)}` })

/* ---------- the prototype ---------- */
async function protoBlend(engine, width, height) {
  const tag = `${engine}-${width}`
  const run = await open(engine, { width, height })
  const { page } = run
  const F = (facts[`blend-${tag}`] ??= {})
  try {
    for (const s of ['top', 'bottom', 'bottom5', 'deep', 'bea', 'user', 'ze', 'fixed', 'noseason', 'adjusted']) {
      await page.goto('about:blank'); await page.goto(`${PROTO_BLEND}#s=${s}&bare=1`, { waitUntil: 'load' }); await page.waitForSelector('#step3'); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(200)
      const f = await page.evaluate(readBlend, SEL_PROTO); (F[s] ??= {}).proto = f
      await clipShot(page, f.clip, `proto-blend-${tag}-${s}.jpg`)
      if (s === 'top') { await page.evaluate(() => scrollTo(0, 0)); await viewShot(page, `proto-blend-${tag}-top-head.jpg`) }
    }
    // keyboard on the prototype's new controls
    await page.goto('about:blank'); await page.goto(`${PROTO_BLEND}#s=bottom&bare=1`, { waitUntil: 'load' }); await page.waitForSelector('#step3')
    await page.locator('#skip-slider').focus(); await page.keyboard.press('Tab'); F.focus = { proto: await ring(page) }
  } finally { await run.browser.close() }
}
async function protoPanel(engine, width, height) {
  const tag = `${engine}-${width}`
  const run = await open(engine, { width, height })
  const { page } = run
  const F = (facts[`panel-${tag}`] ??= {})
  try {
    for (const s of ['list', 'code', 'least', 'least5', 'blocks', 'ze', 'builder-least', 'builder-edit', 'builder-new', 'builder-length']) {
      await page.goto('about:blank'); await page.goto(`${PROTO_PANEL}#s=${s}&bare=1`, { waitUntil: 'load' }); await page.waitForSelector('.rcp-list, .rcp-builder'); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(200)
      const root = s === 'list' ? '.rcp-list' : s.startsWith('builder') ? '.rcp-builder' : '[data-config]'
      const f = await page.evaluate(readPanel, root); (F[s] ??= {}).proto = f
      if (s === 'list') { await page.evaluate(() => scrollTo(0, 0)); await viewShot(page, `proto-panel-${tag}-list.jpg`) } else await clipShot(page, { x: 0, y: f.box.y - 8, width, height: f.box.h + 16 }, `proto-panel-${tag}-${s}.jpg`)
    }
  } finally { await run.browser.close() }
}

/* ---------- the product ---------- */
async function prodPanel(engine, width, height) {
  const tag = `${engine}-${width}`
  const run = await open(engine, { width, height }, { documents: ADMIN, account: true })
  const { page, stub } = run
  const F = (facts[`panel-${tag}`] ??= {})
  const take = async (state, root, top = false) => { await page.waitForTimeout(200); const f = await page.evaluate(readPanel, root); (F[state] ??= {}).prod = f; if (top) { await page.evaluate(() => scrollTo(0, 0)); await viewShot(page, `prod-panel-${tag}-${state}.jpg`) } else if (f.box) await clipShot(page, { x: 0, y: f.box.y - 8, width, height: f.box.h + 16 }, `prod-panel-${tag}-${state}.jpg`); return f }
  const configure = async (id) => { await page.locator(`[data-rid="${id}"] [data-act="configure"]`).click(); await page.waitForSelector(`[data-config="${id}"]`) }
  const fresh = async () => { await page.goto('about:blank').catch(() => {}); await page.goto(SITE + '/admin/recipes', { waitUntil: 'domcontentloaded' }); await page.waitForSelector('[data-rid]', { timeout: 25000 }); await page.evaluate(() => document.fonts.ready) }
  const save = async () => { await page.locator('[data-act="save"]').click(); await page.waitForSelector('[data-state="saved"]', { timeout: 10000 }) }
  const step = async (name, to) => { const input = page.locator(`[data-stepper="${name}"] input`); await input.fill(String(to)); await input.blur() }
  const range = async (selector, value) => page.locator(selector).evaluate((input, v) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, v); input.dispatchEvent(new Event('input', { bubbles: true })); input.dispatchEvent(new Event('change', { bubbles: true })) }, String(value))
  try {
    await fresh()
    await take('list', '.rcp-list, [data-rid]', true)
    F.list.prod.rootTried = await page.evaluate(() => ({ list: Boolean(document.querySelector('.rcp-list')), ruleInBuilder: null }))
    // scrolled: the bar stays, the rule goes with the page
    await page.evaluate(() => scrollTo(0, 400)); await page.waitForTimeout(100)
    F.list.prod.scrolled = await page.evaluate(() => ({ ruleTop: Math.round(document.querySelector('.rcp-rule')?.getBoundingClientRect().top ?? 9999), topTop: Math.round(document.querySelector('.ak-top')?.getBoundingClientRect().top ?? 9999) }))
    await page.evaluate(() => scrollTo(0, 0))
    await configure('top-n-popular'); await take('code', '[data-config]')
    // keyboard: the first checkbox of the group, its select
    await page.locator('[data-config] .rcp-igr input[type="checkbox"]').first().focus(); const r1 = await ring(page); await page.keyboard.press('Tab'); const r2 = await ring(page)
    F.focus = { prod: [r1, r2] }
    // where the source starts on the other recipes of the code (IGT-11: it follows the recipe's source)
    F.sourceStarts = { prod: {} }
    for (const id of ['top-n-popular', 'top-n-acclaimed', 'top-n-user']) { await fresh(); await configure(id); F.sourceStarts.prod[id] = await page.evaluate(() => { const row = document.querySelector('[data-config] [data-ingredient="rankingType"]'); return row ? `${row.querySelector('select')?.selectedOptions[0]?.textContent} · caixa ${row.querySelector('input[type=checkbox]')?.checked}` : 'sem a linha' }) }
    await fresh(); await configure('mjrp-balanced-cascade'); await take('ze', '[data-config]')
    await fresh(); await configure('deep-cuts'); await take('blocks', '[data-config]')
    await page.locator('[data-act="edit-blocks"]').click(); await page.waitForSelector('[data-builder="edit"]'); await take('builder-edit', '.rcp-builder')
    F['builder-edit'].prod.ruleInBuilder = await page.evaluate(() => { const r = document.querySelector('.rcp-rule'); return Boolean(r && r.getBoundingClientRect().height > 0) })
    // choosing the source changes the words of block 2 (IGT-14)
    const b2before = await page.locator('.rcp-blk').nth(1).innerText()
    await page.locator('.rcp-blk').first().locator('.rcp-chip').filter({ hasText: /crítica|BEA|Best/i }).first().click().catch(() => {}); await page.waitForTimeout(150)
    F['builder-edit'].prod.sourceToBea = { before: b2before.replace(/\s+/g, ' '), after: (await page.locator('.rcp-blk').nth(1).innerText()).replace(/\s+/g, ' '), b3: (await page.locator('.rcp-blk').nth(2).innerText()).replace(/\s+/g, ' ').slice(0, 200), b4: (await page.locator('.rcp-blk').nth(3).innerText()).replace(/\s+/g, ' ').slice(0, 200) }
    // «As menos ouvidas»: «quantas» and «pular» on, saved (the prototype's «least»)
    await fresh(); await configure('least-played')
    F['least-asborn'] = { prod: await page.evaluate(readPanel, '[data-config]') }
    await page.locator('[data-config] [data-ingredient="trackCount"] input[type="checkbox"]').check()
    await page.locator('[data-config] [data-ingredient="skip"] input[type="checkbox"]').check()
    await save(); published.bottom = structuredClone(stub.get('published/recipes'))
    await take('least', '[data-config]')
    await page.locator('[data-act="edit-blocks"]').click(); await page.waitForSelector('[data-builder="edit"]'); await take('builder-least', '.rcp-builder')
    await step('take', 5); await page.locator('[data-act="keep-builder"]').click(); await page.waitForSelector('[data-rid]')
    await save(); published.bottom5 = structuredClone(stub.get('published/recipes'))
    if (!(await page.locator('[data-config="least-played"]').count())) await configure('least-played')
    await take('least5', '[data-config]')
    // a new recipe of blocks: BEA, skip 1, take 2 (the prototype's «builder-new»), then the length of the tracks
    await fresh(); await page.locator('[data-act="new-recipe"]').click(); await page.waitForSelector('[data-builder="new"]')
    await page.locator('.rcp-builder [role="tab"]').nth(1).click()
    await page.locator('#recipe-builder-name-pt').fill('As segundas da crítica')
    await page.locator('#recipe-builder-description-pt').fill('Pula a faixa mais aclamada de cada álbum e pega as duas seguintes.')
    await page.locator('#recipe-builder-badge-pt').fill('BEA'); await page.locator('#recipe-builder-badge-en').fill('BEA')
    await page.locator('.rcp-builder [data-color="rose"]').click(); await page.locator('.rcp-builder [data-icon="award"]').click()
    await page.locator('.rcp-builder [role="tab"]').nth(0).click()
    await page.locator('.rcp-builder .rcp-blk').first().locator('.rcp-chip').filter({ hasText: /crítica|BEA|Best/i }).first().click().catch(() => {})
    await step('skip', 1); await step('take', 2)
    await take('builder-new', '.rcp-builder')
    await range('#rcp-short', 90); await range('#rcp-long', 480)
    await take('builder-length', '.rcp-builder')
    await page.locator('#rcp-long').focus(); F.focus.prod.push(await ring(page))
    say(`${tag} Painel: no console error; Apple and Spotify never reached`, real(run.errors).length === 0, real(run.errors).slice(0, 3).join(' ¦ ') + ' aborted: ' + [...new Set(run.net.aborted)].join(','))
  } finally { await run.browser.close() }
}

async function openBlend(page, recipeId) {
  await page.goto(SITE + '/start', { waitUntil: 'load' })
  await page.waitForFunction(() => document.getElementById('app')?.children.length > 0 && window.albumSeriesStore && window.router, null, { timeout: 40000 })
  await page.evaluate(() => window.router.navigate('/blend?seriesId=proof-series'))
  await page.waitForSelector('.blend-recipe-card', { timeout: 20000 })
  await page.waitForTimeout(1200)
  await page.evaluate(() => document.fonts.ready)
  if (recipeId) await pick(page, recipeId)
}
const pick = async (page, id) => { await page.locator(`.blend-recipe-card[data-recipe-id="${id}"]`).click(); await page.waitForSelector('[data-step="ingredients"]'); await page.waitForTimeout(250) }

async function prodBlend(engine, width, height) {
  const tag = `${engine}-${width}`
  const F = (facts[`blend-${tag}`] ??= {})
  const take = async (page, state) => { await page.waitForTimeout(200); const f = await page.evaluate(readBlend, SEL_PROD); (F[state] ??= {}).prod = f; await clipShot(page, f.clip, `prod-blend-${tag}-${state}.jpg`); return f }
  // nothing published: the recipes of the code
  {
    const run = await open(engine, { width, height }, { documents: SERIES_DOCS })
    const { page } = run
    try {
      await openBlend(page)
      F.before = { prod: await page.evaluate(readBlend, SEL_PROD) } // a series chosen, no recipe yet
      await page.evaluate(() => scrollTo(0, 0)); await viewShot(page, `prod-blend-${tag}-norecipe-head.jpg`)
      await pick(page, 'top-n-popular'); await take(page, 'top')
      await page.evaluate(() => scrollTo(0, 0)); await viewShot(page, `prod-blend-${tag}-top-head.jpg`)
      // use: choose Top 5, then two seasonings (the prototype's «adjusted»)
      await page.locator('.blend-track-count-btn[data-count="5"]').click(); await page.waitForTimeout(150)
      F.top.prod.afterTop5 = await page.evaluate(() => ({ pressed: [...document.querySelectorAll('.blend-track-count-btn[aria-pressed="true"]')].map((b) => b.innerText.trim()), focus: document.activeElement?.tagName, go: document.querySelector('section:has(#blend-generate-section)')?.innerText.replace(/\s+/g, ' ') }))
      await page.locator('.blend-track-count-btn[data-count="3"]').click()
      await page.locator('.blend-grouping-btn[data-grouping="flat_ranked"]').click(); await page.locator('.blend-output-btn[data-output="multiple"]').click(); await take(page, 'adjusted')
      // single: the duration leaves
      await page.locator('.blend-output-btn[data-output="single"]').click(); await page.waitForTimeout(150)
      F.adjusted.prod.single = await page.evaluate(() => ({ duration: Boolean(document.querySelector('#blend-duration-slider')), go: document.querySelector('section:has(#blend-generate-section)')?.innerText.replace(/\s+/g, ' ') }))
      // back to where the recipe starts (the choices of the seasonings stay when the recipe changes; the prototype starts each scenario anew)
      await page.locator('.blend-output-btn[data-output="auto"]').click(); await page.locator('.blend-grouping-btn[data-grouping="by_album"]').click(); await page.waitForTimeout(150)
      for (const [state, id] of [['bea', 'top-n-acclaimed'], ['user', 'top-n-user'], ['deep', 'deep-cuts'], ['fixed', 'least-played'], ['ze', 'mjrp-balanced-cascade']]) { await pick(page, id); await take(page, state) }
      // the recipe of Zé: choosing Spotify changes the chip of the priority (the builder's own choice)
      await page.locator('.blend-ranking-btn[data-ranking="spotify"]').click(); await page.waitForTimeout(150)
      F.ze.prod.afterSpotify = await page.evaluate(() => [...document.querySelectorAll('[data-step="ingredients"] .blend-ready li')].map((li) => li.innerText.trim()))
      // deep cuts: the slider by the keyboard
      await pick(page, 'deep-cuts'); await page.locator('#blend-skip-slider').focus(); const sliderRing = await ring(page); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(150)
      F.deep.prod.afterArrow = await page.evaluate(() => ({ value: document.querySelector('#blend-skip-slider').value, valuetext: document.querySelector('#blend-skip-slider').getAttribute('aria-valuetext'), num: document.querySelector('#blend-skip-slider').closest('[data-ingredient]').innerText.replace(/\s+/g, ' ').slice(0, 200), cells: [...document.querySelectorAll('#blend-skip-strip [data-cell]')].map((c) => c.dataset.cell[0]).join('') }))
      await pick(page, 'top-n-popular'); await page.locator('.blend-track-count-btn[data-count="1"]').focus(); const r1 = await ring(page)
      await page.keyboard.press('Tab'); const r2 = await ring(page)
      await page.locator('.blend-grouping-btn').first().focus(); const r3 = await ring(page)
      // a real Tab press (focus-visible) onto the grouping buttons
      await page.locator('.blend-track-count-btn[data-count="10"]').focus(); await page.keyboard.press('Tab'); const r4 = await ring(page)
      F.focus.prod = { slider: sliderRing, top1: r1, top2ByTab: r2, grouping: r3, groupingByTab: r4 }
      await page.locator('.blend-grouping-btn').first().scrollIntoViewIfNeeded(); await viewShot(page, `prod-blend-${tag}-focus.jpg`)
      say(`${tag} Blend (code recipes): no console error`, real(run.errors).length === 0, real(run.errors).slice(0, 3).join(' ¦ ') + ' aborted: ' + [...new Set(run.net.aborted)].join(','))
    } finally { await run.browser.close() }
  }
  // what the Painel saved
  const variants = { bottom: published.bottom, bottom5: published.bottom5 }
  if (published.bottom) { const d = structuredClone(published.bottom); d.recipes['top-n-popular'].shown = d.recipes['top-n-popular'].shown.filter((i) => !['groupingStrategy', 'outputMode', 'duration'].includes(i)); variants.noseason = d }
  for (const [state, doc] of Object.entries(variants)) {
    if (!doc) { say(`${tag} Blend «${state}»: the Painel's saved document is at hand`, false); continue }
    const run = await open(engine, { width, height }, { documents: { ...SERIES_DOCS, 'published/recipes': doc } })
    const { page } = run
    try {
      await openBlend(page, state === 'noseason' ? 'top-n-popular' : 'least-played'); await page.waitForTimeout(400)
      const f = await take(page, state)
      if (state === 'bottom') {
        await page.locator('#blend-skip-slider').focus(); await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(150)
        F.bottom.prod.afterSkip2 = await page.evaluate(() => ({ value: document.querySelector('#blend-skip-slider').value, valuetext: document.querySelector('#blend-skip-slider').getAttribute('aria-valuetext'), cells: [...document.querySelectorAll('#blend-skip-strip [data-cell]')].map((c) => c.dataset.cell[0]).join(''), go: document.querySelector('section:has(#blend-generate-section)')?.innerText.replace(/\s+/g, ' '), bar: document.querySelector('.blend-bar')?.innerText.replace(/\s+/g, ' ') }))
        await page.locator('.blend-track-count-btn[data-count="2"]').click(); await page.waitForTimeout(150)
        F.bottom.prod.afterTake2 = await page.evaluate(() => ({ cells: [...document.querySelectorAll('#blend-skip-strip [data-cell]')].map((c) => c.dataset.cell[0]).join(''), valuetext: document.querySelector('#blend-skip-slider').getAttribute('aria-valuetext'), top: /Top/.test(document.querySelector('[data-step="ingredients"]').innerText) }))
        await clipShot(page, f.clip, `prod-blend-${tag}-bottom-after-use.jpg`)
      }
      say(`${tag} Blend «${state}»: no console error`, real(run.errors).length === 0, real(run.errors).slice(0, 3).join(' ¦ '))
    } finally { await run.browser.close() }
  }
}

for (const engine of WANTED) for (const [width, height] of [[1280, 900], [390, 844]]) {
  for (const [name, fn] of [['prototype Blend', protoBlend], ['prototype Painel', protoPanel], ['product Painel', prodPanel], ['product Blend', prodBlend]]) {
    try { await fn(engine, width, height) } catch (error) { say(`${engine} ${width} ${name} ran to its end`, false, String(error?.stack ?? error).slice(0, 900)) }
  }
}
server.close()

/* ---------- the comparison of the texts ---------- */
const norm = (s) => s.replace(/\s+/g, ' ').trim()
const IGNORE = [/Deep cuts Spotify|^Deep cuts$|As Melhores \(Meu Ranking\)|Top Faixas pela Minha Própria/, /Rock dos anos 90|série de exemplo|proof-series/]
const diffLines = (a = [], b = []) => { const A = a.map(norm), B = b.map(norm); const skip = (l) => IGNORE.some((r) => r.test(l)); return { onlyProto: A.filter((l) => !B.includes(l) && !skip(l)), onlyProd: B.filter((l) => !A.includes(l) && !skip(l)) } }
const report = []
for (const [group, states] of Object.entries(facts)) for (const [state, pair] of Object.entries(states)) {
  if (!pair.proto || !pair.prod || Array.isArray(pair.prod) || !pair.proto.sideways === undefined || state === 'focus') continue
  const rows = []
  if (group.startsWith('blend')) {
    for (const key of ['step3', 'step4', 'go']) { const d = diffLines(pair.proto[key]?.lines, pair.prod[key]?.lines); if (d.onlyProto.length || d.onlyProd.length) rows.push(`  ${key}: proto only ${JSON.stringify(d.onlyProto)} · product only ${JSON.stringify(d.onlyProd)}`) }
    const d = diffLines(pair.proto.stepper?.labels, pair.prod.stepper?.labels); if (d.onlyProto.length || d.onlyProd.length) rows.push(`  stepper: ${JSON.stringify(d)}`)
    const b = diffLines(pair.proto.bar?.lines, pair.prod.bar?.lines); if (b.onlyProto.length || b.onlyProd.length) rows.push(`  bar: ${JSON.stringify(b)}`)
  } else {
    const d = diffLines(pair.proto.lines, pair.prod.lines); if (d.onlyProto.length || d.onlyProd.length) rows.push(`  proto only ${JSON.stringify(d.onlyProto)}\n  product only ${JSON.stringify(d.onlyProd)}`)
  }
  const old = OLD.filter((label) => pair.prod.pageText?.includes(label)); if (old.length) rows.push(`  OLD LABELS in the product: ${old.join(' | ')}`)
  if (pair.prod.sideways > 0) rows.push(`  SIDEWAYS scroll in the product: ${pair.prod.sideways}`)
  report.push(`${group} · ${state}${rows.length ? '\n' + rows.join('\n') : ' — same lines'}`)
}
for (const group of Object.values(facts)) for (const pair of Object.values(group)) for (const side of ['proto', 'prod']) if (pair[side] && !Array.isArray(pair[side])) delete pair[side].pageText
fs.writeFileSync(path.join(OUT, 'judge-facts.json'), JSON.stringify(facts, null, 1))
fs.writeFileSync(path.join(OUT, 'judge-published.json'), JSON.stringify(published, null, 1))
fs.writeFileSync(path.join(OUT, 'judge-text-diff.txt'), report.join('\n'))
const failed = results.filter((r) => !r.ok)
fs.writeFileSync(path.join(OUT, 'judge-run.txt'), results.map((r) => `${r.ok ? 'PASS' : 'FAIL'} ${r.name}${r.detail ? ' — ' + r.detail : ''}`).join('\n') + `\n\n${results.length - failed.length} of ${results.length} passed\n`)
console.log(report.join('\n'))
console.log(`${results.length - failed.length} of ${results.length} passed`)
process.exit(0)
