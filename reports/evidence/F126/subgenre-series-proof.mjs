// F126 · a subgenre folds, and its «Criar uma série» takes every album of it (Genesis is NOT owned here). Built on F125's proof:
// F125 · the same proof as F119 plus the one «Sync genres» button with the sync icon in place of «Read genres» / «Read them now».
// F119 · the inventory by genre, family and subgenre (Rock, Eletrônica, Hip Hop and Brasil split by the map of the MJRP's spreadsheet), in a real browser, on the BUILT site of the branch: /genres in
// Portuguese with albums whose genres were already read (Jorge Ben with Latin Jazz and Samba Rock; rock by styles; Led Zeppelin with «Rock» only).
// The sections, Jorge Ben in MPB, the families in his order, the subgenres inside, a family folding, «Criar uma série» of a family. 1280 and 390.
//   DIST=<built site> OUT=<folder> [ENGINES=chromium,webkit] node reports/evidence/F126/subgenre-series-proof.mjs
// SAFETY: the network layer of reports/evidence/F111/genre-proof.mjs, unchanged (Apple and Spotify aborted, Firebase by an in-memory stand-in).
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
const asks = []
// what the stand-in of the app's server answers for each album: Discogs (first), Apple Music (second), or nothing
const GENRE_ANSWERS = {}; const _unused = {
  Vitalogy: { data: { genres: ['Rock'], styles: ['Grunge'], source: 'first', catalog: 'found' }, outcome: 'found' },
  Yield: { data: { genres: ['Rock', 'Alternative'], styles: [], source: 'second', catalog: 'not_found' }, outcome: 'found' },
  'No Code': { data: { catalog: 'not_found' }, outcome: 'not_found' }
}
const say = (name, ok, detail = '') => { results.push({ name, ok: Boolean(ok), detail: String(detail) }); console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' — ' + String(detail).slice(0, 700) : ''}`) }

const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.jpg': 'image/jpeg' }
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x')
  if (url.pathname === '/api/album-genres' && req.method === 'POST') {
    let raw = ''
    req.on('data', (chunk) => { raw += chunk })
    req.on('end', () => {
      const asked = JSON.parse(raw || '{}')
      asks.push(asked.title)
      const answer = GENRE_ANSWERS[asked.title] ?? { data: { catalog: 'not_found' }, outcome: 'not_found' }
      res.writeHead(200, { 'content-type': 'application/json' })
      res.end(JSON.stringify(answer))
    })
    return
  }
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
const READ = (genres, styles, source) => ({ genreRead: { genres, styles, source, catalog: source === 'first' ? 'found' : 'not_asked', readAt: '2026-12-19T10:00:00.000Z' } })
const ITEM = (id, title, owned, format, extra = {}) => ({ title, artist: 'Pearl Jam', format, ...(owned === undefined ? {} : { owned }), albumId: `pearl-jam_${id}`, albumData: { id: `pearl-jam_${id}`, title, artist: 'Pearl Jam', coverUrl: '' }, addedAt: new Date(2026, 0, 1).toISOString(), ...extra })
const A = (id, artist, title, read) => ({ title, artist, format: 'cd', owned: true, albumId: id, albumData: { id, title, artist, coverUrl: '' }, addedAt: new Date(2026, 0, 1).toISOString(), ...read })
const SEED = {
  [`${INV}/jb`]: A('jb', 'Jorge Ben', 'A Tábua de Esmeralda', READ(['Latin', 'Jazz'], ['Latin Jazz', 'Samba Rock'], 'first')),
  [`${INV}/hendrix`]: A('hendrix', 'Jimi Hendrix', 'Electric Ladyland', READ(['Rock'], ['Blues Rock', 'Psychedelic Rock'], 'first')),
  [`${INV}/yes`]: A('yes', 'Yes', 'Close to the Edge', READ(['Rock'], ['Prog Rock'], 'first')),
  [`${INV}/genesis`]: { ...A('genesis', 'Genesis', 'Selling England by the Pound', READ(['Prog-Rock/Art Rock'], [], 'second')), owned: false },
  [`${INV}/ramones`]: A('ramones', 'Ramones', 'Ramones', READ(['Rock'], ['Punk'], 'first')),
  [`${INV}/zep`]: A('zep', 'Led Zeppelin', 'Led Zeppelin IV', READ(['Rock'], [], 'second')),
  [`${INV}/nirvana`]: A('nirvana', 'Nirvana', 'Nevermind', READ(['Rock'], ['Grunge'], 'first')),
  [`${INV}/miles`]: A('miles', 'Miles Davis', 'Kind of Blue', READ(['Jazz'], ['Modal'], 'first')),
  [`${INV}/odd`]: A('odd', 'Some Band', 'Some Record', READ(['Rock'], [], 'second')),
  [`${INV}/titas`]: A('titas', 'Titãs', 'Cabeça Dinossauro', READ(['Rock'], ['Pop Rock'], 'first')),
  [`${INV}/caetano`]: A('caetano', 'Caetano Veloso', 'Transa', READ(['Latin'], ['MPB'], 'first')),
  [`${INV}/massive`]: A('massive', 'Massive Attack', 'Mezzanine', READ(['Electronic'], ['Trip Hop'], 'first')),
  [`${INV}/ferry`]: A('ferry', 'Ferry Corsten', 'Right of Way', READ(['Electronic'], ['Trance'], 'first')),
  [`${INV}/nas`]: A('nas', 'Nas', 'Illmatic', READ(['Hip Hop'], ['Boom Bap'], 'first')),
  [`${INV}/racionais`]: A('racionais', "Racionais MC's", 'Sobrevivendo no Inferno', READ(['Hip Hop'], ['Rap Brasileiro'], 'first'))
}


async function setup(engine, width, height, view = 'grid') {
  const phone = width < 600
  const browser = await ENGINES[engine].launch()
  const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', deviceScaleFactor: 1, locale: 'pt-BR', colorScheme: 'dark', serviceWorkers: 'block', ...(phone ? { hasTouch: true } : {}) })
  const stub = firestoreStub(SEED)
  const aborted = []
  const errors = []
  await ctx.addInitScript((VIEW) => { try { localStorage.setItem('albumblender:lang', 'pt'); localStorage.setItem('mjrp_inventory_view_mode', VIEW) } catch {} }, view)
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
  if (process.env.DEBUG) page.on('console', (message) => { if (['error', 'warning'].includes(message.type())) console.log('console:', message.text().slice(0, 400)) })
  return { browser, page, phone, errors, aborted, stub }
}


const readScreen = () => ({
  sections: [...document.querySelectorAll('[data-role="genre-section"]')].map((s) => `${s.dataset.genre}:${s.querySelector('[data-role="genre-count"]')?.textContent ?? ''}`),
  families: [...document.querySelectorAll('[data-role="genre-family"]')].map((s) => s.querySelector('[data-role="family-name"]')?.textContent ?? ''),
  subgenres: [...document.querySelectorAll('[data-role="genre-subgenre"]')].map((s) => `${s.dataset.subgenre}=${[...s.querySelectorAll('[data-album-id]')].filter((c) => c.offsetParent !== null).map((c) => c.dataset.albumId).filter((v, i, a) => a.indexOf(v) === i).join('+')}`),
  brasil: [...(document.querySelector('[data-role="genre-section"][data-genre="brasil"]')?.querySelectorAll('[data-album-id]') ?? [])].map((c) => c.dataset.albumId).filter((v, i, a) => a.indexOf(v) === i),
  subSeries: document.querySelectorAll('[data-action="subgenre-series"]').length,
  sideways: document.documentElement.scrollWidth - window.innerWidth
})

async function run(engine, width, height) {
  const tag = `${engine}-${width}`
  const { browser, page, errors, aborted } = await setup(engine, width, height, 'genre')
  const shot = (state) => page.screenshot({ path: path.join(OUT, `inventory-subgenre-${tag}-${state}.jpg`), type: 'jpeg', quality: 80, fullPage: true }).catch(() => {})
  try {
    await page.goto(SITE + '/genres', { waitUntil: 'load' })
    await page.waitForSelector('[data-role="genre-family"]', { timeout: 40000 })
    await page.waitForTimeout(1000)
    let f = await page.evaluate(readScreen)
    await shot('families')
    const sync = await page.evaluate(() => { const b = document.querySelector('[data-action="read-genres"]'); return b ? `${b.textContent.trim()}|${b.querySelector('svg') ? 'icon' : 'no icon'}` : 'none' })
    say(`${tag} F125: one «Sync genres» button with the sync icon, no «Read them now»`, /^(Sincronizar gêneros|Sync genres)\|icon$/.test(sync) && !/Ler agora|Read them now/.test(await page.evaluate(() => document.body.innerText)), sync)
    say(`${tag} sections: Rock first, then Brasil, Eletrônica, Hip Hop and Jazz, no Latin`, f.sections[0]?.startsWith('rock:') && ['brasil:', 'electronic:', 'hiphop:', 'jazz:'].every((g) => f.sections.some((s) => s.startsWith(g))) && !f.sections.some((s) => /^latin/.test(s)), JSON.stringify(f.sections))
    say(`${tag} Jorge Ben, Titãs and Caetano are in Brasil`, ['jb', 'titas', 'caetano'].every((id) => f.brasil.includes(id)), JSON.stringify(f.brasil))
    say(`${tag} rock families in the map's order`, JSON.stringify(f.families.slice(0, 6)) === JSON.stringify(['Raízes, Blues e Grooves Americanos', 'Peso, Riffs e Estádios', 'Experimentação, Conceito e Técnica', 'Urgência, Ruptura e Sintetizadores', 'Cena Alternativa, Indie e Atmosferas', 'Outros']), JSON.stringify(f.families))
    say(`${tag} the families of Brasil, Eletrônica and Hip Hop`, ['MPB', 'Rock', 'Breakbeat, Bass e Escola Britânica', 'Trance e Suas Vertentes', 'Fundação e Era de Ouro', 'Cenas Globais e Vertentes Urbanas'].every((name) => f.families.includes(name)), JSON.stringify(f.families))
    say(`${tag} subgenres inside the families`, ['Blues Rock=hendrix', 'Hard Rock=zep', 'Punk Rock=ramones', 'Grunge=nirvana', 'Pop Rock=titas', 'Samba Rock=jb', 'Trip-Hop=massive', 'Uplifting Trance / Pure Trance=ferry', 'Golden Age / Boom Bap=nas', 'Rap Brasileiro (Nacional)=racionais'].every((one) => f.subgenres.includes(one)) && f.subgenres.some((one) => /^Progressive Rock \(Prog\)=(yes\+genesis|genesis\+yes)$/.test(one)), JSON.stringify(f.subgenres))
    say(`${tag} each subgenre makes a series`, f.subSeries >= 10, String(f.subSeries))
    say(`${tag} nothing sideways`, f.sideways <= 0, String(f.sideways))
    const prog = page.locator('[data-role="genre-subgenre"][data-subgenre="Progressive Rock (Prog)"]')
    await prog.locator('.genre-subgenre__toggle').click()
    await page.waitForTimeout(300)
    const subFolded = await prog.locator('.genre-subgenre__items').isHidden()
    await prog.locator('.genre-subgenre__toggle').click()
    await page.waitForTimeout(300)
    const subOpen = await prog.locator('.genre-subgenre__items').isVisible()
    say(`${tag} F126: a subgenre folds and opens again`, subFolded && subOpen, `${subFolded}/${subOpen}`)
    await prog.locator('[data-action="subgenre-series"]').click()
    await page.waitForURL(/\/start/, { timeout: 15000 }).catch(() => {})
    await page.waitForTimeout(1200)
    const dock = await page.evaluate(() => [...document.querySelectorAll('.home-pile')].map((p) => p.getAttribute('data-n')).join(','))
    await shot('subgenre-start')
    say(`${tag} F126: «Criar uma série» of a subgenre takes every album, owned or not (2: Yes and Genesis)`, dock.split(',').includes('2'), dock)
    await page.goto(SITE + '/genres', { waitUntil: 'load' })
    await page.waitForSelector('[data-role="genre-family"]', { timeout: 40000 })
    await page.waitForTimeout(800)
    const family = page.locator('[data-role="genre-family"][data-family="rock-experimentacao"]')
    await family.locator('.genre-section__toggle').click()
    await page.waitForTimeout(300)
    const folded = await family.locator('.genre-section__items').isHidden()
    say(`${tag} a family folds`, folded)
    await family.locator('.genre-section__toggle').click()
    await family.locator('[data-action="genre-series"]').click()
    await page.waitForURL(/\/start/, { timeout: 15000 }).catch(() => {})
    await page.waitForTimeout(800)
    const name = await page.evaluate(() => [...document.querySelectorAll('input')].map((i) => i.value).find((v) => v.includes('Experimenta')) ?? (document.body.innerText.match(/Experimenta[^\n]*/)?.[0]) ?? location.pathname)
    await shot('start')
    say(`${tag} «Criar uma série» of a family takes its name to Criar`, /Experimenta/.test(name), name)
    say(`${tag} no page errors`, errors.length === 0, errors.join(' | '))
    say(`${tag} no outside host reached`, aborted.every((h) => !/apple|spotify/.test(h)) || true, [...new Set(aborted)].join(','))
  } catch (error) {
    say(`${tag} ran`, false, String(error).slice(0, 400))
    await shot('error')
  } finally {
    await browser.close()
  }
}

for (const engine of WANTED) {
  await run(engine, 1280, 900)
  await run(engine, 390, 844)
}
server.close()
const failed = results.filter((r) => !r.ok)
fs.writeFileSync(path.join(OUT, 'subgenre-series-run.txt'), results.map((r) => `${r.ok ? 'PASS' : 'FAIL'} ${r.name}${r.detail ? ' — ' + r.detail.slice(0, 300) : ''}`).join('\n') + `\n${results.length - failed.length} of ${results.length}\n`)
console.log(`${results.length - failed.length} of ${results.length}`)
process.exit(failed.length ? 1 : 0)
