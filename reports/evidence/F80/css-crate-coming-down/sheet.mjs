// Puts pictures side by side on one sheet, each row with its label (the evidence sheets of this folder and of ../phone-check).
//   PW=<folder with node_modules/playwright> OUT=<sheet.jpg> [WIDTH=<px of each picture>] node sheet.mjs "<row label>=<a.png>,<b.png>,..." "<row label>=..."
import { createRequire } from 'node:module'
import fs from 'node:fs'
import path from 'node:path'

const require = createRequire(path.join(process.env.PW, 'package.json'))
const { chromium } = require('playwright')
const W = Number(process.env.WIDTH || 420)
const rows = process.argv.slice(2).map(a => { const i = a.indexOf('='); return { label: a.slice(0, i), files: a.slice(i + 1).split(',') } })
const img = (f) => `<figure><img src="data:image/png;base64,${fs.readFileSync(f).toString('base64')}" width="${W}"><figcaption>${path.basename(f).replace(/\.png$/, '')}</figcaption></figure>`
const html = `<body style="margin:0;background:#111;color:#eee;font:14px/1.3 system-ui;padding:12px;width:max-content">${rows.map(r => `<h2 style="font-size:16px;margin:10px 0 6px">${r.label}</h2><div style="display:flex;gap:8px">${r.files.map(img).join('')}</div>`).join('')}<style>figure{margin:0}figcaption{font-size:11px;color:#aaa;max-width:${W}px;overflow-wrap:anywhere}img{display:block}</style></body>`
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 800, height: 600 } })
await page.setContent(html)
const box = await page.evaluate(() => ({ width: Math.ceil(document.body.scrollWidth), height: Math.ceil(document.body.scrollHeight) }))
await page.setViewportSize(box)
await page.screenshot({ path: process.env.OUT, type: 'jpeg', quality: 78, fullPage: true })
await browser.close()
