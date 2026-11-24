// F92 judge, the eyes and the hands: full-page captures of the prototype (view «Só a proposta») and of the built product, in Portuguese,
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
for (const engine of ['chromium', 'webkit']) for (const w of [1280, 390]) {
  const W = w < 600 ? 'ph' : 'pc'; const k = `${engine}-${w}`;
  // the prototype
  { const { b, p } = await ctx(engine, w); const bt = W === 'pc' ? 'blend-pc' : 'blend-ph';
    await protoState(p, bt, 'deep', W, `const i=document.getElementById('skip-${W}'); i.value='5'; i.dispatchEvent(new Event('input',{bubbles:true}));`); await shot(p, `proto-${k}-blend-deep5`);
    note(`${k} proto blend deep5 texts`, (await p.locator('.site').first().innerText()).replace(/\s+/g, ' ').match(/Quantas das mais.{0,420}/)?.[0] ?? '');
    for (const st of ['list', 'config', 'confirm', 'saved', 'hidden']) { await protoState(p, 'admin', st, W); await shot(p, `proto-${k}-admin-${st}`); }
    for (const st of ['deep', 'least', 'noname', 'bounds']) { await protoState(p, 'builder', st, W); await shot(p, `proto-${k}-builder-${st}`); }
    await b.close(); }
  // the product: the Blend recipe menu
  { const { b, p, errors } = await ctx(engine, w); await blend(p); await shot(p, `product-${k}-blend-cards`);
    note(`${k} cards`, await p.locator('#blend-recipe-cards [data-recipe-id]').evaluateAll((a) => a.map((c) => c.querySelector('h4')?.textContent)));
    note(`${k} least icon trending-down`, await p.locator('[data-recipe-id="least-played"] svg polyline[points="23 18 13.5 8.5 8.5 13.5 1 6"]').count());
    await p.locator('[data-recipe-id="deep-cuts"]').click(); await p.waitForSelector('#blend-skip-slider');
    await p.locator('#blend-skip-slider').focus(); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(300);
    note(`${k} skip label`, await text(p, 'label[for="blend-skip-slider"]'));
    note(`${k} skip value+extra`, `${await p.locator('#blend-skip-slider').inputValue()} · ${await text(p, '#blend-skip-extra')}`);
    note(`${k} skip says`, await text(p, '#blend-skip-says'));
    note(`${k} strip`, await p.locator('#blend-skip-strip [data-cell]').evaluateAll((c) => c.map((x) => x.getAttribute('data-cell')[0]).join('')));
    note(`${k} strip legend`, await text(p, '#blend-skip-strip + div'));
    note(`${k} fewer note`, await p.getByText('Num álbum com menos faixas com dado, entram menos.').count());
    note(`${k} no-shuffle note`, await text(p, '[data-no-shuffle]'));
    note(`${k} summary/bar has «pula 5»`, (await p.locator('body').innerText()).replace(/\s+/g, ' ').match(/[^.]{0,80}pula 5[^.]{0,60}/g) ?? []);
    note(`${k} focus stays on slider`, await p.evaluate(() => document.activeElement?.id));
    await shot(p, `product-${k}-blend-deep5`);
    await p.locator('[data-recipe-id="least-played"]').click(); await p.waitForTimeout(400); await shot(p, `product-${k}-blend-least`);
    note(`${k} least has no skip slider`, await p.locator('#blend-skip-slider').count() === 0);
    note(`${k} blend no sideways scroll / errors`, `${await noScroll(p)} / ${errors.join(' ¦ ') || 'none'}`);
    await b.close(); }
  // the product: the Painel
  { const { b, p, errors } = await ctx(engine, w); await admin(p); await shot(p, `product-${k}-admin-list`);
    note(`${k} rail`, await p.locator('.cms-rail .cms-navb').evaluateAll((a) => a.map((x) => x.textContent + (x.disabled ? ' (off)' : ''))));
    note(`${k} save disabled with nothing published`, await p.locator('[data-act="save"]').isDisabled());
    note(`${k} ord buttons border`, await p.locator('[data-rid="top-n-popular"] [data-act="up"]').evaluate((e) => getComputedStyle(e).borderTopWidth + ' ' + getComputedStyle(e).borderTopStyle));
    await p.locator('[data-rid="least-played"] [data-act="visible"]').click(); await p.waitForTimeout(300);
    note(`${k} hide said`, await text(p, '[aria-live="polite"]:not(:empty)')); await shot(p, `product-${k}-admin-hidden`);
    note(`${k} hidden row badge`, await text(p, '[data-rid="least-played"]'));
    await p.locator('[data-rid="deep-cuts"] [data-act="configure"]').click(); await p.waitForSelector('[data-config="deep-cuts"]'); await shot(p, `product-${k}-admin-config`);
    note(`${k} config no sideways scroll`, await noScroll(p));
    await p.locator('[data-rid="deep-cuts"] [data-act="configure"]').click();
    for (let i = 0; i < 3; i++) { await p.locator('[data-rid="deep-cuts"] [data-act="up"]').click(); await p.waitForTimeout(120); }
    note(`${k} moved said`, await text(p, '[aria-live="polite"]:not(:empty)'));
    await p.locator('[data-act="save"]').click(); await p.waitForSelector('[data-state="confirm"]'); await shot(p, `product-${k}-admin-confirm`);
    note(`${k} confirm`, await text(p, '[data-state="confirm"]'));
    await p.locator('[data-act="save-confirm"]').click(); await p.waitForSelector('[data-state="saved"]', { timeout: 10000 }); await shot(p, `product-${k}-admin-saved`);
    note(`${k} saved`, await text(p, '[data-state="saved"]'));
    // the builder
    await p.locator('[data-rid="deep-cuts"] [data-act="configure"]').click(); await p.locator('[data-act="edit-blocks"]').click(); await p.waitForSelector('[data-builder]'); await p.waitForTimeout(300); await shot(p, `product-${k}-builder-deep`);
    note(`${k} builder deep fates`, await p.locator('.rcp-pvr').evaluateAll((r) => r.map((x) => x.getAttribute('data-fate')).join(' ')));
    note(`${k} builder pv badge heights`, await p.locator('.rcp-pvr').evaluateAll((r) => r.map((x) => Math.round(x.getBoundingClientRect().height)).join(',')));
    note(`${k} builder no sideways scroll`, await noScroll(p));
    await p.locator('[data-act="cancel-builder"]').click().catch(() => {}); await p.waitForTimeout(300);
    await p.locator('[data-act="new-recipe"]').click(); await p.waitForSelector('[data-builder="new"]');
    await p.locator('[data-act="keep-builder"]').click().catch(() => {}); await p.waitForTimeout(300); await shot(p, `product-${k}-builder-noname`);
    note(`${k} builder noname`, await text(p, '[role="alert"]'));
    await p.locator('[data-start-from] button', { hasText: 'As menos ouvidas' }).click(); await p.waitForTimeout(300); await shot(p, `product-${k}-builder-least`);
    note(`${k} builder least fates`, await p.locator('.rcp-pvr').evaluateAll((r) => r.map((x) => x.getAttribute('data-fate')).join(' ')));
    note(`${k} painel errors`, errors.join(' ¦ ') || 'none');
    await b.close(); }
}
note('blocked hosts (sample)', [...new Set(blocked.map((u) => { try { return new URL(u).hostname || u.slice(0, 12); } catch { return u.slice(0, 12); } }))].slice(0, 20));
fs.writeFileSync(path.join(OUT, 'eyes.json'), JSON.stringify(out, null, 1)); site.s.close(); proto.s.close(); process.exit(0);
