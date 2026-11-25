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
// F100 second judge: the hands on the NEW screens (UAT-330..336 fixes and all of UAT-335), each state captured after the interaction.
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64')
const step = async (k, name, fn) => { try { note(`${k} ${name}`, await fn()) } catch (e) { note(`${k} ${name}`, 'FALHOU: ' + clean(String(e?.message ?? e).slice(0, 300))) } }
const drawer = async (page, w, href, id) => { if (w < 600) { await page.locator('.ak-menu-btn').click(); await page.waitForTimeout(300) } await page.locator(`.ak-nav a[href="${href}"]`).click(); await ready(page, id); await page.waitForTimeout(300) }
for (const engine of only) for (const w of (process.env.WIDTHS ?? '1280,390').split(',').map(Number)) {
  const k = `${engine}-${w}`
  try {
    const run = await open(engine, w, true); const { page, stub } = run
    await page.goto(site.url + '/admin', { waitUntil: 'domcontentloaded' }); await ready(page, 'overview'); await page.waitForTimeout(400)
    await step(k, 'UAT-330 barras do app visíveis', () => page.evaluate(() => ['#header-container', '#footer-container', '#phone-topbar', '#phone-tabbar'].filter((s) => { const n = document.querySelector(s); return n && getComputedStyle(n).display !== 'none' && n.getBoundingClientRect().height > 0 }).join(' ') || 'nenhuma'))
    await step(k, 'UAT-331 barra do topo', () => page.evaluate(() => { const t = document.querySelector('.ak-top'); const r = t.getBoundingClientRect(); return `y=${Math.round(r.top)} h=${Math.round(r.height)} borda=${getComputedStyle(t).borderBottomWidth} · ` + [...t.querySelectorAll('[data-act]')].map((b) => `${b.dataset.act}:${b.textContent.trim()}@x${Math.round(b.getBoundingClientRect().left)}`).join(' ') + ' · texto: ' + t.innerText.replace(/\s+/g, ' ') }))
    await step(k, 'UAT-336 menu', () => page.locator('.ak-nav a').evaluateAll((a) => a.map((x) => x.innerText.replace(/\s+/g, ' ').trim() + (x.querySelector('.cms-n') ? ' [selo]' : '') + (x.getAttribute('aria-disabled') ? ' (off)' : '')).join(' | ')))
    await step(k, 'UAT-336 marca e pé do menu', async () => `${await txt(page, '.ak-logo')} ¦ ${await txt(page, '.ak-side-end')}`)
    await step(k, 'UAT-334 visão geral', async () => `frase: ${await txt(page, '[data-waiting]')} ¦ última: ${await txt(page, '[data-last-publication]')} ¦ áreas: ${(await page.locator('[data-area]').allInnerTexts()).map((s) => s.replace(/\s+/g, ' ')).join(' ¦ ')}`)
    if (w < 600) { await page.locator('.ak-menu-btn').click(); await page.waitForTimeout(350); await view(page, `product-${k}-phone-menu`)
      await step(k, 'UAT-330 gaveta inteira', () => page.evaluate(() => ['.ak-logo', '.ak-side-end'].map((s) => { const n = document.querySelector(s); const b = n.getBoundingClientRect(); const h = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return `${s} y=${Math.round(b.top)}..${Math.round(b.bottom)}/${innerHeight} em cima: ${Boolean(h && n.contains(h))}` }).join(' · ')))
      await page.keyboard.press('Escape'); await page.waitForTimeout(200); await page.goto(site.url + '/admin', { waitUntil: 'domcontentloaded' }); await ready(page, 'overview') }
    // Funções · depois: mouse and keyboard
    await step(k, 'Funções · depois', async () => { const a = page.locator('.ak-nav a').last(); const href = await a.getAttribute('href'); const pe = await a.evaluate((x) => getComputedStyle(x).pointerEvents + ' tabindex=' + x.getAttribute('tabindex')); if (w >= 600 && !process.env.NOENTER) { await a.focus().catch(() => {}); await page.keyboard.press('Enter'); await page.waitForTimeout(500) } const r = `href=${href} pointer-events=${pe} · depois do Enter: ${new URL(page.url()).pathname} · ${await txt(page, '[data-later]')}`; await view(page, `product-${k}-switches`); return r })
    // IDENTIDADE
    await page.goto(site.url + '/admin/identity', { waitUntil: 'domcontentloaded' }); await ready(page, 'identity'); await page.waitForTimeout(400)
    await step(k, 'UAT-332 identidade sem chave técnica', async () => { const t = await txt(page, '.ak-main, main'); return `chaves na tela: ${(t.match(/\b(shell|spotifyWindow|start|admin)\.[a-zA-Z.]+/g) ?? []).join(',') || 'nenhuma'} · linhas de Textos: ${await page.locator('[data-block="app-name"] .cms-row').count()} · rótulos: ${(await page.locator('[data-block="app-name"] label, [data-block="app-name"] .ak-label').allInnerTexts()).join(' | ')}` })
    await step(k, 'UAT-336 «Nesta tela»', async () => `${(await page.locator('.ak-ix a').allInnerTexts()).join(' | ')} · visível: ${await page.locator('.ak-ix').isVisible().catch(() => false)}`)
    await step(k, 'UAT-333 margem interna dos cartões', () => page.evaluate(() => [...document.querySelectorAll('.ak-main .ak-card, main .ak-card')].slice(0, 6).map((c) => { const cr = c.getBoundingClientRect(); const kids = [...c.querySelectorAll('p, img, button, input, label')].filter((n) => n.getBoundingClientRect().width > 0); const min = Math.min(...kids.map((n) => n.getBoundingClientRect().left - cr.left)); return `${Math.round(min)}px` }).join(' ') + ' · cartão dentro de cartão: ' + document.querySelectorAll('.ak-card .ak-card').length))
    await page.locator('[data-field="shell.logo.title"] [data-lang="pt"] input.ak-input').first().fill('O Misturador'); await page.waitForTimeout(300)
    await step(k, 'UAT-335 «Trocar pelo nome»', async () => { const s = page.locator('[data-act="swap-name"]:not([disabled])'); const n = await s.count(); const places = await txt(page, '[data-block="name-places"], [data-block="places"]'); let after = ''; if (n) { await s.first().click(); await page.waitForTimeout(300); after = ` · depois de trocar: ${await page.locator('[data-act="swap-name"]:not([disabled])').count()} oferecidos` } return `${n} oferecidos${after} · lugares: ${places.slice(0, 500)}` })
    await step(k, 'UAT-335 enviar a marca', async () => { await page.locator('[data-act="upload-mark"] input[type="file"]').setInputFiles({ name: 'mark.png', mimeType: 'image/png', buffer: PNG }); await page.waitForSelector('[data-image="mark"][data-sent]', { timeout: 5000 }); return `na tela: ${(await page.locator('[data-image="mark"] img').getAttribute('src')).slice(0, 22)} · barra: ${await txt(page, '.ak-top')}` })
    await full(page, `product-${k}-identity-edited`)
    await step(k, 'identidade · salvar', async () => { await page.locator('.ak-top [data-act="save"]').first().click(); await page.waitForTimeout(400); const c = page.locator('[data-act="save-confirm"]').first(); const conf = await c.count(); if (conf) { await view(page, `product-${k}-identity-confirm`); await c.click() } await page.waitForSelector('[data-identity-state="saved"]', { timeout: 10000 }); await page.waitForTimeout(400); return `confirmação: ${conf} · barra: ${await txt(page, '.ak-top')} · sem rolagem lateral: ${await noScroll(page)}` })
    await full(page, `product-${k}-identity-saved`)
    await step(k, 'identidade · relida depois de recarregar', async () => { await page.reload({ waitUntil: 'domcontentloaded' }); await ready(page, 'identity'); await page.waitForTimeout(500); return `nome pt: ${await page.locator('[data-field="shell.logo.title"] [data-lang="pt"] input.ak-input').first().inputValue()} · marca enviada: ${((await page.locator('[data-image="mark"] img').getAttribute('src')) ?? '').slice(0, 22)}` })
    // ÍCONE E ABA
    await drawer(page, w, '/admin/tab', 'tab')
    await step(k, 'UAT-335 três abas', async () => `${(await page.locator('[data-band]').evaluateAll((b) => b.map((x) => x.getAttribute('data-band') + ':' + (x.querySelector('h2,h3,strong')?.textContent ?? '').trim()))).join(' | ')} · «Nesta tela»: ${(await page.locator('.ak-ix a').allInnerTexts()).join(' | ')} · chaves: ${((await txt(page, '.ak-main, main')).match(/\bshell\.[a-zA-Z.]+/g) ?? []).join(',') || 'nenhuma'}`)
    await step(k, 'UAT-335 enviar o ícone e o título do Painel', async () => { await page.locator('[data-title="panelTitle"] [data-lang="pt"] input').fill('Painel · juiz'); await page.locator('[data-act="upload-icon"] input[type="file"]').setInputFiles({ name: 'icon.png', mimeType: 'image/png', buffer: PNG }); await page.waitForSelector('[data-image="icon"][data-sent]', { timeout: 5000 }); await full(page, `product-${k}-tab-edited`); await page.locator('.ak-top [data-act="save"]').first().click(); await page.waitForTimeout(300); const c = page.locator('[data-act="save-confirm"]').first(); if (await c.count()) await c.click(); await page.waitForSelector('[data-identity-state="saved"]', { timeout: 10000 }); await page.waitForTimeout(600); return `aba do navegador: «${await page.title()}» · ícone: ${((await page.locator('link[rel="icon"]').first().getAttribute('href')) ?? '').slice(0, 22)} · sem rolagem lateral: ${await noScroll(page)}` })
    await full(page, `product-${k}-tab-saved`)
    // TOPO E MENU
    await drawer(page, w, '/admin/menu', 'menu')
    await step(k, 'UAT-335 a ordem do menu', async () => { const before = await page.locator('.cms-order').getAttribute('data-order'); const handles = await page.locator('.cms-order [draggable="true"], .cms-order .ak-grip, .cms-order [data-grip]').count(); await page.locator('[data-stop="inventory"] [data-act="stop-up"]').click(); await page.waitForTimeout(300); const mid = await page.locator('.cms-order').getAttribute('data-order'); const moved = await page.locator('.cms-order-row[data-moved]').count(); await full(page, `product-${k}-menu-moved`); await page.locator('.ak-top [data-act="save"]').first().click(); await page.waitForTimeout(300); const c = page.locator('[data-act="save-confirm"]').first(); if (await c.count()) await c.click(); await page.waitForSelector('[data-identity-state="saved"]', { timeout: 10000 }); await page.waitForTimeout(400); return `${before} → ${mid} · fora do lugar: ${moved} → ${await page.locator('.cms-order-row[data-moved]').count()} · alças de arrastar: ${handles} · amostra: ${(await page.locator('[data-bar-lang="pt"] li').allInnerTexts()).join(' | ')} · chaves: ${((await txt(page, '.ak-main, main')).match(/\bshell\.[a-zA-Z.]+/g) ?? []).join(',') || 'nenhuma'} · sem rolagem lateral: ${await noScroll(page)}` })
    await full(page, `product-${k}-menu-saved`)
    // TEXTO EM ARQUIVO: one step
    await drawer(page, w, '/admin/file', 'file')
    await step(k, 'UAT-333 botões laranja do arquivo', () => page.evaluate(() => ['file-download', 'file-upload'].map((a) => { const b = document.querySelector(`[data-act="${a}"]`); return `${a}: ${b?.className} bg=${b && getComputedStyle(b).backgroundColor}` }).join(' · ')))
    await step(k, 'UAT-335 o arquivo em um passo', async () => { const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 10000 }), page.locator('[data-act="file-download"]').click()]); const kept = path.join(OUT, `texts-${k}.md`); await dl.saveAs(kept); const content = fs.readFileSync(kept, 'utf8'); fs.unlinkSync(kept)
      await page.locator('[data-act="file-upload"] input[type="file"]').setInputFiles({ name: 'notes.md', mimeType: 'text/markdown', buffer: Buffer.from('# notes') }); await page.waitForSelector('[data-file="refused"]', { timeout: 5000 }); const refused = await txt(page, '[data-file="refused"]')
      const m = content.match(/- pt: "([^"\n]{4,40})"/); const changed = content.replace(m[0], '- pt: "Texto do juiz, pelo arquivo"') + '\n### ghost.key\n- en: "Boo"\n'
      await page.locator('[data-act="file-upload"] input[type="file"]').setInputFiles({ name: 'album-blender-texts.md', mimeType: 'text/markdown', buffer: Buffer.from(changed) }); await page.waitForSelector('[data-block="file-review"]', { timeout: 5000 }); await page.waitForTimeout(300); await full(page, `product-${k}-file-review`)
      const btn = await txt(page, '[data-act="file-apply"]'); const review = (await txt(page, '[data-block="file-review"]')).slice(0, 400); const wrote0 = JSON.stringify(stub.get('published/texts_pt')?.texts ?? {}).includes('Texto do juiz')
      await page.locator('[data-act="file-apply"]').click(); await page.waitForSelector('[data-file="done"]', { timeout: 10000 }); await page.waitForTimeout(300); await full(page, `product-${k}-file-done`)
      return `baixou ${content.length} caracteres (com «O Misturador»: ${content.includes('O Misturador')}) · recusado: ${refused.slice(0, 120)} · botão: «${btn}» · revisão: ${review} · confirmação extra: ${await page.locator('[data-state="confirm"]').count()} · gravado antes/depois: ${wrote0}/${JSON.stringify(stub.get('published/texts_pt')?.texts ?? {}).includes('Texto do juiz')} · aviso: ${await txt(page, '[data-file="done"]')} · sem rolagem lateral: ${await noScroll(page)}` })
    // VISÃO GERAL depois
    await drawer(page, w, '/admin', 'overview')
    await page.waitForSelector('[data-last-publication]:not([data-last-publication="none"])', { timeout: 10000 }).catch(() => {})
    await step(k, 'UAT-334 «Última publicação» depois das gravações', () => txt(page, '[data-last-publication]')); await full(page, `product-${k}-overview-after`)
    // FORA DO PAINEL: the app and the entry page read what was saved
    await page.goto(site.url + '/start', { waitUntil: 'domcontentloaded' }); await page.waitForTimeout(2500)
    await step(k, 'o app fora do Painel', async () => `aba: «${await page.title()}» · paradas: ${(await page.locator('nav.ms').first().locator('.stop, a').allInnerTexts()).map((s) => s.trim()).filter(Boolean).join(' | ')} · marca enviada: ${await page.evaluate(() => [...document.querySelectorAll('.top-menu__logo, .phone-topbar__logo')].some((i) => (i.getAttribute('src') ?? '').startsWith('data:image/png'))) }`)
    await view(page, `product-${k}-app-after`)
    await step(k, 'a página de entrada', async () => { const seen = []; await page.exposeFunction('__seen', (s) => seen.push(s)).catch(() => {}); await page.goto(site.url + '/', { waitUntil: 'commit' }); const t0 = await page.title().catch(() => ''); await page.waitForTimeout(3000); const menu = (await page.locator('nav a, header a').allInnerTexts()).map((s) => s.trim()).filter(Boolean).slice(0, 12).join(' | '); await view(page, `product-${k}-entry-after`); return `título no primeiro instante: «${t0}» · depois: «${await page.title()}» · ícone: ${((await page.locator('link[rel="icon"]').first().getAttribute('href').catch(() => '')) ?? '').slice(0, 30)} · menu: ${menu}` })
    note(`${k} erros de página`, run.errors.join(' ¦ ') || 'nenhum'); note(`${k} Apple/Spotify pedidos`, run.aborted.filter((h) => NEVER.includes(h)).length)
    await run.browser.close()
  } catch (e) { note(`${k} PAROU`, clean(String(e?.stack ?? e).slice(0, 700))) }
}
fs.writeFileSync(path.join(OUT, 'hands.json'), JSON.stringify(out, null, 1)); site.s.close(); proto.s.close()
process.exit(0)
