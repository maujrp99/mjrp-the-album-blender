// F92 judge (wip/f92-panel-judge): the Blend recipe menu, the Painel's «Receitas da Mistura» and the block builder of the built branch
// vs design/proposals/f92-recipes/prototype-v1.html, view «Só a proposta». W=pc (1280) or W=ph (390), from the environment.
// Product = the built dist on 127.0.0.1; the shim (judge scratch) aborts Apple/Spotify/non-http and answers production Firebase with stand-ins.
const W = process.env.W === 'ph' ? 'ph' : 'pc';
const S = '/private/tmp/claude-501/-Users-maujrp-mjrp-projects-MJRP-AlbumsBalancedPlaylists-v0--claude-worktrees-fix-albums-loading-and-cache-d92daf/51dfc930-aae7-48cd-ba9b-2140b7676e80/scratchpad/judge';
const sleep = (ms) => `await new Promise(r=>setTimeout(r,${ms}));`;
const proto = (tab, state, extra = '') => ({ path: '/prototype-v1.html', eval: `(async () => { S.tab='${tab}'; S.view='prop'; S.width='${W}'; S.state[TABS[S.tab].key]='${state}'; applyState(); render(); ${extra} ${sleep(400)} })()` });
const protoBlend = (state, skip) => proto(W === 'pc' ? 'blend-pc' : 'blend-ph', state, skip ? `const i=document.getElementById('skip-${W}'); i.value='${skip}'; i.dispatchEvent(new Event('input',{bubbles:true}));` : '');
const SEED = `(async () => { for (let i=0;i<200 && !(window.router && window.albumSeriesStore && document.getElementById('app')?.children.length);i++) ${sleep(100)}
  window.albumSeriesStore.setSeries([{ id: 'proof-series', name: 'Proof mix', albumQueries: [] }]); window.router.navigate('/blend?seriesId=proof-series');
  for (let i=0;i<200 && !document.querySelector('#blend-recipe-cards [data-recipe-id]');i++) ${sleep(100)} ${sleep(1500)} })()`;
const pick = (id, skip) => `(async () => { ${id ? `document.querySelector('#blend-recipe-cards [data-recipe-id="${id}"]').click(); ${sleep(500)}` : ''}
  ${skip ? `const i=document.getElementById('blend-skip-slider'); const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set; set.call(i,'${skip}'); i.dispatchEvent(new Event('input',{bubbles:true})); i.dispatchEvent(new Event('change',{bubbles:true})); ${sleep(300)}` : ''}
  window.scrollTo(0,0); document.getElementById('toast-container')?.style.setProperty('visibility','hidden'); })()`;
const blend = (id, skip) => ({ path: '/start', actions: [{ eval: SEED }, { eval: pick(id, skip) }, { wait: 600 }] });
// the administrator: a stand-in record in the page's own storage (no password), then the Painel's recipes
const ADMIN = `(async () => { for (let i=0;i<100 && !window.__firebase_config;i++) ${sleep(100)} ${sleep(1500)}
  const apiKey = window.__firebase_config.apiKey; const exp = Date.now() + 36e5*24*30;
  const user = { uid: 'preview-uid', email: 'preview@example.invalid', emailVerified: true, displayName: 'Admin', isAnonymous: false, photoURL: null,
    providerData: [{ providerId: 'password', uid: 'preview@example.invalid', displayName: 'Admin', email: 'preview@example.invalid', phoneNumber: null, photoURL: null }],
    stsTokenManager: { refreshToken: 'fixture', accessToken: 'fixture', expirationTime: exp }, createdAt: String(Date.now()), lastLoginAt: String(Date.now()), apiKey, appName: '[DEFAULT]' };
  const db = await new Promise((res, rej) => { const q = indexedDB.open('firebaseLocalStorageDb', 1); q.onupgradeneeded = () => { if (!q.result.objectStoreNames.contains('firebaseLocalStorage')) q.result.createObjectStore('firebaseLocalStorage', { keyPath: 'fbase_key' }) }; q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error) });
  await new Promise((res, rej) => { const tx = db.transaction('firebaseLocalStorage', 'readwrite'); tx.objectStore('firebaseLocalStorage').put({ fbase_key: 'firebase:authUser:' + apiKey + ':[DEFAULT]', value: user }); tx.oncomplete = res; tx.onerror = () => rej(tx.error) });
  db.close(); setTimeout(() => location.assign('/admin/recipes'), 50); })()`;
