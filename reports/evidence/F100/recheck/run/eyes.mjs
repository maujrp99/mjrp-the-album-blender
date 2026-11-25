// F100 judge (independent visual recheck): the eyes and the hands. Full-page captures of the approved prototype (bare) and of the BUILT
// product, in Portuguese, dark (the app has one theme), at 1280 and 390, Chromium and WebKit; then the flows the Painel already had.
//   DIST=<built site> PROTO=<folder with prototype-v1.html> OUT=<folder> node reports/evidence/F100/recheck/run/eyes.mjs
// SAFETY (the F100 proof's network layer): Apple Music / iTunes / Spotify hosts and every scheme that is not http(s)/data/blob/about are
// ABORTED; production Firebase is ANSWERED by stand-ins (firestoreStub); the administrator is a stand-in record in the page's storage.
// No password, no real account, no app of this Mac.
import { chromium, webkit } from '@playwright/test'
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'
import { firestoreStub } from '../../../F92/panel/firestoreStub.mjs'
const { DIST, PROTO, OUT } = process.env
fs.mkdirSync(OUT, { recursive: true })
const ENG = { chromium, webkit }
const NEVER = ['music.apple.com', 'itunes.apple.com', 'geo.music.apple.com', 'js-cdn.music.apple.com', 'api.music.apple.com', 'open.spotify.com', 'accounts.spotify.com']
const STATIC = new Set(['is1-ssl.mzstatic.com', 'fonts.googleapis.com', 'fonts.gstatic.com'])
const OK = new Set(['http:', 'https:', 'data:', 'blob:', 'about:'])
const T = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.jpg': 'image/jpeg' }
const serve = (root, fallback) => new Promise((ok) => { const s = http.createServer((q, r) => { const u = new URL(q.url, 'http://x')
  if (u.pathname.startsWith('/api/')) { r.writeHead(404); r.end('{}'); return }
  let f = path.join(root, decodeURIComponent(u.pathname)); if (!fs.existsSync(f) && u.pathname.startsWith('/assets/')) f = path.join(process.cwd(), 'public', decodeURIComponent(u.pathname))
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = fallback && !u.pathname.startsWith('/assets') ? path.join(root, fallback) : f
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)) })
  s.listen(0, '127.0.0.1', () => ok({ s, url: `http://127.0.0.1:${s.address().port}` })) })
