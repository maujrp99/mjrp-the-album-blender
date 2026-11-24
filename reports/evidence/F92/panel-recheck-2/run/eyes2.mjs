// F92 judge, SECOND pass (UAT-318..323 fixed? REQ-13 long-track filter, REQ-14 series preview). The eyes and the hands: full-page captures of the prototype (view «Só a proposta») and of the built product, in Portuguese,
// at 1280 and 390, Chromium and WebKit, and the texts the screens say after each interaction.
//   SHIM=<judge shim index.mjs> DIST=<built site> PROTO=<folder with prototype-v1.html> OUT=<folder> node eyes.mjs
// Every context goes through the judge shim: Apple Music / iTunes / Spotify hosts and non-http schemes aborted; production Firebase answered
// by stand-ins (firestoreStub of reports/evidence/F92/panel/). The administrator is a stand-in record in the page's storage; no password.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const { SHIM, DIST, PROTO, OUT } = process.env;
const { chromium, webkit, blocked } = await import(SHIM);
fs.mkdirSync(OUT, { recursive: true });
const T = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
const serve = (root, fallback) => new Promise((ok) => { const s = http.createServer((q, r) => { const u = new URL(q.url, 'http://x');
  if (u.pathname.startsWith('/api/')) { r.writeHead(404); r.end('{}'); return; }
  let f = path.join(root, decodeURIComponent(u.pathname)); if (!fs.existsSync(f) && u.pathname.startsWith('/assets/data/')) f = path.join(process.cwd(), 'public', decodeURIComponent(u.pathname)); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = fallback ? path.join(root, fallback) : f;
  if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); });
  s.listen(0, '127.0.0.1', () => ok({ s, url: `http://127.0.0.1:${s.address().port}` })); });
const site = await serve(DIST, 'app.html'); const proto = await serve(PROTO);
const out = {}; const note = (k, v) => { out[k] = v; console.log(k, '→', typeof v === 'string' ? v.slice(0, 220) : JSON.stringify(v).slice(0, 220)); };
const shot = (page, name) => page.screenshot({ path: path.join(OUT, name + '.jpg'), type: 'jpeg', quality: 70, fullPage: true });
const text = async (page, sel) => (await page.locator(sel).first().innerText().catch(() => '')).replace(/\s+/g, ' ').trim();
async function ctx(engine, w) { const b = await ({ chromium, webkit })[engine].launch(); const c = await b.newContext({ viewport: { width: w, height: w < 600 ? 844 : 800 }, locale: 'pt-BR', colorScheme: 'dark', reducedMotion: 'reduce', ...(w < 600 ? { isMobile: engine === 'chromium', hasTouch: true } : {}) });
  await c.addInitScript(() => { try { localStorage.setItem('albumblender:lang', 'pt'); } catch {} }); // the person's own choice: Portuguese
  const p = await c.newPage(); const errors = []; p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/blocked|ERR_|Failed to load|access control/i.test(m.text())) errors.push(m.text()); }); return { b, p, errors }; }
async function protoState(p, tab, state, W, extra = '') { await p.goto(proto.url + '/prototype-v1.html'); await p.waitForSelector('#stage');
  await p.evaluate(({ tab, state, W, extra }) => { S.tab = tab; S.view = 'prop'; S.width = W; S.state[TABS[S.tab].key] = state; applyState(); render(); (0, eval)(extra); }, { tab, state, W, extra });
  await p.addStyleTag({ content: 'header.wrap.top, .tabs, #tools, #say, .col > h2 { display: none !important; }' }); await p.waitForTimeout(400); }
async function blend(p) { await p.goto(site.url + '/start'); await p.waitForFunction(() => window.router && window.albumSeriesStore && document.getElementById('app')?.children.length, null, { timeout: 40000 });
  await p.evaluate(() => { window.albumSeriesStore.setSeries([{ id: 'proof-series', name: 'Proof mix', albumQueries: [] }]); window.router.navigate('/blend?seriesId=proof-series'); });
  await p.waitForSelector('#blend-recipe-cards [data-recipe-id]', { timeout: 20000 }); await p.waitForTimeout(1500); }
