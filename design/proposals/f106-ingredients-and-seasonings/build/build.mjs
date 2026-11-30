/**
 * Builds the files of design/proposals/f106-ingredients-and-seasonings/ with the REAL data inside (the same reading as F103's build):
 *   - the texts: the Painel's dictionary (public/js/i18n/pt/admin.js) and the site's (public/js/i18n/{pt,en}/index.js: `ui.recipe.*`, `blend.*`);
 *   - the six recipes of the code: their looks (models/recipeLooks.js), what each shows and where the choices start (models/recipeIngredients.js),
 *     the blocks of the two recipes made of blocks (algorithms/DeepCutsAlgorithm.js, LeastPlayedAlgorithm.js), the closed lists and the limits
 *     (shared/content/recipes.js, recipeDefinition.js), the sample series (screens/admin/recipePreview.ts);
 *   - today's CSS of the recipes (`.rcp-*`, public/css/admin-skin.css).
 * The Blend screen: blend.css + blend.js, one file per mode (the screen of today and the two options; never one file with a switcher).
 * The Painel: panel.css + panel.js, which are F103's approved option C (design/proposals/f103-recipe-screen/build/app.*) with F106 on top.
 * Usage: node design/proposals/f106-ingredients-and-seasonings/build/build.mjs   (from the root of the repository)
 * Once the MJRP has seen a file, list it in SEEN: it is then written again only with --all (a version he saw is never overwritten).
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const OUT = path.dirname(HERE)
const REPO = path.resolve(HERE, '../../../..')
const read = (file) => fs.readFileSync(path.join(REPO, file), 'utf8')
const load = async (file) => import(pathToFileURL(path.join(REPO, file)).href)
/** A literal of the source (an object or an array), found by the text that opens it: read, never typed again here. */
function literal(source, opener, open = '{', close = '}') {
    const at = source.indexOf(opener)
    if (at < 0) throw new Error(`not found: ${opener}`)
    const from = at + opener.length - 1
    let depth = 0
    for (let i = from; i < source.length; i += 1) {
        if (source[i] === open) depth += 1
        if (source[i] === close) { depth -= 1; if (depth === 0) return new Function(`return (${source.slice(from, i + 1)})`)() }
    }
    throw new Error(`not closed: ${opener}`)
}

const adminPt = (await load('public/js/i18n/pt/admin.js')).admin
const sitePt = (await load('public/js/i18n/pt/index.js')).pt
const siteEn = (await load('public/js/i18n/en/index.js')).en
const pick = (dictionary, wanted) => Object.fromEntries(Object.entries(dictionary).filter(([key]) => wanted(key)))
const ofRecipes = (key) => key.startsWith('ui.recipe.') || key.startsWith('blend.recipes.')
const ofBlend = (key) => key.startsWith('ui.recipe.') || key.startsWith('blend.')
const recipes = await load('shared/content/recipes.js')
const definition = await load('shared/content/recipeDefinition.js')
const looks = await load('public/js/models/recipeLooks.js')
const ingredients = read('public/js/models/recipeIngredients.js')
const preview = read('public/js/screens/admin/recipePreview.ts')

const shared = {
    codeLooks: looks.CODE_LOOKS,
    shown: literal(ingredients, 'const SHOWN = Object.freeze({'),
    defaultChoices: literal(ingredients, 'export const DEFAULT_CHOICES = Object.freeze({'),
    definitions: {
        'deep-cuts': literal(read('public/js/algorithms/DeepCutsAlgorithm.js'), 'static definition = Object.freeze({'),
        'least-played': literal(read('public/js/algorithms/LeastPlayedAlgorithm.js'), 'static definition = Object.freeze({'),
    },
    series: literal(preview, 'export const SAMPLE_SERIES: readonly SampleAlbum[] = [', '[', ']'),
}
const panelData = {
    ...shared,
    pt: { ...Object.fromEntries(Object.entries(adminPt).filter(([key]) => !key.startsWith('admin.screens.'))), ...pick(sitePt, ofRecipes) },
    en: pick(siteEn, ofRecipes),
    colors: recipes.RECIPE_COLORS, icons: recipes.RECIPE_ICONS, textLimits: recipes.RECIPES_LIMITS,
    // F102 REQ-04: the blocks have a least and no most; the sliders of the lengths go as far as screens/admin/RecipeBuilder.tsx `SLIDER_TOP`
    blockLimits: { skip: { min: definition.RECIPE_MINIMUMS.skip, max: 9999 }, take: { min: definition.RECIPE_MINIMUMS.take, max: 9999 }, minSeconds: { min: 0, max: 300 }, maxSeconds: { min: 0, max: 1800 } }, blockDefaults: definition.RECIPE_DEFAULTS, sources: definition.RECIPE_SOURCES, groupings: definition.RECIPE_GROUPINGS,
}
// the Blend screen needs the words and the recipes, not the albums' tracks: only how many albums the sample series has
const blendData = { ...shared, series: shared.series.map((album) => ({ name: album.name })), pt: pick(sitePt, ofBlend) }

