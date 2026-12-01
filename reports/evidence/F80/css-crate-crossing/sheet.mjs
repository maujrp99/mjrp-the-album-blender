// Puts pictures side by side in one sheet, each cut to the crate (a page written here, pictures inlined; opens no address).
//   PW=<folder with node_modules/playwright> [CROP=x,y,w,h] node sheet.mjs <out.jpg> <scale> "<row>;<row>..."   a row = <label>=<file>,<file>...
// After reports/evidence/F80/recheck-uat352/sheet.mjs, with the cut (CROP, in px of the picture).
import { createRequire } from 'node:module'
import fs from 'node:fs'
import path from 'node:path'
const require = createRequire(path.join(process.env.PW, 'package.json'))
const { chromium } = require('playwright')
const [out, scale, spec] = process.argv.slice(2)
const crop = (process.env.CROP || '').split(',').map(Number)
const mime = (f) => f.endsWith('.jpg') ? 'image/jpeg' : 'image/png'
const rows = spec.split(';').map(r => { const i = r.indexOf('='); return { label: r.slice(0, i), files: r.slice(i + 1).split(',') } })
const cut = crop.length === 4 ? `width:${crop[2]}px;height:${crop[3]}px;overflow:hidden` : ''
const shift = crop.length === 4 ? `margin:${-crop[1]}px 0 0 ${-crop[0]}px` : ''
const html = rows.map(r => `<p>${r.label}</p><div class="row">${r.files.map(f => `<div style="${cut}"><img style="${shift}" src="data:${mime(f)};base64,${fs.readFileSync(f).toString('base64')}"></div>`).join('')}</div>`).join('')
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1200, height: 800 }, deviceScaleFactor: 1 })
await page.setContent(`<body style="margin:0;background:#fff;font:13px sans-serif"><style>#w{display:inline-block;zoom:${scale}}p{margin:4px;font-size:${Math.round(13 / scale)}px}.row{display:flex;gap:10px}img{display:block}</style><div id="w">${html}</div></body>`)
await page.waitForTimeout(300)
const box = await page.evaluate(() => { const r = document.getElementById('w').getBoundingClientRect(); return { width: Math.ceil(r.width), height: Math.ceil(r.height) } })
await page.setViewportSize(box)
await page.screenshot({ path: out, type: 'jpeg', quality: Number(process.env.Q || 72), clip: { x: 0, y: 0, ...box } })
await browser.close()
