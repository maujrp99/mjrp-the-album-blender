// F89 · UAT-280: the real inventory.css on two neighbour cards at 390 px (one title wraps to two lines, one does not).
// Static page, no network, no Firebase/Apple/Spotify. Run from the repo root: node reports/evidence/F89/uat-280/verify.mjs
import { chromium } from '@playwright/test'
import fs from 'node:fs'
const OUT = 'reports/evidence/F89/uat-280'
const css = ['mobile.css', 'mobile/inventory.css'].map((f) => fs.readFileSync(`public/css/${f}`, 'utf8')).join('\n')
const tile = (title) => `<li class="inv-tile"><img class="inv-tile__cover" alt=""><div class="inv-tile__text"><span class="inv-tile__title">${title}</span><span class="inv-tile__artist">Artist</span></div><div class="inv-tile__value" data-origin="none"><strong class="inv-tile__amount">$ 10</strong><span class="inv-tile__origin">LP · Discogs</span></div><div class="inv-tile__bar"><button class="inv-tile__status"><span class="inv-tile__pill"><span class="inv-tile__pill-text">Owned</span></span></button></div></li>`
const html = `<style>body{background:#000;color:#fff;margin:0;font-family:sans-serif}${css}</style><div class="inventory-view--phone"><ul class="inv-tiles">${tile('In the Land of Grey and Pink')}${tile('Hejira')}</ul></div>`
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 390, height: 600 } })
await page.setContent(html)
const ys = await page.$$eval('.inv-tile', (ts) => ts.map((t) => ({ value: t.querySelector('.inv-tile__value').getBoundingClientRect().top, bar: t.querySelector('.inv-tile__bar').getBoundingClientRect().top, titleH: t.querySelector('.inv-tile__title').getBoundingClientRect().height })))
await page.screenshot({ path: `${OUT}/phone-390.png` })
await browser.close()
const ok = ys[0].value === ys[1].value && ys[0].bar === ys[1].bar
console.log(JSON.stringify(ys), ok ? 'PASS aligned' : 'FAIL misaligned')
fs.writeFileSync(`${OUT}/verify-facts.json`, JSON.stringify({ ys, ok }, null, 1))
process.exit(ok ? 0 : 1)
