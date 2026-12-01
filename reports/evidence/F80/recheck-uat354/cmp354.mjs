// The settled crate, main against branch: every record's place, pose and stacking as the page wrote them, and the pictures pixel by pixel
// (painted: each record a flat colour; real: the page's colours, the fire hidden).  PW=<…> node cmp354.mjs <out folder> [<3d out folder>]
import { createRequire } from 'node:module'
import fs from 'node:fs'
import path from 'node:path'
const require = createRequire(path.join(process.env.PW, 'package.json'))
const { PNG } = require('pngjs')
const [out, out3d] = process.argv.slice(2)
const m = JSON.parse(fs.readFileSync(path.join(out, 'facts-main-settled.json'))), b = JSON.parse(fs.readFileSync(path.join(out, 'facts-branch-settled.json')))
const diff = (fa, fb, tol = 0) => { const A = PNG.sync.read(fs.readFileSync(fa)), B = PNG.sync.read(fs.readFileSync(fb)); if (A.width !== B.width || A.height !== B.height) return { n: -1, of: 0 }; let n = 0; for (let i = 0; i < A.data.length; i += 4) if (Math.abs(A.data[i] - B.data[i]) > tol || Math.abs(A.data[i + 1] - B.data[i + 1]) > tol || Math.abs(A.data[i + 2] - B.data[i + 2]) > tol) n++; return { n, of: A.width * A.height } }
let total = { same: 0, differ: 0, painted: 0, real: 0, px: 0 }
for (const c of Object.keys(m)) {
    const rows = []
    for (const t of Object.keys(m[c])) {
        const same = JSON.stringify(m[c][t].recs) === JSON.stringify(b[c][t].recs)
        const p = diff(path.join(out, `main-${c}-${t}-painted.png`), path.join(out, `branch-${c}-${t}-painted.png`)), r = diff(path.join(out, `main-${c}-${t}-real.png`), path.join(out, `branch-${c}-${t}-real.png`), 2)
        same ? total.same++ : total.differ++; total.painted += p.n; total.real += r.n; total.px += p.of
        rows.push(`${t}: records ${same ? 'same' : 'DIFFER'} · painted ${p.n} px differ · real ${r.n} px differ (of ${p.of})`)
    }
    console.log(`${c} · ` + rows.join(' | '))
}
console.log(`TOTAL: ${total.same} stories with every record in the same place, pose and stacking, ${total.differ} that differ · painted pixels that differ ${total.painted} · real-colour pixels that differ ${total.real} · of ${total.px} pictured`)
if (out3d) for (const t of ['a1', 'start', 'blend', 'playlists', 'inventory']) { const d = diff(path.join(out3d, `main-3d-1280-${t}.png`), path.join(out3d, `branch-3d-1280-${t}.png`), 24); console.log(`3d-1280 ${t}: ${d.n} px differ by more than 24 levels, of ${d.of} (${(100 * d.n / d.of).toFixed(2)}%; the embers and the fire move by themselves)`) }
