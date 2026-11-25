// @vitest-environment node
/**
 * F100, UAT-337: an image of the site named in the code must be in the BUILT site. The build (Vite, with `public/` as its root)
 * carries a file only when the code IMPORTS it (it then gets its built address, `/assets/<name>-<hash>.<ext>`) or when the
 * publication copies it by name (scripts/lib/site-build.sh). A root path written by hand, `'/favicon.png'`, names a file of
 * the source that the built site does not have: the hosting answers it with the page of the app, and the image is broken.
 *
 * So: no file of public/js or public/splash writes a root image path by hand unless the publication copies that file; and the
 * icon the app falls back to is the file `public/index.html` declares, imported.
 */
import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { listSourceFiles } from './support/parseSource.js'

const REPO = process.cwd()
const PUBLIC = path.join(REPO, 'public')
const ROOT_IMAGE = /(['"`])(\/[\w.-]+\.(?:png|jpe?g|webp|gif|ico|svg))\1/g
/** The files of public/ the publication copies to the built site by name. */
const copied = [...fs.readFileSync(path.join(REPO, 'scripts/lib/site-build.sh'), 'utf8').matchAll(/public\/([\w.-]+)"\s+"\$SRC_DIR\/dist\/"/g)].map(found => `/${found[1]}`)
const written = (root) => listSourceFiles(root).flatMap(file =>
    [...fs.readFileSync(path.join(root, file), 'utf8').matchAll(ROOT_IMAGE)].map(found => `${path.relative(PUBLIC, path.join(root, file))}: ${found[2]}`))

describe('an image of the site named in the code is in the built site (UAT-337)', () => {
    it('no code of the app or of the entry page writes a root image path by hand, unless the publication copies that file', () => {
        const offenders = [path.join(PUBLIC, 'js'), path.join(PUBLIC, 'splash')].flatMap(written).filter(entry => !copied.includes(entry.split(': ')[1]))
        expect(offenders).toEqual([])
    })

    it('the icon the app falls back to is the one public/index.html declares, imported so the build gives its built address', () => {
        const declared = fs.readFileSync(path.join(PUBLIC, 'index.html'), 'utf8').match(/<link rel="icon"[^>]*href="\/([^"]+)"/)[1]
        expect(fs.existsSync(path.join(PUBLIC, declared))).toBe(true)
        const importOf = (file) => fs.readFileSync(path.join(PUBLIC, file), 'utf8').match(/import siteIconUrl from '([^']+)'/)?.[1]
        for (const file of ['js/shell/pageIdentity.ts', 'js/screens/admin/TabSection.tsx']) {
            const imported = importOf(file)
            expect(imported, file).toBeTruthy()
            expect(path.relative(PUBLIC, path.resolve(path.join(PUBLIC, path.dirname(file)), imported)), file).toBe(declared)
        }
    })

    it('when the site is built, the icon is there as a file, and the hand-written path is not (the reason for the rule)', () => {
        const dist = path.join(REPO, 'dist')
        if (!fs.existsSync(path.join(dist, 'app.html'))) return // no build on this machine: the two cases above hold the rule
        const href = fs.readFileSync(path.join(dist, 'app.html'), 'utf8').match(/<link rel="icon"[^>]*href="\/([^"]+)"/)[1]
        expect(fs.existsSync(path.join(dist, href))).toBe(true)
        const scripts = fs.readdirSync(path.join(dist, 'assets')).filter(name => name.endsWith('.js')).map(name => fs.readFileSync(path.join(dist, 'assets', name), 'utf8'))
        expect(scripts.some(script => script.includes(`/${href}`))).toBe(true) // the app's fallback is that built address
        expect(scripts.some(script => /["'`]\/favicon\.png["'`]/.test(script))).toBe(false)
    })
})