async function admin(p) { await p.goto(site.url + '/start'); await p.waitForFunction(() => window.__firebase_config); await p.waitForTimeout(1500);
  await p.evaluate(async () => { const apiKey = window.__firebase_config.apiKey; const exp = Date.now() + 36e5 * 24 * 30;
    const user = { uid: 'preview-uid', email: 'preview@example.invalid', emailVerified: true, displayName: 'Admin', isAnonymous: false, photoURL: null, providerData: [{ providerId: 'password', uid: 'preview@example.invalid', displayName: 'Admin', email: 'preview@example.invalid', phoneNumber: null, photoURL: null }], stsTokenManager: { refreshToken: 'fixture', accessToken: 'fixture', expirationTime: exp }, createdAt: String(Date.now()), lastLoginAt: String(Date.now()), apiKey, appName: '[DEFAULT]' };
    const db = await new Promise((res, rej) => { const q = indexedDB.open('firebaseLocalStorageDb', 1); q.onupgradeneeded = () => { if (!q.result.objectStoreNames.contains('firebaseLocalStorage')) q.result.createObjectStore('firebaseLocalStorage', { keyPath: 'fbase_key' }); }; q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });
    await new Promise((res, rej) => { const tx = db.transaction('firebaseLocalStorage', 'readwrite'); tx.objectStore('firebaseLocalStorage').put({ fbase_key: 'firebase:authUser:' + apiKey + ':[DEFAULT]', value: user }); tx.oncomplete = res; tx.onerror = () => rej(tx.error); }); db.close(); });
  await p.goto(site.url + '/admin/recipes'); await p.waitForSelector('[data-rid]', { timeout: 20000 }); await p.waitForTimeout(600); }
const noScroll = (p) => p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);

