/**
 * Fitness functions of F93 (REQ-03, REQ-09; NFR-03; F-3 and F-5 of the architecture proposal of the CMS): a feature with a
 * switch lives behind ONE gate, so turned off its code is not loaded.
 *
 *   1. The registry (features/registry.js) is data only: it imports nothing, and each module it names is named in an
 *      `import()`. It has exactly the switches of the closed list (shared/content/switches.js).
 *   2. The module of a feature (everything under features/<id>/, and the adapter of the measurement) is imported only from
 *      inside itself and by the registry's `import()`: nobody goes around the gate.
 *   3. Only the gate (services/features/featureGate.js) calls a `load` of the registry, and only its wiring builds it.
 *   4. The modules of the features and the Painel are not in the list of files the app downloads ahead
 *      (`prefetchScreensAfterTheFirstScreen` of app.js), and the registry is not imported by a screen.
 *   5. What is still OUTSIDE the module of the Discogs values and names Discogs in its code is listed below, file by file.
 *      The list can only shrink: a new file that names Discogs fails, and so does a line that is no longer true.
 */
import { describe, it, expect } from 'vitest'
import { appFiles, importsOf, listJs, offenders, read } from './support/sourceImports.js'
import { SWITCH_IDS } from '../../shared/content/switches.js'

const REGISTRY = 'features/registry.js'
const GATE = 'services/features/featureGate.js'
const WIRING = 'services/features/featureWiring.js'
const DISCOGS = 'features/discogs/'
const ADAPTER = 'services/usage/posthogAdapter.js'

/** The code without its comments and without its texts in quotes, so a file may say «Discogs» in a comment. */
const codeOf = (source) => source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1')

/**
 * The files outside features/discogs/ whose CODE still names Discogs. The reader of the values and the pieces the screens
 * draw (the notices, the credit, the origin of a value on a card and on a row, the sentence of the footer, the store of
 * «Where to buy») are in the module of the feature; a screen keeps only the PLACE, which asks stores/featureModules.js for
 * the pieces and draws nothing without them. What is still code of Discogs outside the module, and downloaded with the
 * inventory whatever the switch says: the run of «Update values» in the controller, the models of a value and of a run, and
 * their texts. Each line says what is left there. ONLY SHRINKS.
 */
const DISCOGS_STILL_OUTSIDE = [
    'controllers/InventoryValues.js', // only the place: it asks the module of the feature for the rules of a read value and of a round (the id of the feature)
    'screens/inventory/CardValue.tsx', // only the place: a value read by the feature is handed to the pieces of the feature
    'screens/inventory/Inventory.tsx', // only the places: the notices and the sentence are pieces of the feature
    'screens/inventory/Totals.tsx', // only the place: the credit is a piece of the feature
    'screens/inventory/phone/PhoneRow.tsx', // only the place: the origin of a read value is said by the pieces of the feature
    'screens/inventory/phone/Sheets.tsx', // only the places: what the sheets say of a read value is a piece of the feature
    'shell/Footer.tsx', // only the place: the sentence is a piece of the feature, not in the page until the values are on
    'stores/discogsNotice.js', // whether that sentence shows
    'ui/inventoryItem/ValueSection.tsx' // only the places: the bodies of a read value are pieces of the feature (and the name of one text)
]

