// F106 · REQ-06 in a real browser: step 4 «Tempere!» waits for the end of step 3, and the faixa of the steps follows.
// The built site of the branch, a visitor with one series, the recipes of the code. For each engine and width: a recipe with something to
// adjust in step 3 (the button, the locks, the faixa at 3), the button pressed BY THE KEYBOARD (the focus on the title of step 4, the faixa
// at 4, «Misture!» open), another recipe (locked again), and a recipe with every ingredient ready (no button, open by itself).
//   DIST=<built site> OUT=<folder for the captures> [ENGINES=chromium,webkit] node reports/evidence/F106/seasonings-gate/gate-proof.mjs
// SAFETY (the network layer of reports/evidence/F106/recheck/judge.mjs): Apple and Spotify hosts and every non-http scheme are ABORTED;
// production Firebase is never reached (in-memory stand-ins); nobody signs in; headless browsers only.
// On the phone the button of the last step is the bar's (the section's own is hidden there), so «Misture!» open is read on the bar.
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
const STATIC = new Set(['is1-ssl.mzstatic.com', 'fonts.googleapis.com', 'fonts.gstatic.com'])
const OK_SCHEMES = new Set(['http:', 'https:', 'data:', 'blob:', 'about:', 'file:'])

const results = []
const say = (name, ok, detail = '') => { results.push({ name, ok: Boolean(ok), detail: String(detail) }); console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' — ' + String(detail).slice(0, 400) : ''}`) }

const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.ico': 'image/x-icon' }
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x')
  if (url.pathname.startsWith('/api/')) { res.writeHead(404, { 'content-type': 'application/json' }); res.end('{}'); return }
  const isFile = (file) => fs.existsSync(file) && fs.statSync(file).isFile()
  // what the deploy copies beside the build (css/, assets/, js/firebase-config.js) is read from public/
  let file = [path.join(DIST, decodeURIComponent(url.pathname)), path.join(process.cwd(), 'public', decodeURIComponent(url.pathname))].find(isFile)
  if (!file && !/\.[a-z0-9]+$/.test(url.pathname)) file = path.join(DIST, 'app.html')
  if (!file) { res.writeHead(404); res.end(); return }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' })
  res.end(fs.readFileSync(file))
})
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const SITE = `http://127.0.0.1:${server.address().port}`

const b64url = (o) => Buffer.from(JSON.stringify(o)).toString('base64url')
const now = Math.floor(Date.now() / 1000)
const ANON_TOKEN = `${b64url({ alg: 'RS256', typ: 'JWT' })}.${b64url({ iss: 'https://securetoken.google.com/x', aud: 'x', auth_time: now, user_id: 'guest-uid', sub: 'guest-uid', iat: now, exp: now + 86400, firebase: { sign_in_provider: 'anonymous' } })}.sig`
const SERIES_DOCS = { 'artifacts/mjrp-albums/users/guest-uid/curator/data/series/proof-series': { name: 'Rock dos anos 90', albumQueries: [] } }

async function open(engine, viewport) {
  const browser = await ENGINES[engine].launch()
  const ctx = await browser.newContext({ viewport, reducedMotion: 'reduce', deviceScaleFactor: 1, locale: 'pt-BR', colorScheme: 'dark', serviceWorkers: 'block', ...(viewport.width < 600 ? { hasTouch: true } : {}) })
  const stub = firestoreStub(SERIES_DOCS)
  const errors = []
  await ctx.addInitScript(() => { try { localStorage.setItem('albumblender:lang', 'pt') } catch { /* no storage */ } })
  await ctx.addInitScript(() => { window.MusicKit = { configure: async () => {}, getInstance: () => ({ isAuthorized: false, api: { music: async () => ({ data: { data: [] } }) } }) } })
  await ctx.route('**/*', async (route) => {
    const url = route.request().url()
    const u = new URL(url)
    if (!OK_SCHEMES.has(u.protocol) || /(^|\.)apple\.com$|(^|\.)spotify\.com$/.test(u.hostname)) return route.abort('blockedbyclient')
    if (u.origin === SITE) return route.continue()
    if (u.hostname === 'firestore.googleapis.com') return stub.handle(route).catch(() => {})
    if (u.hostname === 'identitytoolkit.googleapis.com' && url.includes('accounts:signUp')) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ idToken: ANON_TOKEN, refreshToken: 'fixture', expiresIn: '3600', localId: 'guest-uid' }) })
    if (u.hostname === 'identitytoolkit.googleapis.com' && url.includes('accounts:lookup')) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ users: [{ localId: 'guest-uid', lastLoginAt: String(Date.now()), createdAt: String(Date.now()) }] }) })
    if (u.hostname === 'securetoken.googleapis.com') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: ANON_TOKEN, id_token: ANON_TOKEN, expires_in: '3600', token_type: 'Bearer', refresh_token: 'fixture', user_id: 'guest-uid', project_id: 'x' }) })
    if (STATIC.has(u.hostname)) return route.continue()
    return route.abort('blockedbyclient')
  })
  const page = await ctx.newPage()
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()) })
  page.on('pageerror', (error) => errors.push('pageerror: ' + error.message))
  return { browser, page, errors }
}
const real = (errors) => errors.filter((text) => !/ERR_BLOCKED_BY_CLIENT|Failed to load resource|ERR_FAILED|net::ERR|due to access control checks|blockedbyclient|cdn\.jsdelivr\.net/i.test(text))