const clean = (s) => String(s).replace(/key=[^&\s'"]+/g, 'key=…')   // never a key in the evidence
const px = (p, sel, prop) => p.locator(sel).first().evaluate((e, prop) => getComputedStyle(e)[prop], prop).catch(() => '')
const setRange = (p, sel, v) => p.locator(sel).evaluate((i, v) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, String(v)); i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); }, v)
const blockShot = (p, sel, name) => p.locator(sel).first().screenshot({ path: path.join(OUT, name + '.jpg'), type: 'jpeg', quality: 80 })
for (const engine of ['chromium', 'webkit']) for (const w of [1280, 390]) {
  const W = w < 600 ? 'ph' : 'pc'; const k = `${engine}-${w}`;
  { const { b, p } = await ctx(engine, w);
    await protoState(p, 'builder', 'copy', W); await blockShot(p, '.blk:has(#b-short)', `proto-${k}-block5-short`);
    await protoState(p, 'builder', 'deep', W); await blockShot(p, 'aside.pv', `proto-${k}-preview`);
    await protoState(p, 'admin', 'confirm', W); await blockShot(p, '.cms-msg.conf', `proto-${k}-confirm`);
    await b.close(); }
  const { b, p, errors } = await ctx(engine, w); await admin(p); await shot(p, `product-${k}-admin-list`);
  note(`${k} UAT-318 h1 size`, await px(p, '.cms-head h1', 'fontSize'));
  note(`${k} UAT-319 order arrows border`, `${await px(p, '[data-rid="top-n-popular"] [data-act="up"]', 'borderTopColor')} ${await px(p, '[data-rid="top-n-popular"] [data-act="up"]', 'borderTopWidth')}`);
  note(`${k} UAT-321 Salvar on with nothing published`, !(await p.locator('[data-act="save"]').isDisabled()));
  note(`${k} UAT-322 rail`, await p.locator('.cms-rail .cms-navb').evaluateAll((a) => a.map((x) => x.textContent + (x.disabled ? ' (off)' : ''))));
  for (let i = 0; i < 3; i++) { await p.locator('[data-rid="deep-cuts"] [data-act="up"]').click(); await p.waitForTimeout(120); }
  await p.locator('[data-act="save"]').click(); await p.waitForSelector('[data-state="confirm"]');
  note(`${k} UAT-323 confirm list`, await p.locator('[data-state="confirm"] li').evaluateAll((l) => `${l.length} itens · ${l[0] ? getComputedStyle(l[0]).listStyleType : '-'}`));
  await blockShot(p, '[data-state="confirm"]', `product-${k}-confirm`);
  await p.locator('[data-act="save-back"], [data-state="confirm"] button:not([data-act="save-confirm"])').first().click().catch(() => {});
  await p.waitForTimeout(300);
  // the builder: the blocks of Deep cuts
  await p.locator('[data-rid="deep-cuts"] [data-act="configure"]').click(); await p.locator('[data-act="edit-blocks"]').click(); await p.waitForSelector('[data-builder]'); await p.waitForTimeout(300);
  note(`${k} UAT-318 builder h1 size · lines`, await p.locator('.cms-head h1, [data-builder] h1').first().evaluate((h) => `${getComputedStyle(h).fontSize} · ${Math.round(h.getBoundingClientRect().height / parseFloat(getComputedStyle(h).lineHeight))} linha(s) · «${h.textContent}»`));
  note(`${k} UAT-319 stepper border`, await px(p, '[data-stepper="skip"] button', 'borderTopColor'));
  note(`${k} UAT-320 preview row heights`, [...new Set(await p.locator('.rcp-pvr').evaluateAll((r) => r.map((x) => Math.round(x.getBoundingClientRect().height))))].join(','));
  note(`${k} UAT-320 badge lines > 1`, await p.locator('.rcp-pvr .v .ak-badge').evaluateAll((a) => a.filter((x) => x.getClientRects().length > 1 || x.getBoundingClientRect().height > 30).length));
  note(`${k} REQ-14 series`, `${await p.locator('.rcp-pvalbum').count()} álbuns: ${(await p.locator('.rcp-pvalbum h4').allInnerTexts()).join(' · ')} · ${await text(p, '.rcp-pvtotal')}`);
  note(`${k} REQ-14 counts`, await text(p, '.rcp-pvcount'));
  note(`${k} REQ-14 fates`, await p.locator('.rcp-pvalbum').evaluateAll((s) => s.map((a) => [...a.querySelectorAll('.rcp-pvr')].map((r) => r.dataset.fate[0]).join('')).join(' | ')));
  await shot(p, `product-${k}-builder-deep`); await blockShot(p, 'aside.rcp-pv', `product-${k}-preview`);
  note(`${k} REQ-13 block 5 labels`, await text(p, '[data-block="5"]'));
  await blockShot(p, '[data-block="5"]', `product-${k}-block5-off`);
  await setRange(p, '#rcp-long', 300); await p.waitForTimeout(300);
  note(`${k} REQ-13 long at 5:00`, `${await text(p, '[data-long] output')} · counts: ${await text(p, '.rcp-pvcount')} · long rows: ${await p.locator('.rcp-pvr[data-fate="long"]').count()} · total: ${await text(p, '.rcp-pvtotal')}`);
  note(`${k} REQ-13 long badge`, await text(p, '.rcp-pvr[data-fate="long"] .ak-badge'));
  await blockShot(p, '[data-block="5"]', `product-${k}-block5-long`);
  await setRange(p, '#rcp-short', 270); await setRange(p, '#rcp-long', 240); await p.waitForTimeout(300);
  note(`${k} REQ-13 crossed`, `${await text(p, '[data-crossed]')} · keep disabled: ${await p.locator('[data-act="keep-builder"]').isDisabled()} · preview: ${await text(p, 'aside.rcp-pv .ak-err-t')}`);
  await blockShot(p, '[data-block="5"]', `product-${k}-block5-crossed`);
  note(`${k} no sideways scroll`, await noScroll(p));
  note(`${k} page errors`, clean(errors.filter((e) => !/access control checks/.test(e)).join(' ¦ ') || 'none'));
  await b.close();
}
fs.writeFileSync(path.join(OUT, 'eyes.json'), clean(JSON.stringify(out, null, 1))); site.s.close(); proto.s.close(); process.exit(0);
