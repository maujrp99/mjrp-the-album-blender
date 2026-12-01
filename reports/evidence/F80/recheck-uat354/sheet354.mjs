// Puts the judge's pictures side by side on one sheet, a row per side (main above, branch below), so the eye compares the same instants.
//   PW=<folder with node_modules/playwright> node sheet354.mjs <out.jpg> <cell width px> <title> <label=file> ... ('--' starts a new row; a row's first item is its label)
import { createRequire } from 'node:module'
import fs from 'node:fs'
import path from 'node:path'
const require = createRequire(path.join(process.env.PW, 'package.json'))
const { chromium } = require('playwright')
const [out, cell, title, ...rest] = process.argv.slice(2)
const rows = [[]]
for (const a of rest) a === '--' ? rows.push([]) : rows[rows.length - 1].push(a)
const img = (f) => `data:image/${f.endsWith('.png') ? 'png' : 'jpeg'};base64,${fs.readFileSync(f).toString('base64')}`
const html = `<body style="margin:0;background:#111;color:#eee;font:13px/1.3 system-ui;padding:10px;width:max-content"><div style="font-weight:700;font-size:15px;margin-bottom:4px">${title}</div>${rows.map(([label, ...cells]) => `<div style="margin:8px 0 3px;font-weight:700">${label}</div><div style="display:flex;gap:6px;align-items:flex-start">${cells.map((c) => { const i = c.indexOf('='); return `<figure style="margin:0"><img src="${img(c.slice(i + 1))}" style="width:${cell}px;display:block"><figcaption style="text-align:center;color:#bbb">${c.slice(0, i)}</figcaption></figure>` }).join('')}</div>`).join('')}</body>`
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1200, height: 800 } })
await page.setContent(html, { waitUntil: 'load' })
await (await page.$('body')).screenshot({ path: out, type: 'jpeg', quality: 80 })
await browser.close()
