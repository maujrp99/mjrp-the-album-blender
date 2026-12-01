// F109 REQ-01 - written once: in «Edit Series» each album moves up and down (arrows everywhere, a drag on the computer), so the pages of
// the window to edit a series changed. It reads what test/screens/albums/AlbumWindows.sameAsBefore.test.tsx drew (F83_DUMP=<folder>: one
// file per scenario) and writes to test/fixtures/albumWindowsAfterF109.json ONLY what differs from test/fixtures/albumWindowsBeforeF83.json.
//   F83_DUMP=<folder> npx vitest run test/screens/albums/AlbumWindows.sameAsBefore.test.tsx ; node reports/evidence/F109/album-windows-after.mjs <folder>
import fs from 'node:fs'
import path from 'node:path'

const [dump] = process.argv.slice(2)
const read = (file) => JSON.parse(fs.readFileSync(file, 'utf8'))
const before = read('test/fixtures/albumWindowsBeforeF83.json')
const changed = {}
for (const key of Object.keys(before)) {
    const snaps = read(path.join(dump, `${key.replace(/\W+/g, '_')}.json`))
    for (const [label, drawn] of Object.entries(snaps)) {
        if (drawn !== before[key][label]) (changed[key] ??= {})[label] = drawn
    }
}
fs.writeFileSync('test/fixtures/albumWindowsAfterF109.json', JSON.stringify(changed, null, 1) + '\n')
console.log(Object.entries(changed).map(([key, labels]) => `${key}: ${Object.keys(labels).join(', ')}`).join('\n'))