const WAIT_LIST = `(async () => { for (let i=0;i<200 && !document.querySelector('[data-rid]');i++) ${sleep(100)} ${sleep(600)} })()`;
const admin = (...steps) => ({ path: '/start', actions: [{ eval: ADMIN }, { wait: 2500 }, { eval: WAIT_LIST }, ...steps, { wait: 600 }, { eval: 'window.scrollTo(0,0)' }] });
const ev = (code) => ({ eval: `(async () => { ${code} ${sleep(400)} })()` });
const click = (sel) => ev(`document.querySelector('${sel}').click();`);
export default {
  format: 1,
  name: 'F92 · menu de receitas do Blend, Receitas da Mistura e construtor (' + W + ')',
  evidenceDir: '/Users/maujrp/mjrp/projects/MJRP_AlbumsBalancedPlaylists_v0/.claude/worktrees/f92-panel-judge/reports/evidence/F92/panel-recheck-2/' + W,
  deps: S + '/shim',
  prototype: {
    server: { cmd: ['python3', '-u', '-m', 'http.server', '0', '--bind', '127.0.0.1', '--directory', S + '/proto'], cwd: '.', ready: 'port (\\d+)', url: 'http://127.0.0.1:$1' },
    ready: '#stage', hideCss: 'header.wrap.top, .tabs, #tools, #say, .col > h2 { display: none !important; }', settleMs: 800,
  },
  product: {
    server: { cmd: ['node', S + '/serve.mjs', S + '/dist'], cwd: '.', ready: '(http://127\\.0\\.0\\.1:\\d+)', url: '$1', timeoutMs: 60_000 },
    ready: 'body', settleMs: 800,
  },
  conditions: {
    browsers: ['chromium', 'webkit'], locale: 'pt-BR',
    viewports: W === 'pc' ? [{ id: 'w1280', width: 1280, height: 800 }] : [{ id: 'w390', width: 390, height: 844, isMobile: true }],
    palettes: [{ id: 'dark', colorScheme: 'dark' }],
  },
  scenarios: [
    { id: W + '-blend-cards', title: 'Blend · os cartões, nada publicado (o código)', proto: protoBlend('code'), product: blend(null) },
    { id: W + '-blend-deep5', title: 'Blend · Deep cuts, pulo 5', proto: protoBlend('deep', 5), product: blend('deep-cuts', 5) },
    { id: W + '-blend-least', title: 'Blend · As menos ouvidas', proto: protoBlend('least'), product: blend('least-played') },
    { id: W + '-admin-list', title: 'Painel · Receitas da Mistura, nada publicado', proto: proto('admin', 'code'), product: admin() },
    { id: W + '-admin-guard', title: 'Painel · tentando esconder a recomendada', proto: proto('admin', 'guard'), product: admin(click('[data-rid="mjrp-balanced-cascade"] [data-act="visible"]')) },
    { id: W + '-admin-config', title: 'Painel · Configurando Deep cuts', proto: proto('admin', 'config'), product: admin(click('[data-rid="deep-cuts"] [data-act="configure"]')) },
    { id: W + '-admin-confirm', title: 'Painel · Salvar: o que vai ao ar', proto: proto('admin', 'confirm'), product: admin(click('[data-rid="deep-cuts"] [data-act="up"]'), click('[data-rid="deep-cuts"] [data-act="up"]'), click('[data-rid="deep-cuts"] [data-act="up"]'), click('[data-act="save"]')) },
    { id: W + '-builder-deep', title: 'Construtor · os blocos de Deep cuts', proto: proto('builder', 'deep'), product: admin(click('[data-rid="deep-cuts"] [data-act="configure"]'), click('[data-act="edit-blocks"]')) },
    { id: W + '-builder-bounds', title: 'Construtor · nova, pular 10 e pegar 6', proto: proto('builder', 'bounds'), product: admin(click('[data-act="new-recipe"]'), ev(`[...document.querySelectorAll('[data-start-from] button')].find(b => /Deep cuts/i.test(b.textContent)).click();`), ev(`const p=document.querySelector('[data-stepper="skip"]').querySelectorAll('button'); for (let i=0;i<7;i++) { p[p.length-1].click(); ${sleep(60)} } const t=document.querySelector('[data-stepper="take"]').querySelectorAll('button'); for (let i=0;i<3;i++) { t[t.length-1].click(); ${sleep(60)} }`)) },
  ],
  facts: { root: '.site, [data-admin-skin]', roles: { h1: 'h1', h2: 'h2' } },
};
