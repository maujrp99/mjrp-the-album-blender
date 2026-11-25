/*
 * F101 · the Painel's «Textos», reorganized. One script for the five files (MODE: ref = today, a = the side list by area,
 * a2 = round 2, the MJRP's choice: A with its side list drawn as B's «Nesta área» index (dots, a joining line, name left, count right),
 * b = the areas in the Painel's menu with folded screens, c = the search first). The texts are the real dictionaries
 * (window.DATA.rows, written by build.mjs from public/js/i18n/{en,pt}/*.js); which texts wait, what is unsaved and the conflict are
 * the SCENARIO's, illustrative. Every option shows the same rows from the same model: the only axis is how one finds the screen.
 * URL: #s=<scenario>&bare=1 (bare: no strip, for the comparator).
 */
(function () {
  'use strict'
  var MODE = document.documentElement.dataset.mode
  var NEW = MODE !== 'ref'
  var ROWS = window.DATA.rows
  var EN = {}, PT = {}
  ROWS.forEach(function (r) { EN[r[0]] = r[1]; PT[r[0]] = r[2] })
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] }) }
  /** A text of the Painel itself, from pt/admin.js. */
  function T(key, vars) { var s = PT[key] === undefined ? key : PT[key]; for (var n in (vars || {})) s = s.split('{' + n + '}').join(vars[n]); return s }
  function TP(key, count, vars) { var v = { count: count }; for (var n in (vars || {})) v[n] = vars[n]; return T(key + (count === 1 ? '.one' : '.other'), v) }
  /** A text the agent proposes (not in the dictionaries yet): dashed underline, as in the other prototypes. */
  var P = function (s) { return '<u class="pp">' + s + '</u>' }

  // ----- the model: screens and areas -----
  var PANEL = {
    'p.frame': ['title', 'nav', 'who', 'shell', 'foot', 'switches', 'leave', 'noPermission', 'read'], 'p.overview': ['overview'], 'p.file': ['file'],
    'p.identity': ['identity', 'image'], 'p.tab': ['tab'], 'p.menu': ['menu'],
    'p.texts': ['texts', 'lang', 'tag', 'orphan', 'empty', 'site', 'invalid', 'warning', 'translate', 'screens'], 'p.save': ['bar', 'confirm', 'save', 'conflict'],
    'p.crate': ['crate'], 'p.recipes': ['recipes'], 'p.kit': ['kit', 'rich']
  }
  var PANEL_OF = {}
  Object.keys(PANEL).forEach(function (id) { PANEL[id].forEach(function (part) { PANEL_OF[part] = id }) })
  var PANEL_NAME = {
    'p.frame': 'Menu e moldura do Painel', 'p.overview': T('admin.overview.title'), 'p.file': T('admin.nav.file'), 'p.identity': T('admin.nav.identity'), 'p.tab': T('admin.nav.tab'),
    'p.menu': T('admin.nav.menu'), 'p.texts': T('admin.nav.texts'), 'p.save': 'Salvar, confirmar e conflito', 'p.crate': T('admin.nav.crate'), 'p.recipes': T('admin.nav.recipes'), 'p.kit': 'Editor e peças do Painel'
  }
  var PROPOSED = { 'p.frame': 1, 'p.save': 1, 'p.kit': 1 }
  function screenOf(key) { var parts = key.split('.'); return parts[0] === 'admin' ? (PANEL_OF[parts[1]] || 'p.frame') : parts[0] }
  var AREAS = [
    { id: 'app', name: 'Telas do app', say: 'na ordem do menu do app', screens: ['start', 'albums', 'blend', 'playlists', 'savedPlaylists', 'inventory', 'comingSoon'] },
    { id: 'export', name: 'Exportar', say: 'as janelas e os relatórios', screens: ['exportWindow', 'spotifyWindow', 'exportReport', 'appleReport'] },
    { id: 'common', name: 'Em todas as telas', say: 'o menu, os avisos e as peças comuns', screens: ['shell', 'notices', 'ask', 'ui'] },
    { id: 'panel', name: 'O Painel', say: 'os textos destas telas do próprio Painel', isNew: true, screens: Object.keys(PANEL) }
  ]
  var AREA_OF = {}
  AREAS.forEach(function (a) { a.screens.forEach(function (s) { AREA_OF[s] = a }) })
  var KEYS = {}, ORDER = []
  ROWS.forEach(function (r) {
    if (!NEW && r[0].indexOf('admin.') === 0) return // today the Painel's own texts are not in the list
    var s = screenOf(r[0]); if (!KEYS[s]) { KEYS[s] = []; ORDER.push(s) } KEYS[s].push(r[0])
  })
  var SCREENS = NEW ? [].concat.apply([], AREAS.map(function (a) { return a.screens })) : ORDER
  var ALL = [].concat.apply([], SCREENS.map(function (s) { return KEYS[s] }))
  var nameOf = function (s) { return s.indexOf('p.') === 0 ? PANEL_NAME[s] : T('admin.screens.' + s) }
  var nameHtml = function (s) { return PROPOSED[s] ? P(esc(nameOf(s))) : esc(nameOf(s)) }
  /** One owner per text (F101 REQ-03): these have a screen of their own in the Painel; Textos shows them and sends there. */
  var OWNED = { 'shell.phone.tabStart': 'menu', 'shell.phone.tabAlbums': 'menu', 'shell.phone.tabBlend': 'menu', 'shell.phone.tabPlaylists': 'menu', 'shell.phone.tabInventory': 'menu', 'shell.tab.title': 'tab', 'shell.logo.title': 'identity', 'shell.phone.appName': 'identity' }
  var NOTE = {
    shell: 'Oito textos daqui têm tela própria no Painel: o nome do app (<b>Identidade e marca</b>), o título da aba (<b>Ícone e aba</b>) e os cinco nomes do menu (<b>Topo e menu</b>). Aparecem aqui para a busca achar; mudam lá.',
    'p.menu': 'Os rótulos e as dicas da tela <b>Topo e menu</b> do Painel. Os nomes do menu do app estão em <b>Menu e moldura</b>.',
    'p.texts': 'Os textos desta tela que você está usando: os nomes das telas, a busca, as etiquetas e os avisos.'
  }

  // ----- the scenarios -----
  var SCENARIOS = [
    ['today', 'Hoje · 2 aguardam você, em Avisos'], ['waiting', 'Muitos aguardam você · 5 telas'], ['only', 'Só os que aguardam você'], ['only-none', 'Só os que aguardam você · nada aguarda'],
    ['search', 'Busca · «playlist»'], ['search-none', 'Busca · nenhum texto'], ['menu', 'Um nome do menu do app'], ['panel', 'Um texto do próprio Painel'],
    ['edit', 'Editando · 2 mudanças não salvas'], ['confirm', 'Confirmar o que vai ao ar'], ['conflict', 'Conflito · mudou noutro aparelho'], ['reading', 'Lendo o que está publicado'], ['failed', 'A leitura falhou']
  ]
  var S
  function take(screen, n, from) { return (KEYS[screen] || []).slice(from || 0, (from || 0) + n) }
  function start(id) {
    var s = { id: id, screen: 'albums', area: 'app', query: '', only: false, open: null, picked: {}, pending: {}, edits: {}, save: null, gate: null, view: 'home', secs: {}, fold: {}, limit: {}, drawer: false, sheet: false, toast: '' }
    var wait = function (keys) { keys.forEach(function (k) { s.pending[k] = 1 }) }
    if (id !== 'only-none') wait(take('notices', 2, 3))
    if (id === 'waiting' || id === 'only') { wait(take('albums', 6, 10)); wait(take('inventory', 9, 40)); wait(take('start', 12, 5)); if (NEW) wait(take('p.recipes', 12, 20)); else wait(take('ui', 12, 20)) }
    if (id === 'today' || id === 'waiting') s.screen = id === 'waiting' ? 'start' : 'albums'
    if (id === 'only' || id === 'only-none') { s.only = true; s.screen = 'notices' }
    if (id === 'search') s.query = 'playlist'
    if (id === 'search-none') s.query = 'xilofone'
    if (id === 'menu') { s.screen = 'shell'; s.query = NEW ? '' : '' }
    if (id === 'panel') { if (NEW) s.screen = 'p.save'; else s.query = 'Salvar e pôr no ar' }
    if (id === 'edit' || id === 'confirm' || id === 'conflict') {
      s.screen = 'notices'; var k = take('notices', 2, 0)
      s.edits[k[0]] = { pt: PT[k[0]] + ' Tente de novo.' }; s.edits[k[1]] = { en: EN[k[1]] + ' Please retry.' }
      s.open = k[0]; s.save = id === 'edit' ? null : id
    }
    if (id === 'reading' || id === 'failed') s.gate = id
    s.area = (AREA_OF[s.screen] || AREAS[0]).id
    s.secs[s.screen] = 1
    if (MODE === 'c' && ['today', 'waiting', 'reading', 'failed'].indexOf(id) < 0) s.view = 'screen'
    return s
  }

  // ----- the questions the screen asks of the model -----
  var val = function (key, loc) { var e = S.edits[key]; return e && e[loc] !== undefined ? e[loc] : (loc === 'en' ? EN : PT)[key] }
  var changed = function (key, loc) { var e = S.edits[key]; return Boolean(e && e[loc] !== undefined && e[loc] !== (loc === 'en' ? EN : PT)[key]) }
  var unsaved = function () { return Object.keys(S.edits).filter(function (k) { return changed(k, 'en') || changed(k, 'pt') }) }
  var waitingIn = function (screen) { return (KEYS[screen] || []).filter(function (k) { return S.pending[k] }) }
  var waitingAll = function () { return ALL.filter(function (k) { return S.pending[k] }) }
  var hit = function (key, q) { return key.toLowerCase().indexOf(q) >= 0 || val(key, 'en').toLowerCase().indexOf(q) >= 0 || val(key, 'pt').toLowerCase().indexOf(q) >= 0 }
  var q = function () { return S.query.trim().toLowerCase() }
  /** The keys of a list across the screens (the search, or only what waits), by screen. */
  function found() {
    var query = q(), out = []
    SCREENS.forEach(function (s) {
      var keys = KEYS[s].filter(function (k) { return query ? hit(k, query) : S.pending[k] })
      if (keys.length) out.push({ screen: s, keys: keys })
    })
    return out
  }
  var across = function () { return NEW && (q() || S.only) }

  // ----- the pieces -----
  function tags(key) {
    var out = ''
    var w = S.pending[key], u = changed(key, 'en') || changed(key, 'pt')
    if (NEW && OWNED[key]) out += '<span class="ak-badge maybe">' + P('muda em ' + esc(T('admin.nav.' + OWNED[key]))) + '</span>'
    if (w) out += '<span class="ak-badge new">' + esc(T('admin.tag.pending')) + '</span>'
    if (u) out += '<span class="ak-badge accent">' + esc(T('admin.tag.unsaved')) + '</span>'
    if (!w && !u) out += '<span class="ak-badge">' + esc(T('admin.tag.live')) + '</span>'
    return '<div class="cms-tags">' + out + '</div>'
  }
  function field(key, loc) {
    var id = 'f-' + key + '-' + loc, other = loc === 'en' ? 'pt' : 'en'
    return '<div class="cms-field"><label class="ak-lb" for="' + esc(id) + '">' + esc(T('admin.lang.' + loc)) + '</label>' +
      '<input class="ak-input' + (changed(key, loc) ? ' changed' : '') + '" id="' + esc(id) + '" data-edit="' + esc(key) + '" data-loc="' + loc + '" value="' + esc(val(key, loc)) + '" autocomplete="off">' +
      '<button type="button" class="ak-btn sm" style="justify-self:start" data-do="translate" data-key="' + esc(key) + '" data-loc="' + loc + '">' + esc(T('admin.kit.translate.from', { language: T('admin.lang.' + other).toLowerCase() })) + '</button></div>'
  }
  function row(key) {
    var w = S.pending[key], open = S.open === key, owned = NEW && OWNED[key]
    var cells = ['en', 'pt'].map(function (loc) {
      return '<div class="cms-cell' + (changed(key, loc) ? ' ch' : '') + '"><span class="cms-lbl">' + esc(T('admin.lang.' + loc)) + '</span><span class="cms-text">' + esc(val(key, loc)) + '</span>' + (loc === 'pt' ? tags(key) : '') + '</div>'
    }).join('')
    var acts = (w ? '<button type="button" class="ak-btn sm" data-do="approve" data-key="' + esc(key) + '">' + esc(T('admin.texts.approveOne')) + '</button>' : '') +
      (owned ? '<button type="button" class="ak-btn sm" data-do="leave" data-to="' + OWNED[key] + '">' + P('Abrir ' + esc(T('admin.nav.' + OWNED[key])) + ' →') + '</button>'
        : '<button type="button" class="ak-btn sm" data-do="edit" data-key="' + esc(key) + '" aria-expanded="' + open + '">' + esc(T(open ? 'admin.texts.close' : 'admin.texts.edit')) + '</button>')
    return '<div class="cms-row' + (open ? ' is-edit' : '') + (owned ? ' owned' : '') + '" data-key="' + esc(key) + '">' +
      '<div class="cms-chk">' + (w ? '<label><input type="checkbox" data-pick="' + esc(key) + '"' + (S.picked[key] ? ' checked' : '') + ' aria-label="' + esc(T('admin.texts.select', { key: key })) + '"></label>' : '') + '</div>' +
      '<div class="cms-key">' + esc(key) + '</div>' + cells + '<div class="cms-row-acts">' + acts + '</div>' +
      (open && !owned ? '<div class="cms-editor">' + field(key, 'en') + field(key, 'pt') + '</div>' : '') + '</div>'
  }
  function rows(keys, id, step) {
    var limit = S.limit[id] || step, shown = keys.slice(0, limit), rest = keys.length - shown.length
    return '<div class="cms-rows">' + shown.map(row).join('') +
      (rest > 0 ? '<button type="button" class="ak-btn tx-more" data-do="more" data-id="' + esc(id) + '" data-step="' + step + '">' + P('Ver mais ' + Math.min(rest, step) + ' · faltam ' + rest) + '</button>' : '') + '</div>'
  }
  function bulk(screen) {
    var waiting = waitingIn(screen); if (!waiting.length) return ''
    var picked = waiting.filter(function (k) { return S.picked[k] }).length
    return '<div class="cms-bulk"><span>' + esc(TP('admin.texts.bulk', waiting.length)) + '</span>' +
      '<button type="button" class="ak-btn sm" data-do="approve-picked" data-screen="' + screen + '"' + (picked ? '' : ' disabled') + '>' + esc(T('admin.texts.approveSelected', { count: picked })) + '</button>' +
      '<button type="button" class="ak-btn sm" data-do="approve-screen" data-screen="' + screen + '">' + esc(T('admin.texts.approveScreen')) + '</button></div>'
  }
  function count(screen, cls) {
    var w = waitingIn(screen).length
    return (w ? '<span class="cms-n" title="' + esc(T('admin.tag.pending')) + '">' + w + '</span>' : '') + '<span class="' + (cls || 'tx-c') + '">' + KEYS[screen].length + '</span>'
  }
  var areaCount = function (a) { return a.screens.reduce(function (n, s) { return n + KEYS[s].length }, 0) }
  var areaWaiting = function (a) { return a.screens.reduce(function (n, s) { return n + waitingIn(s).length }, 0) }
  var newTag = function (a) { return a.isNew ? ' <span class="ak-badge accent">' + P('novo') + '</span>' : '' }

  function message() {
    var keys = unsaved()
    if (S.save === 'confirm') {
      return '<div class="cms-msg conf" role="alertdialog" aria-label="' + esc(T('admin.confirm.label')) + '"><b>' + esc(TP('admin.confirm.title', keys.length)) + '</b><span class="cms-keys">' + esc(keys.join(' · ')) + '</span>' +
        '<span class="cms-soft">' + esc(T('admin.confirm.note')) + '</span><div class="cms-acts"><button type="button" class="ak-btn pri" data-do="confirm">' + esc(T('admin.confirm.go')) + '</button><button type="button" class="ak-btn" data-do="back">' + esc(T('admin.confirm.back')) + '</button></div></div>'
    }
    if (S.save === 'conflict') {
      var k = keys[0]
      return '<div class="cms-msg conf" role="alert"><b>' + esc(T('admin.conflict.title')) + '</b><div class="cms-conflict"><span class="cms-soft">' + esc(k) + ' · ' + esc(T('admin.lang.pt')) + '</span><div class="cms-conflict-grid">' +
        '<div><small>' + esc(T('admin.conflict.loaded')) + '</small>' + esc(PT[k]) + '</div><div><small>' + esc(T('admin.conflict.other')) + '</small>' + esc(PT[k]) + ' Espere um instante.</div><div><small>' + esc(T('admin.conflict.yours')) + '</small>' + esc(val(k, 'pt')) + '</div></div></div>' +
        '<div class="cms-acts"><button type="button" class="ak-btn" data-do="resolve">' + esc(T('admin.conflict.mine')) + '</button><button type="button" class="ak-btn" data-do="resolve-theirs">' + esc(T('admin.conflict.theirs')) + '</button></div></div>'
    }
    if (S.save && S.save.said) return '<div class="cms-msg ok" role="status">✓ ' + esc(S.save.said) + '</div>'
    return ''
  }
  function siteLine() { return '<p class="cms-site"><span class="cms-soft">' + esc(T('admin.site.label')) + ':</span> <b>' + esc(T('admin.site.published')) + '</b></p>' }
  function tools(big) {
    var total = NEW ? waitingAll().length : waitingIn(S.screen).length
    var input = '<input id="q" type="search" class="ak-input" placeholder="' + esc(T('admin.texts.search')) + '" value="' + esc(S.query) + '" autocomplete="off">'
    var only = '<label class="cms-only"><input type="checkbox" data-do="only"' + (S.only ? ' checked' : '') + '> ' + esc(T('admin.texts.onlyPending', { count: total })) + '</label>'
    if (big) return '<div class="tx-hero"><label for="q">' + P('Ache um texto pela palavra que aparece na tela') + '</label>' + input + '<p class="ak-hint">' + esc(T('admin.empty.search.body')) + '</p></div>'
    return '<div class="cms-tools"><label class="vh" for="q">' + esc(T('admin.texts.search')) + '</label>' + input + only + '</div>'
  }
  function empty() {
    if (q()) return '<div class="cms-empty"><b>' + esc(T('admin.empty.search.title', { query: S.query.trim() })) + '</b>' + esc(T('admin.empty.search.body')) + '<button type="button" class="cms-lnk" data-do="clear">' + esc(T('admin.empty.search.clear')) + '</button></div>'
    return '<div class="cms-empty"><b>' + (NEW ? P('Nada aguardando você.') : esc(T('admin.empty.pending.title'))) + '</b>' + (NEW ? P('Todos os textos em português já foram aprovados.') : esc(T('admin.empty.pending.body'))) + '<button type="button" class="cms-lnk" data-do="show-all">' + esc(T('admin.empty.pending.showAll')) + '</button></div>'
  }
  /** One screen, open: its head, the note of who owns what, the batch approval, its rows. */
  function screenView(screen, bare) {
    var a = AREA_OF[screen], w = waitingIn(screen).length, n = KEYS[screen].length
    var head = bare ? '' : '<div class="tx-head"><h2>' + nameHtml(screen) + '</h2><p>' + esc(a.name) + ' · ' + P(n + (n === 1 ? ' texto' : ' textos')) + (w ? ' · <b>' + P(w + (w === 1 ? ' aguarda você' : ' aguardam você')) + '</b>' : '') + '</p></div>'
    return head + (NOTE[screen] ? '<p class="tx-note">' + P(NOTE[screen]) + '</p>' : '') + bulk(screen) + rows(KEYS[screen], 's:' + screen, 30)
  }
  /** The search, or only what waits, across the screens: one group per screen, in the order of the areas. */
  function groups() {
    var list = found(); if (!list.length) return empty()
    var total = list.reduce(function (n, g) { return n + g.keys.length }, 0), query = q()
    var sum = query ? total + (total === 1 ? ' texto' : ' textos') + ' com «' + esc(S.query.trim()) + '», em ' + list.length + (list.length === 1 ? ' tela' : ' telas')
      : total + (total === 1 ? ' texto aguarda' : ' textos aguardam') + ' você, em ' + list.length + (list.length === 1 ? ' tela' : ' telas')
    return '<p class="tx-sum">' + P('<b>' + sum + '</b>') + '</p>' + list.map(function (g) {
      var pend = g.keys.filter(function (k) { return S.pending[k] }), picked = pend.filter(function (k) { return S.picked[k] }).length
      return '<section class="tx-g" id="g-' + g.screen + '"><div class="tx-gh"><h3>' + nameHtml(g.screen) + '</h3><span class="tx-c">' + esc(AREA_OF[g.screen].name) + ' · ' + g.keys.length + ' de ' + KEYS[g.screen].length + '</span>' +
        (pend.length ? '<button type="button" class="ak-btn sm" data-do="approve-picked" data-screen="' + g.screen + '"' + (picked ? '' : ' disabled') + '>' + esc(T('admin.texts.approveSelected', { count: picked })) + '</button><button type="button" class="ak-btn sm" data-do="approve-screen" data-screen="' + g.screen + '">' + esc(T('admin.texts.approveScreen')) + '</button>' : '') +
        '<button type="button" class="ak-btn sm" data-do="go" data-screen="' + g.screen + '">' + P('Abrir a tela') + '</button></div>' + rows(g.keys, 'g:' + g.screen, 6) + '</section>'
    }).join('')
  }
  /** The screens grouped by area, with the count of each (option A; the sheet of the phone). */
  function list(whole) {
    var IX = MODE === 'a2' // round 2: the same list, drawn as the index of B (one block per area, its screens as dots on a line)
    var hits = {}; if (across()) found().forEach(function (g) { hits[g.screen] = g.keys.length })
    return '<nav class="tx-list' + (IX ? ' ix' : '') + '" aria-label="' + esc(T('admin.texts.screens')) + '"><p class="tx-legend">' + (across() ? P('à direita, quantos textos a lista de agora achou em cada tela') : P('à direita, quantos textos a tela tem · <span class="cms-n">2</span> quantos aguardam você')) + '</p>' +
      AREAS.map(function (a) {
        // an area is open when it holds the screen on view, something that waits, or a hit; the others fold to one line (the whole list fits the window)
        var w = areaWaiting(a), any = a.screens.some(function (s) { return hits[s] })
        var open = whole || (S.fold[a.id] !== undefined ? !S.fold[a.id] : across() ? any : a.id === AREA_OF[S.screen].id || w > 0)
        var head = '<button type="button" class="tx-fold" data-do="fold" data-area="' + a.id + '" data-open="' + (open ? 1 : 0) + '" aria-expanded="' + open + '"><span>' + P(esc(a.name)) + newTag(a) + '</span>' +
          (open || across() ? '' : (w ? '<span class="cms-n">' + w + '</span>' : '') + '<span class="tx-c">' + areaCount(a) + '</span>') + '<i aria-hidden="true">' + (open ? '▾' : '▸') + '</i></button>'
        var items = a.screens.map(function (s) {
          var cur = !across() && s === S.screen
          var side = across() ? '<span class="tx-c">' + (hits[s] || 0) + '</span>' : count(s)
          return '<button type="button" data-do="' + (across() ? 'jump' : 'go') + '" data-screen="' + s + '"' + (cur ? ' aria-current="true"' : '') + (across() && !hits[s] ? ' class="dim"' : '') + '><span>' + nameHtml(s) + '</span>' + side + '</button>'
        })
        if (IX) return head + (open ? '<ol class="tx-ix">' + items.map(function (b) { return '<li>' + b + '</li>' }).join('') + '</ol>' : '')
        return head + (open ? items.join('') : '')
      }).join('') + '</nav>'
  }

  // ----- the four bodies -----
  function bodyRef() {
    var chips = '<div class="cms-screens" role="group" aria-label="' + esc(T('admin.texts.screens')) + '">' + SCREENS.map(function (s) {
      var w = waitingIn(s).length
      return '<button type="button" class="cms-chip" data-do="go" data-screen="' + s + '" aria-pressed="' + (!q() && s === S.screen) + '">' + esc(nameOf(s)) + (w ? '<span class="cms-n">' + w + '</span>' : '') + '</button>'
    }).join('') + '</div>'
    var query = q()
    var keys = ALL.filter(function (k) { return query ? hit(k, query) : screenOf(k) === S.screen && (!S.only || S.pending[k]) })
    return siteLine() + message() + chips + tools() + (query ? '' : bulk(S.screen)) + '<div class="cms-rows">' + keys.map(row).join('') + '</div>' + (keys.length ? '' : empty())
  }
  function bodyA() {
    var a = AREA_OF[S.screen]
    var pick = '<button type="button" class="tx-pick" data-do="sheet"><span><small>' + P('Tela · ' + esc(a.name)) + '</small><b>' + nameHtml(S.screen) + '</b></span>' + count(S.screen) + '<span aria-hidden="true">▾</span></button>'
    var sheet = S.sheet ? '<div class="tx-sheet" data-do="sheet-close"><div class="tx-sheet-in" role="dialog" aria-label="' + esc(T('admin.texts.screens')) + '"><div class="tx-sheet-h">' + P('Escolha a tela') + '<button type="button" class="ak-btn" data-do="sheet-close" style="min-height:44px">' + esc(T('admin.texts.close')) + '</button></div>' + list(true) + '</div></div>' : ''
    return siteLine() + message() + tools() + '<div class="tx-split">' + list() + '<div class="tx-body">' + (across() ? groups() : pick + screenView(S.screen)) + '</div></div>' + sheet
  }
  function bodyB() {
    if (across()) return siteLine() + message() + tools() + groups()
    var a = AREAS.filter(function (x) { return x.id === S.area })[0]
    var chips = '<div class="tx-areas" role="group" aria-label="Área">' + AREAS.map(function (x) { var w = areaWaiting(x); return '<button type="button" class="cms-chip" data-do="area" data-area="' + x.id + '" aria-pressed="' + (x.id === a.id) + '">' + esc(x.name) + (w ? '<span class="cms-n">' + w + '</span>' : '') + '</button>' }).join('') + '</div>'
    var index = '<nav class="ak-ix" aria-label="Nesta área"><p class="ak-ix-h">' + P('Nesta área') + '</p><ol>' + a.screens.map(function (s) {
      return '<li><a data-do="sec-go" data-screen="' + s + '"' + (S.secs[s] ? ' aria-current="location"' : '') + '><span>' + nameHtml(s) + '</span><span class="tx-c">' + KEYS[s].length + '</span></a></li>'
    }).join('') + '</ol></nav>'
    var secs = a.screens.map(function (s) {
      var open = Boolean(S.secs[s])
      return '<section class="tx-sec" id="sec-' + s + '"><button type="button" data-do="sec" data-screen="' + s + '" aria-expanded="' + open + '"><i aria-hidden="true">' + (open ? '▾' : '▸') + '</i><b>' + nameHtml(s) + '</b>' + count(s) + '</button>' +
        (open ? '<div class="tx-sec-in">' + screenView(s, true) + '</div>' : '') + '</section>'
    }).join('')
    var w = areaWaiting(a), n = areaCount(a)
    return siteLine() + message() + tools() + chips + '<div class="tx-head"><h2>' + P(esc(a.name)) + newTag(a) + '</h2><p>' + P(esc(a.say) + ' · ' + a.screens.length + ' telas · ' + n + ' textos') + (w ? ' · <b>' + P(w + (w === 1 ? ' aguarda você' : ' aguardam você')) + '</b>' : '') + '</p></div>' +
      '<div class="ak-ix-wrap">' + index + '<div class="ak-ix-body">' + secs + '</div></div>'
  }
  function bodyC() {
    if (across()) return siteLine() + message() + '<p class="tx-crumb"><button type="button" class="cms-lnk" data-do="home">' + P('← Todas as telas') + '</button></p>' + tools() + groups()
    if (S.view === 'screen') {
      return siteLine() + message() + '<p class="tx-crumb"><button type="button" class="cms-lnk" data-do="home">' + P('← Todas as telas') + '</button><span>' + esc(T('admin.nav.texts')) + ' › ' + esc(AREA_OF[S.screen].name) + ' › ' + esc(nameOf(S.screen)) + '</span></p>' + tools() + screenView(S.screen)
    }
    var w = waitingAll().length, where = SCREENS.filter(function (s) { return waitingIn(s).length }).map(nameOf).join(', ')
    var wait = w ? '<div class="tx-wait"><div><small>' + esc(T('admin.overview.waiting.title')) + '</small><strong>' + esc(TP('admin.overview.waiting.texts', w)) + '</strong><p class="ak-hint">' + P('Em: ' + esc(where)) + '</p></div><button type="button" class="ak-btn pri" data-do="only-on">' + P('Ver ' + (w === 1 ? 'o que aguarda' : 'os ' + w + ' que aguardam')) + '</button></div>'
      : '<div class="tx-wait" style="border-color:var(--ak-line)"><div><small>' + esc(T('admin.overview.waiting.title')) + '</small><p>' + esc(T('admin.overview.waiting.none')) + '</p></div></div>'
    var map = '<div class="tx-map">' + AREAS.map(function (a) {
      return '<section class="tx-area"><h3>' + P(esc(a.name)) + newTag(a) + '<span class="tx-c">' + areaCount(a) + P(' textos') + '</span></h3>' + a.screens.map(function (s) {
        return '<button type="button" data-do="go" data-screen="' + s + '"><span>' + nameHtml(s) + '</span>' + count(s) + '<span aria-hidden="true" class="cms-soft">›</span></button>'
      }).join('') + '</section>'
    }).join('') + '</div>'
    return siteLine() + message() + tools(true) + wait + '<p class="ak-ix-h" style="margin:4px 0 -4px">' + P('Ou vá pela tela') + '</p>' + map
  }

  // ----- the shell -----
  function side() {
    var total = waitingAll().length
    var item = function (id, name) {
      if (id !== 'texts') return '<a data-do="leave" data-to="' + id + '">' + esc(name) + '</a>'
      var sub = MODE === 'b' ? '<div class="ak-sub">' + AREAS.map(function (a) { var w = areaWaiting(a); return '<a data-do="area" data-area="' + a.id + '"' + (!across() && a.id === S.area ? ' aria-current="page"' : '') + '>' + P(esc(a.name)) + (w ? '<span class="cms-n">' + w + '</span>' : '') + '</a>' }).join('') + '</div>' : ''
      return '<a aria-current="page" data-do="texts">' + esc(name) + (total ? '<span class="cms-n" title="' + esc(T('admin.tag.pending')) + '">' + total + '</span>' : '') + '</a>' + sub
    }
    return '<aside class="ak-side"><div class="ak-logo"><b>' + esc(T('admin.shell.brand')) + '</b><small>' + esc(T('admin.shell.small')) + ' · mjrp-playlist-generator.web.app</small></div><div class="ak-group">' + esc(T('admin.shell.group')) + '</div>' +
      '<nav class="ak-nav" aria-label="' + esc(T('admin.nav.label')) + '">' + item('overview', T('admin.overview.title')) + ['file', 'identity', 'tab', 'menu', 'texts', 'crate', 'recipes'].map(function (id) { return item(id, T('admin.nav.' + id)) }).join('') +
      '<span class="off">' + esc(T('admin.nav.switches')) + '</span></nav>' +
      '<div class="ak-side-end"><div class="ak-who"><span class="ak-avatar">M</span><span><b>' + esc(T('admin.who.you')) + '</b><small>' + esc(T('admin.who.role')) + '</small></span></div><a data-do="leave" data-to="site">' + esc(T('admin.foot.site')) + '</a><a data-do="leave" data-to="out">' + esc(T('admin.foot.signOut')) + '</a></div></aside>'
  }
  function top() {
    var n = unsaved().length, held = S.save === 'confirm' || S.save === 'conflict'
    var lead = MODE === 'ref' ? esc(T('admin.texts.lead')) : P('Ache a tela pela área, veja o inglês e o português lado a lado e mude o que quiser. Salvar põe no ar na hora, depois de você confirmar o que vai.')
    return '<header class="ak-top"><button type="button" class="ak-btn ak-menu-btn" data-do="drawer">☰ Menu</button><h1>' + esc(T('admin.texts.title')) + '<small>' + lead + '</small></h1>' +
      '<div class="cms-bar' + (n ? ' has' : '') + '"><div class="cms-bar-info" aria-live="polite"><b>' + esc(n ? TP('admin.bar.unsaved', n) : T('admin.bar.saved')) + '</b></div><div class="cms-acts">' +
      '<button type="button" class="ak-btn" data-do="discard"' + (n ? '' : ' disabled') + '>' + esc(T('admin.bar.discard')) + '</button><button type="button" class="ak-btn pri" data-do="save"' + (n && !held ? '' : ' disabled') + '>' + esc(T('admin.bar.save')) + '</button></div></div></header>'
  }
  function gate() {
    if (S.gate === 'reading') return '<div class="ak-notice" role="status">' + esc(T('admin.read.reading')) + '</div>'
    return '<div class="ak-notice err" role="alert">' + esc(T('admin.read.failed')) + '<button type="button" class="ak-btn" data-do="reread">' + esc(T('admin.read.retry')) + '</button></div>'
  }
  var BODY = { ref: bodyRef, a: bodyA, a2: bodyA, b: bodyB, c: bodyC }
  var NAME = { ref: 'Referência · Textos de hoje', a: 'Opção A · lista ao lado, por área', a2: 'Opção A2 · a lista ao lado no formato do índice da B', b: 'Opção B · áreas no menu, telas dobradas', c: 'Opção C · busca primeiro' }
  var shownScreen = null
  /** A2: the side list never passes the bottom of the window, wherever the page is scrolled (it sticks at 92 px). */
  function fit() { var l = document.querySelector('.tx-split>.tx-list.ix'); if (l) l.style.maxHeight = Math.max(200, window.innerHeight - Math.max(92, l.getBoundingClientRect().top) - 16) + 'px' }
  window.addEventListener('scroll', fit, { passive: true }); window.addEventListener('resize', fit)
  function render() {
    var active = document.activeElement, keep = active && active.id ? { id: active.id, at: active.selectionStart } : null
    var was = document.querySelector('.tx-split>.tx-list.ix'), at = was ? was.scrollTop : null
    var strip = '<div class="proto"><b>' + NAME[MODE] + '</b><label>Cenário <select id="scn">' + SCENARIOS.map(function (s) { return '<option value="' + s[0] + '"' + (s[0] === S.id ? ' selected' : '') + '>' + s[1] + '</option>' }).join('') + '</select></label>' +
      '<span>Textos reais dos dicionários; o que aguarda e o que mudou é do cenário. <u>Sublinhado tracejado</u>: texto proposto pelo agente.</span></div>'
    document.getElementById('app').innerHTML = strip + '<div class="ak' + (S.drawer ? ' drawer' : '') + '" data-admin-skin="albumblender"' + (NEW ? ' data-new' : '') + '>' + side() +
      '<div class="ak-main">' + top() + '<main class="ak-pad">' + (S.gate ? gate() : BODY[MODE]()) + '</main></div>' + (S.toast ? '<div class="tx-toast" role="status">' + esc(S.toast) + '</div>' : '') + '</div>'
    // A2: the side list keeps its place between renders, and brings the screen on view into sight when the screen changes
    var now = document.querySelector('.tx-split>.tx-list.ix')
    if (now) {
      fit()
      var cur = now.querySelector('[aria-current="true"]')
      if (at !== null && shownScreen === S.screen) now.scrollTop = at
      else if (cur && now.scrollHeight > now.clientHeight) now.scrollTop = Math.max(0, cur.getBoundingClientRect().top - now.getBoundingClientRect().top + now.scrollTop - now.clientHeight / 3)
      shownScreen = S.screen
    }
    if (keep) { var el = document.getElementById(keep.id); if (el) { el.focus(); try { el.setSelectionRange(keep.at, keep.at) } catch (e) { /* not a text field */ } } }
  }
  var toastTimer
  function toast(text) { S.toast = text; clearTimeout(toastTimer); toastTimer = setTimeout(function () { S.toast = ''; render() }, 2600) }
  function approve(keys) {
    keys.forEach(function (k) { delete S.pending[k]; delete S.picked[k] })
    S.save = { said: TP('admin.save.approved', keys.length) }
  }
  function go(screen) { S.query = ''; S.only = false; S.screen = screen; S.area = AREA_OF[screen] ? AREA_OF[screen].id : S.area; S.secs = {}; S.secs[screen] = 1; S.fold = {}; S.view = 'screen'; S.sheet = false; S.drawer = false; S.open = null }
  var PLACE = { overview: T('admin.overview.title'), site: 'o site', out: 'a saída da conta' }

  document.addEventListener('click', function (event) {
    var el = event.target.closest('[data-do]'); if (!el) return
    var act = el.dataset.act || el.dataset.do, d = el.dataset
    if (act === 'only') return // the change event handles it
    if (act === 'sheet-close' && event.target.closest('.tx-sheet-in') && !event.target.closest('button[data-do="sheet-close"]')) return
    if (act === 'go') { go(d.screen); window.scrollTo(0, 0) }
    else if (act === 'jump') { S.sheet = false; render(); var g = document.getElementById('g-' + d.screen); if (g) g.scrollIntoView({ block: 'start' }); return }
    else if (act === 'area') { S.query = ''; S.only = false; S.area = d.area; S.drawer = false; S.secs = {}; var first = AREAS.filter(function (a) { return a.id === d.area })[0].screens; S.secs[first.filter(function (s) { return waitingIn(s).length })[0] || first[0]] = 1 }
    else if (act === 'fold') { S.fold[d.area] = d.open === '1' }
    else if (act === 'sec') { if (S.secs[d.screen]) delete S.secs[d.screen]; else S.secs[d.screen] = 1 }
    else if (act === 'sec-go') { S.secs[d.screen] = 1; render(); var sec = document.getElementById('sec-' + d.screen); if (sec) sec.scrollIntoView({ block: 'start' }); return }
    else if (act === 'home' || act === 'texts') { S.query = ''; S.only = false; S.view = 'home'; S.drawer = false }
    else if (act === 'only-on') { S.only = true }
    else if (act === 'show-all') { S.only = false }
    else if (act === 'clear') { S.query = '' }
    else if (act === 'more') { S.limit[d.id] = (S.limit[d.id] || Number(d.step)) + Number(d.step) * 2 }
    else if (act === 'edit') { S.open = S.open === d.key ? null : d.key }
    else if (act === 'approve') approve([d.key])
    else if (act === 'approve-screen') approve(waitingIn(d.screen))
    else if (act === 'approve-picked') approve(waitingIn(d.screen).filter(function (k) { return S.picked[k] }))
    else if (act === 'discard') { S.edits = {}; S.save = null }
    else if (act === 'save') S.save = 'confirm'
    else if (act === 'back') S.save = null
    else if (act === 'confirm' || act === 'resolve') { var n = unsaved(); n.forEach(function (k) { if (S.edits[k].en !== undefined) EN[k] = S.edits[k].en; if (S.edits[k].pt !== undefined) PT[k] = S.edits[k].pt }); S.edits = {}; S.save = { said: TP('admin.save.saved', n.length) } }
    else if (act === 'resolve-theirs') { S.edits = {}; S.save = null }
    else if (act === 'reread') S.gate = null
    else if (act === 'drawer') S.drawer = !S.drawer
    else if (act === 'sheet') S.sheet = true
    else if (act === 'sheet-close') S.sheet = false
    else if (act === 'translate') toast('Neste protótipo a tradução não roda: no Painel ela propõe o texto e você revisa.')
    else if (act === 'leave') { S.drawer = false; toast('Fora deste protótipo: ' + (PLACE[d.to] || T('admin.nav.' + d.to)) + '.') }
    render()
  })
  document.addEventListener('click', function (event) { if (S.drawer && !event.target.closest('.ak-side') && !event.target.closest('[data-do="drawer"]')) { S.drawer = false; render() } }, true)
  document.addEventListener('input', function (event) {
    var el = event.target
    if (el.id === 'q') { S.query = el.value; if (MODE === 'c' && !el.value) S.view = S.view; render() }
    else if (el.dataset.edit) { (S.edits[el.dataset.edit] = S.edits[el.dataset.edit] || {})[el.dataset.loc] = el.value; if (S.save && S.save.said) S.save = null; render() }
  })
  document.addEventListener('change', function (event) {
    var el = event.target
    if (el.id === 'scn') { location.hash = 's=' + el.value + (document.body.classList.contains('bare') ? '&bare=1' : '') }
    else if (el.dataset.do === 'only') { S.only = el.checked; render() }
    else if (el.dataset.pick) { if (el.checked) S.picked[el.dataset.pick] = 1; else delete S.picked[el.dataset.pick]; render() }
  })
  document.addEventListener('keydown', function (event) { if (event.key === 'Escape' && (S.sheet || S.drawer)) { S.sheet = false; S.drawer = false; render() } })
  function boot() {
    var args = {}; location.hash.replace(/^#/, '').split('&').forEach(function (pair) { var kv = pair.split('='); if (kv[0]) args[kv[0]] = kv[1] || '1' })
    document.body.classList.toggle('bare', Boolean(args.bare))
    var id = SCENARIOS.some(function (s) { return s[0] === args.s }) ? args.s : 'today'
    // the dictionaries are read again from the data, so a scenario never inherits the «saved» edits of the one before
    ROWS.forEach(function (r) { EN[r[0]] = r[1]; PT[r[0]] = r[2] })
    S = start(id); render(); window.scrollTo(0, 0)
  }
  window.addEventListener('hashchange', boot)
  boot()
})()
