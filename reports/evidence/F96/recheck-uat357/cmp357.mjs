// Before against after, from the facts and the pictures of judge357.mjs:  PW=<folder with node_modules> OUT=<folder> node cmp357.mjs
// 1) the caption, case by case; 2) every shown element of the page, place and size, by part of the page; 3) the pictures, pixel by pixel;
// 4) the side-by-side sheets (before on the left, after on the right).
import { createRequire } from 'node:module'
import fs from 'node:fs'
import path from 'node:path'
const require = createRequire(path.join(process.env.PW, 'package.json'))
const { PNG } = require('pngjs')
const { chromium } = require('playwright')
const OUT = process.env.OUT
const A = JSON.parse(fs.readFileSync(path.join(OUT, 'facts-before.json'))), B = JSON.parse(fs.readFileSync(path.join(OUT, 'facts-after.json')))
const out = []
const say = (s) => { out.push(s); console.log(s) }
const cap = (C) => `«${C.lines.join(' / ')}»${C.brokenWords.length ? ' [BROKEN ' + C.brokenWords.join(',') + ']' : ''}${C.overW > 1 || C.overH > 1 ? ' [CUT]' : ''} ${C.c.w}×${C.c.h}, button ${C.am ? (C.am.t >= C.who.b - 0.5 ? 'under' : 'beside') + ` ${C.am.l}..${C.am.r}` : 'none'}`
say('## The caption, before → after')
for (const k of Object.keys(B)) { const a = A[k].caption, b = B[k].caption; say(`${k}: ${JSON.stringify(a) === JSON.stringify(b) ? 'IDENTICAL · ' + cap(b) : cap(a) + '  →  ' + cap(b)}`) }
say('\n## Every shown element (place and size), by part of the page')
for (const k of Object.keys(B)) {
    if (!B[k].layout) continue
    const a = A[k].layout, b = B[k].layout, sa = new Set(a.rows), sb = new Set(b.rows)
    const gone = a.rows.filter(r => !sb.has(r)), came = b.rows.filter(r => !sa.has(r))
    const parts = {}
    for (const r of [...gone, ...came]) { const p = r.split(' | ')[0]; parts[p] = (parts[p] || 0) + 1 }
    say(`${k}: page ${a.pageW}×${a.pageH} → ${b.pageW}×${b.pageH} · ${a.rows.length} → ${b.rows.length} elements · ${gone.length + came.length === 0 ? 'IDENTICAL' : 'differ: ' + Object.entries(parts).map(([p, n]) => `${p} (${n})`).join(', ')}`)
    if (/^(1280|1440|375|390)/.test(k) && gone.length && !/reduce|en/.test(k)) { for (const r of gone) say(`    - ${r}`); for (const r of came) say(`    + ${r}`) }
}
say('\n## The steps: the link and the gaps (after)')
for (const k of Object.keys(B)) {
    if (!B[k].steps || /reduce/.test(k)) continue
    say(`${k}: ` + B[k].steps.map((s, i) => { const a = A[k].steps[i]; return `${s.id} ${s.h} px${a.h !== s.h ? ` (was ${a.h})` : ''}${s.link ? `, link ${s.link.gapAbove}↑ ${s.link.gapBelow}↓${a.link && (a.link.gapAbove !== s.link.gapAbove || a.link.gapBelow !== s.link.gapBelow) ? ` (was ${a.link.gapAbove}↑ ${a.link.gapBelow}↓)` : ''}` : `, art ${s.artGapFromText}↓ text`}` }).join(' · '))
}
say('\n## The pictures, pixel by pixel (before against after)')
const files = fs.readdirSync(OUT).filter(f => f.startsWith('after-') && f.endsWith('.png'))
for (const f of files.sort()) {
    const g = f.replace(/^after-/, 'before-'); if (!fs.existsSync(path.join(OUT, g))) { say(`${f}: no pair`); continue }
    const p = PNG.sync.read(fs.readFileSync(path.join(OUT, g))), q = PNG.sync.read(fs.readFileSync(path.join(OUT, f)))
    if (p.width !== q.width || p.height !== q.height) { say(`${f.replace(/^after-/, '')}: size ${p.width}×${p.height} → ${q.width}×${q.height}`); continue }
    let n = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1
    for (let i = 0; i < p.data.length; i += 4) if (Math.abs(p.data[i] - q.data[i]) + Math.abs(p.data[i + 1] - q.data[i + 1]) + Math.abs(p.data[i + 2] - q.data[i + 2]) > 24) { n++; const x = (i / 4) % p.width, y = Math.floor(i / 4 / p.width); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
    say(`${f.replace(/^after-/, '')}: ${n} of ${p.width * p.height} pixels differ${n ? ` (inside ${x0},${y0}..${x1},${y1})` : ''}`)
}
fs.writeFileSync(path.join(OUT, 'before-vs-after.txt'), out.join('\n') + '\n')

// the sheets
const SHEETS = JSON.parse(process.env.SHEETS || '{}')
const browser = await chromium.launch()
for (const [name, spec] of Object.entries(SHEETS)) {
    const page = await browser.newPage({ viewport: { width: spec.w || 1600, height: 400 }, deviceScaleFactor: 1 })
    const cell = (f, label) => `<figure><figcaption>${label}</figcaption><img src="data:image/png;base64,${fs.readFileSync(path.join(OUT, f)).toString('base64')}" style="width:${spec.iw}px"></figure>`
    await page.setContent(`<body style="margin:0;background:#222;color:#fff;font:14px sans-serif"><div style="display:flex;flex-wrap:wrap;gap:10px;padding:10px">${spec.items.map(([f, l]) => cell(f, l)).join('')}</div><style>figure{margin:0}figcaption{padding:4px 0;font-weight:700}img{display:block;border:1px solid #666}</style></body>`)
    await page.waitForTimeout(300)
    await page.screenshot({ path: path.join(OUT, name + '.jpg'), type: 'jpeg', quality: 78, fullPage: true })
    await page.close()
}
await browser.close()