/* today's rules of the recipes, from the skin of production: from `.rcp-list` to the end of their phone block */
const skin = read('public/css/admin-skin.css')
const from = skin.indexOf('.rcp-list {')
const media = skin.indexOf('@media', from)
const end = skin.indexOf('\n}', media) + 2
if (from < 0 || media < 0) throw new Error('the recipes block of admin-skin.css was not found')
const panelCss = fs.readFileSync(path.join(HERE, 'panel.css'), 'utf8').replace('/*@@TODAY@@*/', skin.slice(from, end))
const own = (file) => fs.readFileSync(path.join(HERE, file), 'utf8')
// The owner's own words over today's texts, in the prototype (MJRP, 2026-11-30: «Estrutura da playlist => Uma ou várias Playlists?»)
// Round 2: «Uma ou várias Playlists?» => «Qual a configuração de playlists? Uma ou mais.» (MJRP, 2026-11-30); the files he saw keep the earlier words (SEEN)
const OWNER_WORDS = { 'admin.recipes.ingredient.outputMode': 'Qual a configuração de playlists? Uma ou mais.' } // on the Blend screen it is drawn as his question in blend.js
const owned = (text) => Object.entries(OWNER_WORDS).reduce((out, [key, word]) => out.split(`"${key}":"Estrutura da playlist"`).join(`"${key}":"${word}"`), text)
const json = (data) => owned(JSON.stringify(data)).replace(/</g, '\\u003c')

const BLEND = { css: own('blend.css'), js: own('blend.js'), data: json(blendData) }
const PANEL = { css: panelCss, js: own('panel.js'), data: json(panelData) }
const FILES = [
    [BLEND, 'ref', 'blend-reference-today.html', 'Mistura de hoje', 'Referência: o passo 3 da tela de Mistura como está hoje, uma lista só, com «Top nº» também numa receita do fim; quatro passos.'],
    [BLEND, 'a', 'blend-option-a-seasonings-step-open.html', 'Mistura · temperos abertos', 'Opção A: Ingredientes no passo 3 e Temperos num passo próprio, o 4, aberto com o padrão da receita.'],
    [BLEND, 'b', 'blend-option-b-seasonings-step-folded.html', 'Mistura · temperos dobrados', 'Opção B: Ingredientes no passo 3 e Temperos num passo próprio, o 4, dobrado em «Ajustar temperos» com o que está valendo à vista.'],
    // round 2 (MJRP, 2026-11-30: «clutter:, excesso de infor:», «e tá bem feio o que está no print»; «2 é seguir a opção A do protótipo»): a new file beside the ones he saw
    [BLEND, 'a2', 'blend-option-a-v2-fewer-words-chips.html', 'Mistura · A v2 · menos texto', 'Opção A, v2: sem as frases explicativas e sem a linha embaixo de cada pergunta; «Ingredientes já prontos:» em fichas; Temperos abertos no passo 4.'],
    // two previews of «Ingredientes já prontos:», for the comparator (the critique's MP-01: his «tá bem feio» is a visual doubt, so he chooses among forms on one axis)
    [BLEND, 'a2', 'blend-preview-ready-line-plain.html', 'Prévia · sem ficha', 'Prévia de «Ingredientes já prontos:»: ícone e texto, sem ficha.', 'plain'],
    [BLEND, 'a2', 'blend-preview-ready-line-recipe-colour.html', 'Prévia · ficha na cor da receita', 'Prévia de «Ingredientes já prontos:»: fichas na cor da receita.', 'color'],
    [PANEL, 'c', 'panel-ingredients-and-seasonings-v2-his-questions.html', 'Painel · v2 · as seis perguntas', 'O Painel, v2: nenhum rótulo de hoje ao lado das seis perguntas do MJRP (o resumo dos blocos, as opções do «pular», o bloco 5).', '2'],
    [PANEL, 'c', 'panel-ingredients-and-seasonings.html', 'Painel · base e ajuste', 'O Painel: a regra «base e ajuste» em negrito no cabeçalho de Receitas da Mistura, e «Configurar» e o construtor de blocos nos dois grupos, sobre as abas aprovadas da F103.'],
]
const SEEN = ['blend-reference-today.html', 'blend-option-a-seasonings-step-open.html', 'blend-option-b-seasonings-step-folded.html', 'panel-ingredients-and-seasonings.html']
const all = process.argv.includes('--all')
for (const [kind, mode, file, title, description, version] of FILES) {
    if (!all && SEEN.includes(file) && fs.existsSync(path.join(OUT, file))) { console.log(file, 'kept as seen'); continue }
    const html = `<!doctype html>
<html lang="pt-BR" data-mode="${mode}"${version ? ` data-v="${version}"` : ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="F106 · ${description}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Syne:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>
${kind.css}</style>
</head>
<body>
<div id="app"></div>
<script>window.DATA = ${kind.data}</script>
<script>
${kind.js}</script>
</body>
</html>
`
    fs.writeFileSync(path.join(OUT, file), html)
    console.log(file, Buffer.byteLength(html), 'bytes')
}
console.log(Object.keys(panelData.pt).length, 'texts of the Painel;', Object.keys(blendData.pt).length, 'texts of the Blend screen;', shared.series.length, 'sample albums;', Object.keys(shared.codeLooks).length, 'recipes of the code')
