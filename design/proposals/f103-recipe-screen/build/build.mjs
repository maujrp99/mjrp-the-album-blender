/**
 * Builds the four files of design/proposals/f103-recipe-screen/ from app.css and app.js, with the REAL data inside:
 *   - the texts: the Painel's dictionary (public/js/i18n/pt/admin.js) and the site's (public/js/i18n/{pt,en}/index.js: `ui.recipe.*`, `blend.recipes.*`);
 *   - the recipes of the code: their looks (models/recipeLooks.js), what each shows (models/recipeIngredients.js), the blocks of the two
 *     recipes made of blocks (algorithms/DeepCutsAlgorithm.js, LeastPlayedAlgorithm.js), the closed lists and the limits
 *     (shared/content/recipes.js, recipeDefinition.js), the sample series of the builder's preview (screens/admin/recipePreview.ts);
 *   - today's CSS of the recipes (`.rcp-*`, public/css/admin-skin.css), so the «Referência» is drawn with the rules of production.
 * One file per option (never one file with a switcher): the same script, a different `data-mode`.
 * Usage: node design/proposals/f103-recipe-screen/build/build.mjs   (from the root of the repository)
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
const wanted = (key) => key.startsWith('ui.recipe.') || key.startsWith('blend.recipes.')
const pick = (dictionary) => Object.fromEntries(Object.entries(dictionary).filter(([key]) => wanted(key)))
const recipes = await load('shared/content/recipes.js')
const definition = await load('shared/content/recipeDefinition.js')
const looks = await load('public/js/models/recipeLooks.js')
const ingredients = read('public/js/models/recipeIngredients.js')
const preview = read('public/js/screens/admin/recipePreview.ts')

const data = {
    pt: { ...Object.fromEntries(Object.entries(adminPt).filter(([key]) => !key.startsWith('admin.screens.'))), ...pick(sitePt) },
    en: pick(siteEn),
    colors: recipes.RECIPE_COLORS, icons: recipes.RECIPE_ICONS, textLimits: recipes.RECIPES_LIMITS,
    blockLimits: definition.RECIPE_LIMITS, blockDefaults: definition.RECIPE_DEFAULTS, sources: definition.RECIPE_SOURCES, groupings: definition.RECIPE_GROUPINGS,
    codeLooks: looks.CODE_LOOKS,
    shown: literal(ingredients, 'const SHOWN = Object.freeze({'),
    defaultChoices: literal(ingredients, 'export const DEFAULT_CHOICES = Object.freeze({'),
    definitions: {
        'deep-cuts': literal(read('public/js/algorithms/DeepCutsAlgorithm.js'), 'static definition = Object.freeze({'),
        'least-played': literal(read('public/js/algorithms/LeastPlayedAlgorithm.js'), 'static definition = Object.freeze({'),
    },
    series: literal(preview, 'export const SAMPLE_SERIES: readonly SampleAlbum[] = [', '[', ']'),
}

/* today's rules of the recipes, from the skin of production: from `.rcp-list` to the end of their phone block */
const skin = read('public/css/admin-skin.css')
const from = skin.indexOf('.rcp-list {')
const media = skin.indexOf('@media', from)
const end = skin.indexOf('\n}', media) + 2
if (from < 0 || media < 0) throw new Error('the recipes block of admin-skin.css was not found')
const today = skin.slice(from, end)

const css = fs.readFileSync(path.join(HERE, 'app.css'), 'utf8').replace('/*@@TODAY@@*/', today)
const js = fs.readFileSync(path.join(HERE, 'app.js'), 'utf8')
const json = JSON.stringify(data).replace(/</g, '\\u003c')

const FILES = [
    ['ref', 'reference-today.html', 'Receita de hoje', 'Referência: «Configurar» e o construtor de blocos como estão hoje, com os textos, a aparência e os ingredientes na mesma coluna.'],
    ['a', 'option-a-stacked-sections.html', 'Receita · duas seções', 'Opção A: os dois grupos como duas seções, uma embaixo da outra, cada uma com o seu título e a sua prévia.'],
    ['b', 'option-b-side-by-side.html', 'Receita · lado a lado', 'Opção B: os dois grupos lado a lado, em duas colunas com o mesmo peso.'],
    ['c', 'option-c-tabs.html', 'Receita · abas', 'Opção C: os dois grupos em duas abas, um de cada vez, com a marca do que mudou e do que tem erro.'],
]
const SEEN = []
const all = process.argv.includes('--all')
for (const [mode, file, title, description] of FILES) {
    if (!all && SEEN.includes(file) && fs.existsSync(path.join(OUT, file))) { console.log(file, 'kept as seen'); continue }
    const html = `<!doctype html>
<html lang="pt-BR" data-mode="${mode}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="F103 · ${description}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&display=swap" rel="stylesheet">
<style>
${css}</style>
</head>
<body>
<div id="app"></div>
<script>window.DATA = ${json}</script>
<script>
${js}</script>
</body>
</html>
`
    fs.writeFileSync(path.join(OUT, file), html)
    console.log(file, Buffer.byteLength(html), 'bytes')
}
console.log(Object.keys(data.pt).length, 'texts in Portuguese;', data.series.length, 'sample albums;', Object.keys(data.codeLooks).length, 'recipes of the code')