describe('a feature with a switch lives behind one gate (F93, NFR-03)', () => {
    it('the registry is data only: no import, every module in an import(), and exactly the switches of the closed list', async () => {
        const source = read(REGISTRY)
        expect(source).not.toMatch(/^import\s/m)
        expect(codeOf(source)).not.toMatch(/\b(if|for|while|switch|function|class|await|return)\b/)
        const { FEATURES } = await import('../../public/js/features/registry.js')
        expect(Object.keys(FEATURES).sort()).toEqual([...SWITCH_IDS].sort())
        for (const [id, feature] of Object.entries(FEATURES)) {
            expect(Object.keys(feature).sort(), id).toEqual(['id', 'load', 'lock'])
            expect(feature.id).toBe(id)
        }
        expect(importsOf(REGISTRY).sort()).toEqual(['../services/usage/posthogAdapter.js', './discogs/index.js', './discogs/serverLock.js'])
        expect(codeOf(source).match(/import\(/g)).toHaveLength(3)
    })

    it('the module of the Discogs values is reached only through the registry', () => {
        const inside = (file) => file.startsWith(DISCOGS)
        const toModule = (specifier, file) => /features\/discogs\//.test(specifier) || (file.startsWith('features/') && /^\.\/discogs\//.test(specifier))
        const outside = appFiles().filter(file => !inside(file))
        // a screen may name the SHAPE of the pieces (`import type`, which leaves no code behind); nothing else of the module
        const codeImports = (file) => [...read(file).replace(/^import type [^\n]*$/gm, '').matchAll(/(?:import\s+(?:[^'"]*?\sfrom\s+)?|import\s*\(\s*)['"]([^'"]+)['"]/g)].map(match => match[1])
        const reaching = outside.filter(file => file !== REGISTRY).flatMap(file => codeImports(file).filter(specifier => toModule(specifier, file)).map(specifier => `${file} -> ${specifier}`))
        // the Painel, which only the administrator downloads, reads the DICTIONARY of the feature so its texts stay editable (panelCode.ts); nothing else
        expect(reaching).toEqual(['screens/admin/panelCode.ts -> ../../features/discogs/texts.js'])
        expect(offenders(outside, (specifier, file) => toModule(specifier, file) && file !== REGISTRY && !/\/pieces$/.test(specifier) && file !== 'screens/admin/panelCode.ts')).toEqual([])
        expect(read(REGISTRY)).toMatch(/import\(\s*'\.\/discogs\/index\.js'\s*\)/)
        expect(listJs('features/discogs').sort()).toEqual(['features/discogs/InventoryValueService.js', 'features/discogs/index.js', 'features/discogs/keptReadings.js', 'features/discogs/parts.js', 'features/discogs/pieces.tsx', 'features/discogs/readValue.js', 'features/discogs/runTexts.js', 'features/discogs/serverLock.js', 'features/discogs/texts.js', 'features/discogs/valueBodies.tsx', 'features/discogs/valueRun.js'])
    })

    it('the adapter of the measurement is reached only through the registry', () => {
        const toAdapter = (specifier) => /posthogAdapter(\.js)?$/.test(specifier)
        expect(offenders(appFiles().filter(file => file !== REGISTRY && file !== ADAPTER), toAdapter)).toEqual([])
    })

    it('only the wiring of the gate imports the registry, and only the gate calls a load', () => {
        const toRegistry = (specifier) => /features\/registry(\.js)?$/.test(specifier)
        expect(appFiles().filter(file => importsOf(file).some(toRegistry))).toEqual([WIRING])
        const callsLoad = appFiles().filter(file => file !== REGISTRY && /\bload\s*\(\s*\)/.test(codeOf(read(file))) && /registry|feature\(id\)/.test(codeOf(read(file))))
        expect(callsLoad).toEqual([GATE])
        // and the gate calls it in one place, after it knows the feature is on
        const gate = codeOf(read(GATE))
        expect(gate.match(/\bload\(\)/g)).toHaveLength(1)
        expect(gate).toMatch(/if \(said\.state !== ON \|\| typeof load !== 'function'\) return null\s+try \{\s+return await load\(\)/)
    })

    it('the modules of the features and the Painel are not downloaded ahead', () => {
        const app = read('app.js')
        const ahead = app.match(/prefetchScreensAfterTheFirstScreen\(router, \[([^\]]*)\]\)/)[1].split(',').map(name => name.trim())
        expect(ahead).toEqual(['loadStart', 'loadAlbums', 'loadInventory', 'loadSavedPlaylists', 'loadPlaylists', 'loadBlend', 'loadComingSoon'])
        for (const name of ahead) {
            const loader = app.match(new RegExp(`const ${name} = [^\\n]*`))?.[0] ?? ''
            expect(loader, name).not.toMatch(/admin|features\//)
        }
        expect(importsOf('app.js').filter(specifier => /features\/(registry|discogs)|posthogAdapter|screens\/admin\/(?!adminPanel|gate)/.test(specifier))).toEqual([])
        // the Painel and its gate come down only by their own import(), at their route
        expect(app).not.toMatch(/^import[^\n]*screens\/admin\//m)
    })

    it('what still names Discogs outside its module is the list above, which only shrinks', () => {
        const naming = appFiles()
            .filter(file => !file.startsWith(DISCOGS) && !file.startsWith('i18n/en/') && !file.startsWith('i18n/pt/') && !file.startsWith('ui/admin-kit/'))
            .filter(file => /discogs/i.test(codeOf(read(file))))
            .filter(file => ![REGISTRY, GATE, WIRING, 'api/valueApi.js', 'services/inventory/inventoryValueWiring.js', 'services/inventory/GatedInventoryValues.js', 'screens/admin/SwitchesSection.tsx', 'screens/admin/switchesStore.ts', 'screens/admin/useSwitches.ts', 'screens/admin/adminPanel.ts', 'screens/admin/panelCode.ts'].includes(file))
        expect(naming.sort()).toEqual([...DISCOGS_STILL_OUTSIDE].sort())
    })
})