/** What the page shows of the gate, read in the page. */
const read = () => {
  const seen = (el) => { if (!el) return false; const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1 && getComputedStyle(el).visibility !== 'hidden' && getComputedStyle(el).display !== 'none' }
  const marks = [...document.querySelectorAll('.blend-stepper__step')]
  const section = (title) => [...document.querySelectorAll('section')].find((s) => s.querySelector('h2')?.innerText.trim() === title)
  const locked = (s) => Boolean(s) && s.innerText.includes('🔒') && Number(getComputedStyle(s).opacity) < 1
  const button = document.querySelector('#blend-season-btn')
  const box = button && seen(button) ? button.getBoundingClientRect() : null
  const season = section('Tempere!')
  const title = season?.querySelector('h2')
  const titleBox = title?.getBoundingClientRect()
  const bar = document.querySelector('#blend-phone-bar')
  return {
    marks: marks.length,
    current: marks.findIndex((m) => m.getAttribute('aria-current') === 'step') + 1,
    currentLabel: marks.find((m) => m.getAttribute('aria-current') === 'step')?.innerText.trim() ?? null,
    button: box ? { tag: button.tagName, type: button.type, text: button.textContent.trim(), w: Math.round(box.width), h: Math.round(box.height), inStep3: Boolean(button.closest('[data-step="ingredients"]')) } : null,
    seasoningsLocked: locked(season),
    seasoningControls: document.querySelectorAll('[data-step="seasonings"] [data-ingredient]').length,
    blendLocked: locked(section('Misture!')),
    generate: seen(document.querySelector('#blend-generate-btn')),
    focus: document.activeElement === title ? 'the title of step 4' : `${document.activeElement?.tagName.toLowerCase()}#${document.activeElement?.id ?? ''}`,
    titleInView: titleBox ? titleBox.top >= 0 && titleBox.bottom <= innerHeight : false,
    bar: seen(bar) ? { note: bar.querySelector('.blend-bar__note')?.innerText.trim(), off: bar.querySelector('button').disabled } : null,
    sideways: document.documentElement.scrollWidth - innerWidth,
  }
}

const pick = async (page, id) => { await page.locator(`.blend-recipe-card[data-recipe-id="${id}"]`).click(); await page.waitForSelector('[data-step="ingredients"]'); await page.waitForTimeout(250) }
const facts = {}

