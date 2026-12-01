import fs from 'node:fs'
import { createRequire } from 'node:module'
const require = createRequire(process.argv[2] + '/package.json')
const { PNG } = require('pngjs')
const out = process.argv[3]
const b = JSON.parse(fs.readFileSync(`${out}/facts-branch-settled.json`))
const crate = (d, i) => (d[i] > 249 && d[i + 1] < 6 && d[i + 2] > 249) || (d[i] < 6 && d[i + 1] < 6 && d[i + 2] > 249) || (Math.abs(d[i + 1] - 200) <= 6 && Math.abs(d[i + 2] - 40) <= 6)
for (const c of Object.keys(b)) {
    let d = 0, n = 0
    for (const t of Object.keys(b[c])) {
        const pa = PNG.sync.read(fs.readFileSync(`${out}/main-${c}-${t}-painted.png`)).data, pb = PNG.sync.read(fs.readFileSync(`${out}/branch-${c}-${t}-painted.png`)).data
        for (let i = 0; i < pa.length; i += 4) { if (!crate(pa, i) && !crate(pb, i)) continue; n++; if (pa[i] !== pb[i] || pa[i + 1] !== pb[i + 1] || pa[i + 2] !== pb[i + 2]) d++ }
    }
    console.log(`${c}: of ${n} px painted as crate (records and board, 8 stories), ${d} differ between main and the branch`)
}
