// Puts pictures of the judge's run side by side on one sheet (rows with a label), so the eye compares them.
//   PW=<folder with node_modules/playwright> node sheet353.mjs <out.jpg> <cell width px> '<json: [[row label, [[cell label, file], ...]], ...]>'
import { createRequire } from 'node:module'
import fs from 'node:fs'
import path from 'node:path'
const require = createRequire(path.join(process.env.PW, 'package.json'))
const { chromium } = require('playwright')
const [out, cell, json] = process.argv.slice(2)
const rows = JSON.parse(json)
const img = (f) => `data:image/png;base64,${fs.readFileSync(f).toString('base64')}`
const html = `<body style="margin:0;background:#111;color:#eee;font:13px/1.3 system-ui;padding:10px;width:max-content">${rows.map(([label, cells]) => `<div style="margin:6px 0 2px;font-weight:700">${label}</div><div style="display:flex;gap:6px">${cells.map(([l, f]) => `<figure style="margin:0"><img src="${img(f)}" style="width:${cell}px;display:block"><figcaption style="text-align:center;color:#bbb">${l}</figcaption></figure>`).join('')}</div>`).join('')}</body>`
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1200, height: 800 } })
await page.setContent(html, { waitUntil: 'load' })
await (await page.$('body')).screenshot({ path: out, type: 'jpeg', quality: 82 })
await browser.close()
