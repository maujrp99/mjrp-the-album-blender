// F127 · «Baixar planilha do Excel» and «Baixar CSV» on the inventory, in a real browser, on the BUILT site of the branch: the menu of actions
// (the computer's «Mais ações», the phone's «⋯» sheet) offers both; each one downloads a file of every album, a filter on the screen aside.
// The inventory is three documents of the in-memory stand-in of Firestore, read by the app itself.
//   DIST=<built site> OUT=<folder for the captures> [ENGINES=chromium,webkit] node reports/evidence/F127/download-proof.mjs
// SAFETY (the network layer of reports/evidence/F109/reorder-albums-proof.mjs, unchanged): Apple and Spotify hosts and every non-http scheme are
// ABORTED; production Firebase is never reached (in-memory stand-ins, a stand-in guest); headless browsers only; the server closes at the end.
import { chromium, webkit } from '@playwright/test'
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { firestoreStub } from '../F109/firestoreStub.mjs'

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


const INV = 'artifacts/mjrp-albums/users/guest-uid/inventory'
const ITEM = (id, title, owned, extra = {}) => ({ title, artist: 'Pearl Jam', year: 1990 + title.length, format: 'cd', owned, albumId: `pearl-jam_${id}`, albumData: { id: `pearl-jam_${id}`, title, artist: 'Pearl Jam', coverUrl: '' }, addedToInventory: new Date(2026, 0, 1).toISOString(), ...extra })
const SEED = { [`${INV}/ten`]: ITEM('ten', 'Ten', true, { genresWritten: ['Rock', 'Grunge'], notes: 'Edição "remaster"; com encarte' }), [`${INV}/vs`]: ITEM('vs', 'Vs.', null), [`${INV}/vitalogy`]: ITEM('vitalogy', 'Vitalogy', false) }


async function run(engine, width, height) {
  const tag = `${engine}-${width}`
  const phone = width < 600
  const browser = await ENGINES[engine].launch()
  const ctx = await browser.newContext({ acceptDownloads: true, viewport: { width, height }, reducedMotion: 'reduce', deviceScaleFactor: 1, locale: 'pt-BR', colorScheme: 'dark', serviceWorkers: 'block', ...(phone ? { hasTouch: true } : {}) })
  const stub = firestoreStub(SEED)
  const aborted = []
  const errors = []
  await ctx.addInitScript(() => { try { localStorage.setItem('albumblender:lang', 'pt'); localStorage.setItem('mjrp_inventory_view_mode', 'grid') } catch {} })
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
  const press = (selector) => (phone ? page.tap(selector) : page.click(selector))
  const shot = (state) => page.screenshot({ path: path.join(OUT, `download-${tag}-${state}.jpg`), type: 'jpeg', quality: 80 }).catch((e) => console.log('shot failed', String(e).slice(0, 120)))
  const menuOpen = () => page.evaluate(() => Boolean(document.querySelector('#downloadCsvBtn')?.offsetParent))
  const openMenu = async () => { if (await menuOpen()) return; await press(phone ? '[data-phone-action="actions"]' : '#inventoryMoreActions'); await page.waitForTimeout(600) }
  try {
    await page.goto(SITE + '/inventory', { waitUntil: 'load' })
    await page.waitForSelector('[data-album-id="vitalogy"]', { timeout: 40000 })
    await page.waitForTimeout(1200)
    // a filter on: the file still holds every album
    await page.evaluate(() => document.querySelector('[data-status-count="owned"]')?.click())
    await page.waitForTimeout(400)
    await openMenu()
    await shot('menu')
    const labels = await page.evaluate(() => ['downloadXlsxBtn', 'downloadCsvBtn'].map((id) => document.getElementById(id)?.textContent?.trim() ?? null))
    say(`${tag} · the menu of actions offers the two downloads`, labels[0] === 'Baixar planilha do Excel' && labels[1] === 'Baixar CSV', labels.join(' | '))
    for (const [id, ext] of [['#downloadXlsxBtn', 'xlsx'], ['#downloadCsvBtn', 'csv']]) {
      if (ext === 'csv') await openMenu()
      const [download] = await Promise.all([page.waitForEvent('download', { timeout: 10000 }), press(id)])
      const name = download.suggestedFilename()
      const file = path.join(OUT, `download-${tag}.${ext}`)
      await download.saveAs(file)
      const size = fs.statSync(file).size
      say(`${tag} · «${ext}» downloads ${name}`, new RegExp(`^acervo-album-blender-\\d{4}-\\d{2}-\\d{2}\\.${ext}$`).test(name) && size > 200, `${name} ${size} B`)
      if (ext === 'csv') {
        const lines = fs.readFileSync(file, 'utf8').split('\r\n').filter(Boolean)
        say(`${tag} · the CSV holds the 3 albums (the filter aside), in Portuguese, «;» between fields`, lines.length === 4 && lines[0].startsWith('\uFEFFArtista;Álbum;Ano;Situação') && lines.some((l) => l.includes('"Edição ""remaster""; com encarte"')), lines.join(' ⏎ ').slice(0, 400))
      }
      await page.waitForTimeout(500)
    }
    await shot('done')
    say(`${tag} · no error of the page; Apple and Spotify never reached`, errors.length === 0 && !aborted.some((host) => /apple|spotify/.test(host)), `${errors.join(' | ')} aborted: ${[...new Set(aborted)].join(',')}`)
  } catch (error) {
    say(`${tag} · the run`, false, String(error).slice(0, 400))
    await shot('failed')
  } finally { await browser.close() }
}

for (const engine of WANTED) { await run(engine, 1280, 900); await run(engine, 390, 844) }
server.close()
const failed = results.filter((r) => !r.ok)
fs.writeFileSync(path.join(OUT, 'download-run.txt'), results.map((r) => `${r.ok ? 'PASS' : 'FAIL'} ${r.name}${r.detail ? ' — ' + r.detail : ''}`).join('\n') + `\n\n${results.length - failed.length} of ${results.length} passed\n`)
console.log(`${results.length - failed.length} of ${results.length} passed`)
process.exit(failed.length ? 1 : 0)
