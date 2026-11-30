// F106 REQ-04 - written once: the playlists screen holds the panel to generate again, so its pages changed with it. It reads what
// test/screens/playlists/Playlists.sameAsBefore.test.tsx drew (F83_DUMP=<folder>: one file per scenario) and writes to
// test/fixtures/playlistsAfterF106.json ONLY what differs from test/fixtures/playlistsFromMain.json.
//   F83_DUMP=<folder> npx vitest run test/screens/playlists/Playlists.sameAsBefore.test.tsx ; node reports/evidence/F106/playlists-after.mjs <folder>
import fs from 'node:fs'
import path from 'node:path'

// the colour of the badge «USER» as the pictures have it (test/support/registryOfBefore.js `asBefore`, which a plain node cannot import: it reads the app)
const asBefore = (page) => (typeof page === 'string'
    ? page.replaceAll('bg-sky-500/20 inline-block mb-2 px-2 py-0.5 rounded-full text-[10px] text-sky-400', 'bg-gray-500/20 inline-block mb-2 px-2 py-0.5 rounded-full text-[10px] text-gray-400')
    : page)

const [dump] = process.argv.slice(2)
const old = JSON.parse(fs.readFileSync('test/fixtures/playlistsFromMain.json', 'utf8'))
const changed = {}
for (const key of Object.keys(old)) {
    const snaps = JSON.parse(fs.readFileSync(path.join(dump, `${key.replace(/\W+/g, '_')}.json`), 'utf8'))
    for (const [label, drawn] of Object.entries(snaps)) {
        const page = asBefore(drawn)
        if (page !== old[key][label]) (changed[key] ??= {})[label] = page
    }
}
fs.writeFileSync('test/fixtures/playlistsAfterF106.json', JSON.stringify(changed, null, 1) + '\n')
console.log(Object.entries(changed).map(([key, labels]) => `${key}: ${Object.keys(labels).join(', ')}`).join('\n'))
