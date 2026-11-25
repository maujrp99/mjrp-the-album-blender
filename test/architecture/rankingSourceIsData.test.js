// @vitest-environment node
/**
 * Fitness functions of F99 (REQ-03; proposal of the own ranking sources, § 8): a ranking source is DATA.
 *
 *   1. Nothing runs code that came from outside: the validator, the interpreter and the reading of the signals call no
 *      `eval`, no `Function`, no timer given a text and load no module by themselves; and the page keeps a
 *      Content-Security-Policy without 'unsafe-eval'.
 *   2. One validator only: `validateRankingSource` is written in shared/content/rankingSource.js and nowhere else, and
 *      the interpreter reads its definitions through it.
 *   3. The interpreter is loaded late, from the door of the ranking strategies alone, so it stays out of the first load.
 *
 * The source is read as tokens (espree), so a word inside a comment or a text is not a use.
 */
import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import * as espree from 'espree'

const ROOT = path.resolve(__dirname, '../..')
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8')

const VALIDATOR = 'shared/content/rankingSource.js'
const INTERPRETER = 'public/js/ranking/DeclarativeRankingStrategy.js'
const SIGNALS = 'public/js/ranking/trackSignals.js'
const DOOR = 'public/js/ranking/index.js'

const FORBIDDEN_WORDS = ['eval', 'Function', 'setTimeout', 'setInterval', 'import', 'require', 'Math.random', 'Date']

/** The forbidden words a source uses, as code. `import` counts only as a call: `import(`. */
export function codeFromOutsideIn(source) {
    const tokens = espree.tokenize(source, { ecmaVersion: 'latest', sourceType: 'module' })
    const found = []
    tokens.forEach((token, at) => {
        const next = tokens[at + 1]?.value
        const previous = tokens[at - 1]?.value
        if (token.value === 'import') { if (next === '(') found.push('import('); return }
        if (token.value === 'random' && previous === '.' && tokens[at - 2]?.value === 'Math') { found.push('Math.random'); return }
        if (token.type === 'Identifier' && previous !== '.' && FORBIDDEN_WORDS.includes(token.value)) found.push(token.value)
    })
    return found
}

function listCode(dir) {
    return fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap(entry => {
        const child = path.join(dir, entry.name)
        if (entry.isDirectory()) return entry.name === 'node_modules' ? [] : listCode(child)
        return /\.(m?js|cjs|ts|tsx)$/.test(entry.name) ? [child] : []
    })
}

describe('a ranking source is data (F99)', () => {
    it.each([VALIDATOR, INTERPRETER, SIGNALS])('%s runs no code from outside, and reads no clock and no dice', (file) => {
        expect(codeFromOutsideIn(read(file))).toEqual([])
    })

    it('the sensor is seen failing: each forbidden use is found, and a word in a comment or a text is not', () => {
        expect(codeFromOutsideIn('const run = eval(text)')).toEqual(['eval'])
        expect(codeFromOutsideIn('const make = new Function("a", body)')).toEqual(['Function'])
        expect(codeFromOutsideIn('const later = await import(name)')).toEqual(['import('])
        expect(codeFromOutsideIn('const pick = Math.random() + Date.now()')).toEqual(['Math.random', 'Date'])
        expect(codeFromOutsideIn('setTimeout("alert(1)", 0)')).toEqual(['setTimeout'])
        expect(codeFromOutsideIn('import { a } from "./a.js"\n// eval(x)\nconst text = "new Function()"\nconst b = a.eval')).toEqual([])
    })

    it('the page keeps a Content-Security-Policy with no unsafe-eval', () => {
        const page = read('public/index.html')
        expect(page).toContain('Content-Security-Policy')
        expect(page).not.toContain('unsafe-eval')
    })

    it('one validator only: written in shared/content, and the interpreter reads through it', () => {
        const writers = [...listCode('shared'), ...listCode('public/js'), ...listCode('server')]
            .filter(file => /function\s+validateRankingSource\b|validateRankingSource\s*=/.test(read(file)))
        expect(writers).toEqual([VALIDATOR])
        expect(read(INTERPRETER)).toMatch(/import \{ validateRankingSource \} from '@shared\/content\/rankingSource\.js'/)
    })

    it('the interpreter is loaded late, from the door of the ranking strategies alone', () => {
        const name = path.basename(INTERPRETER, '.js')
        const loaders = listCode('public/js').filter(file => file !== INTERPRETER && read(file).includes(name))
        expect(loaders).toEqual([DOOR])
        expect(read(DOOR)).toMatch(/await import\('\.\/DeclarativeRankingStrategy\.js'\)/)
        expect(read(DOOR)).not.toMatch(/^import .*DeclarativeRankingStrategy/m)
    })
})