for (const engine of WANTED) {
  for (const [width, height] of [[1280, 900], [390, 844]]) {
    const tag = `${engine}-${width}`
    const phone = width < 600
    const run = await open(engine, { width, height })
    const { page } = run
    const F = (facts[tag] = {})
    const shot = (name) => page.screenshot({ path: path.join(OUT, `gate-${tag}-${name}.jpg`), type: 'jpeg', quality: 70 })
    try {
      await page.goto(SITE + '/start', { waitUntil: 'load' })
      await page.waitForFunction(() => document.getElementById('app')?.children.length > 0 && window.albumSeriesStore && window.router, null, { timeout: 40000 })
      await page.evaluate(() => window.router.navigate('/blend?seriesId=proof-series'))
      await page.waitForSelector('.blend-recipe-card', { timeout: 20000 })
      await page.waitForTimeout(1200)
      await page.evaluate(() => document.fonts.ready)

      const before = (F.series = await page.evaluate(read))
      say(`${tag} a series and no recipe: five marks, the faixa at 2, no button`, before.marks === 5 && before.current === 2 && !before.button, JSON.stringify(before))

      await pick(page, 'top-n-popular')
      const waiting = (F.waiting = await page.evaluate(read))
      say(`${tag} step 3 to adjust: a real button «Tempere!» at the foot of step 3, 44 px tall or more`, waiting.button?.tag === 'BUTTON' && waiting.button.type === 'button' && waiting.button.text === 'Tempere!' && waiting.button.inStep3 && waiting.button.h >= 44, JSON.stringify(waiting.button))
      say(`${tag} step 4 and «Misture!» locked, no control of step 4, no «Misture!» button`, waiting.seasoningsLocked && waiting.blendLocked && waiting.seasoningControls === 0 && !waiting.generate, JSON.stringify(waiting))
      say(`${tag} the faixa at 3 («Ingredientes»)`, waiting.current === 3 && waiting.currentLabel === 'Ingredientes', `${waiting.current} ${waiting.currentLabel}`)
      if (phone) say(`${tag} the bar of the phone waits: off, «Passo 3 de 5»`, waiting.bar?.off === true && waiting.bar.note === 'Passo 3 de 5: conclua os ingredientes', JSON.stringify(waiting.bar))
      await page.locator('#blend-season-btn').scrollIntoViewIfNeeded(); await shot('waiting')

      // by the keyboard: the button takes the focus and Enter presses it
      await page.locator('#blend-season-btn').focus()
      await page.keyboard.press('Enter')
      await page.waitForTimeout(700)
      const open4 = (F.open = await page.evaluate(read))
      say(`${tag} «Tempere!» by Enter: the button leaves, step 4 open with its controls, «Misture!» open`, !open4.button && !open4.seasoningsLocked && open4.seasoningControls > 0 && !open4.blendLocked && (phone ? open4.bar?.off === false : open4.generate), JSON.stringify(open4))
      say(`${tag} the focus is on the title of step 4, and the title is on the screen`, open4.focus === 'the title of step 4' && open4.titleInView, `${open4.focus} inView ${open4.titleInView}`)
      say(`${tag} the faixa at 4 («Temperos»)`, open4.current === 4 && open4.currentLabel === 'Temperos', `${open4.current} ${open4.currentLabel}`)
      if (phone) say(`${tag} the bar of the phone is ready`, open4.bar?.off === false, JSON.stringify(open4.bar))
      await shot('open')

      await pick(page, 'top-n-acclaimed')
      const again = (F.anotherRecipe = await page.evaluate(read))
      say(`${tag} another recipe: step 4 locked again, the button back, the faixa at 3`, Boolean(again.button) && again.seasoningsLocked && again.blendLocked && again.current === 3, JSON.stringify(again))

      await pick(page, 'least-played')
      const ready = (F.allReady = await page.evaluate(read))
      say(`${tag} every ingredient ready («As menos ouvidas»): no button, step 4 open by itself, the faixa at 4`, !ready.button && !ready.seasoningsLocked && ready.seasoningControls > 0 && (phone ? ready.bar?.off === false : ready.generate) && ready.current === 4, JSON.stringify(ready))
      await shot('all-ready')

      say(`${tag} no sideways scroll`, [waiting, open4, again, ready].every((f) => f.sideways <= 0), [waiting, open4, again, ready].map((f) => f.sideways).join(','))
      say(`${tag} no console error`, real(run.errors).length === 0, real(run.errors).slice(0, 3).join(' ¦ '))
    } catch (error) {
      say(`${tag} the run`, false, error.message)
    } finally { await run.browser.close() }
  }
}

server.close()
fs.writeFileSync(path.join(OUT, 'gate-facts.json'), JSON.stringify(facts, null, 1) + '\n')
const failed = results.filter((r) => !r.ok)
console.log(`\n${results.length - failed.length} of ${results.length}`)
process.exit(failed.length ? 1 : 0)
