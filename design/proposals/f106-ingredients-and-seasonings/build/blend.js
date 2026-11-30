/*
 * F106 · «base e ajuste» on the Blend screen. One script for three files (MODE: ref = the screen of today, a = two titled groups, both open,
 * b = the seasonings folded under «Ajustar temperos»; a2 = round 2 of option A, the one the owner chose, after his «clutter, excesso de info»:
 * no sentence under the step's title, no line under a question, the fixed answers as chips). The texts are the real dictionaries and the recipes are the six of the code
 * (window.DATA, written by build.mjs from the source); what the owner turned on in the Painel is the SCENARIO's. The two options show the
 * same controls from the same model: the only axis is how much of the seasonings stays in sight.
 * The rules it follows are the app's: what a recipe shows (models/recipeIngredients.js), where each ingredient starts (`startsOf`: the block's
 * own take, skip and source), how far the skip goes (`skipRangeOf`), when the duration shows (`showsDuration`).
 * URL: #s=<scenario>&bare=1 (bare: no strip, for the comparator).
 */
(function () {
  'use strict'
  var MODE = document.documentElement.dataset.mode
  var NEW = MODE !== 'ref'
  var V2 = MODE === 'a2' // round 2 (MJRP, 2026-11-30: «clutter:, excesso de infor:», «e tá bem feio o que está no print»)
  var OPEN = MODE === 'a' || MODE === 'a2'
  var D = window.DATA, PT = D.pt
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] }) }
  function T(key, vars) { var s = PT[key] === undefined ? key : PT[key]; for (var n in (vars || {})) s = s.split('{' + n + '}').join(vars[n]); return s }
  /** A text the agent proposes (not in the dictionaries yet): dashed underline, as in the other prototypes. */
  var P = function (s) { return MODE === 'a2' ? '<span class="pp2">' + s + '</span>' : '<u class="pp">' + s + '</u>' } // round 2: a small dot after the text, no underline
  var clone = function (value) { return JSON.parse(JSON.stringify(value)) }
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
    clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>',
    list: '<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>',
    'list-music': '<path d="M21 15V6M12 12H3M16 6H3M12 18H3"/><circle cx="18.5" cy="15.5" r="2.5"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
    scale: '<path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1ZM2 16l3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1ZM7 21h10M12 3v18M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    merge: '<circle cx="18" cy="18" r="3"/><circle cx="6" cy="6" r="3"/><path d="M6 21V9a9 9 0 0 0 9 9"/>',
    shuffle: '<path d="M2 18h1.4c1.3 0 2.5-.6 3.3-1.7l6.1-8.6c.7-1.1 2-1.7 3.3-1.7H22"/><path d="m18 2 4 4-4 4M2 6h1.9c1.5 0 2.9.9 3.6 2.2M22 18h-5.9c-1.3 0-2.6-.7-3.3-1.8l-.5-.8"/><path d="m18 14 4 4-4 4"/>',
    down: '<polyline points="6 9 12 15 18 9"/>',
    'arrow-up': '<line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/>',
    'arrow-down': '<line x1="12" y1="5" x2="12" y2="19"/><polyline points="19 12 12 19 5 12"/>',
    'skip-forward': '<polygon points="5 4 15 12 5 20 5 4"/><line x1="19" y1="5" x2="19" y2="19"/>'
  }
  var icon = function (name, cls) { return '<svg class="i' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[name] || ICONS.music) + '</svg>' }

  // ----- the words follow the source and the priority of the recipe (F106 REQ-03) -----
  var WORDS = {
    spotify: { top: ['mais populares', 'mais popular'], bottom: ['menos ouvidas', 'menos ouvida'] },
    bea: { top: ['mais bem avaliadas', 'mais bem avaliada'], bottom: ['pior avaliadas', 'pior avaliada'] },
    combined: { top: ['melhores', 'melhor'], bottom: ['piores', 'pior'] },
    user: { top: ['primeiras do seu ranking', 'primeira do seu ranking'], bottom: ['últimas do seu ranking', 'última do seu ranking'] }
  }
  /** The owner's own words for the six questions of a recipe (MJRP, 2026-11-30): labels as he wrote them, never marked as a proposal. */
  var Q = { source: 'Qual fonte de ranqueamento utilizar?', skip: 'Quantas faixas pular?', take: 'Quantas faixas selecionar?', grouping: 'Qual o agrupamento utilizar' }
  var SOURCE_NAME = { spotify: T('ui.recipe.source.spotify.label'), bea: T('ui.recipe.source.bea.label'), combined: T('ui.recipe.source.combined.label'), user: 'A sua classificação' }
  var CODE_BASE = { 'mjrp-balanced-cascade': 'combined', 'top-n-popular': 'spotify', 'top-n-acclaimed': 'bea', 'top-n-user': 'user' }

  // ----- the catalog: the six recipes of the code, as the owner has them -----
  var ORDER = ['mjrp-balanced-cascade', 'top-n-popular', 'top-n-acclaimed', 'deep-cuts', 'least-played', 'top-n-user']
  var PUBLISHED = { 'deep-cuts': 'Deep cuts Spotify', 'top-n-user': 'As Melhores (Meu Ranking)' }
  var GROUPINGS = [['by_album', 'disc'], ['flat_ranked', 'trending-up'], ['artist_rank', 'users'], ['ranked_interleave', 'merge'], ['shuffle', 'shuffle']]
  var STRUCTURES = [['single', 'list-music'], ['multiple', 'grid'], ['auto', 'sparkles']]
  var SOURCES = [['spotify', 'trending-up'], ['bea', 'award'], ['combined', 'scale']]
  function recipeOf(id) {
    var key = camel(id), def = D.definitions[id] ? clone(D.definitions[id]) : null
    return { id: id, name: PUBLISHED[id] || T('blend.recipes.' + key + '.name'), description: T('blend.recipes.' + key + '.description'), badge: PT['blend.recipes.' + key + '.badge'] || T('ui.recipe.badgeDefault'),
      look: D.codeLooks[id], shown: clone(D.shown[id]), definition: def, start: {} }
  }
  var baseOf = function (recipe) { return recipe.definition ? { source: recipe.definition.source, direction: recipe.definition.direction } : { source: CODE_BASE[recipe.id] || 'combined', direction: 'top' } }
  var wordsOf = function (recipe) { var b = baseOf(recipe); return (WORDS[b.source] || WORDS.combined)[b.direction] }
  var pillOf = function (recipe) { var b = baseOf(recipe); return 'p-' + ({ spotify: 'green', bea: 'rose' }[recipe.id === 'mjrp-balanced-cascade' ? '' : b.source] || recipe.look.color) }
  /** models/recipeIngredients.js `skipRangeOf` and `skipRangeFor`. */
  function skipRange(recipe, choices) {
    var def = recipe.definition, own = def ? def.skip : 0, byTop = def ? Boolean(recipe.shown.trackCount) : true
    return { min: own, max: Math.max(10, own + 5), take: byTop ? choices.trackCount : def.take }
  }
  /** `startsOf`: the owner's start, else the recipe's own value of what stands over its blocks. */
  function startsOf(recipe) {
    var def = recipe.definition, out = {}
    if (recipe.shown.skip) out.skip = def ? def.skip : 0
    if (recipe.shown.trackCount && def) out.trackCount = def.take
    if (recipe.shown.rankingType && def && SOURCE_NAME[def.source] && def.source !== 'user') out.rankingType = def.source
    for (var k in recipe.start) out[k] = recipe.start[k]
    return out
  }
  var showsDuration = function (recipe, choices) { return Boolean(recipe.shown.duration) || (Boolean(recipe.shown.outputMode) && choices.outputMode !== 'single') }

  // ----- the scenarios -----
  var SCENARIOS = [
    ['top', 'Do topo · Top Faixas por Popularidade no Spotify'],
    ['bottom', 'Do fim · As menos ouvidas, com «quantas» e «pular» ligados no Painel'],
    ['bottom5', 'Do fim · As menos ouvidas, o bloco pega 5 (começa em 5)'],
    ['deep', 'Do topo, pulando · Deep cuts Spotify'],
    ['bea', 'Do topo, pela crítica · Top Faixas Aclamadas no BestEverAlbums'],
    ['user', 'Do topo, pelo ranking da pessoa · As Melhores (Meu Ranking)'],
    ['ze', 'A recomendada · Playlists Equilibradas do Zé'],
    ['adjusted', 'Temperos ajustados · dois fora do padrão da receita'],
    ['fixed', 'Nada da base para ajustar · As menos ouvidas como nasce no código'],
    ['noseason', 'Sem temperos · o dono desligou os três no Painel']
  ]
  var PICK = { top: 'top-n-popular', bottom: 'least-played', bottom5: 'least-played', deep: 'deep-cuts', bea: 'top-n-acclaimed', user: 'top-n-user', ze: 'mjrp-balanced-cascade', adjusted: 'top-n-popular', fixed: 'least-played', noseason: 'top-n-popular' }
  var S
  function choose(id) {
    S.recipeId = id
    var starts = startsOf(S.recipes[id])
    for (var k in starts) S.choices[k] = starts[k]
    if (!S.recipes[id].definition && S.recipes[id].shown.trackCount && S.recipes[id].start.trackCount === undefined) S.choices.trackCount = D.defaultChoices.trackCount
    S.starts = clone(D.defaultChoices); for (var j in starts) S.starts[j] = starts[j] // where this recipe starts: what «ajustado» is measured against
    S.open = false
  }
  function start(id) {
    var recipes = {}
    ORDER.forEach(function (rid) { recipes[rid] = recipeOf(rid) })
    if (id === 'bottom' || id === 'bottom5') { recipes['least-played'].shown.trackCount = true; recipes['least-played'].shown.skip = true }
    if (id === 'bottom5') recipes['least-played'].definition.take = 5
    if (id === 'noseason') { recipes['top-n-popular'].shown.groupingStrategy = false; recipes['top-n-popular'].shown.outputMode = false }
    S = { id: id, recipes: recipes, recommended: 'mjrp-balanced-cascade', choices: clone(D.defaultChoices), starts: null, open: false }
    choose(PICK[id])
    if (id === 'adjusted') { S.choices.groupingStrategy = 'flat_ranked'; S.choices.outputMode = 'multiple'; S.open = true }
  }

  // ----- the controls -----
  function label(iconName, html, forId) { return '<' + (forId ? 'label for="' + forId + '"' : 'p') + ' class="ig-l">' + icon(iconName) + html + '</' + (forId ? 'label' : 'p') + '>' }
  /** F106: the owner's question as the label, and under it the words of THIS recipe (its source and its priority: REQ-03). */
  function ask(iconName, question, subHtml, forId, unit) {
    if (V2) subHtml = '' // round 2: the recipe's words live in the control, not in a line under the question
    if (V2 && unit) return '<' + (forId ? 'label for="' + forId + '"' : 'p') + ' class="ig-l own alone">' + icon(iconName) + esc(question) + ' <span class="unit">' + P(esc(unit)) + '</span></' + (forId ? 'label' : 'p') + '>'
    return '<' + (forId ? 'label for="' + forId + '"' : 'p') + ' class="ig-l own' + (subHtml ? '' : ' alone') + '">' + icon(iconName) + esc(question) + '</' + (forId ? 'label' : 'p') + '>' + (subHtml ? '<p class="ig-s">' + subHtml + '</p>' : '') }
  function topNumber(recipe) {
    var bottom = baseOf(recipe).direction === 'bottom', das = 'das ' + wordsOf(recipe)[0], n = S.choices.trackCount
    var head = NEW ? ask('music', Q.take, P('Quantas ' + esc(das) + ' por álbum'), null, 'por álbum') : label('music', esc(T('ui.recipe.topNumber.label')))
    return '<div data-ing="trackCount">' + head + '<div class="g5" role="group" aria-label="' + (NEW ? esc(Q.take) + ' Quantas ' + esc(das) + ' por álbum' : esc(T('ui.recipe.topNumber.label'))) + '">' +
      [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (v) { return '<button type="button" class="ob" id="tc-' + v + '" aria-pressed="' + (n === v) + '" data-do="trackCount" data-v="' + v + '">' + (NEW && bottom ? v : esc(T('ui.recipe.topNumber.option', { n: v }))) + '</button>' }).join('') +
      '</div>' + (NEW ? '' : '<p class="ig-h">' + esc(T('ui.recipe.topNumber.hint')) + '</p>') + '</div>'
  }
  /** The sentence under the slider of the skip, by the source and the priority (F106), with its singular and its zero. */
  function skipSays(recipe, skip, take) {
    var w = wordsOf(recipe), spot = baseOf(recipe).source === 'spotify' ? ' no Spotify' : ''
    var takes = take === 1 ? 'pega a seguinte (a ' + (skip + 1) + 'ª)' : 'pega as ' + take + ' seguintes (da ' + (skip + 1) + 'ª à ' + (skip + take) + 'ª)'
    if (skip === 0) return 'Não pula nenhuma: pega ' + (take === 1 ? 'a ' + w[1] : 'as ' + take + ' ' + w[0]) + ' de cada álbum' + spot + '.'
    return 'Pula ' + (skip === 1 ? 'a ' + w[1] : 'as ' + skip + ' ' + w[0]) + ' de cada álbum' + spot + ' e ' + takes + '.'
  }
  /** What the slider of the skip says beside and under it: written again alone while the slider moves, so the slider keeps the drag. */
  function skipParts(recipe) {
    var range = skipRange(recipe, S.choices), base = baseOf(recipe), w = wordsOf(recipe)
    var value = Math.min(Math.max(S.choices.skip, range.min), range.max), extra = value - range.min
    var plain = !(base.source === 'spotify' && base.direction === 'top') ? 'Plain' : ''
    var says = !NEW ? esc(T('ui.recipe.skip.says' + plain, { skip: value, take: range.take, first: value + 1, last: value + range.take })) : P(esc(skipSays(recipe, value, range.take)))
    var cell = function (p) { return p <= value ? 'skipped' : p <= value + range.take ? 'taken' : 'rest' }
    return {
      num: '<span class="num" id="skip-num">' + value + '</span>' + (range.min > 0 ? '<small>' + esc(extra ? T('ui.recipe.skip.plus', { base: range.min, x: extra }) : T('ui.recipe.skip.base', { base: range.min })) + '</small>' : ''),
      rest: '<p class="' + (V2 ? 'vh' : 'ig-h') + '" id="skip-says" aria-live="polite">' + (V2 ? esc(skipSays(recipe, value, range.take)) : says) + '</p><div class="strip" aria-hidden="true">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map(function (p) { return '<span class="' + cell(p) + '">' + p + '</span>' }).join('') + '</div>' +
        '<div class="leg" aria-hidden="true"><span><i class="k1"></i>' + esc(T('ui.recipe.skip.skipped')) + '</span><span><i class="k2"></i>' + esc(T('ui.recipe.skip.taken')) + '</span><span><i class="k3"></i>' + esc(T('ui.recipe.skip.rest')) + '</span>' +
        (NEW ? '<span>' + P((V2 ? '1 = a ' : '1 é a ') + esc(w[1]) + (V2 ? '' : ' do álbum')) + '</span>' : '') + '</div><p class="ig-h">' + esc(T('ui.recipe.skip.fewer')) + '</p>'
    }
  }
  function skipControl(recipe) {
    var range = skipRange(recipe, S.choices), base = baseOf(recipe), w = wordsOf(recipe), parts = skipParts(recipe)
    var value = Math.min(Math.max(S.choices.skip, range.min), range.max)
    var plain = !(base.source === 'spotify' && base.direction === 'top') ? 'Plain' : ''
    var head = NEW ? ask('compass', Q.skip, P('Quantas das ' + esc(w[0]) + ' pular'), 'skip-slider', 'por álbum') : label('compass', esc(T('ui.recipe.skip.label' + plain)), 'skip-slider')
    return '<div data-ing="skip">' + head + '<div class="sl"><input type="range" id="skip-slider" min="' + range.min + '" max="' + range.max + '" step="1" value="' + value + '" aria-valuetext="' + esc(NEW ? skipSays(recipe, value, range.take) : T('ui.recipe.skip.valueText' + plain, { n: value })) + '" aria-describedby="skip-says" data-range="skip">' +
      '<span class="numw" id="skip-numw">' + parts.num + '</span></div><div id="skip-rest">' + parts.rest + '</div></div>'
  }
  function grouping(recipe) {
    var options = GROUPINGS.filter(function (g) { return !(recipe.definition && g[0] === 'shuffle') })
    var name = NEW ? Q.grouping : T('ui.recipe.grouping.label')
    return '<div data-ing="groupingStrategy">' + (NEW ? ask('layers', name) : label('layers', esc(name))) + '<div class="g4" role="group" aria-label="' + esc(name) + '">' + options.map(function (g) {
      var key = 'ui.recipe.grouping.' + camel(g[0])
      return '<button type="button" class="gb" id="gr-' + g[0] + '" aria-pressed="' + (S.choices.groupingStrategy === g[0]) + '" data-do="groupingStrategy" data-v="' + g[0] + '"><span>' + icon(g[1]) + '<b>' + esc(T(key + '.label')) + '</b></span><small>' + esc(T(key + '.description')) + '</small></button>'
    }).join('') + '</div>' + (recipe.definition ? '<p class="ig-h">' + esc(T('ui.recipe.grouping.noShuffle')) + '</p>' : '') + '</div>'
  }
  function wide(kind, list, key, iconName, chosen, own) {
    var name = own || T(key + '.label')
    return '<div data-ing="' + kind + '">' + (own ? ask(iconName, name) : label(iconName, esc(name))) + '<div class="g3" role="group" aria-label="' + esc(name) + '">' + list.map(function (o) {
      return '<button type="button" class="wb" id="' + kind + '-' + o[0] + '" aria-pressed="' + (chosen === o[0]) + '" data-do="' + kind + '" data-v="' + o[0] + '"><span class="sq">' + icon(o[1]) + '</span><span><b>' + esc(T(key + '.' + o[0] + '.label')) + '</b><small>' + esc(T(key + '.' + o[0] + '.description')) + '</small></span></button>'
    }).join('') + '</div></div>'
  }
  var structure = function () { return wide('outputMode', STRUCTURES, 'ui.recipe.structure', 'grid', S.choices.outputMode, V2 ? 'Qual a configuração de playlists? Uma ou mais.' : NEW ? 'Uma ou várias Playlists?' : undefined) } // the owner's question (MJRP, 2026-11-30); today keeps «Estrutura da playlist»
  var source = function () { return wide('rankingType', SOURCES, 'ui.recipe.source', 'trending-up', S.choices.rankingType, NEW ? Q.source : null) }
  function duration() {
    var text = NEW ? P('Duração total de cada playlist (minutos)') : esc(T('ui.recipe.duration.label'))
    return '<div data-ing="duration">' + label('clock', text, 'dur-slider') + '<div class="sl"><input type="range" id="dur-slider" min="30" max="180" step="5" value="' + S.choices.duration + '" aria-valuetext="' + S.choices.duration + ' minutos" data-range="duration">' +
      '<span class="num" id="dur-num">' + esc(T('ui.recipe.duration.value', { minutes: S.choices.duration })) + '</span></div>' + (V2 ? '' : '<p class="ig-h">' + esc(T('ui.recipe.duration.hint')) + '</p>') + '</div>'
  }

  // ----- step 3, today: one list, in today's order -----
  function ingredientsToday(recipe) {
    var sh = recipe.shown
    return '<div class="igs">' + (sh.trackCount ? topNumber(recipe) : '') + (sh.skip ? skipControl(recipe) : '') + (sh.groupingStrategy ? grouping(recipe) : '') + (sh.outputMode ? structure() : '') +
      (showsDuration(recipe, S.choices) ? duration() : '') + (sh.rankingType ? source() : '') + '</div>'
  }

  // ----- NEW (F106): the base is step 3, the adjustments are step 4 (MJRP, 2026-11-30: «não devem ser o mesmo passo») -----
  var decLine = function (out, head) { return '<p class="dec"><b>' + (head || 'Ingredientes já prontos:') + '</b>' + out.map(function (o) { return '<span><small>' + P(esc(o[0])) + '</small>' + P(esc(o[1])) + '</span>' }).join('') + '</p>' }
  /** What of the base the recipe decides alone: one quiet line, so the four questions of the base are always answered on the screen. */
  /** Round 2: the same answers as chips: an icon and the value in the recipe's accent, the name of the question for a screen reader only. */
  var chipRows = 0
  function chips(head, list, recipe) {
    var id = 'rdy-' + (chipRows += 1)
    return '<div class="rdy"><b id="' + id + '">' + head + '</b><ul class="' + pillOf(recipe) + '" aria-labelledby="' + id + '">' + list.map(function (c) {
      return '<li>' + icon(c[0]) + (c[1] ? '<span class="vh">' + esc(c[1]) + ': </span>' : '') + (c[3] ? P(esc(c[2])) : esc(c[2])) + '</li>'
    }).join('') + '</ul></div>'
  }
  function decidedChips(recipe) {
    var sh = recipe.shown, base = baseOf(recipe), w = wordsOf(recipe), def = recipe.definition, out = []
    var src = { spotify: 'trending-up', bea: 'award', combined: 'scale', user: 'user' }
    if (!sh.rankingType) out.push([src[base.source] || 'scale', 'Fonte', SOURCE_NAME[base.source] || 'Fonte própria', !SOURCE_NAME[base.source] || base.source === 'user'])
    out.push(base.direction === 'top' ? ['arrow-up', 'Prioridade', 'Top · ' + w[0], true] : ['arrow-down', 'Prioridade', 'Bottom · ' + w[0], true])
    if (recipe.id === 'mjrp-balanced-cascade') out.push(['music', '', 'Seleciona pela duração da playlist', true])
    else {
      if (!sh.skip) out.push(['skip-forward', '', def && def.skip > 0 ? 'Pula ' + def.skip + ' por álbum' : 'Pula nenhuma', true])
      if (!sh.trackCount && def) out.push(['music', '', 'Seleciona ' + def.take + ' por álbum', true])
    }
    return chips('Ingredientes já prontos:', out, recipe)
  }
  function decided(recipe) {
    if (V2) return decidedChips(recipe)
    var sh = recipe.shown, base = baseOf(recipe), w = wordsOf(recipe), def = recipe.definition, out = []
    if (!sh.rankingType) out.push(['Fonte', SOURCE_NAME[base.source] || 'Fonte própria'])
    out.push(['Prioridade', (base.direction === 'top' ? 'Top' : 'Bottom') + ' (as ' + w[0] + ')'])
    if (recipe.id === 'mjrp-balanced-cascade') out.push(['Seleciona', 'o que couber na duração de cada playlist'])
    else {
      if (!sh.skip) out.push(['Pula', def && def.skip > 0 ? def.skip + ' por álbum' : 'nenhuma'])
      if (!sh.trackCount && def) out.push(['Seleciona', def.take + ' por álbum'])
    }
    return decLine(out)
  }
  function stepIngredients(recipe) {
    var sh = recipe.shown
    return (V2 ? '' : '<p class="say">' + P('A base da receita: de onde vêm as faixas e quantas entram.') + '</p>') + '<div class="igs">' + decided(recipe) + (sh.rankingType ? source() : '') + (sh.skip ? skipControl(recipe) : '') + (sh.trackCount ? topNumber(recipe) : '') + '</div>'
  }
  function seasonings(recipe) {
    var sh = recipe.shown, list = []
    if (sh.groupingStrategy) list.push(grouping(recipe))
    if (sh.outputMode) list.push(structure())
    if (showsDuration(recipe, S.choices)) list.push(duration())
    return list
  }
  /** The seasonings in words, and how many the person moved from where the recipe starts. */
  function seasoningWords(recipe) {
    var sh = recipe.shown, words = [], moved = 0
    var add = function (key, word) { words.push('<b>' + esc(word) + '</b>'); if (S.choices[key] !== S.starts[key]) moved += 1 }
    if (sh.groupingStrategy) add('groupingStrategy', T('ui.recipe.grouping.' + camel(S.choices.groupingStrategy) + '.label'))
    if (sh.outputMode) add('outputMode', T('ui.recipe.structure.' + S.choices.outputMode + '.label'))
    if (showsDuration(recipe, S.choices)) add('duration', S.choices.duration + ' min')
    return { words: words, moved: moved }
  }
  function stepSeasonings(recipe) {
    var seas = seasonings(recipe), sw = seasoningWords(recipe)
    var say = V2 ? '' : '<p class="say">' + P('Opcionais: começam no padrão da receita. Se você não mexer, nada muda.') + '</p>'
    var fixed = V2 ? chips(P('Temperos já prontos:'), [['clock', '', 'Faixas de qualquer duração', true]], recipe) : decLine([['Duração das faixas', 'Qualquer']], P('Temperos já prontos:'))
    if (!seas.length) return say + '<div class="igs">' + fixed + '<p class="none">' + P('Esta receita não tem outros temperos para ajustar.') + '</p></div>'
    // option A, and a step with one seasoning only (folding one control saves nothing): open
    if (OPEN || seas.length === 1) return say + '<div class="igs">' + fixed + seas.join('') + '</div>'
    var tag = sw.moved ? '<span class="tag on">' + P(sw.moved === 1 ? '1 ajustado' : sw.moved + ' ajustados') + '</span>' : '<span class="tag">' + P('no padrão da receita') + '</span>'
    return say + '<button type="button" class="fold" id="fold" aria-expanded="' + S.open + '"' + (S.open ? ' aria-controls="fold-b"' : '') + ' data-do="fold">' +
      '<span class="ft">' + P(S.open ? 'Fechar temperos' : 'Ajustar temperos') + '</span><span class="fv">' + sw.words.join(' · ') + '</span>' + tag + icon('down', 'chev') + '</button>' +
      (S.open ? '<div class="igs fold-b" id="fold-b">' + fixed + seas.join('') + '</div>' : '')
  }

  // ----- the page -----
  function heading(iconName, title, step) { return '<div class="hd"><span class="ic">' + icon(iconName) + '</span><h2>' + title + '</h2><span class="bdg">' + esc(T('blend.step', { n: step })) + '</span></div>' }
  function stepper() {
    var steps = NEW ? [['mix', 'disc'], ['recipe', 'file'], ['ingredients', 'list'], ['seasonings', 'layers'], ['blend', 'sparkles']] : [['mix', 'disc'], ['recipe', 'file'], ['ingredients', 'list'], ['blend', 'sparkles']]
    var last = steps.length - 1
    return '<div class="stp' + (NEW ? ' five' : '') + '">' + steps.map(function (s, i) {
      var done = i < last, now = i === last
      return '<div class="stp-s' + (done ? ' done' : now ? ' now' : '') + '"><div class="stp-m"><i>' + (done ? '✓' : icon(s[1])) + '</i><span>' + (s[0] === 'seasonings' ? P('Temperos') : esc(T('blend.stepper.' + s[0]))) + '</span></div>' + (i < last ? '<div class="stp-l' + (done ? ' done' : '') + '"></div>' : '') + '</div>'
    }).join('') + '</div>'
  }
  function cards() {
    return '<div class="cards">' + ORDER.map(function (id) {
      var r = S.recipes[id], rec = S.recommended === id, sel = S.recipeId === id
      return '<button type="button" class="rc' + (sel ? ' sel' : rec ? ' rec' : '') + '" id="rc-' + id + '" aria-pressed="' + sel + '" data-do="recipe" data-v="' + id + '">' + (rec ? '<span class="rc-top">' + esc(T('ui.recipe.recommended')) + '</span>' : '') +
        '<span class="rc-ic g-' + r.look.color + '">' + icon(r.look.icon) + '</span><h4>' + esc(r.name) + '</h4><span class="rc-pill ' + pillOf(r) + '">' + esc(r.badge) + '</span><p>' + esc(r.description) + '</p></button>'
    }).join('') + '</div>'
  }
  var NAME = { ref: 'Referência · a tela de Mistura de hoje', a: 'Opção A · Temperos num passo próprio, aberto', b: 'Opção B · Temperos num passo próprio, dobrado em «Ajustar temperos»',
    a2: { color: 'Prévia · as fichas na cor da receita', plain: 'Prévia · ícone e texto, sem ficha' }[document.documentElement.dataset.v] || 'Opção A · v2 · menos texto, «Ingredientes já prontos:» em fichas' }
  var SERIES = 'Rock dos anos 90'
  function render(focusId) {
    var recipe = S.recipes[S.recipeId], active = document.activeElement, keep = focusId || (active && active.id) || null
    var mode = S.choices.outputMode, skipOn = recipe.shown.skip
    var settings = skipOn ? T('blend.summary.settingsSkip', { duration: S.choices.duration, skip: S.choices.skip, mode: mode }) : T('blend.summary.settings', { duration: S.choices.duration, mode: mode })
    var note = skipOn ? T('blend.bar.readySkip', { recipe: recipe.name, skip: S.choices.skip, duration: S.choices.duration }) : T('blend.bar.ready', { recipe: recipe.name, duration: S.choices.duration })
    var strip = '<div class="proto"><b>' + NAME[MODE] + '</b><label>Cenário <select id="scn">' + SCENARIOS.map(function (s) { return '<option value="' + s[0] + '"' + (s[0] === S.id ? ' selected' : '') + '>' + s[1] + '</option>' }).join('') + '</select></label>' +
      '<span>' + (V2 ? 'Textos e receitas reais; a série é de exemplo. Um ponto <i class="dot"></i> depois de um texto: proposto pelo agente, à espera do MJRP.' : NEW ? 'Textos e receitas reais; a série é de exemplo. <u>Sublinhado tracejado</u>: texto proposto pelo agente, à espera do MJRP.' : 'A tela de hoje, redesenhada com os textos e as regras do código; a série é de exemplo.') + '</span></div>'
    document.getElementById('app').innerHTML = strip + '<main class="bl"><div class="bl-head"><div class="t"><span aria-hidden="true">🍹</span><h1>' + esc(T('blend.title')) + '</h1></div><p class="motto">' + esc(T('blend.motto')) + '</p>' + stepper() + '</div>' +
      '<section class="glass">' + heading('disc', esc(T('blend.step1.title')), 1) + '<div class="srs">' + icon('disc') + '<span><b>' + SERIES + '</b><small>' + D.series.length + ' álbuns · série de exemplo</small></span></div></section>' +
      '<section class="glass">' + heading('file', esc(T('blend.step2.title')), 2) + cards() + '</section>' +
      '<section class="glass" id="step3">' + heading('list', esc(T('blend.step3.title')), 3) + (NEW ? stepIngredients(recipe) : ingredientsToday(recipe)) + '</section>' +
      (NEW ? '<section class="glass" id="step4">' + heading('layers', 'Tempere!', 4) + stepSeasonings(recipe) + '</section>' : '') +
      '<section class="glass go">' + heading('sparkles', esc(T('blend.step4.title')), NEW ? 5 : 4) + '<p class="sum">' + esc(T('blend.summary.using')) + ' <b>' + esc(recipe.name) + '</b> ' + esc(T('blend.summary.on')) + ' <b>' + SERIES + '</b> ' + esc(settings) + '</p>' +
      '<button type="button" class="go-btn" data-do="go">' + esc(T(mode === 'multiple' ? 'blend.generate.multiple' : 'blend.generate.one')) + '</button></section></main>' +
      '<div class="bar"><p>' + esc(note) + '</p><button type="button" data-do="go">' + esc(T('blend.bar.button')) + '</button></div>'
    if (keep) { var el = document.getElementById(keep); if (el) el.focus({ preventScroll: true }) }
  }
  document.addEventListener('click', function (event) {
    var el = event.target.closest('[data-do]'); if (!el) return
    var act = el.dataset.do, v = el.dataset.v
    if (act === 'recipe') choose(v)
    else if (act === 'trackCount') S.choices.trackCount = Number(v)
    else if (act === 'fold') S.open = !S.open
    else if (act === 'go') return
    else S.choices[act] = v
    render(el.id)
  })
  // a slider keeps the focus and its place: only what it says is written again
  document.addEventListener('input', function (event) {
    var el = event.target, key = el.dataset.range
    if (!key) return
    S.choices[key] = Number(el.value)
    if (key === 'duration') document.getElementById('dur-num').textContent = T('ui.recipe.duration.value', { minutes: S.choices.duration })
    else { var parts = skipParts(S.recipes[S.recipeId]); document.getElementById('skip-numw').innerHTML = parts.num; document.getElementById('skip-rest').innerHTML = parts.rest }
  })
  document.addEventListener('change', function (event) {
    if (event.target.dataset.range) { render(event.target.id); return } // the slider let go: the summary and the bar follow
    if (event.target.id === 'scn') location.hash = 's=' + event.target.value + (document.body.classList.contains('bare') ? '&bare=1' : '')
  })
  function boot() {
    var args = {}; location.hash.replace(/^#/, '').split('&').forEach(function (pair) { var kv = pair.split('='); if (kv[0]) args[kv[0]] = kv[1] || '1' })
    document.body.classList.toggle('bare', Boolean(args.bare))
    start(SCENARIOS.some(function (s) { return s[0] === args.s }) ? args.s : 'top'); render(); window.scrollTo(0, 0)
    // the comparator opens each frame at the step this round is about
    var at = args.at && document.getElementById(args.at); if (at) window.scrollTo(0, at.getBoundingClientRect().top + window.scrollY - 12)
  }
  window.addEventListener('hashchange', boot)
  boot()
})()
