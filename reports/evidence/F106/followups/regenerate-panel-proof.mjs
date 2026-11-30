// F106 REQ-04 and REQ-05 · the panel to generate again of the playlists screen, in a real browser, on the BUILT site of the branch:
// the two groups («Ingredientes», «Temperos»), the owner's questions, the chips, no «Top» on a recipe from the bottom, and the weight 600
// of the Syne loaded. The playlists on screen are a draft kept in the browser (what a generation leaves before it is saved), made with
// «As menos ouvidas»; nothing is generated and nothing is saved.
//   DIST=<built site> OUT=<folder for the captures> [ENGINES=chromium,webkit] node reports/evidence/F106/followups/regenerate-panel-proof.mjs
// SAFETY (the network layer of reports/evidence/F106/recheck/judge.mjs, unchanged): Apple and Spotify hosts and every non-http scheme are
// ABORTED; production Firebase is never reached (in-memory stand-ins, a stand-in guest); headless browsers only; the server closes at the end.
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
const STATIC = new Set(['is1-ssl.mzstatic.com', 'fonts.googleapis.com', 'fonts.gstatic.com'])
const OK_SCHEMES = new Set(['http:', 'https:', 'data:', 'blob:', 'about:'])

const results = []
const say = (name, ok, detail = '') => { results.push({ name, ok: Boolean(ok), detail: String(detail) }); console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' — ' + String(detail).slice(0, 700) : ''}`) }

const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.jpg': 'image/jpeg' }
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
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const SITE = `http://127.0.0.1:${server.address().port}`
const site = new URL(SITE)

const b64url = (o) => Buffer.from(JSON.stringify(o)).toString('base64url')
const now = Math.floor(Date.now() / 1000)
const ANON_TOKEN = `${b64url({ alg: 'RS256', typ: 'JWT' })}.${b64url({ iss: 'https://securetoken.google.com/x', aud: 'x', auth_time: now, user_id: 'guest-uid', sub: 'guest-uid', iat: now, exp: now + 86400, firebase: { sign_in_provider: 'anonymous' } })}.sig`

const SERIES = { name: 'Rock dos anos 90', albumQueries: [] }
const track = (title, artist, album, duration, extra = {}) => ({ id: `t-${title}`, title, artist, album, duration, ...extra })
const META = { algorithmId: 'least-played', outputMode: 'single', groupingStrategy: 'by_album' }
const DRAFT = {
  userId: 'guest-uid', seriesId: 'proof-series', config: {}, batchName: '', defaultBatchName: 'Rock dos anos 90', isDirty: false, timestamp: Date.now(),
  playlists: [
    { id: 'p1', name: 'Playlist 1', batchName: '', _meta: META, tracks: [track('Kashmir', 'Led Zeppelin', 'Physical Graffiti', 510, { rank: 1 }), track('Time', 'Pink Floyd', 'The Dark Side of the Moon', 413)] },
    { id: 'p2', name: 'Playlist 2', batchName: '', _meta: META, tracks: [track('Money', 'Pink Floyd', 'The Dark Side of the Moon', 382)] },
  ],
}
const OLD = ['Escolha o seu Top nº', 'Fonte do ranking', 'Agrupamento das faixas', 'Estrutura da playlist', 'Duração alvo', 'Uma ou várias Playlists', 'Escolha quantas das melhores', 'Quanto tempo cada volume']

/** What the panel says and measures, read in the page. */
const readPanel = () => {
  const cs = (el) => getComputedStyle(el)
  const rect = (el) => { const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y + scrollY), w: Math.round(r.width), h: Math.round(r.height) } }
  const seen = (el) => { const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1 && cs(el).visibility !== 'hidden' && cs(el).display !== 'none' }
  const panel = document.querySelector('.regenerate-panel')
  const own = (el) => [...el.childNodes].filter((n) => n.nodeType === 3 || (n.nodeType === 1 && !n.matches('svg, .sr-only'))).map((n) => n.textContent).join('').replace(/\s+/g, ' ').trim()
  return {
    groups: [...panel.querySelectorAll('[data-group]')].map((g) => {
      const title = g.querySelector('h4')
      return {
        kind: g.dataset.group, title: title.textContent.trim(), titleFont: `${cs(title).fontSize} ${cs(title).fontWeight} ${cs(title).fontFamily.split(',')[0]}`, ...rect(g),
        asks: [...g.querySelectorAll('.blend-ask')].filter(seen).map((a) => `${a.textContent.replace(/\s+/g, ' ').trim()} | ${cs(a).fontSize} ${cs(a).fontWeight}`),
        ready: [...g.querySelectorAll('.blend-ready')].map((r) => { const lis = [...r.querySelectorAll('li')]; return { title: r.querySelector('b').textContent.trim(), h: rect(r).h, rows: new Set(lis.map((li) => rect(li).y)).size, chips: lis.map((li) => `${own(li)} (${rect(li).w})`), font: `${cs(lis[0]).fontSize} ${cs(lis[0]).fontWeight}`, pad: `${cs(lis[0]).paddingTop} ${cs(lis[0]).paddingRight} ${cs(lis[0]).paddingBottom} ${cs(lis[0]).paddingLeft}`, listGap: cs(r.querySelector('ul')).columnGap } }),
        options: [...g.querySelectorAll('.blend-track-count-btn')].map((b) => b.textContent.trim()).join(' '),
      }
    }),
    small: [...panel.querySelectorAll('.regenerate-content button, .regenerate-content input[type="range"]')].filter(seen).map((b) => ({ b, r: rect(b) })).filter(({ r }) => r.h < 44 || r.w < 44).map(({ b, r }) => `${b.tagName.toLowerCase()}#${b.id}.${String(b.className).split(' ')[0]} «${(b.innerText || '').trim().slice(0, 16)}» ${r.w}x${r.h}`),
    spill: [...panel.querySelectorAll('*')].filter(seen).filter((el) => { const r = el.getBoundingClientRect(); return r.right > window.innerWidth + 1 || r.left < -1 }).slice(0, 6).map((el) => `${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]} ${Math.round(el.getBoundingClientRect().right)}`),
    sideways: document.documentElement.scrollWidth - window.innerWidth,
    text: panel.innerText,
    syne: [...document.fonts].filter((f) => /Syne/.test(f.family) && f.status === 'loaded').map((f) => f.weight).sort().join(','),
    clip: (() => { const r = rect(panel); return { x: 0, y: Math.max(0, r.y - 8), width: window.innerWidth, height: r.h + 16 } })(),
  }
}

