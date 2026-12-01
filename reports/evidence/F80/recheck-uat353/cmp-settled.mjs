import fs from 'node:fs'
import { createRequire } from 'node:module'
const require = createRequire(process.argv[2] + '/package.json')
const { PNG } = require('pngjs')
const out = process.argv[3]
const a = JSON.parse(fs.readFileSync(`${out}/facts-main-settled.json`)), b = JSON.parse(fs.readFileSync(`${out}/facts-branch-settled.json`))
const lines = []
for (const c of Object.keys(b)) {
    let same = 0, n = 0, pix = 0, worstReal = 0; const diffs = []
    for (const t of Object.keys(b[c])) {
        n++
        const strip = (x) => JSON.stringify(x.tagged.recs.map(r => ({ ...r, delay: undefined })))
        if (strip(a[c][t]) === strip(b[c][t])) same++; else diffs.push(t)
        const pa = PNG.sync.read(fs.readFileSync(`${out}/main-${c}-${t}-painted.png`)), pb = PNG.sync.read(fs.readFileSync(`${out}/branch-${c}-${t}-painted.png`))
        let d = 0; for (let i = 0; i < pa.data.length; i += 4) if (pa.data[i] !== pb.data[i] || pa.data[i + 1] !== pb.data[i + 1] || pa.data[i + 2] !== pb.data[i + 2]) d++
        pix += d
    }
    lines.push(`${c}: ${same}/${n} stories with every record in the same place, pose and stacking on main and on the branch (transform, z-index, drawn box to 0.1 px)${diffs.length ? ' DIFFERENT: ' + diffs : ''} · painted pictures: ${pix} px different in all`)
}
console.log(lines.join('\n'))
