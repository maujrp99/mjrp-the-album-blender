// F94 judge (wip/f94-judge): the two states of the passage that stand still long enough to compare — the skeleton of a slow screen
// (^f94-screen-waiting: Álbuns → Acervo) and the failed screen (^f94-screen-failed: Álbuns → Playlists, «Sem conexão») — of the BUILT branch
// against design/proposals/f94-transitions/prototype-v1.html, way C (#way=c&bare=1). W=pc (1280) or W=ph (390), from the environment.
// The motion itself (durations, curves, the fire, the window, the sheets) is not a static state: reports/evidence/F94/fixes-recheck/judge.mjs measures it.
// Product = the built dist on 127.0.0.1 (run/serve.mjs); the shim (run/shim) aborts every host but 127.0.0.1 and every non-http scheme.
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '../../../../..')
const W = process.env.W === 'ph' ? 'ph' : 'pc'
const PX = W === 'ph' ? 390 : 1280
const sleep = (ms) => `await new Promise(r=>setTimeout(r,${ms}));`
const MARK = (sel) => `document.querySelector('${sel}').setAttribute('data-judge-root','');`
const proto = (s, ms) => ({ path: `/f94-transitions/prototype-v1.html#way=c&s=${s}&w=${PX}&bare=1`, actions: [{ wait: ms }, { eval: MARK('#view') }] })
const READY = `for (let i=0;i<200 && !(window.router && document.querySelector('#app h1'));i++) ${sleep(100)} ${sleep(1200)}`
const product = (address, factory) => ({ path: '/albums', actions: [{ eval: `(async () => { ${READY}
  const r = window.router.routes.get('${address}'); r.viewFactory = ${factory}; window.router.navigate('${address}'); ${sleep(900)}
  document.getElementById('toast-container')?.style.setProperty('visibility','hidden'); ${MARK('#app')} })()` }, { wait: 300 }] })
export default {
  format: 1,
  name: 'F94 · o esqueleto e a falha da passagem entre as telas (' + W + ')',
  evidenceDir: resolve(root, 'reports/evidence/F94/fixes-recheck/sensor-f94', W),
  deps: resolve(here, 'shim'),
  prototype: {
    server: { cmd: ['python3', '-u', '-m', 'http.server', '0', '--bind', '127.0.0.1', '--directory', resolve(root, 'design/proposals')], cwd: '.', ready: 'port (\\d+)', url: 'http://127.0.0.1:$1' },
    ready: '#view', settleMs: 300,
  },
  product: {
    server: { cmd: ['node', resolve(here, 'serve.mjs'), resolve(root, 'dist')], cwd: '.', ready: '(http://127\\.0\\.0\\.1:\\d+)', url: '$1', timeoutMs: 60_000 },
    ready: 'body', settleMs: 300,
  },
  conditions: {
    browsers: ['chromium', 'webkit'], locale: 'pt-BR',
    viewports: W === 'pc' ? [{ id: 'w1280', width: 1280, height: 800 }] : [{ id: 'w390', width: 390, height: 844, isMobile: true }],
    palettes: [{ id: 'dark', colorScheme: 'dark' }],
  },
  scenarios: [
    { id: W + '-waiting', title: 'Esperando a tela: o esqueleto de Acervo («Minha coleção», «Carregando…»)', proto: proto('slow', 1700), product: product('/inventory', '() => new Promise(() => {})') },
    { id: W + '-failed', title: 'A tela falhou: «Sem conexão» e «Tentar de novo»', proto: proto('fail', 3900), product: product('/saved-playlists', `async () => { throw Object.assign(new Error('the judge: no connection'), { code: 'screen-load-timeout' }) }`) },
  ],
  facts: { root: '[data-judge-root]', roles: { h1: 'h1' } },
}
