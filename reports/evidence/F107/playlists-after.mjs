// F107 REQ-01 - written once: each track of the playlists screen says the album it came from under its title, so the pages that hold
// tracks changed. It reads what test/screens/playlists/Playlists.sameAsBefore.test.tsx drew (F83_DUMP=<folder>: one file per scenario)
// and writes to test/fixtures/playlistsAfterF107.json ONLY what differs from the pages of before: test/fixtures/playlistsFromMain.json
// with the pages of test/fixtures/playlistsAfterF106.json over it.
//   F83_DUMP=<folder> npx vitest run test/screens/playlists/Playlists.sameAsBefore.test.tsx ; node reports/evidence/F107/playlists-after.mjs <folder>
import fs from 'node:fs'
import path from 'node:path'

// the colour of the badge «USER» as the pictures have it (test/support/registryOfBefore.js `asBefore`, which a plain node cannot import: it reads the app)
const asBefore = (page) => (typeof page === 'string'
    ? page.replaceAll('bg-sky-500/20 inline-block mb-2 px-2 py-0.5 rounded-full text-[10px] text-sky-400', 'bg-gray-500/20 inline-block mb-2 px-2 py-0.5 rounded-full text-[10px] text-gray-400')
    : page)

const [dump] = process.argv.slice(2)
const read = (file) => JSON.parse(fs.readFileSync(file, 'utf8'))
const fromMain = read('test/fixtures/playlistsFromMain.json')
const afterF106 = read('test/fixtures/playlistsAfterF106.json')
const changed = {}
for (const key of Object.keys(fromMain)) {
    const old = { ...fromMain[key], ...(afterF106[key] ?? {}) }
    const snaps = read(path.join(dump, `${key.replace(/\W+/g, '_')}.json`))
    for (const [label, drawn] of Object.entries(snaps)) {
        const page = asBefore(drawn)
        if (page !== old[label]) (changed[key] ??= {})[label] = page
    }
}
fs.writeFileSync('test/fixtures/playlistsAfterF107.json', JSON.stringify(changed, null, 1) + '\n')
console.log(Object.entries(changed).map(([key, labels]) => `${key}: ${Object.keys(labels).join(', ')}`).join('\n'))