const site = await serve(DIST, 'app.html'); const proto = await serve(PROTO)
const out = {}; const note = (k, v) => { out[k] = v; console.log(k, '→', typeof v === 'string' ? v.slice(0, 400) : JSON.stringify(v).slice(0, 400)) }
const clean = (s) => String(s).replace(/key=[^&\s'"]+/g, 'key=…')
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url'); const now = Math.floor(Date.now() / 1000)
const tok = (uid, p) => `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64({ iss: 'https://securetoken.google.com/x', aud: 'x', auth_time: now, user_id: uid, sub: uid, iat: now, exp: now + 86400, firebase: { sign_in_provider: p } })}.sig`
const ID = tok('preview-uid', 'password')
const ADMIN = { 'cmsAdmins/preview-uid': { role: 'super' }, 'published/texts_en': { _schemaVersion: 1, rev: 1, texts: {} }, 'published/texts_pt': { _schemaVersion: 1, rev: 1, texts: {} } }

async function open(engine, w, withSite) {
  const browser = await ENG[engine].launch()
  const ctx = await browser.newContext({ viewport: { width: w, height: w < 600 ? 844 : 800 }, locale: 'pt-BR', colorScheme: 'dark', reducedMotion: 'reduce', deviceScaleFactor: 1, serviceWorkers: 'block', ...(w < 600 ? { hasTouch: true } : {}) })
  const stub = firestoreStub(ADMIN); const aborted = []; const errors = []
  await ctx.addInitScript(() => { try { localStorage.setItem('albumblender:lang', 'pt') } catch {} window.MusicKit = { configure: async () => {}, getInstance: () => ({ isAuthorized: false, api: { music: async () => ({ data: { data: [] } }) } }) } })
  await ctx.route('**/*', async (route) => { const url = route.request().url(); const u = new URL(url)
    if (!OK.has(u.protocol) || NEVER.includes(u.hostname)) { aborted.push(u.hostname || u.protocol); return route.abort('blockedbyclient') }
    if (u.origin === site.url || u.origin === proto.url) return route.continue()
    if (u.hostname === 'firestore.googleapis.com') return stub.handle(route).catch(() => {})
    if (u.hostname === 'identitytoolkit.googleapis.com' && url.includes('accounts:signUp')) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ idToken: tok('guest-uid', 'anonymous'), refreshToken: 'fixture', expiresIn: '3600', localId: 'guest-uid' }) })
    if (u.hostname === 'identitytoolkit.googleapis.com' && url.includes('accounts:lookup')) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ users: [{ localId: 'preview-uid', email: 'preview@example.invalid', displayName: 'Admin', emailVerified: true, providerUserInfo: [{ providerId: 'password', federatedId: 'preview@example.invalid', email: 'preview@example.invalid' }], lastLoginAt: String(Date.now()), createdAt: String(Date.now()) }] }) })
    if (u.hostname === 'securetoken.googleapis.com') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: ID, id_token: ID, expires_in: '3600', token_type: 'Bearer', refresh_token: 'fixture', user_id: 'preview-uid', project_id: 'x' }) })
    if (STATIC.has(u.hostname)) return route.continue()
    aborted.push(u.hostname); return route.abort('blockedbyclient') })
  const page = await ctx.newPage()
  page.on('console', (m) => { if (m.type() === 'error' && !/ERR_BLOCKED_BY_CLIENT|Failed to load resource|ERR_FAILED|net::ERR|access control checks|blockedbyclient|cdn\.jsdelivr\.net/i.test(m.text())) errors.push(clean(m.text())) })
  page.on('pageerror', (e) => errors.push('pageerror: ' + clean(e.message))); page.on('dialog', (d) => d.dismiss())
  if (withSite) {
    const guest = page.waitForResponse((r) => r.url().includes('accounts:signUp'), { timeout: 8000 }).catch(() => {})
    await page.goto(site.url + '/start', { waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => window.__firebase_config); await guest; await page.waitForTimeout(500)
    await page.evaluate(async () => { const apiKey = window.__firebase_config.apiKey; const exp = Date.now() + 36e5 * 24 * 30
      const user = { uid: 'preview-uid', email: 'preview@example.invalid', emailVerified: true, displayName: 'Admin', isAnonymous: false, photoURL: null, providerData: [{ providerId: 'password', uid: 'preview@example.invalid', displayName: 'Admin', email: 'preview@example.invalid', phoneNumber: null, photoURL: null }], stsTokenManager: { refreshToken: 'fixture', accessToken: 'fixture', expirationTime: exp }, createdAt: String(Date.now()), lastLoginAt: String(Date.now()), apiKey, appName: '[DEFAULT]' }
      const db = await new Promise((res, rej) => { const q = indexedDB.open('firebaseLocalStorageDb', 1); q.onupgradeneeded = () => { if (!q.result.objectStoreNames.contains('firebaseLocalStorage')) q.result.createObjectStore('firebaseLocalStorage', { keyPath: 'fbase_key' }) }; q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error) })
      await new Promise((res, rej) => { const tx = db.transaction('firebaseLocalStorage', 'readwrite'); tx.objectStore('firebaseLocalStorage').put({ fbase_key: 'firebase:authUser:' + apiKey + ':[DEFAULT]', value: user }); tx.oncomplete = res; tx.onerror = () => rej(tx.error) }); db.close() })
  }
  return { browser, page, stub, aborted, errors }
}
const full = (page, name) => page.screenshot({ path: path.join(OUT, name + '.jpg'), type: 'jpeg', quality: 62, fullPage: true })
const view = (page, name) => page.screenshot({ path: path.join(OUT, name + '.jpg'), type: 'jpeg', quality: 62, fullPage: false })
const ready = (page, id) => page.waitForSelector(`.cms[data-section="${id}"][data-phase="ready"]`, { timeout: 20000 })
const noScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)
const txt = async (page, sel) => (await page.locator(sel).first().innerText().catch(() => '')).replace(/\s+/g, ' ').trim()
const PROTO_STATES = ['overview', 'file', 'file-review', 'identity', 'tab', 'menu', 'texts', 'crate', 'recipes']
const SECTIONS = [['overview', ''], ['file', '/file'], ['identity', '/identity'], ['tab', '/tab'], ['menu', '/menu'], ['texts', '/texts'], ['crate', '/crate'], ['recipes', '/recipes']]
const only = (process.env.ENGINES ?? 'chromium,webkit').split(',')
for (const engine of only) for (const w of [1280, 390]) {
  const k = `${engine}-${w}`
  try {
    { const { browser, page } = await open(engine, w, false)
      for (const s of [...PROTO_STATES, ...(w < 600 ? ['phone-menu'] : [])]) { await page.goto(`${proto.url}/prototype-v1.html#s=${s}&w=${w}&bare=1`); await page.reload(); await page.waitForSelector('#stage > *'); await page.waitForTimeout(250); await full(page, `proto-${k}-${s}`) }
      await browser.close() }
    const run = await open(engine, w, true); const { page, stub } = run
    for (const [id, p] of SECTIONS) { await page.goto(site.url + '/admin' + p, { waitUntil: 'domcontentloaded' }); await ready(page, id); await page.waitForTimeout(500); await full(page, `product-${k}-${id}`)
      note(`${k} ${id} · título · sem rolagem lateral`, `${await txt(page, '.ak-top h1')} · ${await noScroll(page)}`) }
    // the shell
    await page.goto(site.url + '/admin', { waitUntil: 'domcontentloaded' }); await ready(page, 'overview')
    note(`${k} menu`, await page.locator('.ak-nav a').evaluateAll((a) => a.map((x) => x.textContent.trim() + (x.getAttribute('aria-disabled') ? ' (off)' : ''))))
    note(`${k} pé do menu`, await txt(page, '.ak-side-foot, .ak-foot, .ak-side footer') || await page.locator('.cms-who, .cms-foot-lnk').allInnerTexts())
    note(`${k} barra do app acima do casco`, await page.evaluate(() => { const bar = document.querySelector('nav.ms, header.ms, .topnav, body > header, #app header'); const top = document.querySelector('.ak-top'); const r = top?.getBoundingClientRect(); return `ak-top y=${Math.round(r?.top ?? -1)} · elemento acima: ${document.elementFromPoint(20, 10)?.closest('nav,header')?.className ?? '-'}` }))
    note(`${k} visão geral`, await txt(page, '.ak-main, main'))
    if (w < 600) { await page.locator('.ak-menu-btn').click(); await page.waitForTimeout(300); await view(page, `product-${k}-phone-menu`); await page.locator('.ak-nav a[href="/admin/texts"]').click(); await ready(page, 'texts') }
    // Funções · depois
    await page.goto(site.url + '/admin/switches', { waitUntil: 'domcontentloaded' }); await page.waitForTimeout(800); note(`${k} Funções · depois`, await txt(page, '[data-later]')); await view(page, `product-${k}-switches`)
    // TEXTOS: side by side, the search, approve one / selected / all of a screen, the conflict
    await page.goto(site.url + '/admin/texts', { waitUntil: 'domcontentloaded' }); await ready(page, 'texts'); await page.waitForTimeout(400)
    note(`${k} textos · telas`, (await page.locator('.cms-chip[data-screen]').allInnerTexts()).join(' | '))
    const row0 = page.locator('.cms-row').first()
    note(`${k} textos · lado a lado`, await row0.evaluate((r) => { const a = r.querySelector('[data-cell="en"]')?.getBoundingClientRect(); const b = r.querySelector('[data-cell="pt"]')?.getBoundingClientRect(); return a && b ? `en x=${Math.round(a.left)} w=${Math.round(a.width)} y=${Math.round(a.top)} · pt x=${Math.round(b.left)} w=${Math.round(b.width)} y=${Math.round(b.top)}` : 'sem células' }))
    const rowsBefore = await page.locator('.cms-row').count()
    await page.locator('#cms-q').fill('playlist'); await page.waitForTimeout(400)
    note(`${k} busca «playlist»`, `${rowsBefore} linhas → ${await page.locator('.cms-row').count()} · lote escondido: ${await page.locator('.cms-bulk').count() === 0}`); await view(page, `product-${k}-texts-search`)
    await page.locator('#cms-q').fill('zzzqqq'); await page.waitForTimeout(300); note(`${k} busca sem resultado`, await txt(page, '[data-empty="search"]')); await page.locator('#cms-q').fill(''); await page.waitForTimeout(300)
    const pend = () => page.locator('.cms-row:has([data-tag="pending"])').count()
    const p0 = await pend(); const one = page.locator('.cms-row:has([data-tag="pending"])').first(); const oneKey = await one.getAttribute('data-key')
    await one.locator('[data-act="approve"]').click(); await page.waitForSelector('[data-state="saved"]', { timeout: 8000 }).catch(() => {}); await page.waitForTimeout(300)
    note(`${k} aprovar um`, `${p0} → ${await pend()} aguardando · gravado: ${(stub.get('cmsWork/approved_pt')?.keys ?? []).includes(oneKey)} · barra: ${await txt(page, '.cms-bar')}`)
    const boxes = page.locator('.cms-row:has([data-tag="pending"]) input[type="checkbox"]'); const p1 = await pend()
    if (await boxes.count() >= 2) { await boxes.nth(0).check(); await boxes.nth(1).check(); note(`${k} selecionados · botão`, await txt(page, '[data-act="approve-selected"]')); await view(page, `product-${k}-texts-selected`); await page.locator('[data-act="approve-selected"]').click(); await page.waitForTimeout(900); note(`${k} aprovar os selecionados`, `${p1} → ${await pend()} · gravados: ${(stub.get('cmsWork/approved_pt')?.keys ?? []).length}`) } else note(`${k} aprovar os selecionados`, `menos de 2 aguardando nesta tela (${p1})`)
    const p2 = await pend(); if (p2) { await page.locator('[data-act="approve-screen"]').click(); await page.waitForTimeout(900) }
    note(`${k} aprovar todos desta tela`, `${p2} → ${await pend()} · lote some: ${await page.locator('.cms-bulk').count() === 0} · gravados: ${(stub.get('cmsWork/approved_pt')?.keys ?? []).length}`)
    const first = page.locator('.cms-row').first(); const key = await first.getAttribute('data-key')
    await first.locator('[data-act="edit"]').click(); await first.locator('[data-lang="en"] input.ak-input, [data-lang="en"] textarea, [data-lang="en"] [contenteditable]').first().fill('Mine, from this device')
    note(`${k} não salvo`, await txt(page, '.cms-bar'))
    stub.beforeNextRead('published/texts_en', (o) => { const d = o.get('published/texts_en'); o.set('published/texts_en', { ...d, rev: d.rev + 1, texts: { ...d.texts, [key]: 'Theirs, from the other device' } }) })
    await page.locator('[data-act="save"]').first().click(); await page.waitForSelector('[data-state="confirm"]'); await view(page, `product-${k}-texts-confirm`); await page.locator('[data-act="save-confirm"]').first().click()
    await page.waitForSelector('[data-state="conflict"]', { timeout: 8000 }).catch(() => {})
    note(`${k} conflito`, (await page.locator('.cms-conflict-grid > div').allInnerTexts()).join(' | ').replace(/\n/g, ' ') + ` · botões: ${await page.locator('[data-act="conflict-mine"]').count()}+${await page.locator('[data-act="conflict-theirs"]').count()} · no ar intacto: ${stub.get('published/texts_en').texts[key] === 'Theirs, from the other device'}`)
    await page.evaluate(() => window.scrollTo(0, 0)); await view(page, `product-${k}-texts-conflict`)
    await page.locator('[data-act="conflict-theirs"]').click().catch(() => {}); await page.waitForTimeout(500)
    note(`${k} ficar com a outra`, await first.locator('[data-cell="en"]').innerText().catch(() => ''))
    // CAIXA and RECEITAS
    await page.goto(site.url + '/admin/crate', { waitUntil: 'domcontentloaded' }); await ready(page, 'crate'); await page.waitForTimeout(500)
    note(`${k} caixa`, `álbuns: ${await page.locator('[data-album]').count()} · busca: ${await page.locator('[data-search]').count()} · ${(await txt(page, '.ak-main, main')).slice(0, 300)}`)
    const up = page.locator('[data-album] [data-act="down"]').first(); if (await up.count()) { await up.click(); await page.waitForTimeout(300); note(`${k} caixa · mover`, await txt(page, '.cms-bar')) }
    await page.goto(site.url + '/admin/recipes', { waitUntil: 'domcontentloaded' }); await ready(page, 'recipes'); await page.waitForSelector('[data-rid]', { timeout: 15000 }).catch(() => {})
    note(`${k} receitas`, `${await page.locator('[data-rid]').count()} receitas · ${(await page.locator('[data-rid]').evaluateAll((r) => r.map((x) => x.dataset.rid))).join(',')}`)
    const mv = page.locator('[data-rid] [data-act="down"]').first(); if (await mv.count()) { await mv.click(); await page.waitForTimeout(300); note(`${k} receitas · mover`, await txt(page, '.cms-bar, [data-unsaved]')) }
    const cfg = page.locator('[data-rid] [data-act="configure"]').first(); if (await cfg.count()) { await cfg.click(); await page.waitForTimeout(300); const eb = page.locator('[data-act="edit-blocks"]').first(); if (await eb.count()) { await eb.click(); await page.waitForSelector('[data-builder]', { timeout: 5000 }).catch(() => {}); note(`${k} receitas · construtor`, `${await page.locator('[data-builder]').count()} · sem rolagem: ${await noScroll(page)}`); await full(page, `product-${k}-recipes-builder`) } }
    note(`${k} erros de página`, run.errors.join(' ¦ ') || 'nenhum'); note(`${k} Apple/Spotify pedidos`, run.aborted.filter((h) => NEVER.includes(h)).length)
    await run.browser.close()
  } catch (e) { note(`${k} PAROU`, clean(String(e?.stack ?? e).slice(0, 700))) }
}
fs.writeFileSync(path.join(OUT, 'eyes.json'), JSON.stringify(out, null, 1)); site.s.close(); proto.s.close()
process.exit(0)
