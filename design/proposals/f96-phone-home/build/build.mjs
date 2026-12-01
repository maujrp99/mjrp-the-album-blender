/**
 * F96 · builds the comparator of the phone-home round from the REAL entry page.
 *
 *   node design/proposals/f96-phone-home/build/build.mjs
 *       writes design/proposals/f96-phone-home/comparator.html (covers from Apple's image CDN, as the real page)
 *   node …/build.mjs --artifact <out.html> --covers <dir>
 *       writes the publishable copy: no document wrapper, covers embedded from <dir> (k.webp, fetched there
 *       beforehand; nothing of the artwork is kept in the repository)
 *
 * The frame is public/splash.html filled by the site's own build code (scripts/entryPage.mjs, real cover set),
 * with public/splash/bar-menu.css, the wordmark and the page's script (bundled by esbuild) inlined. The three
 * versions are only variant.css + variant.js + strings.json over that page. measures.json is written by the
 * browser check (the page heights). No address of a music service survives in the output.
 */
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '../../../..')
const args = process.argv.slice(2)
const flag = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : null }
const artifactOut = flag('--artifact'), coversDir = flag('--covers')

const { fillEntryPage } = await import(path.join(root, 'scripts/entryPage.mjs'))
const require = createRequire(path.join(flag('--modules') || '/Users/maujrp/mjrp/projects/MJRP_AlbumsBalancedPlaylists_v0', 'package.json'))
const esbuild = require('esbuild')

const read = (p) => fs.readFileSync(path.join(root, p), 'utf8')
const bundle = (await esbuild.build({
    entryPoints: [path.join(root, 'public/splash/main.js')], bundle: true, format: 'iife', write: false, minify: false, target: 'es2020', logLevel: 'silent'
})).outputFiles[0].text

let page = fillEntryPage(read('public/splash.html'), { set: 'real' })
const must = (from, to) => { if (!page.includes(from)) throw new Error('build: the entry page no longer has ' + from); page = page.replace(from, () => to) }
must('<link rel="stylesheet" href="/splash/bar-menu.css">', '<style>' + read('public/splash/bar-menu.css') + '</style>')
must('<script type="module" src="/splash/main.js"></script>', '<script>' + bundle.replace(/<\/script/gi, '<\\/script') + '</script>')
page = page.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>\n?/, '')
    .replace(/<link rel="(?:icon|apple-touch-icon|canonical)"[^>]*>\n?/g, '')
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>\n?/, '')
const wordmark = 'data:image/jpeg;base64,' + fs.readFileSync(path.join(root, 'public/splash/wordmark.jpg')).toString('base64')
must('src="/splash/wordmark.jpg"', 'src="' + wordmark + '"')
// the product's name is always whole (the owner, 2026-11-23): the page's own lines and its dictionary say «The Album Blender»
page = page.replace(/\b(?:O|The|the) Blender\b/g, 'The Album Blender')
// SAFETY: no address of a music service in the prototype; the buttons stay, pointing nowhere
page = page.replace(/https:\/\/music\.apple\.com\/[^"'\s<]*/g, '#')
// the phone never fetches the 3D scene; the prototype names no outside script at all
page = page.replace(/https:\/\/cdn\.jsdelivr\.net\/[^"'\s]*/g, 'about:blank')
if (artifactOut) {
    page = page.replace(/https:\/\/is1-ssl\.mzstatic\.com\/image\/thumb\/[^"]+/g, (url) => {
        const m = page.match(new RegExp('data-k="([^"]+)"[^>]*src="' + url.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '"'))
        if (!m) throw new Error('build: no record for ' + url)
        return 'data:image/webp;base64,' + fs.readFileSync(path.join(coversDir, m[1] + '.webp')).toString('base64')
    })
}

const json = (f) => JSON.parse(fs.readFileSync(path.join(here, f), 'utf8'))
const data = {
    page,
    css: fs.readFileSync(path.join(here, 'variant.css'), 'utf8'),
    js: fs.readFileSync(path.join(here, 'variant.js'), 'utf8'),
    strings: json('strings.json'),
    measures: fs.existsSync(path.join(here, 'measures.json')) ? json('measures.json') : null
}
const blob = JSON.stringify(data).replace(/</g, '\\u003c').replace(/[\u2028\u2029]/g, '')
let out = fs.readFileSync(path.join(here, 'comparator.tpl.html'), 'utf8').replace('/*__DATA__*/null', () => blob)
for (const host of ['music.apple.com', 'itunes.apple.com', 'open.spotify.com', 'jsdelivr']) {
    if (out.includes(host)) throw new Error('build: the output still names ' + host)
}
if (artifactOut) {
    if (out.includes('mzstatic.com')) throw new Error('build: the publishable copy still loads a cover from outside')
    fs.writeFileSync(artifactOut, out)
} else {
    out = '<!doctype html>\n<html lang="pt-BR">\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n' + out
    fs.writeFileSync(path.join(here, '../comparator.html'), out)
}
console.log('built', artifactOut || 'comparator.html', Math.round(out.length / 1024) + ' KB')
