// F99 slice 3 recheck: same screens from two builds (branch, main), same world, animations off; pixels and DOM compared.
import { chromium } from '/Users/maujrp/mjrp/projects/MJRP_AlbumsBalancedPlaylists_v0/.claude/worktrees/agent-a5240b9df9867f1fc/node_modules/@playwright/test/index.mjs'
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'
const [name, dist, outDir] = process.argv.slice(2)
fs.mkdirSync(outDir, { recursive: true })
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' }
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x')
  if (url.pathname.startsWith('/api/')) { res.writeHead(404); res.end('{}'); return }
  let file = url.pathname === '/home' ? path.join(dist, 'index.html') : path.join(dist, decodeURIComponent(url.pathname))
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(dist, url.pathname.startsWith('/assets') ? 'missing' : 'app.html')
  if (!fs.existsSync(file)) { res.writeHead(404); res.end(); return }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' }); res.end(fs.readFileSync(file))
})
await new Promise(r => server.listen(0, '127.0.0.1', r)); const base = `http://127.0.0.1:${server.address().port}`
const WORLD = `(async () => {
  const names = ['Speak to Me', 'Breathe', 'On the Run', 'Time', 'The Great Gig in the Sky', 'Money']
  const tracks = () => names.map((t, i) => ({ title: t, position: i + 1, duration: 60 + 31 * i, rank: i + 1 }))
  const make = (sid, j, artist, title) => ({ id: sid + '-' + j, title, artist, year: String(1970 + j), releaseDate: (1970 + j) + '-01-01', type: 'Album',
    coverUrl: 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300"><rect width="300" height="300" fill="hsl(' + (j * 40) + ',55%,40%)"/></svg>'),
    tracks: tracks(), seriesIds: [sid], getTracks: () => tracks() })
  const series = [{ id: 's0', name: 'Floyd', createdAt: new Date(2026, 0, 10), albumQueries: Array.from({ length: 6 }, (_, j) => ({ artist: 'Pink Floyd', title: 'Album ' + j })) }]
  window.albumLoadService.load = () => {}; window.albumLoadService.refreshSource = () => {}
  window.albumSeriesStore.setSeries(series); window.albumLoadStore.setSeriesOrder(['s0'])
  const all = series[0].albumQueries.map((q, j) => make('s0', j, q.artist, q.title))
  window.albumLoadStore.setSeriesEntries('s0', series[0].albumQueries.map((q, j) => ({ key: (q.artist + ' - ' + q.title).toLowerCase(), seriesId: 's0', query: q, status: 'found', error: null, album: all[j], enrichment: { acclaim: 'done', popularity: 'done', userRanking: 'not-connected' } })))
  window.albumsStore.setAlbumsBySeries({ ALL_SERIES_VIEW: all }); window.albumLoadStore.flush()
})()`
const browser = await chromium.launch()
const aborted = new Set(); const result = {}
for (const W of [1280, 390]) {
  const ctx = await browser.newContext({ viewport: { width: W, height: W === 390 ? 844 : 800 }, ...(W === 390 ? { hasTouch: true, isMobile: true } : {}), locale: 'pt-BR', timezoneId: 'America/Sao_Paulo', serviceWorkers: 'block', reducedMotion: 'reduce' })
  await ctx.route(() => true, r => { let u; try { u = new URL(r.request().url()) } catch {} if (u && u.protocol === 'http:' && u.hostname === '127.0.0.1') return r.continue(); aborted.add(u ? u.hostname || u.protocol : 'x'); return r.abort() })
  await ctx.addInitScript(() => { try { localStorage.setItem('albumblender:lang', 'pt') } catch {} })
  const page = await ctx.newPage(); const errors = []
  page.on('pageerror', e => errors.push(String(e).slice(0, 160)))
  await page.goto(base + '/albums', { waitUntil: 'load' })
  await page.waitForFunction(() => window.router && window.albumLoadService && window.albumsStore && document.querySelector('#app h1'), null, { timeout: 40000 })
  await page.waitForTimeout(1500); await page.evaluate(WORLD); await page.waitForTimeout(800)
  for (const [tag, route] of [['start', '/start'], ['albums', '/albums'], ['blend', '/blend'], ['playlists', '/playlists'], ['inventory', '/inventory']]) {
    await page.evaluate(r => window.router.navigate(r), route); await page.waitForTimeout(1500); await page.evaluate(WORLD); await page.waitForTimeout(900)
    await page.addStyleTag({ content: '*{animation:none!important;transition:none!important;caret-color:transparent!important} #toast-container{visibility:hidden!important}' })
    const f = `${outDir}/${tag}-${W}.png`; await page.screenshot({ path: f })
    const html = await page.evaluate(() => document.body.innerHTML.replace(/\s+/g, ' '))
    fs.writeFileSync(`${outDir}/${tag}-${W}.html`, html)
    result[`${tag}-${W}`] = { png: crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'), dom: crypto.createHash('sha256').update(html).digest('hex'), len: html.length, path: await page.evaluate(() => location.pathname) }
  }
  result[`errors-${W}`] = errors
  await ctx.close()
}
result.aborted = [...aborted]; fs.writeFileSync(`${outDir}/result.json`, JSON.stringify(result, null, 1)); console.log(name, 'ok'); await browser.close(); server.close()
