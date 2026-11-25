/**
 * Builds the five files of design/proposals/f101-texts/ from app.css and app.js, with the REAL texts inside: every key of the site's
 * dictionaries (public/js/i18n/{en,pt}/index.js) and of the Painel's own (public/js/i18n/{en,pt}/admin.js), English and Portuguese.
 * One file per option (never one file with a switcher): the same script, a different `data-mode`.
 * Usage: node design/proposals/f101-texts/build/build.mjs   (from the root of the repository)
 * The files of round 1 are what the MJRP saw: they are written again only with --all (a version he saw is never overwritten).
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const OUT = path.dirname(HERE)
const REPO = path.resolve(HERE, '../../../..')
const dict = async (file) => import(pathToFileURL(path.join(REPO, 'public/js/i18n', file)).href)

const en = (await dict('en/index.js')).en
const pt = (await dict('pt/index.js')).pt
const adminEn = Object.values(await dict('en/admin.js'))[0]
const adminPt = Object.values(await dict('pt/admin.js'))[0]
const rows = [
    ...Object.keys(en).map((key) => [key, en[key], pt[key] ?? '']),
    ...Object.keys(adminEn).map((key) => [key, adminEn[key], adminPt[key] ?? '']),
]
const data = JSON.stringify({ rows }).replace(/</g, '\\u003c')
const css = fs.readFileSync(path.join(HERE, 'app.css'), 'utf8')
const js = fs.readFileSync(path.join(HERE, 'app.js'), 'utf8')

const FILES = [
    ['ref', 'reference-today.html', 'Textos de hoje', 'Referência: a seção Textos do Painel como está em produção, com as telas em pílulas.'],
    ['a', 'option-a-side-list.html', 'Textos · lista ao lado', 'Opção A: as telas numa lista ao lado, agrupadas por área, com a contagem de cada uma.'],
    ['a2', 'option-a2-side-list-b-index.html', 'Textos · lista em índice', 'Opção A2 (rodada 2, a direção escolhida): a lista ao lado da A, desenhada no formato do índice «Nesta área» da B.'],
    ['b', 'option-b-areas-in-menu.html', 'Textos · áreas no menu', 'Opção B: as áreas dentro do menu do Painel, e as telas de cada área como seções dobradas.'],
    ['c', 'option-c-search-first.html', 'Textos · busca primeiro', 'Opção C: Textos abre na busca e no que espera você; as telas ficam num mapa por área.'],
]
const SEEN = ['reference-today.html', 'option-a-side-list.html', 'option-b-areas-in-menu.html', 'option-c-search-first.html']
const all = process.argv.includes('--all')
for (const [mode, file, title, description] of FILES) {
    if (!all && SEEN.includes(file) && fs.existsSync(path.join(OUT, file))) { console.log(file, 'kept as seen'); continue }
    const html = `<!doctype html>
<html lang="pt-BR" data-mode="${mode}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="F101 · ${description}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&display=swap" rel="stylesheet">
<style>
${css}</style>
</head>
<body>
<div id="app"></div>
<script>window.DATA = ${data}</script>
<script>
${js}</script>
</body>
</html>
`
    fs.writeFileSync(path.join(OUT, file), html)
    console.log(file, Buffer.byteLength(html), 'bytes')
}
console.log(rows.length, 'texts:', Object.keys(en).length, 'of the site,', Object.keys(adminEn).length, 'of the Painel')
