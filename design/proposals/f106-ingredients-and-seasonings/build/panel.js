/*
 * F106 · «base e ajuste»: the Panel's side, drawn ON TOP of F103's approved option C (the two tabs). This file is F103's script
 * (design/proposals/f103-recipe-screen/build/app.js) with what F106 changes marked `F106`: the rule in bold in the head of the section,
 * the tab «Ingredientes e temperos» split into the two groups (four questions each, in the order of the rule), the words that follow the
 * source and the priority of the recipe, the start that follows the block, and the builder's blocks in the two groups.
 * The original head of F103 follows.
 *
 * F103 · the screen of a recipe, with the settings apart from the texts. One script for the four files (MODE: ref = today,
 * a = the two groups as two stacked sections, b = the two groups side by side, c = the two groups as two tabs).
 * The texts are the real dictionaries and the recipes are the six of the code (window.DATA, written by build.mjs from the source);
 * what is unsaved, saved or invalid is the SCENARIO's. Every option shows the same fields from the same model: the only axis is
 * how far apart the two groups stand. The options draw the locks as F102 leaves them (none, but on «mjrp-balanced-cascade»);
 * the reference draws today's.
 * URL: #s=<scenario>&bare=1 (bare: no strip, for the comparator).
 */
(function () {
  'use strict'
  var MODE = document.documentElement.dataset.mode
  var NEW = MODE !== 'ref'
  // round 2 (MJRP, 2026-11-30: «vi que os labels dos blocos não estão seguindo minha nomenclatura definida, gostaria que arrumasse isso»):
  // no label of today is left beside his six questions: the summary of the blocks, the options of the skip, the two sliders of block 5
  var V2 = document.documentElement.dataset.v === '2'
  var D = window.DATA
  var PT = D.pt
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] }) }
  function T(key, vars) { var s = PT[key] === undefined ? key : PT[key]; for (var n in (vars || {})) s = s.split('{' + n + '}').join(vars[n]); return s }
  function TP(key, count, vars) { var v = { count: count }; for (var n in (vars || {})) v[n] = vars[n]; return T(key + (count === 1 ? '.one' : '.other'), v) }
  /** A text the agent proposes (not in the dictionaries yet): dashed underline, as in the other prototypes. */
  var P = function (s) { return '<u class="pp">' + s + '</u>' }
  var clone = function (value) { return JSON.parse(JSON.stringify(value)) }
  var same = function (a, b) { return JSON.stringify(a) === JSON.stringify(b) }
  var camel = function (value) { return value.replace(/[-_](\w)/g, function (_, letter) { return letter.toUpperCase() }) }

  /* icons: Lucide's shapes, drawn here (the app uses lucide through ui/Icon) */
  var ICONS = {
    sparkles: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>',
    'trending-up': '<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>',
    'trending-down': '<polyline points="22 17 13.5 8.5 8.5 13.5 2 7"/><polyline points="16 17 22 17 22 11"/>',
    award: '<circle cx="12" cy="8" r="6"/><path d="M15.48 12.89 17 22l-5-3-5 3 1.52-9.11"/>',
    user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    compass: '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>',
    music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
    disc: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="2"/>',
    headphones: '<path d="M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3"/>',
    flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
    grip: '<circle cx="9" cy="6" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="9" cy="18" r="1"/><circle cx="15" cy="6" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="15" cy="18" r="1"/>',
    up: '<polyline points="18 15 12 9 6 15"/>', down: '<polyline points="6 9 12 15 18 9"/>', right: '<polyline points="9 18 15 12 9 6"/>',
    star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    wand: '<path d="M15 4V2M15 16v-2M8 9h2M20 9h2M17.8 11.8 19 13M17.8 6.2 19 5M3 21l9-9M12.2 6.2 11 5"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>'
  }
  var icon = function (name, cls) { return '<svg class="i' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[name] || ICONS.music) + '</svg>' }

  // ----- F106: the words follow the source and the priority of the recipe -----
  var WORDS = {
    spotify: { top: 'mais populares', bottom: 'menos ouvidas' },
    bea: { top: 'mais bem avaliadas', bottom: 'pior avaliadas' },
    combined: { top: 'melhores', bottom: 'piores' },
    user: { top: 'primeiras do seu ranking', bottom: 'últimas do seu ranking' }
  }
  /**
   * The owner's own words for the six questions of a recipe (MJRP, 2026-11-30): the labels as he wrote them, never marked as a proposal.
   * PAIRS: his words for the two ends of each source («melhores ou piores, mais populares ou menos populares, mais bem avaliadas ou pior avaliadas»).
   */
  var Q = {
    source: 'Qual fonte de ranqueamento utilizar?', priority: 'Qual prioridade utilizar, Top or Bottom?',
    priorityHint: '(melhores ou piores, mais populares ou menos populares, mais bem avaliadas ou pior avaliadas.)',
    skip: 'Quantas faixas pular?', take: 'Quantas faixas selecionar?', length: 'Qual duração das faixas selecionar? Qualquer, curtas ou longas', grouping: 'Qual o agrupamento utilizar'
  }
  var PAIRS = { spotify: { top: 'mais populares', bottom: 'menos populares' }, bea: { top: 'mais bem avaliadas', bottom: 'pior avaliadas' }, combined: { top: 'melhores', bottom: 'piores' } }
  /** «Top (mais populares)»: his word for the end, and his pair for the source; a source he did not name (the person's ranking, an own source) gets the agent's words, marked. */
  function priorityWords(base) {
    var end = base.direction === 'top' ? 'Top' : 'Bottom', pair = PAIRS[base.source]
    return pair ? esc(end + ' (' + pair[base.direction] + ')') : esc(end) + ' ' + P('(' + esc((WORDS[base.source] || WORDS.combined)[base.direction]) + ')')
  }
  var CODE_BASE = { 'mjrp-balanced-cascade': 'combined', 'top-n-popular': 'spotify', 'top-n-acclaimed': 'bea', 'top-n-user': 'user' }
  /** The base of a recipe: its source and its priority (its blocks', or what the code of a recipe of the code does). */
  function baseOf(id, recipe) {
    var def = recipe.definition
    return def ? { source: def.source, direction: def.direction } : { source: CODE_BASE[id] || 'combined', direction: 'top' }
  }
  var wordsOf = function (base) { return (WORDS[base.source] || WORDS.combined)[base.direction] }
  var RULE = {
    ing: 'a base que toda receita precisa: qual fonte de ranqueamento, qual prioridade (do topo ou do fim), quantas faixas pular e quantas selecionar.',
    sea: 'os ajustes opcionais, que começam em «qualquer»: a duração das faixas, o agrupamento, a estrutura da playlist e a duração total.'
  }

  // ----- the model (screens/admin/recipesModel.ts, as far as this screen goes) -----
  var INGREDIENTS = ['trackCount', 'skip', 'groupingStrategy', 'outputMode', 'duration', 'rankingType']
  var LOCALES = ['pt', 'en'], TEXT_FIELDS = ['name', 'description', 'badge']
  var ZE = 'mjrp-balanced-cascade'
  /** The list as the owner has it, in his order. Two names are the ones he published in the Painel; the rest is the dictionary's. */
  var ORDER = ['mjrp-balanced-cascade', 'top-n-popular', 'top-n-acclaimed', 'deep-cuts', 'least-played', 'top-n-user']
  var PUBLISHED = { 'deep-cuts': { pt: { name: 'Deep cuts Spotify' } }, 'top-n-user': { pt: { name: 'As Melhores (Meu Ranking)' } } }
  function codeRecipe(id) {
    var key = camel(id), texts = {}
    LOCALES.forEach(function (loc) {
      texts[loc] = {}
      TEXT_FIELDS.forEach(function (field) { texts[loc][field] = D[loc]['blend.recipes.' + key + '.' + field] || '' })
      var own = (PUBLISHED[id] || {})[loc] || {}
      for (var f in own) texts[loc][f] = own[f]
    })
    var shown = D.shown[id] || {}
    return { visible: true, look: clone(D.codeLooks[id]), texts: texts, shown: INGREDIENTS.filter(function (i) { return shown[i] }), start: {}, definition: D.definitions[id] ? clone(D.definitions[id]) : null, fromCode: true, base: CODE_BASE[id] }
  }
  function blankRecipe() {
    return { visible: false, look: { color: 'gray', icon: 'music' }, texts: { pt: { name: '', description: '', badge: '' }, en: { name: '', description: '', badge: '' } }, shown: ['groupingStrategy', 'outputMode'], start: {}, definition: clone(D.blockDefaults), fromCode: false }
  }
  /** Today's rule (recipesModel.ts `ingredientBlocked`): the blocks decide the Top nº and the source; the skip only for a recipe of blocks that skips from the top. */
  function todayBlocked(ingredient, recipe) {
    if (recipe.definition && (ingredient === 'trackCount' || ingredient === 'rankingType')) return 'blocks'
    if (ingredient === 'skip' && !(recipe.definition && recipe.definition.direction === 'top' && recipe.definition.skip > 0)) return 'skip'
    return null
  }
  /** F102: no lock, but on the recipe of Zé. */
  function blocked(ingredient, recipe, id) { return !NEW || id === ZE ? todayBlocked(ingredient, recipe) : null }
  var range = function (from, to) { var out = []; for (var n = from; n <= to; n += 1) out.push(n); return out }
  var maxSkipFor = function (own) { return Math.max(10, own + 5) } // models/recipeIngredients.js `skipTopOf` (F102 REQ-04: the blocks have no ceiling)
  var DURATIONS = [30, 45, 60, 75, 90, 120, 150, 180]
  function optionsOf(ingredient, recipe) {
    var def = recipe.definition
    if (ingredient === 'trackCount') return range(1, 10).map(function (n) { return [n, recipe.definition && recipe.definition.direction === 'bottom' ? String(n) : T('admin.recipes.option.top', { n: n })] }) // F106: never «Top» from the bottom
    if (ingredient === 'skip') return range(def ? def.skip : 0, maxSkipFor(def ? def.skip : 0)).map(function (n) { return [n, V2 ? String(n) : T('admin.recipes.option.skip', { n: n })] })
    if (ingredient === 'groupingStrategy') return D.groupings.concat(def ? [] : ['shuffle']).map(function (v) { return [v, T('ui.recipe.grouping.' + camel(v) + '.label')] })
    if (ingredient === 'outputMode') return ['single', 'multiple', 'auto'].map(function (v) { return [v, T('ui.recipe.structure.' + v + '.label')] })
    if (ingredient === 'duration') return DURATIONS.map(function (n) { return [n, T('admin.recipes.option.minutes', { n: n })] })
    return ['spotify', 'bea', 'combined'].map(function (v) { return [v, T('ui.recipe.source.' + v + '.label')] })
  }
  function startOf(ingredient, recipe) {
    if (recipe.start[ingredient] !== undefined) return recipe.start[ingredient]
    if (ingredient === 'trackCount' && recipe.definition) return recipe.definition.take // F106: the start follows the block
    if (ingredient === 'rankingType') { var own = recipe.definition ? recipe.definition.source : recipe.base; if (['spotify', 'bea', 'combined'].indexOf(own) >= 0) return own } // the recipe's own source
    return ingredient === 'skip' ? (recipe.definition ? recipe.definition.skip : 0) : D.defaultChoices[ingredient]
  }
  /** F104 · «Duplicar»: a Top N recipe of the code duplicates as a recipe of blocks (its source, from the top, taking what its Top nº starts at); the recipe of Zé does not fit in blocks. */
  var TOP_SOURCE = { 'top-n-popular': 'spotify', 'top-n-acclaimed': 'bea', 'top-n-user': 'user' }
  var canDuplicate = function (id, recipe) { return Boolean(recipe.definition || TOP_SOURCE[id]) }
  function copyOf(id, recipe) {
    var copy = clone(recipe)
    if (!copy.definition) { copy.definition = clone(D.blockDefaults); copy.definition.source = TOP_SOURCE[id]; copy.definition.take = Number(startOf('trackCount', recipe)) }
    LOCALES.forEach(function (loc) { if (filled(copy.texts[loc].name)) copy.texts[loc].name += T('admin.recipes.copyMark') })
    copy.fromCode = false; copy.visible = false; copy.isNew = true
    return copy
  }
  function duplicate(s, id) {
    var copyId = 'recipe-' + (s.order.length + 1), at = s.order.indexOf(id) + 1
    s.recipes[copyId] = copyOf(id, s.recipes[id]); s.order.splice(at, 0, copyId); s.fresh = copyId
    s.said = '«' + shownName(s.recipes[copyId]) + '» nasceu escondida, logo abaixo da original, no ' + (at + 1) + 'º lugar. Ligue-a e salve para aparecer na tela de Mistura.'; s.saidProposed = true
    return copyId
  }
  var filled = function (text) { return typeof text === 'string' && text.trim() !== '' }
  var nameOf = function (recipe) { return recipe ? (recipe.texts.pt.name.trim() || recipe.texts.en.name.trim()) : '' }
  var shownName = function (recipe) { return nameOf(recipe) || T('admin.recipes.noName') }
  var badgeOf = function (recipe) { return recipe.texts.pt.badge.trim() || recipe.texts.en.badge.trim() || T('ui.recipe.badgeDefault') }
  /** Which source colours the badge: a recipe of blocks by its own source, a recipe of the code by the code it carries. */
  function pillOf(id, recipe) {
    var bySource = { spotify: 'green', bea: 'rose' }
    var kind = recipe.definition ? bySource[recipe.definition.source] : { 'top-n-popular': 'green', 'top-n-acclaimed': 'rose' }[id]
    return 'p-' + (kind || recipe.look.color)
  }
  /** What a text of a recipe breaks: a length past the limit of shared/content/recipes.js (name 80, description 300, badge 24). */
  function textErrors(recipe) {
    var out = []
    LOCALES.forEach(function (loc) {
      TEXT_FIELDS.forEach(function (field) {
        var len = Array.from(recipe.texts[loc][field]).length, limit = D.textLimits[field]
        if (len > limit) out.push({ loc: loc, field: field, len: len, limit: limit })
      })
    })
    return out
  }
  var noName = function (recipe) { return !recipe.fromCode && !LOCALES.some(function (loc) { return filled(recipe.texts[loc].name) }) }
  var definitionOver = function () { return false } // F102 REQ-04: no ceiling on the blocks any more
  var lengthsCrossed = function (def) { return def.minSeconds > 0 && def.maxSeconds > 0 && def.maxSeconds <= def.minSeconds }

  // ----- the preview on the sample series (screens/admin/recipePreview.ts) -----
  var FATES = ['in', 'skip', 'out', 'nodata', 'short', 'long']
  var FATE_TAG = { in: 'accent', skip: '', out: '', nodata: 'warn', short: 'warn', long: 'warn' }
  var secondsOf = function (length) { var p = length.split(':').map(Number); return p[0] * 60 + p[1] }
  var clockOf = function (seconds) { return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0') }
  var lengthOf = function (seconds) { return seconds >= 3600 ? Math.floor(seconds / 3600) + ':' + String(Math.floor((seconds % 3600) / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0') : clockOf(seconds) }
  function previewOfAlbum(def, album) {
    var tracks = album.tracks.map(function (t, index) { return { title: t[0], length: t[1], popularity: t[2], duration: secondsOf(t[1]), position: index + 1 } })
    var fits = function (t) { return t.popularity !== null && !(def.minSeconds > 0 && t.duration < def.minSeconds) && !(def.maxSeconds > 0 && t.duration > def.maxSeconds) }
    var ordered = tracks.filter(fits).sort(function (a, b) { return (def.direction === 'top' ? b.popularity - a.popularity : a.popularity - b.popularity) || a.position - b.position })
    var rows = ordered.map(function (t, rank) { return { title: t.title, length: t.length, popularity: t.popularity, duration: t.duration, fate: rank < def.skip ? 'skip' : rank < def.skip + def.take ? 'in' : 'out', rank: rank + 1 } })
    tracks.filter(function (t) { return !fits(t) }).forEach(function (t) {
      rows.push({ title: t.title, length: t.length, popularity: t.popularity, duration: t.duration, fate: t.popularity === null ? 'nodata' : def.minSeconds > 0 && t.duration < def.minSeconds ? 'short' : 'long', rank: null })
    })
    var counts = {}; FATES.forEach(function (f) { counts[f] = 0 }); rows.forEach(function (r) { counts[r.fate] += 1 })
    var taken = rows.filter(function (r) { return r.fate === 'in' })
    return { album: album, rows: rows, taken: taken.map(function (r) { return r.title }), seconds: taken.reduce(function (s, r) { return s + r.duration }, 0), counts: counts }
  }
  function previewOf(def) {
    var albums = D.series.map(function (album) { return previewOfAlbum(def, album) })
    var counts = {}; FATES.forEach(function (f) { counts[f] = albums.reduce(function (s, a) { return s + a.counts[f] }, 0) })
    return { albums: albums, counts: counts, tracks: counts.in, seconds: albums.reduce(function (s, a) { return s + a.seconds }, 0) }
  }

  // ----- the scenarios -----
  var SCENARIOS = [
    ['list', 'A lista · a regra no cabeçalho'], ['code', 'Configurar · do topo · Top Faixas por Popularidade no Spotify'],
    ['least', 'Configurar · do fim · As menos ouvidas'], ['least5', 'Configurar · do fim · As menos ouvidas, o bloco pega 5'],
    ['blocks', 'Configurar · Deep cuts Spotify (pula as mais populares)'], ['ze', 'Configurar · a receita do Zé, com as travas'],
    ['unsaved', 'Configurar · mudanças não salvas'],
    ['builder-least', 'Mudar os blocos · do fim · As menos ouvidas'], ['builder-edit', 'Mudar os blocos · do topo · Deep cuts Spotify'],
    ['builder-new', 'Nova receita · da crítica, do topo'], ['builder-length', 'Nova receita · com o tempero da duração das faixas']
  ]
  var S
  function start(id) {
    var recipes = {}
    ORDER.forEach(function (rid) { recipes[rid] = codeRecipe(rid) })
    var s = { id: id, order: ORDER.slice(), recommended: ZE, recipes: recipes, saved: null, open: null, tab: 'ing', builder: null, save: null, said: '', guard: false, drawer: false, toast: '' }
    var edit = function () {
      var r = s.recipes['top-n-popular']
      r.texts.pt.badge = 'MAIS OUVIDAS'
      r.shown = INGREDIENTS.filter(function (i) { return r.shown.indexOf(i) >= 0 || i === 'duration' })
      r.start.trackCount = 5
    }
    if (id === 'saved') edit()
    // F106: «As menos ouvidas» as the owner has it in the Painel, with «quantas» and «pular» turned on (F102 lets him)
    if (id === 'least' || id === 'least5' || id === 'builder-least') { var lp = s.recipes['least-played']; lp.shown = INGREDIENTS.filter(function (i) { return lp.shown.indexOf(i) >= 0 || i === 'trackCount' || i === 'skip' }); if (id === 'least5') lp.definition.take = 5 }
    s.saved = clone({ order: s.order, recommended: s.recommended, recipes: s.recipes })
    if (id === 'duplicated' && NEW) duplicate(s, 'top-n-popular')
    if (id === 'code' || id === 'unsaved' || id === 'confirm' || id === 'saved') s.open = 'top-n-popular'
    if (id === 'unsaved' || id === 'confirm') edit()
    if (id === 'confirm') s.save = 'confirm'
    if (id === 'saved') s.save = { said: T('admin.recipes.saved') }
    if (id === 'invalid') { s.open = 'deep-cuts'; s.tab = 'txt'; s.recipes['deep-cuts'].texts.pt.badge = 'AS QUE VÊM DEPOIS DOS SUCESSOS' }
    if (id === 'ze') s.open = ZE
    if (id === 'blocks') s.open = 'deep-cuts'
    if (id === 'least' || id === 'least5') s.open = 'least-played'
    if (id === 'builder-least') s.builder = { recipe: clone(s.recipes['least-played']), editing: 'least-played', from: 'edit', tried: false }
    if (id === 'builder-edit') s.builder = { recipe: clone(s.recipes['deep-cuts']), editing: 'deep-cuts', from: 'edit', tried: false }
    if (id.indexOf('builder-n') === 0 || id === 'builder-over' || id === 'builder-length') {
      var b = blankRecipe()
      b.definition.source = 'bea'; b.definition.skip = 1; b.definition.take = 2
      b.look = { color: 'rose', icon: 'award' }
      if (id === 'builder-length') { b.definition.minSeconds = 90; b.definition.maxSeconds = 480 }
      if (id === 'builder-new' || id === 'builder-length') { b.texts.pt = { name: 'As segundas da crítica', description: 'Pula a faixa mais aclamada de cada álbum e pega as duas seguintes.', badge: 'BEA' }; b.texts.en.badge = 'BEA' }
      if (id === 'builder-over') { b.definition.skip = 10; b.definition.take = 6; b.texts.pt.name = 'As segundas da crítica' }
      s.builder = { recipe: b, editing: null, from: 'blank', tried: id === 'builder-noname' }
      if (id === 'builder-noname') s.tab = 'txt'
    }
    return s
  }

  // ----- the questions the screen asks of the model -----
  var R = function (id) { return id === 'builder' ? S.builder.recipe : S.recipes[id] }
  var savedOf = function (id) { return id === 'builder' ? (S.builder.editing ? S.saved.recipes[S.builder.editing] : null) : S.saved.recipes[id] }
  function unsavedCount() {
    var count = same(S.saved.order, S.order) ? 0 : 1
    if (S.saved.recommended !== S.recommended) count += 1
    S.order.forEach(function (id) { if (!same(S.saved.recipes[id], S.recipes[id])) count += 1 })
    return count
  }
  /** What changed in a group of a recipe since the last save: 'ing' = what the person sees, where it starts and the blocks; 'txt' = the texts and the look. */
  function changed(id, group) {
    var now = R(id), was = savedOf(id)
    if (!was) return false
    return group === 'txt' ? !same([now.texts, now.look], [was.texts, was.look]) : !same([now.shown, now.start, now.definition], [was.shown, was.start, was.definition])
  }
  function groupErrors(id, group) {
    var r = R(id)
    if (group === 'txt') return textErrors(r).length + (id === 'builder' && S.builder.tried && noName(r) ? 1 : 0)
    return r.definition && (definitionOver(r.definition) || lengthsCrossed(r.definition)) ? 1 : 0
  }
  /** Every recipe of the list with a text past its limit: what holds «Salvar» in the options. */
  function invalidRecipes() { return S.order.filter(function (id) { return textErrors(S.recipes[id]).length }) }

  // ----- the pieces -----
  function card(id, recipe, isRecommended) {
    return '<div class="rc' + (isRecommended ? ' rec' : '') + '">' + (isRecommended ? '<div class="rc-top">' + esc(T('ui.recipe.recommended')) + '</div>' : '') +
      '<div class="rc-icw"><div class="rc-ic g-' + recipe.look.color + '">' + icon(recipe.look.icon) + '</div></div>' +
      '<h4>' + esc(shownName(recipe)) + '</h4><span class="rc-pill ' + pillOf(id, recipe) + '">' + esc(badgeOf(recipe)) + '</span><p>' + esc(recipe.texts.pt.description || recipe.texts.en.description) + '</p></div>'
  }
  function where(id) {
    var recipe = R(id), isRec = id !== 'builder' && S.recommended === id
    return '<div class="ak-where rcp-where"><b>' + esc(T('admin.recipes.config.where')) + '</b><div class="rcp-mini">' + card(id === 'builder' ? S.builder.editing || 'builder' : id, recipe, isRec) + '</div></div>'
  }
  function visibleHint(id) {
    if (id === 'builder') return ''
    var recipe = R(id)
    return '<p class="ak-hint">' + esc(T(recipe.visible ? 'admin.recipes.config.visible' : 'admin.recipes.config.invisible')) + (S.recommended === id ? ' ' + esc(T('admin.recipes.config.isRecommended')) : '') + '</p>'
  }
  function textField(id, loc, field) {
    var recipe = R(id), value = recipe.texts[loc][field], htmlId = ['recipe', id, field, loc].join('-')
    var limit = D.textLimits[field], len = Array.from(value).length, over = NEW && len > limit
    var missing = id === 'builder' && S.builder.tried && field === 'name' && noName(recipe)
    var attrs = ' id="' + htmlId + '" class="ak-input" data-text="' + id + '" data-field="' + field + '" data-loc="' + loc + '"' + (over || missing ? ' aria-invalid="true" aria-describedby="' + (over ? htmlId + '-e' : 'builder-no-name') + '"' : '')
    var input = field === 'description' ? '<textarea' + attrs + '>' + esc(value) + '</textarea>' : '<input' + attrs + ' value="' + esc(value) + '" autocomplete="off">'
    // NEW: the count shows near the limit and past it; past it, the field says by how much
    var count = NEW && len >= limit * 0.8 ? '<span class="rcp-cnt' + (over ? ' over' : '') + '">' + P(len + ' de ' + limit) + '</span>' : ''
    var error = over ? '<p class="ak-err-t" aria-live="polite" id="' + htmlId + '-e">' + P('Passa do limite de ' + limit + ' caracteres: tire ' + (len - limit) + '.') + '</p>' : ''
    return '<div class="rcp-fld"><label class="ak-lb" for="' + htmlId + '">' + esc(T('admin.recipes.field.' + field + '.' + loc)) + count + '</label>' + input + error + '</div>'
  }
  function textsFields(id) {
    return '<div class="rcp-two">' + LOCALES.map(function (loc) { return '<div class="rcp-fset">' + TEXT_FIELDS.map(function (field) { return textField(id, loc, field) }).join('') + '</div>' }).join('') + '</div>'
  }
  function lookPicker(id) {
    var recipe = R(id)
    var closed = ' <span class="ak-badge">' + esc(T('admin.recipes.closedList')) + '</span>'
    return '<div class="rcp-fld"><span class="ak-lb">' + esc(T('admin.recipes.color')) + closed + '</span><div class="rcp-sws" role="radiogroup" aria-label="' + esc(T('admin.recipes.color')) + '">' +
      D.colors.map(function (color) { var name = T('admin.recipes.colors.' + color); return '<button type="button" role="radio" aria-checked="' + (recipe.look.color === color) + '" aria-label="' + esc(name) + '" title="' + esc(name) + '" class="rcp-sw-c g-' + color + '" id="sw-' + id + '-c-' + color + '" data-do="color" data-id="' + id + '" data-v="' + color + '"></button>' }).join('') + '</div></div>' +
      '<div class="rcp-fld"><span class="ak-lb">' + esc(T('admin.recipes.icon')) + closed + '</span><div class="rcp-sws" role="radiogroup" aria-label="' + esc(T('admin.recipes.icon')) + '">' +
      D.icons.map(function (name) { var label = T('admin.recipes.icons.' + name); return '<button type="button" role="radio" aria-checked="' + (recipe.look.icon === name) + '" aria-label="' + esc(label) + '" title="' + esc(label) + '" class="rcp-sw-i" id="sw-' + id + '-i-' + name + '" data-do="icon" data-id="' + id + '" data-v="' + name + '">' + icon(name) + '</button>' }).join('') + '</div></div>'
  }
  /** F102 REQ-03, for a recipe of blocks: what turning this ingredient on does to its block. */
  var OVER_BLOCK = { trackCount: 'ligado, o que a pessoa escolher vale por cima do bloco 4', rankingType: 'ligado, o que a pessoa escolher vale por cima do bloco 1' }
  function ingredientRow(id, ingredient) {
    var recipe = R(id), lock = blocked(ingredient, recipe, id)
    var on = !lock && recipe.shown.indexOf(ingredient) >= 0
    var selectId = ['recipe', id, 'start', ingredient].join('-'), name = T('admin.recipes.ingredient.' + ingredient), base = baseOf(id, recipe), das = 'das ' + wordsOf(base), nameHtml = null
    // F106: the name is the owner's question; under it, the words of THIS recipe (its source and its priority: REQ-03)
    var mine = ''
    if (ingredient === 'rankingType') name = Q.source
    if (ingredient === 'trackCount') { name = Q.take; mine = '<small>' + P('nesta receita: quantas ' + esc(das) + ' por álbum') + '</small>' }
    if (ingredient === 'skip') { name = Q.skip; mine = '<small>' + P('nesta receita: quantas ' + esc(das) + ' pular; na tela de Mistura é um deslizador') + '</small>' }
    if (ingredient === 'groupingStrategy') name = Q.grouping
    if (ingredient === 'duration') { name = 'Duração total de cada playlist'; nameHtml = P(esc(name)) }
    var note = mine
    if (lock && !NEW) note = '<small>' + esc(T('admin.recipes.ingredient.blocked.' + lock)) + '</small>'
    else if (lock) note = mine + '<small class="lock">' + icon('lock') + P('travado nesta receita: ela não pula faixas') + '</small>'
    else if (NEW && recipe.definition && OVER_BLOCK[ingredient]) note = mine + '<small>' + P(OVER_BLOCK[ingredient]) + '</small>'
    return '<div class="rcp-igr' + (on || NEW ? '' : ' dim') + (lock && NEW ? ' locked' : '') + (NEW && !on && !lock ? ' is-off' : '') + '" data-ingredient="' + ingredient + '">' +
      '<label class="rcp-ck"><input type="checkbox" id="ck-' + id + '-' + ingredient + '" data-shown="' + id + '" data-ingredient="' + ingredient + '"' + (on ? ' checked' : '') + (lock ? ' disabled' : '') + '><span>' + (nameHtml || esc(name)) + note + '</span></label>' +
      '<label class="ak-vh" for="' + selectId + '">' + esc(T('admin.recipes.ingredient.startsAt', { name: name })) + '</label>' +
      '<select id="' + selectId + '" class="ak-input" data-start="' + id + '" data-ingredient="' + ingredient + '"' + (on ? '' : ' disabled') + '>' +
      optionsOf(ingredient, recipe).map(function (o) { return '<option value="' + o[0] + '"' + (String(o[0]) === String(startOf(ingredient, recipe)) ? ' selected' : '') + '>' + esc(o[1]) + '</option>' }).join('') + '</select></div>'
  }
  function blockSummary(recipe) {
    var def = recipe.definition
    var words = [T('admin.recipes.builder.sources.' + def.source), (def.direction === 'top' ? 'Top' : 'Bottom') + ' (' + ((PAIRS[def.source] || WORDS[def.source] || WORDS.combined)[def.direction]) + ')', T('admin.recipes.option.skip', { n: def.skip }), T('admin.recipes.builder.take') + ': ' + def.take,
      'Duração das faixas: ' + lengthWords(def),
      T('ui.recipe.grouping.' + camel(def.grouping) + '.label')]
    if (V2) { words[2] = def.skip ? 'Pula ' + def.skip : 'Pula nenhuma'; words[3] = 'Seleciona ' + def.take } // his verbs («pular», «selecionar»), not today's «Pegar, em cada álbum»
    var badge = function (w) { return '<span class="ak-badge">' + esc(w) + '</span>' }
    return '<div class="rcp-blocksum two"><div><b>' + P('Ingredientes') + '</b>' + words.slice(0, 4).map(badge).join('') + '</div><div><b>' + P('Temperos') + '</b>' + words.slice(4).map(badge).join('') + '</div></div>'
  }
  /** F106: the seasoning of the length of the tracks, in words; «qualquer» when the recipe takes any. */
  function lengthWords(def) {
    if (!def || (!def.minSeconds && !def.maxSeconds)) return 'Qualquer'
    if (def.minSeconds && def.maxSeconds) return 'De ' + clockOf(def.minSeconds) + ' a ' + clockOf(def.maxSeconds)
    return def.minSeconds ? 'Longas (a partir de ' + clockOf(def.minSeconds) + ')' : 'Curtas (até ' + clockOf(def.maxSeconds) + ')'
  }
  var editBlocks = function (id) { return '<div><button type="button" class="ak-btn" data-do="edit-blocks" data-id="' + id + '">' + esc(T('admin.recipes.config.editBlocks')) + '</button></div>' }

  // ----- «Configurar», today -----
  function configToday(id) {
    var recipe = R(id)
    return '<div class="rcp-body" data-config="' + id + '"><div class="rcp-col">' +
      '<fieldset class="rcp-fset"><legend>' + esc(T('admin.recipes.config.texts')) + '</legend>' + textsFields(id) + (recipe.fromCode ? '<p class="ak-hint">' + esc(T('admin.recipes.config.textsHint')) + '</p>' : '') + '</fieldset>' +
      '<fieldset class="rcp-fset"><legend>' + esc(T('admin.recipes.config.look')) + '</legend>' + lookPicker(id) + '</fieldset>' +
      '<fieldset class="rcp-fset"><legend>' + esc(T('admin.recipes.config.ingredients')) + '</legend><div class="rcp-ig">' + INGREDIENTS.map(function (i) { return ingredientRow(id, i) }).join('') + '</div></fieldset>' +
      (recipe.definition ? '<fieldset class="rcp-fset"><legend>' + esc(T('admin.recipes.config.blocks')) + '</legend>' + blockSummary(recipe) + editBlocks(id) + '</fieldset>' : '<p class="ak-hint">' + esc(T('admin.recipes.config.codeRecipe')) + '</p>') +
      '</div><div class="rcp-side">' + where(id) + visibleHint(id) + '</div></div>'
  }

  // ----- NEW: the two groups -----
  var GROUPS = {
    ing: { name: 'Ingredientes e temperos', say: 'A base e os ajustes: o que a pessoa vê na tela de Mistura, e onde cada um começa.', sayBuilder: 'Os blocos da receita: a base primeiro, os ajustes depois.' },
    txt: { name: 'Texto e aparência', say: 'Como a receita se chama e se parece, em português e em inglês.' }
  }
  var groupName = function (group, id) { return GROUPS[group].name + (group === 'ing' && id === 'builder' ? ' · os blocos' : '') }
  function marks(id, group, inTab) {
    var out = '', recipe = R(id), errors = groupErrors(id, group)
    if (group === 'ing' && id !== 'builder') { var n = recipe.shown.filter(function (i) { return !blocked(i, recipe, id) }).length; out += '<span class="ak-badge">' + P(n + ' de ' + INGREDIENTS.length + ' à vista') + '</span>' }
    if (!inTab && group === 'txt' && id === 'builder' && !S.builder.tried && noName(recipe)) out += '<span class="ak-badge new">' + P('falta o nome') + '</span>'
    if (changed(id, group)) out += '<span class="ak-badge accent">' + P('mudou · não salvo') + '</span>'
    if (errors && !inTab) out += '<span class="ak-badge err">' + P(errors === 1 ? '1 erro' : errors + ' erros') + '</span>'
    return out
  }
  var HOW = 'marcado, a pessoa vê a pergunta na tela de Mistura (os Ingredientes no passo 3, os Temperos no passo 4) e ajusta; a caixa ao lado é onde ela começa. Desmarcado, a receita decide sozinha. «A receita decide» marca o que só muda nos blocos.'
  var SHORT = { ing: 'A base: as quatro perguntas que toda receita responde.', sea: 'Os ajustes opcionais: quatro, e nenhum é obrigatório.' }
  /** F106: a question the person never adjusts (the priority, the length of the tracks): the recipe decides, and the row says where it changes. */
  function fixedRow(title, valueHtml, from, hint) {
    return '<div class="rcp-igr fixed"><div class="rcp-fx"><span>' + esc(title) + (hint ? '<small>' + esc(hint) + '</small>' : '') + '<small>' + P(esc(from)) + '</small></span></div><b class="rcp-fxv">' + valueHtml + '</b></div>'
  }
  function subgroup(id, kind, rows, shownCount, total) {
    return '<section class="rcp-sg" aria-labelledby="sg-' + id + '-' + kind + '"><div class="rcp-sgh"><h3 id="sg-' + id + '-' + kind + '">' + P(kind === 'ing' ? 'Ingredientes' : 'Temperos') + '</h3>' +
      '<span class="ak-badge">' + P(shownCount + ' de ' + total + ' à vista') + '</span><p>' + P(SHORT[kind]) + '</p></div><div class="rcp-ig">' + rows.join('') + '</div></section>'
  }
  /** The inside of «Ingredientes» for a recipe of the list: the reading guide, the six ingredients, and the blocks (or why there are none). */
  function ingredientsBody(id, wide) {
    var recipe = R(id)
    var lockNote = id === ZE ? '<p class="rcp-lockn">' + icon('lock') + '<span>' + P('Só esta receita mantém travas: o ingrediente travado, ela decide sozinha. Nas outras, tudo se liga.') + '</span></p>' : ''
    var blocks = recipe.definition
      ? '<div class="rcp-blocks"><h4 class="rcp-sub">' + esc(T('admin.recipes.config.blocks')) + '</h4>' + blockSummary(recipe) + editBlocks(id) + '</div>'
      : '<p class="ak-hint">' + esc(T('admin.recipes.config.codeRecipe')) + '</p>'
    // F106: the eight questions of the rule, four in each group, always in the same order
    var base = baseOf(id, recipe), def = recipe.definition
    var from = def ? 'a receita decide · muda em «Mudar os blocos»' : 'a receita decide · é do código'
    var seen = function (list) { return list.filter(function (i) { return !blocked(i, recipe, id) && recipe.shown.indexOf(i) >= 0 }).length }
    return '<p class="rcp-pvguide"><b>' + esc(T('admin.recipes.builder.howToRead')) + '</b> ' + P(HOW) + '</p>' + lockNote +
      '<div class="rcp-sgs' + (wide ? ' two' : '') + '">' +
      subgroup(id, 'ing', [ingredientRow(id, 'rankingType'), fixedRow(Q.priority, priorityWords(base), from, V2 ? Q.priorityHint : ''), ingredientRow(id, 'skip'), ingredientRow(id, 'trackCount')], seen(['rankingType', 'skip', 'trackCount']), 3) +
      subgroup(id, 'sea', [fixedRow(Q.length, esc(lengthWords(def)), from), ingredientRow(id, 'groupingStrategy'), ingredientRow(id, 'outputMode'), ingredientRow(id, 'duration')], seen(['groupingStrategy', 'outputMode', 'duration']), 3) +
      '</div>' + blocks
  }
  /** The inside of «Texto e aparência»: the texts in the two languages and the look, with the card of the Mistura screen beside (or above, when narrow). */
  function textBody(id, narrow) {
    var recipe = R(id)
    var fields = textsFields(id) + (recipe.fromCode ? '<p class="ak-hint">' + esc(T('admin.recipes.config.textsHint')) + '</p>' : '') +
      (id === 'builder' && S.builder.tried && noName(recipe) ? '<p class="ak-err-t" role="alert" id="builder-no-name">' + esc(T('admin.recipes.builder.noName')) + '</p>' : '') + lookPicker(id)
    var side = where(id) + visibleHint(id)
    return narrow ? '<div class="rcp-g-side">' + side + '</div><div class="rcp-g-main">' + fields + '</div>' : '<div class="rcp-g-main">' + fields + '</div><div class="rcp-g-side">' + side + '</div>'
  }
  function group(id, kind, body, split) {
    var bad = groupErrors(id, kind) > 0
    return '<section class="rcp-grp' + (bad ? ' bad' : '') + '" id="grp-' + id + '-' + kind + '" aria-labelledby="grp-' + id + '-' + kind + '-h">' +
      '<div class="rcp-grp-h"><h3 id="grp-' + id + '-' + kind + '-h">' + P(esc(groupName(kind, id))) + '</h3><p>' + P(esc(kind === 'ing' && id === 'builder' ? GROUPS.ing.sayBuilder : GROUPS[kind].say)) + '</p><div class="rcp-marks">' + marks(id, kind) + '</div></div>' +
      '<div class="rcp-grp-b' + (split ? ' split' : '') + '">' + body + '</div></section>'
  }
  function jump(id) {
    return '<nav class="rcp-jump" aria-label="' + esc('Nesta receita') + '">' + P('Nesta receita:') + ['ing', 'txt'].map(function (kind) {
      return '<a href="#grp-' + id + '-' + kind + '" data-do="jump" data-to="grp-' + id + '-' + kind + '">' + P(esc(groupName(kind, id))) + (groupErrors(id, kind) ? '<span class="ak-badge err">' + P('erro') + '</span>' : kind === 'txt' && id === 'builder' && noName(R(id)) ? '<span class="ak-badge new">' + P('falta o nome') + '</span>' : changed(id, kind) ? '<span class="ak-badge accent">' + P('mudou') + '</span>' : '') + '</a>'
    }).join('') + '</nav>'
  }
  function tabs(id) {
    return '<div class="rcp-tabs" role="tablist" aria-label="' + esc('Grupos da receita') + '">' + ['ing', 'txt'].map(function (kind) {
      var on = S.tab === kind, errors = groupErrors(id, kind)
      return '<button type="button" role="tab" class="rcp-tab" id="tab-' + id + '-' + kind + '" aria-selected="' + on + '" aria-controls="tabp-' + id + '" tabindex="' + (on ? 0 : -1) + '" data-do="tab" data-v="' + kind + '">' + P(esc(groupName(kind, id))) +
        (errors ? '<span class="ak-badge err">' + P(errors === 1 ? '1 erro' : errors + ' erros') + '</span>' : kind === 'txt' && id === 'builder' && noName(R(id)) ? '<span class="ak-badge new">' + P('falta o nome') + '</span>' : changed(id, kind) ? '<span class="dot" aria-hidden="true"></span><span class="ak-vh">mudou, não salvo</span>' : '') + '</button>'
    }).join('') + '</div>'
  }
  function tabPanel(id, body, split) {
    var kind = S.tab
    return '<div class="rcp-tabp" role="tabpanel" id="tabp-' + id + '" aria-labelledby="tab-' + id + '-' + kind + '"><div style="display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center"><p class="rcp-tabsay" style="flex:1 1 240px">' +
      P(esc(kind === 'ing' && id === 'builder' ? GROUPS.ing.sayBuilder : GROUPS[kind].say)) + '</p><div class="rcp-marks">' + marks(id, kind, true) + '</div></div><div class="rcp-grp-b' + (split ? ' split' : '') + '" style="padding:0">' + body + '</div></div>'
  }
  function configNew(id) {
    if (MODE === 'a') return '<div class="rcp-open" data-config="' + id + '">' + jump(id) + group(id, 'ing', ingredientsBody(id, true)) + group(id, 'txt', textBody(id), true) + '</div>'
    if (MODE === 'b') return '<div class="rcp-open cols" data-config="' + id + '">' + group(id, 'ing', ingredientsBody(id, false)) + group(id, 'txt', textBody(id, true)) + '</div>'
    return '<div class="rcp-open" data-config="' + id + '">' + tabs(id) + (S.tab === 'ing' ? tabPanel(id, ingredientsBody(id, true)) : tabPanel(id, textBody(id), true)) + '</div>'
  }

  // ----- the list -----
  function rowHead(id, index) {
    var recipe = S.recipes[id], last = index === S.order.length - 1, isRec = S.recommended === id, name = shownName(recipe), open = S.open === id
    var tags = (isRec ? '<span class="ak-badge accent">' + esc(T('admin.recipes.tag.recommended')) + '</span>' : '') + '<span class="ak-badge">' + esc(badgeOf(recipe)) + '</span>' +
      (recipe.visible ? '' : '<span class="ak-badge rcp-hid">' + esc(T('admin.recipes.tag.hidden')) + '</span>') + (recipe.isNew ? '<span class="ak-badge rcp-new">' + esc(T('admin.recipes.tag.new')) + '</span>' : '')
    return '<div class="rcp-row-h"><span class="rcp-ctl"><span class="rcp-grip" title="' + esc(T('admin.recipes.grip')) + '" aria-hidden="true">' + icon('grip') + '</span><span class="rcp-ord">' +
      '<button type="button" class="ak-icon" id="up-' + id + '" data-do="up" data-id="' + id + '" aria-label="' + esc(T('admin.recipes.up', { name: name })) + '"' + (index === 0 ? ' disabled' : '') + '>' + icon('up') + '</button>' +
      '<button type="button" class="ak-icon" id="down-' + id + '" data-do="down" data-id="' + id + '" aria-label="' + esc(T('admin.recipes.down', { name: name })) + '"' + (last ? ' disabled' : '') + '>' + icon('down') + '</button></span><span class="rcp-pos">' + (index + 1) + '</span></span>' +
      '<span class="rcp-ico g-' + recipe.look.color + '">' + icon(recipe.look.icon) + '</span>' +
      '<div class="rcp-row-t"><b>' + esc(name) + '</b><small>' + esc(recipe.texts.en.name || '—') + ' · ' + esc(T('admin.recipes.kind.' + (recipe.definition ? 'blocks' : 'code'))) + '</small><div class="rcp-tags">' + tags + '</div>' + (NEW && !canDuplicate(id, recipe) ? '<small class="rcp-nodup">' + P('Sem «Duplicar»: esta receita não cabe em blocos.') + '</small>' : '') + '</div>' +
      '<div class="rcp-acts"><button type="button" class="ak-switch" role="switch" id="vis-' + id + '" aria-checked="' + recipe.visible + '" aria-label="' + esc(T('admin.recipes.shows', { name: name })) + '" data-do="visible" data-id="' + id + '"><i aria-hidden="true"></i><span>' + esc(T(recipe.visible ? 'admin.recipes.on' : 'admin.recipes.off')) + '</span></button>' +
      '<button type="button" class="rcp-star" id="rec-' + id + '" aria-pressed="' + isRec + '" data-do="recommend" data-id="' + id + '"' + (recipe.visible ? '' : ' disabled title="' + esc(T('admin.recipes.recommendHidden')) + '"') + '>' + icon('star') + esc(T(isRec ? 'admin.recipes.recommended' : 'admin.recipes.recommend')) + '</button>' +
      (NEW && canDuplicate(id, recipe) ? '<button type="button" class="ak-btn" id="dup-' + id + '" data-do="duplicate" data-id="' + id + '" aria-label="' + esc('Duplicar ' + name) + '">' + icon('copy') + P('Duplicar') + '</button>' : '') +
      '<button type="button" class="ak-btn" id="cfg-' + id + '" data-do="configure" data-id="' + id + '" aria-expanded="' + open + '">' + esc(T(open ? 'admin.recipes.close' : 'admin.recipes.configure')) + '</button></div></div>'
  }
  function list() {
    return '<ol class="rcp-list" aria-label="' + esc(T('admin.recipes.list')) + '">' + S.order.map(function (id, index) {
      var recipe = S.recipes[id], open = S.open === id
      return '<li class="rcp-row' + (recipe.visible ? '' : ' off') + (open ? ' open' : '') + (S.fresh === id ? ' moved' : '') + '" data-rid="' + id + '">' + rowHead(id, index) + (open ? (NEW ? configNew(id) : configToday(id)) : '') + '</li>'
    }).join('') + '</ol>'
  }
  function message() {
    var names = function (ids) { return ids.map(function (id) { return shownName(S.recipes[id]) }).join(' · ') }
    if (S.save === 'confirm') {
      var visible = S.order.filter(function (id) { return S.recipes[id].visible }), hidden = S.order.filter(function (id) { return !S.recipes[id].visible })
      return '<div class="cms-msg conf" role="alertdialog" aria-label="' + esc(T('admin.confirm.label')) + '"><b>' + esc(T('admin.recipes.confirm.title')) + '</b><ul><li>' + esc(TP('admin.recipes.confirm.visible', visible.length, { names: names(visible) })) + '</li>' +
        (hidden.length ? '<li>' + esc(T('admin.recipes.confirm.hidden', { names: names(hidden) })) + '</li>' : '') + '<li>' + esc(T('admin.recipes.confirm.recommended', { name: shownName(S.recipes[S.recommended]) })) + '</li></ul>' +
        '<span class="cms-soft">' + esc(T('admin.recipes.confirm.note')) + '</span><div class="cms-acts"><button type="button" class="ak-btn pri" id="save-go" data-do="save-confirm">' + esc(T('admin.recipes.confirm.go')) + '</button><button type="button" class="ak-btn" data-do="save-back">' + esc(T('admin.confirm.back')) + '</button></div></div>'
    }
    if (S.save && S.save.said) return '<div class="cms-msg ok" role="status">✓ ' + esc(S.save.said) + '</div>'
    return ''
  }
  /** NEW: a text past its limit holds «Salvar» and says where it is; one press goes to the field. */
  function invalidNotice() {
    var ids = NEW ? invalidRecipes().filter(function (id) { return S.open !== id }) : []
    if (!ids.length) return ''
    var id = ids[0], e = textErrors(S.recipes[id])[0]
    return '<div class="ak-notice err" role="alert">' + P('«' + esc(shownName(S.recipes[id])) + '»: ' + esc(T('admin.recipes.field.' + e.field + '.' + e.loc).toLowerCase()) + ' tem ' + e.len + ' caracteres e o limite é ' + e.limit + '. Salvar volta quando o texto couber.') +
      '<button type="button" class="ak-btn" data-do="goto-error" data-id="' + id + '" data-field="' + e.field + '" data-loc="' + e.loc + '">' + P('Ir para o campo') + '</button></div>'
  }
  function sourceLine() { return '<p class="cms-site"><span class="cms-soft">' + esc(T('admin.recipes.source.label')) + ':</span> <b>' + esc(T('admin.recipes.source.published')) + '</b></p>' }
  function listPage() {
    return sourceLine() + message() + invalidNotice() + (S.guard ? '<div class="ak-notice err" role="alert">' + esc(T('admin.recipes.guard')) + '</div>' : '') + list() +
      '<p class="rcp-said" aria-live="polite">' + (S.saidProposed ? P(esc(S.said)) : esc(S.said)) + '</p>' +
      '<div class="rcp-addrow"><button type="button" class="ak-btn pri" data-do="new-recipe">' + icon('plus') + esc(T('admin.recipes.add')) + '</button><span class="ak-hint">' + esc(T('admin.recipes.addHint')) + '</span></div>' +
      '<section class="rcp-later" aria-label="' + esc(T('admin.recipes.later.title')) + '"><h3>' + icon('wand') + esc(T('admin.recipes.later.title')) + '</h3><p>' + esc(T('admin.recipes.later.body')) + '</p><div><button type="button" class="ak-btn" data-do="leave" data-to="own">' + esc(T('admin.recipes.later.button')) + '</button></div></section>'
  }

  // ----- the builder -----
  function block(n, title, hint, bad, inner) {
    return '<div class="rcp-blk' + (bad ? ' bad' : '') + '" data-block="' + n + '"><div class="rcp-blk-h"><span class="ak-num">' + n + '</span><div><b>' + esc(title) + '</b><p>' + esc(hint) + '</p></div></div>' + inner + '</div>'
  }
  var B = function (key, vars) { return T('admin.recipes.builder.' + key, vars) }
  function chip(pressed, attrs, inner) { return '<button type="button" class="rcp-chip" aria-pressed="' + pressed + '" ' + attrs + '>' + inner + '</button>' }
  function stepper(name, label, value, min, max) {
    return '<span class="rcp-stp"><button type="button" class="ak-icon" id="stp-' + name + '-less" data-do="step" data-name="' + name + '" data-by="-1" aria-label="' + esc(B('less', { name: label })) + '"' + (value <= min ? ' disabled' : '') + '>−</button><output aria-live="polite">' + value + '</output>' +
      '<button type="button" class="ak-icon" id="stp-' + name + '-more" data-do="step" data-name="' + name + '" data-by="1" aria-label="' + esc(B('more', { name: label })) + '"' + (value >= max ? ' disabled' : '') + '>+</button></span>'
  }
  function blocks() {
    var def = S.builder.recipe.definition, L = D.blockLimits
    var over = false, crossed = lengthsCrossed(def)
    var das = 'das ' + wordsOf(def)
    var head = function (kind) { return '<div class="rcp-sgh blk"><h3>' + P(kind === 'ing' ? 'Ingredientes' : 'Temperos') + '</h3><p>' + P(SHORT[kind]) + '</p></div>' }
    /** A block under the owner's question: the title is his, as he wrote it; the line under it is today's (plain) or the agent's (marked). */
    var blockQ = function (n, title, hintHtml, bad, inner) {
      return '<div class="rcp-blk' + (bad ? ' bad' : '') + '" data-block="' + n + '"><div class="rcp-blk-h"><span class="ak-num">' + n + '</span><div><b>' + esc(title) + '</b><p>' + hintHtml + '</p></div></div>' + inner + '</div>'
    }
    return head('ing') + blockQ(1, Q.source, esc(B('sourceHint')), false, '<div class="rcp-chips">' + D.sources.map(function (source) { return chip(def.source === source, 'id="src-' + source + '" data-do="source" data-v="' + source + '"', esc(B('sources.' + source))) }).join('') +
        '<button type="button" class="rcp-chip" data-do="leave" data-to="own">' + icon('wand') + esc(B('ownSource')) + icon('right') + '</button></div><p class="ak-hint">' + esc(B('ownHint')) + '</p>') +
      blockQ(2, Q.priority, esc(Q.priorityHint), false, '<span class="rcp-seg" role="group" aria-label="' + esc(Q.priority) + '">' + ['top', 'bottom'].map(function (d) { return '<button type="button" id="dir-' + d + '" aria-pressed="' + (def.direction === d) + '" data-do="direction" data-v="' + d + '">' + priorityWords({ source: def.source, direction: d }) + '</button>' }).join('') + '</span>') +
      blockQ(3, Q.skip, P('nesta receita: quantas ' + esc(das) + ' deixar passar, em cada álbum, antes de selecionar'), over, stepper('skip', Q.skip, def.skip, L.skip.min, L.skip.max)) +
      blockQ(4, Q.take, P('nesta receita: quantas ' + esc(das) + ' entram, em cada álbum, depois das puladas'), over, stepper('take', Q.take, def.take, L.take.min, L.take.max)) +
      head('sea') + blockQ(5, Q.length, P(V2 ? 'começa em «Qualquer»; curtas vão até um tempo, longas começam num tempo' : 'começa em «Qualquer»; curtas tem uma duração máxima, longas tem uma mínima'), crossed, '<p class="rcp-len" aria-live="polite">' + P('Agora:') + ' <b>' + esc(lengthWords(def)) + '</b></p>' +
        '<div class="rcp-rng"><label class="rcp-rng-l" for="rcp-long">' + P(V2 ? 'Curtas' : 'Curtas: duração máxima') + '</label><input type="range" id="rcp-long" data-range="maxSeconds" min="' + L.maxSeconds.min + '" max="' + L.maxSeconds.max + '" step="15" value="' + def.maxSeconds + '"><output>' + (def.maxSeconds ? 'até ' + clockOf(def.maxSeconds) : P(V2 ? 'desligado' : 'sem máxima')) + '</output></div>' +
        '<div class="rcp-rng"><label class="rcp-rng-l" for="rcp-short">' + P(V2 ? 'Longas' : 'Longas: duração mínima') + '</label><input type="range" id="rcp-short" data-range="minSeconds" min="' + L.minSeconds.min + '" max="' + L.minSeconds.max + '" step="15" value="' + def.minSeconds + '"><output>' + (def.minSeconds ? 'a partir de ' + clockOf(def.minSeconds) : P(V2 ? 'desligado' : 'sem mínima')) + '</output></div>' +
        (crossed ? '<p class="ak-err-t" role="alert">' + esc(B('crossed', { min: clockOf(def.minSeconds), max: clockOf(def.maxSeconds) })) + '</p>' : '')) +
      blockQ(6, Q.grouping, esc(B('groupingHint')), false, '<div class="rcp-chips">' + D.groupings.map(function (g) { return chip(def.grouping === g, 'id="grp-chip-' + g + '" data-do="grouping" data-v="' + g + '"', esc(T('ui.recipe.grouping.' + camel(g) + '.label'))) }).join('') + '</div><p class="ak-hint">' + esc(B('noShuffle')) + '</p>') +
      '<p class="rcp-later-s">' + P('Os outros dois temperos, a <b>estrutura da playlist</b> e a <b>duração total</b>, não são blocos: a pessoa ajusta no passo «Temperos» da tela de Mistura, e onde começam se escolhe em «Configurar».') + '</p>' +
      '<div class="rcp-fixed"><b>' + esc(B('fixedTitle')) + '</b> ' + esc(B('fixed')) + '</div>'
  }
  function total(pv) {
    return '<p class="rcp-pvtotal"><b>' + esc(TP('admin.recipes.builder.total', pv.tracks, { time: lengthOf(pv.seconds) })) + '</b><span class="cms-soft"> ' + esc(B('totalOf', { count: D.series.length })) + '</span></p>'
  }
  function counts(pv, def) {
    return '<div class="rcp-pvcount">' + FATES.filter(function (f) { return f === 'short' ? def.minSeconds > 0 : f === 'long' ? def.maxSeconds > 0 : true }).map(function (f) { return '<span class="ak-badge ' + FATE_TAG[f] + '">' + esc(B('count.' + f, { count: pv.counts[f] })) + '</span>' }).join('') + '</div>'
  }
  /** The preview on the sample series. `cls`: how it stands in the layout; `withCard`: today's, with the card of the Mistura screen at its foot; `headless`: the total is said elsewhere. */
  function preview(cls, withCard, headless) {
    var def = S.builder.recipe.definition, ok = !definitionOver(def) && !lengthsCrossed(def), pv = ok ? previewOf(def) : null
    var guide = '<p class="rcp-pvguide"><b>' + esc(B('howToRead')) + '</b> ' + esc(B('guide', { count: D.series.length })) + (def.source === 'spotify' ? '' : ' ' + esc(B('guideOther'))) + '</p>'
    var albums = pv ? pv.albums.map(function (a) {
      return '<section class="rcp-pvalbum"><h4>' + esc(a.album.name) + '</h4><p class="rcp-pvsum"><b>' + esc(TP('admin.recipes.builder.enter', a.taken.length)) + '</b> <span class="cms-soft">' + esc(B('fromAlbum')) + '</span> ' + esc(a.taken.join(', ') || B('none')) + '</p><ol class="rcp-pvlist">' +
        a.rows.map(function (row) { return '<li class="rcp-pvr ' + row.fate + '"><span class="n">' + (row.rank === null ? '–' : row.rank) + '</span><span class="tt" title="' + esc(row.title) + '">' + esc(row.title) + '<small>' + row.length + '</small></span><span class="b" aria-hidden="true"><i style="width:' + (row.popularity || 0) + '%"></i></span><span class="v"><span class="ak-badge ' + FATE_TAG[row.fate] + '">' + esc(B('row.' + row.fate)) + (row.popularity !== null ? ' · ' + row.popularity : '') + '</span></span></li>' }).join('') + '</ol></section>'
    }).join('') : ''
    return '<aside class="rcp-pv' + (cls ? ' ' + cls : '') + '" aria-label="' + esc(B('previewLabel')) + '"><h3>' + esc(B('preview')) + '</h3>' + guide +
      (pv ? (headless ? '' : total(pv) + counts(pv, def)) + albums : '<p class="ak-err-t">' + esc(B('outOfBounds')) + '</p>') + (withCard ? where('builder') : '') + '</aside>'
  }
  /** Option B: the total of the preview stays in sight above the blocks, because the albums are far below. */
  function keep() {
    var def = S.builder.recipe.definition, ok = !definitionOver(def) && !lengthsCrossed(def)
    return '<div class="rcp-pvkeep" aria-live="polite">' + (ok ? total(previewOf(def)) + counts(previewOf(def), def) : '<p class="ak-err-t">' + esc(B('outOfBounds')) + '</p>') + '</div>'
  }
  function startFrom() {
    var copies = S.order.filter(function (id) { return S.recipes[id].definition })
    return '<div class="rcp-chips" role="group" aria-label="' + esc(B('startFrom')) + '"><span class="cms-soft">' + esc(B('startFrom')) + '</span>' + chip(S.builder.from === 'blank', 'id="from-blank" data-do="from" data-v="blank"', esc(B('blank'))) +
      copies.map(function (id) { return chip(S.builder.from === id, 'id="from-' + id + '" data-do="from" data-v="' + id + '"', esc(B('copyOf', { name: nameOf(S.recipes[id]) }))) }).join('') + '</div>'
  }
  function builderPage() {
    var b = S.builder, editing = b.editing ? S.recipes[b.editing] : null, name = nameOf(editing), def = b.recipe.definition
    var over = definitionOver(def) || lengthsCrossed(def), missing = b.tried && noName(b.recipe)
    var head = '<p class="rcp-crumb"><button type="button" data-do="to-list">' + esc(B('crumb')) + '</button> › ' + esc(editing ? B('editCrumb', { name: name }) : B('newTitle')) + '</p>' +
      '<header class="cms-head"><h1>' + (NEW && editing ? P(esc(name)) : esc(editing ? B('editTitle', { name: name }) : B('newTitle'))) + '</h1><p>' + esc(B('lead')) + '</p></header>' + (editing ? '' : startFrom())
    // NEW: with the name in another group, the refusal says where it is and goes there
    var refusal = NEW && missing ? '<p class="ak-err-t" role="alert" style="flex-basis:100%">' + P('Falta o nome, em «Texto e aparência».') + (MODE === 'c' && S.tab !== 'txt' ? ' <button type="button" class="rcp-lnk" data-do="goto-name">' + P('Ir para o nome') + '</button>' : '') + '</p>' : ''
    var acts = '<div class="rcp-bact"><button type="button" class="ak-btn pri" id="keep" data-do="keep-builder"' + (over ? ' disabled' : '') + '>' + esc(B(editing ? 'keep' : 'put')) + '</button><button type="button" class="ak-btn" data-do="to-list">' + esc(B('cancel')) + '</button><p>' + esc(B(editing ? 'keepNote' : 'putNote')) + '</p>' + refusal + '</div>'
    var body
    if (!NEW) {
      body = '<div class="rcp-bld"><div class="rcp-col">' + blocks() + block(7, B('names'), B('namesHint'), missing, textsFields('builder') + (missing ? '<p class="ak-err-t" role="alert" id="builder-no-name">' + esc(B('noName')) + '</p>' : '') + lookPicker('builder')) + '</div>' + preview('', true) + '</div>'
    } else if (MODE === 'a') {
      body = jump('builder') + group('builder', 'ing', '<div class="rcp-bcols"><div class="rcp-col">' + blocks() + '</div>' + preview('in-grp') + '</div>') + group('builder', 'txt', textBody('builder'), true)
    } else if (MODE === 'b') {
      body = '<div class="rcp-bhalf">' + group('builder', 'ing', keep() + '<div class="rcp-col">' + blocks() + '</div>' + preview('in-grp flow', false, true)) + group('builder', 'txt', textBody('builder', true)) + '</div>'
    } else {
      body = tabs('builder') + (S.tab === 'ing' ? tabPanel('builder', '<div class="rcp-bcols"><div class="rcp-col">' + blocks() + '</div>' + preview('in-grp') + '</div>') : tabPanel('builder', textBody('builder'), true))
    }
    return '<div class="rcp-builder" data-builder="' + (b.editing ? 'edit' : 'new') + '">' + head + body + acts + '</div>'
  }

  // ----- the shell -----
  function side() {
    var item = function (id, name) { return id === 'recipes' ? '<a aria-current="page" data-do="to-list">' + esc(name) + '</a>' : '<a data-do="leave" data-to="' + id + '">' + esc(name) + '</a>' }
    return '<aside class="ak-side"><div class="ak-logo"><b>' + esc(T('admin.shell.brand')) + '</b><small>' + esc(T('admin.shell.small')) + ' · mjrp-playlist-generator.web.app</small></div><div class="ak-group">' + esc(T('admin.shell.group')) + '</div>' +
      '<nav class="ak-nav" aria-label="' + esc(T('admin.nav.label')) + '">' + item('overview', T('admin.overview.title')) + ['file', 'identity', 'tab', 'menu', 'texts', 'crate', 'recipes'].map(function (id) { return item(id, T('admin.nav.' + id)) }).join('') +
      '<span class="off">' + esc(T('admin.nav.switches')) + '</span></nav>' +
      '<div class="ak-side-end"><div class="ak-who"><span class="ak-avatar">M</span><span><b>' + esc(T('admin.who.you')) + '</b><small>' + esc(T('admin.who.role')) + '</small></span></div><a data-do="leave" data-to="site">' + esc(T('admin.foot.site')) + '</a><a data-do="leave" data-to="out">' + esc(T('admin.foot.signOut')) + '</a></div></aside>'
  }
  function top() {
    var n = unsavedCount(), held = S.save === 'confirm', bad = NEW && invalidRecipes().length
    var info = bad ? P(bad === 1 ? '1 texto fora do limite' : bad + ' textos fora do limite') : esc(n ? TP('admin.recipes.bar.unsaved', n) : T('admin.bar.saved'))
    return '<header class="ak-top"><button type="button" class="ak-btn ak-menu-btn" data-do="drawer">☰ Menu</button><h1>' + esc(T('admin.recipes.title')) + '<small>' + esc(T('admin.recipes.lead')) + '</small></h1>' +
      '<div class="cms-bar' + (bad ? ' bad' : n ? ' has' : '') + '"><div class="cms-bar-info" aria-live="polite"><b>' + info + '</b></div><div class="cms-acts">' +
      '<button type="button" class="ak-btn" id="discard" data-do="discard"' + (n ? '' : ' disabled') + '>' + esc(T('admin.bar.discard')) + '</button><button type="button" class="ak-btn pri" id="save" data-do="save"' + (n && !held && !bad && !S.builder ? '' : ' disabled') + '>' + esc(T('admin.bar.save')) + '</button></div></div></header>'
  }
  /** F106 REQ-01: the rule «base e ajuste», in bold, in the head of the section (under the bar that stays, so it does not ride along the page). */
  function ruleBand() {
    return '<div class="rcp-rule" role="note" aria-label="A regra base e ajuste"><p class="rcp-rule-k">' + P('Base e ajuste') + '</p><p><strong>' + P('<em>Ingredientes</em> são ' + esc(RULE.ing)) + '</strong></p><p><strong>' + P('<em>Temperos</em> são ' + esc(RULE.sea)) + '</strong></p></div>'
  }
  var NAME = { ref: 'Referência · a receita de hoje', a: 'Opção A · duas seções, uma embaixo da outra', b: 'Opção B · lado a lado, em duas colunas', c: V2 ? 'Painel · v2 · as suas seis perguntas em todo rótulo' : 'Painel · Ingredientes e temperos, sobre as abas da F103' }
  function render(focusId) {
    var active = document.activeElement, keepFocus = focusId ? { id: focusId } : active && active.id ? { id: active.id, at: active.selectionStart } : null
    var strip = '<div class="proto"><b>' + NAME[MODE] + '</b><label>Cenário <select id="scn">' + SCENARIOS.map(function (s) { return '<option value="' + s[0] + '"' + (s[0] === S.id ? ' selected' : '') + '>' + s[1] + '</option>' }).join('') + '</select></label>' +
      '<span>' + (NEW ? 'F106 sobre a opção C aprovada da F103. Textos e receitas reais. <u>Sublinhado tracejado</u>: texto proposto pelo agente, à espera do MJRP.' : 'A tela de hoje, com as travas de hoje. Um texto fora do limite não é avisado antes de salvar.') + '</span></div>'
    document.getElementById('app').innerHTML = strip + '<div class="ak' + (S.drawer ? ' drawer' : '') + '" data-admin-skin="albumblender"' + (NEW ? ' data-new' : '') + '>' + side() +
      '<div class="ak-main">' + top() + (S.builder ? '' : ruleBand()) + '<main class="ak-pad">' + (S.builder ? builderPage() : listPage()) + '</main></div>' + (S.toast ? '<div class="rcp-toast" role="status">' + esc(S.toast) + '</div>' : '') + '</div>'
    if (keepFocus) { var el = document.getElementById(keepFocus.id); if (el) { el.focus({ preventScroll: !focusId }); if (keepFocus.at !== undefined && keepFocus.at !== null) { try { el.setSelectionRange(keepFocus.at, keepFocus.at) } catch (e) { /* not a text field */ } } } }
  }
  var toastTimer
  function toast(text) { S.toast = text; clearTimeout(toastTimer); toastTimer = setTimeout(function () { S.toast = ''; render() }, 2600) }
  var settle = function () { if (S.save && S.save.said) S.save = null; S.guard = false; S.saidProposed = false; S.fresh = null }
  var PLACE = { overview: T('admin.overview.title'), site: 'o site', out: 'a saída da conta', own: 'a tela da fonte própria, com IA' }
  function move(id, to) {
    var from = S.order.indexOf(id); if (to < 0 || to >= S.order.length) return
    S.order.splice(from, 1); S.order.splice(to, 0, id); S.said = T('admin.recipes.said.moved', { name: shownName(S.recipes[id]), place: to + 1 })
  }
  function keepBuilder() {
    var b = S.builder
    if (noName(b.recipe)) { b.tried = true; if (MODE === 'c') S.tab = 'txt'; return 'recipe-builder-name-pt' }
    if (b.editing) { S.recipes[b.editing] = b.recipe; S.said = T('admin.recipes.said.blocks', { name: shownName(b.recipe) }); S.open = b.editing }
    else { var id = 'recipe-' + (S.order.length + 1); b.recipe.visible = false; b.recipe.isNew = true; S.recipes[id] = b.recipe; S.order.push(id); S.said = T('admin.recipes.said.added', { name: shownName(b.recipe) }); S.open = id }
    S.builder = null; S.tab = 'ing'
    return null
  }

  document.addEventListener('click', function (event) {
    var el = event.target.closest('[data-do]'); if (!el) return
    var act = el.dataset.do, d = el.dataset, focus = null
    settle()
    if (act === 'configure') { S.open = S.open === d.id ? null : d.id; S.tab = 'ing' }
    else if (act === 'tab') { S.tab = d.v }
    else if (act === 'duplicate') { focus = 'cfg-' + duplicate(S, d.id) }
    else if (act === 'jump') { event.preventDefault(); var target = document.getElementById(d.to); if (target) { target.scrollIntoView({ block: 'start' }); var h = target.querySelector('h3'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }) } } return }
    else if (act === 'color') R(d.id).look.color = d.v
    else if (act === 'icon') R(d.id).look.icon = d.v
    else if (act === 'visible') { var r = S.recipes[d.id]; if (r.visible && S.recommended === d.id) S.guard = true; else { r.visible = !r.visible; S.said = T('admin.recipes.said.' + (r.visible ? 'shown' : 'hidden'), { name: shownName(r) }) } }
    else if (act === 'recommend') { S.recommended = d.id; S.said = T('admin.recipes.said.recommended', { name: shownName(S.recipes[d.id]) }) }
    else if (act === 'up') move(d.id, S.order.indexOf(d.id) - 1)
    else if (act === 'down') move(d.id, S.order.indexOf(d.id) + 1)
    else if (act === 'save') S.save = 'confirm'
    else if (act === 'save-back') S.save = null
    else if (act === 'save-confirm') { S.order.forEach(function (id) { delete S.recipes[id].isNew }); S.saved = clone({ order: S.order, recommended: S.recommended, recipes: S.recipes }); S.save = { said: T('admin.recipes.saved') } }
    else if (act === 'discard') { var back = clone(S.saved); S.order = back.order; S.recommended = back.recommended; S.recipes = back.recipes; S.save = null; S.said = T('admin.recipes.said.discarded'); if (S.open && !S.recipes[S.open]) S.open = null }
    else if (act === 'new-recipe') { S.builder = { recipe: blankRecipe(), editing: null, from: 'blank', tried: false }; S.tab = 'ing'; window.scrollTo(0, 0) }
    else if (act === 'edit-blocks') { S.builder = { recipe: clone(S.recipes[d.id]), editing: d.id, from: 'edit', tried: false }; S.tab = 'ing'; window.scrollTo(0, 0) }
    else if (act === 'to-list') { S.builder = null; S.drawer = false; S.tab = 'ing' }
    else if (act === 'keep-builder') focus = keepBuilder()
    else if (act === 'goto-name') { S.tab = 'txt'; focus = 'recipe-builder-name-pt' }
    else if (act === 'goto-error') { S.open = d.id; S.tab = 'txt'; focus = ['recipe', d.id, d.field, d.loc].join('-') }
    else if (act === 'from') { if (d.v === 'blank') S.builder = { recipe: blankRecipe(), editing: null, from: 'blank', tried: false }; else { var copy = clone(S.recipes[d.v]); copy.fromCode = false; copy.visible = false; LOCALES.forEach(function (loc) { if (copy.texts[loc].name) copy.texts[loc].name += T('admin.recipes.copyMark') }); S.builder = { recipe: copy, editing: null, from: d.v, tried: false } } }
    else if (act === 'source') S.builder.recipe.definition.source = d.v
    else if (act === 'direction') S.builder.recipe.definition.direction = d.v
    else if (act === 'grouping') S.builder.recipe.definition.grouping = d.v
    else if (act === 'step') S.builder.recipe.definition[d.name] += Number(d.by)
    else if (act === 'drawer') S.drawer = !S.drawer
    else if (act === 'leave') { S.drawer = false; toast('Fora deste protótipo: ' + (PLACE[d.to] || T('admin.nav.' + d.to)) + '.') }
    render(focus)
  })
  document.addEventListener('click', function (event) { if (S.drawer && !event.target.closest('.ak-side') && !event.target.closest('[data-do="drawer"]')) { S.drawer = false; render() } }, true)
  document.addEventListener('input', function (event) {
    var el = event.target, d = el.dataset
    if (d.text) { settle(); R(d.text).texts[d.loc][d.field] = el.value; render() }
    else if (d.range) { S.builder.recipe.definition[d.range] = Number(el.value); render() }
  })
  document.addEventListener('change', function (event) {
    var el = event.target, d = el.dataset
    if (el.id === 'scn') { location.hash = 's=' + el.value + (document.body.classList.contains('bare') ? '&bare=1' : ''); return }
    if (d.shown) { settle(); var r = R(d.shown); r.shown = INGREDIENTS.filter(function (i) { return i === d.ingredient ? el.checked : r.shown.indexOf(i) >= 0 }); render() }
    else if (d.start) { settle(); var v = el.value; R(d.start).start[d.ingredient] = isNaN(Number(v)) ? v : Number(v); render() }
  })
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && S.drawer) { S.drawer = false; render() }
    // the tabs of option C: the arrows move between them, as a tab list does
    var tab = event.target.closest && event.target.closest('[role="tab"]')
    if (tab && ['ArrowRight', 'ArrowLeft', 'Home', 'End'].indexOf(event.key) >= 0) { S.tab = event.key === 'Home' ? 'ing' : event.key === 'End' ? 'txt' : S.tab === 'ing' ? 'txt' : 'ing'; render(tab.id.replace(/-(ing|txt)$/, '-' + S.tab)); event.preventDefault() }
  })
  function boot() {
    var args = {}; location.hash.replace(/^#/, '').split('&').forEach(function (pair) { var kv = pair.split('='); if (kv[0]) args[kv[0]] = kv[1] || '1' })
    document.body.classList.toggle('bare', Boolean(args.bare))
    S = start(SCENARIOS.some(function (s) { return s[0] === args.s }) ? args.s : 'list'); render(); window.scrollTo(0, 0)
  }
  window.addEventListener('hashchange', boot)
  boot()
})()
