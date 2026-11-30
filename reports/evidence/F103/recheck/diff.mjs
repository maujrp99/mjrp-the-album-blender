// Prints, state by state, every fact that differs between the prototype and the product (reports/evidence/F103/recheck/judge-facts.json).
//   node reports/evidence/F103/recheck/diff.mjs [1280|390|webkit…]
import fs from 'node:fs'
const f = JSON.parse(fs.readFileSync(new URL('./judge-facts.json', import.meta.url)))
const only = process.argv[2]
const walk = (a, b, p, out) => {
  if (JSON.stringify(a) === JSON.stringify(b)) return
  if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) === !Array.isArray(b)) { for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) walk(a[k], b[k], p + '.' + k, out); return }
  out.push(`  ${p}\n     proto: ${JSON.stringify(a)}\n     prod : ${JSON.stringify(b)}`)
}
for (const [tag, states] of Object.entries(f)) {
  if (only && !tag.includes(only)) continue
  for (const [state, sides] of Object.entries(states)) {
    const out = []
    if (sides.proto && sides.prod) walk(sides.proto, sides.prod, '', out)
    else out.push('  one side only: ' + JSON.stringify(sides).slice(0, 1500))
    console.log(`\n## ${tag} · ${state}${out.length ? '' : ' — same'}`)
    console.log(out.join('\n'))
  }
}
