/**
 * Fitness function F-7 of F92 (REQ-03; design/proposals/f82-cms/architecture-proposal.md): the Blend screen and the panel to generate
 * again draw the CATALOG of the recipes (algorithms/recipeCatalog.js: the code and the published document in one model), and never
 * import the registry of the algorithms (algorithms/index.js) direct. A recipe the owner adds or hides in the Painel then reaches the two
 * screens without a change to them; and the generation runs every recipe, of the code or published, through the same catalog.
 */
import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

const ROOT = path.resolve(process.cwd(), 'public/js')
const read = (relative) => fs.readFileSync(path.join(ROOT, relative), 'utf8')
const listCode = (relativeDir) => fs.readdirSync(path.join(ROOT, relativeDir), { withFileTypes: true }).flatMap(entry => {
    const child = path.join(relativeDir, entry.name)
    if (entry.isDirectory()) return listCode(child)
    return /\.(js|ts|tsx)$/.test(entry.name) ? [child] : []
})
const importsOf = (relative) => {
    const pattern = /(?:\b(?:import|export)\s+(?:type\s+)?(?:[^'"]*?\sfrom\s+)?|\bimport\s*\(\s*)['"]([^'"]+)['"]/g
    return [...read(relative).matchAll(pattern)].map(match => match[1])
}
const REGISTRY = /(^|\/)algorithms\/index(\.js)?$|^\.\.?\/index(\.js)?$/
const importsTheRegistry = (file) => importsOf(file).some(specifier => (file.startsWith('algorithms/') ? /^\.\/index(\.js)?$/.test(specifier) : REGISTRY.test(specifier)))

/** The two screens that offer the recipes, and the pieces they draw them with. */
const SCREENS = [...listCode('screens/blend'), ...listCode('screens/playlists'), ...listCode('ui/recipe')]

describe('the Blend screen and «gerar de novo» draw the catalog of the recipes (F92 F-7)', () => {
    it('no file of the two screens, nor of their recipe pieces, imports the registry of the algorithms', () => {
        expect(SCREENS.length).toBeGreaterThan(5)
        expect(SCREENS.filter(importsTheRegistry)).toEqual([])
    })

    it('the Blend screen and the panel to generate again draw the catalog', () => {
        for (const file of ['screens/blend/Blend.tsx', 'screens/playlists/RegeneratePanel.tsx']) {
            expect(importsOf(file).some(specifier => /algorithms\/recipeCatalog(\.js)?$/.test(specifier)), file).toBe(true)
        }
    })

    it('the generation makes every recipe through the catalog, never by the registry on its own', () => {
        const service = 'services/PlaylistGenerationService.js'
        expect(importsOf(service).some(specifier => /algorithms\/recipeCatalog(\.js)?$/.test(specifier))).toBe(true)
        expect(read(service)).not.toMatch(/\bcreateAlgorithm\s*\(/)
    })

    it('the sensor catches an import of the registry (a file that does, is accused)', () => {
        const fake = { 'screens/blend/Fake.tsx': ["import { getAllAlgorithms } from '../../algorithms/index.js'"] }
        const accused = Object.entries(fake).filter(([, lines]) => lines.some(line => REGISTRY.test(line.match(/['"]([^'"]+)['"]/)[1])))
        expect(accused.map(([file]) => file)).toEqual(['screens/blend/Fake.tsx'])
    })
})
