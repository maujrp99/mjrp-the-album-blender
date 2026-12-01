// Puts the two sides' measures (facts-main.json, facts-branch.json of judge352.mjs) in one table.   OUT=<folder> node table.mjs
import fs from 'node:fs'
import path from 'node:path'
const OUT = process.env.OUT
const M = JSON.parse(fs.readFileSync(path.join(OUT, 'facts-main.json'))), B = JSON.parse(fs.readFileSync(path.join(OUT, 'facts-branch.json')))
const cell = (f) => {
    if (!f || !f.paint) return '-'
    const p = f.paint, L = p.lifted
    const out = `out ${p.besideLeft + p.besideRight}/${p.under}${p.worstBesidePx ? '(' + p.worstBesidePx + 'px)' : ''}`
    if (!L) return `no lift; ${out}`
    const sceneH = f.scene.b - f.scene.t, size = f.boxRect.r - f.boxRect.l
    const tagPx = L.hiddenBy.other
    return `hid ${L.hiddenAreaPct}% (lean ${L.hiddenBy.lean} board ${L.hiddenBy.board} stand ${L.hiddenBy.stand} tag/other ${tagPx}) h ${L.heightBelowFirstCoverPct}% cut ${f.cutByScenePx}px top ${f.liftedTopToSceneTop}px; ${out}; band ${p.band}${p.band ? JSON.stringify(p.bandBy) : ''}`
}
const lines = ['case story | MAIN | BRANCH   (hid = share of the lifted cover that is shown alone but not when all is shown, and by what, in px; h = share of its height from the first row a leaning record or the board covers, down; cut = px of the cover above the scene top; top = px from the scene top to the cover top; out = px² of leaning records beside/under the board; band = px of something between two parts of the cover in a column, class 0 = not a record, 4 = a standing record)']
for (const c of Object.keys(B)) {
    const any = Object.values(B[c])[0]
    lines.push(`\n## ${c}  scene ${any.scene ? Math.round(any.scene.r - any.scene.l) + 'x' + Math.round(any.scene.b - any.scene.t) : '-'}  box main ${M[c] && Object.values(M[c])[0].boxRect ? Math.round(Object.values(M[c])[0].boxRect.r - Object.values(M[c])[0].boxRect.l) : '-'} branch ${any.boxRect ? Math.round(any.boxRect.r - any.boxRect.l) : '-'}  board(painted) main ${M[c] && Object.values(M[c])[0].paint && Object.values(M[c])[0].paint.board ? Object.values(M[c])[0].paint.board.width : '-'} branch ${any.paint && any.paint.board ? any.paint.board.width : '-'}`)
    for (const t of Object.keys(B[c])) {
        const m = M[c] && M[c][t], b = B[c][t]
        const same = m && JSON.stringify(m.sleeves) === JSON.stringify(b.sleeves) && JSON.stringify(m.front) === JSON.stringify(b.front)
        lines.push(`${c} ${t} | ${cell(m)} | ${cell(b)} | records and board in the same place on both sides: ${same ? 'yes' : 'no'} | hscroll ${m && m.scrollW > m.innerW}/${b.scrollW > b.innerW}`)
    }
}
fs.writeFileSync(path.join(OUT, 'table.txt'), lines.join('\n') + '\n')
console.log(lines.join('\n'))
