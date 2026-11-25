// @vitest-environment node
/**
 * UAT-192 (the title half, fixed by F54 in 791da82; this is the test it did not have): the tab of
 * the browser has one title, the one of the page, on every screen. A screen that sets another one
 * brings back the title that changed from screen to screen.
 */
import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { listSourceFiles } from './support/parseSource.js'

const REPO = process.cwd()
const JS_ROOT = path.join(REPO, 'public/js')

/** Every .js, .ts and .tsx file of the app, absolute (F83: a React screen sets no title of its own either). */
const jsFiles = (dir) => listSourceFiles(dir).map(file => path.join(dir, file))
// `.setTitle('…')` of a hand-made screen, and `useScreenTitle({ tab: '…' })` of a screen in React (F83 wave 4: the Start screen)
const TITLES = /(?:\.setTitle\(\s*|\btab:\s*)(['"`])(.*?)\1/g
const WRITES_TITLE = /document\.title\s*=[^=]/

describe('one title for the tab (UAT-192)', () => {
    const pageTitle = fs.readFileSync(path.join(REPO, 'public/index.html'), 'utf8').match(/<title>([^<]*)<\/title>/)[1]

    it('the title is one published text, the same as the page until the owner changes it; no screen sets a title of its own (F100, REQ-03)', async () => {
        const { shell: en } = await import('../../public/js/i18n/en/shell.js')
        const { shell: pt } = await import('../../public/js/i18n/pt/shell.js')
        expect(en['shell.tab.title']).toBe(pageTitle)
        expect(pt['shell.tab.title']).toBe(pageTitle)
        // the shell's top bar, on every screen of the app, hands the text to the one place that writes the tab
        expect(fs.readFileSync(path.join(JS_ROOT, 'shell/TopNav.tsx'), 'utf8')).toMatch(/useScreenTitle\(\{ tab: panelTitle \|\| t\('shell\.tab\.title'\) \}\)/)
        const titles = jsFiles(JS_ROOT).flatMap(file =>
            [...fs.readFileSync(file, 'utf8').matchAll(TITLES)].map(found => found[2])
        )
        expect([...new Set(titles)].filter(title => title !== pageTitle)).toEqual([])
    })

    const writersIn = (root) => jsFiles(root)
        .filter(file => WRITES_TITLE.test(fs.readFileSync(file, 'utf8')))
        .map(file => path.relative(root, file))

    it('no screen writes document.title by itself (the hook useScreenTitle is the one place, F83 wave 8d)', () => {
        expect(writersIn(JS_ROOT)).toEqual(['react-bridge/useScreenTitle.ts'])
    })

    it('it reads .ts and .tsx: a React file that writes document.title is accused (F83)', () => {
        expect(writersIn(path.join(REPO, 'test/architecture/fixtures/typescript'))).toEqual(['writesTitle.tsx'])
    })
})