const facts = {}
async function run(engine, width, height) {
  const tag = `${engine}-${width}`
  const browser = await ENGINES[engine].launch()
  const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', deviceScaleFactor: 1, locale: 'pt-BR', colorScheme: 'dark', serviceWorkers: 'block', ...(width < 600 ? { hasTouch: true } : {}) })
  const stub = firestoreStub({ 'artifacts/mjrp-albums/users/guest-uid/curator/data/series/proof-series': SERIES })
  const aborted = []
  const errors = []
  await ctx.addInitScript((draft) => { try { localStorage.setItem('albumblender:lang', 'pt'); localStorage.setItem('mjrp_current_playlists', JSON.stringify(draft)) } catch {} }, DRAFT)
  await ctx.addInitScript(() => { window.MusicKit = { configure: async () => {}, getInstance: () => ({ isAuthorized: false, api: { music: async () => ({ data: { data: [] } }) } }) } })
  await ctx.route('**/*', async (route) => {
    const url = route.request().url()
    const u = new URL(url)
    if (!OK_SCHEMES.has(u.protocol) || /(^|\.)apple\.com$|(^|\.)spotify\.com$/.test(u.hostname)) { aborted.push(u.hostname || u.protocol); return route.abort('blockedbyclient') }
    if (u.origin === site.origin) return route.continue()
    if (u.hostname === 'firestore.googleapis.com') return stub.handle(route).catch(() => {})
    if (u.hostname === 'identitytoolkit.googleapis.com' && url.includes('accounts:signUp')) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ idToken: ANON_TOKEN, refreshToken: 'fixture', expiresIn: '3600', localId: 'guest-uid' }) })
    if (u.hostname === 'identitytoolkit.googleapis.com' && url.includes('accounts:lookup')) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ users: [{ localId: 'guest-uid', lastLoginAt: String(Date.now()), createdAt: String(Date.now()) }] }) })
    if (u.hostname === 'securetoken.googleapis.com') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: ANON_TOKEN, id_token: ANON_TOKEN, expires_in: '3600', token_type: 'Bearer', refresh_token: 'fixture', user_id: 'guest-uid', project_id: 'x' }) })
    if (STATIC.has(u.hostname)) return route.continue()
    aborted.push(u.hostname)
    return route.abort('blockedbyclient')
  })
  const page = await ctx.newPage()
  page.on('pageerror', (error) => errors.push('pageerror: ' + error.message))
  page.on('dialog', (dialog) => (dialog.type() === 'beforeunload' ? dialog.accept() : dialog.dismiss()).catch(() => {}))
  const F = (facts[tag] = {})
  const shot = async (name, clip) => { const whole = await page.evaluate(() => ({ w: document.documentElement.scrollWidth, h: document.documentElement.scrollHeight })); await page.screenshot({ path: path.join(OUT, name), type: 'jpeg', quality: 72, fullPage: true, clip: { x: 0, y: clip.y, width: Math.min(clip.width, whole.w), height: Math.min(clip.height, whole.h - clip.y) } }).catch((e) => console.log('shot failed', name, String(e).slice(0, 120))) }
  const take = async (state) => { await page.waitForTimeout(250); const f = await page.evaluate(readPanel); F[state] = f; await shot(`regenerate-${tag}-${state}.jpg`, f.clip); return f }
  const choose = async (id) => { await page.locator(`.regenerate-panel .blend-recipe-card[data-recipe-id="${id}"]`).click(); await page.waitForTimeout(250) }
  try {
    await page.goto(SITE + '/start', { waitUntil: 'load' })
    await page.waitForFunction(() => document.getElementById('app')?.children.length > 0 && window.albumSeriesStore && window.router, null, { timeout: 40000 })
    await page.evaluate(() => window.router.navigate('/playlists?seriesId=proof-series'))
    await page.waitForSelector('.regenerate-panel', { state: 'attached', timeout: 20000 })
    await page.waitForTimeout(800)
    // the computer presses the header; on the phone the panel is out of the page until asked for (the «⋯» of a playlist), so the header is pressed in the page
    await page.evaluate(() => document.querySelector('[data-action="toggle-regenerate-panel"]').click())
    await page.waitForSelector('.regenerate-content:not(.hidden)')
    await page.evaluate(() => document.fonts.ready)

    const born = await take('least-played')
    const [ing, sea] = born.groups
    say(`${tag} · two groups, named «Ingredientes» and «Temperos», in that order`, born.groups.length === 2 && ing.title === 'Ingredientes' && sea.title === 'Temperos' && ing.y < sea.y, born.groups.map((g) => `${g.kind}: ${g.title} (${g.titleFont})`).join(' · '))
    say(`${tag} · «As menos ouvidas» as it is born: the four chips, «Bottom», no «Top» among the ingredients`, ing.ready[0]?.chips.length === 4 && /Bottom · menos ouvidas/.test(ing.ready[0].chips.join('|')) && !/Top/.test(ing.ready[0].chips.join('|') + ing.options), ing.ready[0]?.chips.join(' | '))
    if (width >= 1024) say(`${tag} · the four chips on one line (28 px)`, ing.ready[0].rows === 1 && ing.ready[0].h === 28, `rows ${ing.ready[0].rows}, ${ing.ready[0].h} px, chips ${ing.ready[0].font}, padding ${ing.ready[0].pad}, gap ${ing.ready[0].listGap}`)
    say(`${tag} · the seasonings: «Faixas de qualquer duração» ready, the grouping and the setup to adjust`, /Faixas de qualquer duração/.test(sea.ready[0]?.chips.join('|')) && sea.asks.length === 2 && sea.asks[0].startsWith('Qual o agrupamento utilizar') && sea.asks[1].startsWith('Qual a configuração de playlists? Uma ou mais.'), sea.asks.join(' · '))
    say(`${tag} · the Syne is loaded in 600`, born.syne.split(',').includes('600'), born.syne)

    await choose('top-n-popular')
    const top = await take('top-n-popular')
    // (one playlist, as these were made: the total duration is not asked, as before)
    say(`${tag} · a recipe from the top: «Quantas faixas selecionar?» with «Top 1» to «Top 10» among the ingredients`, top.groups[0].asks[0]?.startsWith('Quantas faixas selecionar? por álbum') && top.groups[0].options.startsWith('Top 1 Top 2') && top.groups[0].options.endsWith('Top 10'), `${top.groups[0].asks.join(' · ')} · ${top.groups[0].options} || ${top.groups[1].asks.join(' · ')}`)

    await choose('mjrp-balanced-cascade')
    const ze = await take('balanced')
    say(`${tag} · the recommended recipe: the source is an ingredient, the duration a seasoning`, ze.groups[0].asks.length === 1 && ze.groups[0].asks[0].startsWith('Qual fonte de ranqueamento utilizar?') && ze.groups[1].asks.length === 1 && ze.groups[1].asks[0].startsWith('Duração total'), `${ze.groups[0].asks.join(' · ')} || ${ze.groups[1].asks.join(' · ')}`)

    const all = [born, top, ze]
    const old = OLD.filter((label) => all.some((f) => f.text.includes(label)))
    say(`${tag} · no label of before beside the owner's questions`, old.length === 0, old.join(' | '))
    say(`${tag} · nothing spills sideways`, all.every((f) => f.sideways <= 0 && f.spill.length === 0), all.map((f) => `${f.sideways} ${f.spill.join(',')}`).join(' · '))
    if (width < 600) say(`${tag} · on the phone every control of the panel is at least 44 px`, all.every((f) => f.small.length === 0), [...new Set(all.flatMap((f) => f.small))].join(' | '))
    say(`${tag} · no error of the page; Apple and Spotify never reached`, errors.length === 0, `${errors.join(' | ')} aborted: ${[...new Set(aborted)].join(',')}`)
    for (const f of all) { delete f.text; delete f.clip }
  } catch (error) {
    say(`${tag} · the run`, false, String(error).slice(0, 400))
    await page.screenshot({ path: path.join(OUT, `regenerate-${tag}-failed.jpg`), type: 'jpeg', quality: 60 }).catch(() => {})
  } finally { await browser.close() }
}

for (const engine of WANTED) { await run(engine, 1280, 900); await run(engine, 390, 844) }
server.close()
fs.writeFileSync(path.join(OUT, 'regenerate-facts.json'), JSON.stringify(facts, null, 1))
const failed = results.filter((r) => !r.ok)
fs.writeFileSync(path.join(OUT, 'regenerate-run.txt'), results.map((r) => `${r.ok ? 'PASS' : 'FAIL'} ${r.name}${r.detail ? ' — ' + r.detail : ''}`).join('\n') + `\n\n${results.length - failed.length} of ${results.length} passed\n`)
console.log(`${results.length - failed.length} of ${results.length} passed`)
process.exit(0)
