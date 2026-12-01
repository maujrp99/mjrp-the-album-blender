// Puts the pictures proof.mjs took of the two sides next to each other: main on the left, the branch on the right, one row per story.
//   PW=<folder with node_modules/playwright> IN=<folder with the pictures of proof.mjs> OUT=<folder> node sheet.mjs <case> <story>[,<story>…] [<case> <stories> …]
// Opens no address: the sheet is a page written here, with the pictures inlined.
import { createRequire } from 'node:module'
import fs from 'node:fs'
import path from 'node:path'

const require = createRequire(path.join(process.env.PW, 'package.json'))
const { chromium } = require('playwright')
const IN = process.env.IN, OUT = process.env.OUT
const args = process.argv.slice(2)
const browser = await chromium.launch()
for (let i = 0; i < args.length; i += 2) {
    const name = args[i], stories = args[i + 1].split(',')
    const src = (side, story) => 'data:image/png;base64,' + fs.readFileSync(path.join(IN, `${side}-${name}-${story}.png`)).toString('base64')
    const rows = stories.map(story => `<p>${name} ${story}: MAIN (left) | BRANCH (right)</p><div><img src="${src('main', story)}"><img src="${src('branch', story)}"></div>`).join('')
    const page = await browser.newPage({ viewport: { width: 1200, height: 800 }, deviceScaleFactor: 1 })
    await page.setContent(`<body style="margin:0;background:#fff;font:12px sans-serif;width:max-content"><style>p{margin:4px}div{display:flex;gap:12px}img{display:block}</style>${rows}</body>`)
    const size = await page.evaluate(() => ({ width: document.body.scrollWidth, height: document.body.scrollHeight }))
    await page.setViewportSize(size)
    await page.screenshot({ path: path.join(OUT, `before-after-${name}-${stories.join('-')}.jpg`), type: 'jpeg', quality: 78, fullPage: true })
    await page.close()
}
await browser.close()
