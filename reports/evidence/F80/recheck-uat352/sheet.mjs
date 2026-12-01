// Puts pictures side by side in one sheet (a page written here, pictures inlined; opens no address).
//   PW=<folder with node_modules/playwright> node sheet.mjs <out.jpg> <scale> <row>;<row>...   a row = <label>=<file>,<file>...
import { createRequire } from 'node:module'
import fs from 'node:fs'
import path from 'node:path'
const require = createRequire(path.join(process.env.PW, 'package.json'))
const { chromium } = require('playwright')
const [out, scale, spec] = process.argv.slice(2)
const mime = (f) => f.endsWith('.jpg') ? 'image/jpeg' : 'image/png'
const rows = spec.split(';').map(r => { const i = r.indexOf('='); return { label: r.slice(0, i), files: r.slice(i + 1).split(',') } })
const html = rows.map(r => `<p>${r.label}</p><div>${r.files.map(f => `<img src="data:${mime(f)};base64,${fs.readFileSync(f).toString('base64')}">`).join('')}</div>`).join('')
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1200, height: 800 }, deviceScaleFactor: 1 })
await page.setContent(`<body style="margin:0;background:#fff;font:13px sans-serif;width:max-content"><style>p{margin:4px}div{display:flex;gap:10px}img{display:block;zoom:${scale}}</style>${html}</body>`)
await page.waitForTimeout(300)
const size = await page.evaluate(() => ({ width: document.body.scrollWidth, height: document.body.scrollHeight }))
await page.setViewportSize(size)
await page.screenshot({ path: out, type: 'jpeg', quality: Number(process.env.Q || 72), fullPage: true })
await browser.close()
