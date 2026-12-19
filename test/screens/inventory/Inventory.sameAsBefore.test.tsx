/**
 * F83 wave 6a (REQ-02, REQ-05; TASK-25): the inventory screen in React draws what the hand-made one drew.
 *
 * The proof: for every scenario of test/support/inventoryScenarios.js (the computer: empty, loading, the grid and the list, every origin of a value,
 * the rates that did not come, a currency chosen, a run of «Update values» under way and stopped, the counts of the header, the search, the format, the
 * ten orders, the switch of the view, «Update ratings» and «Add the albums of my series» with their questions, delete, edit, the window of the album, a
 * link of a card, the status on a card, the notice of Discogs, the inventory changed under the screen, leaving and coming back; the phone: the list and
 * the gallery, the ghosts, the two empty states, the bar, «Show 50 more», the six sheets and each choice in them, a run with «Stop», turning into a
 * computer and back, the window opened from a row and from a tile) the page after each step equals what the old screen drew at the same step (the
 * `#app` and the sheet over it), the focus is where the old screen left it, and every call the screen made to what is outside (the service, the value
 * service, the dialog, the toast, the two hand-made windows, the album load) is the same, in the same order. The old pages are kept in
 * test/fixtures/inventoryBeforeF83.json, written by the hand-made screen before it was deleted (reports/evidence/F83/wave-6a/capture-before.test.js),
 * compared element by element, attribute by attribute, as in waves 1 to 5.
 */
import { describe, it, expect, vi, afterEach } from 'vitest'

vi.mock('../../../public/js/services/inventory/inventoryWiring.js', async () => (await import('../../support/inventoryStandIns.js')).wiringModule)
vi.mock('../../../public/js/services/inventory/inventoryValueWiring.js', async () => (await import('../../support/inventoryStandIns.js')).valuesModule)
vi.mock('../../../public/js/services/OptimizedAlbumLoader.js', async () => (await import('../../support/inventoryStandIns.js')).loaderModule)
vi.mock('../../../public/js/stores/toasts.js', async () => (await import('../../support/inventoryStandIns.js')).toastModule)
vi.mock('../../../public/js/ui/dialogs/dialogs', async () => (await import('../../support/inventoryStandIns.js')).dialogModule)
vi.mock('../../../public/js/ui/inventoryItem/inventoryWindows', async () => (await import('../../support/inventoryStandIns.js')).windowsModule)

import { act } from 'react'
import { inventoryParts } from '../../../public/js/screens/inventory/index'
import { registerTexts } from '../../../public/js/i18n/t.js'
import { SCENARIOS, keyOf, prepare, harness } from '../../support/inventoryScenarios.js'
import before from '../../fixtures/inventoryBeforeF83.json'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const captured = before as Record<string, Record<string, string | null>>

type Scenario = (typeof SCENARIOS)[number]

/** Plays a scenario on the new screen and gives what it wrote down. */
export async function play(scenario: Scenario, raw = false): Promise<Record<string, string | null>> {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(console, 'info').mockImplementation(() => {})
    const phone = prepare(scenario)
    let parts: ReturnType<typeof inventoryParts> | null = null
    const session = {
        controller: () => parts!.controller,
        async enter() {
            const app = document.createElement('div')
            app.id = 'app'
            document.body.appendChild(app)
            parts = inventoryParts()
            const view = parts.view
            await act(async () => {
                await view.render({})
                view.mount({})
            })
        },
        async leave() {
            await act(async () => { parts!.view.destroy() })
            document.getElementById('app')?.remove()
        }
    }
    const snaps: Record<string, string | null> = {}
    const h = harness({ session, act: (work: () => Promise<void>) => act(work), phone, snaps })
    await session.enter()
    await h.settle()
    await scenario.run(h)
    if (document.getElementById('app')) await session.leave()
    return raw ? snaps : Object.fromEntries(Object.entries(snaps).map(([label, page]) => [label, withoutF111(withoutF110(page))]))
}

/**
 * The page without what F110 added: the button «Build series» in the computer's row of filters, and its group (the button and its words) at the top
 * of the phone's sheet of actions. Nothing else of F110 is drawn while picking is off, which is how every scenario runs.
 */
export function withoutF110(page: string | null): string | null {
    if (page === null) return page
    return page
        .replace(/<div class="inv-sheet__group"><button[^>]*id="buildSeriesBtn"[^>]*>.*?<\/button><p class="inv-sheet__note">[^<]*<\/p><\/div>/g, '')
        .replace(/<button[^>]*id="buildSeriesBtn"[^>]*>.*?<\/button>/g, '')
}

/**
 * The page without what F111 added (grouping the inventory by genre): the genre filter and «By genre» in the computer's row of filters, the line that
 * offers to read the genres, and on the phone the third view and the genre choices of the filters sheet.
 */
export function withoutF111(page: string | null): string | null {
    if (page === null) return page
    return page
        .replace(/<div class="filter-dropdown relative"><select[^>]*id="genreFilter"[^>]*>.*?<\/select><\/div>/g, '')
        .replace(/<button[^>]*id="toggleGenreView"[^>]*>.*?<\/button>/g, '')
        .replace(/<div[^>]*data-role="genre-run"[^>]*>.*?<\/div>/g, '')
        .replace(/<button[^>]*data-view="genre"[^>]*>.*?<\/button>/g, '')
        .replace(/<div class="inv-sheet__group"><p class="inv-sheet__heading">Genre<\/p><div aria-label="Genre"[^>]*>.*?<\/div><\/div>/g, '')
}

describe('the inventory screen in React draws what the hand-made one drew', () => {
    afterEach(() => {
        document.body.innerHTML = ''
        document.querySelectorAll('.sheet').forEach(node => node.remove())
        vi.useRealTimers()
        vi.restoreAllMocks()
    })

    it('the file of the old pages is the whole list of scenarios', () => {
        expect(Object.keys(captured).sort()).toEqual(SCENARIOS.map(keyOf).sort())
    })

    for (const scenario of SCENARIOS.filter(s => !process.env.F83_ONLY || s.name === process.env.F83_ONLY)) {
        const key = keyOf(scenario)
        it(key, async () => {
            const snaps = await play(scenario)
            if (process.env.F83_DUMP) (await import('node:fs')).writeFileSync(`${process.env.F83_DUMP}/${key.replace(/\W+/g, '_')}.json`, JSON.stringify(snaps))
            expect(Object.keys(snaps)).toEqual(Object.keys(captured[key]))
            for (const [label, page] of Object.entries(snaps)) {
                expect(page, `${key} · ${label}`).toBe(captured[key][label])
            }
        })
    }
})

describe('what F110 added is the only thing taken out (F110)', () => {
    afterEach(() => {
        document.body.innerHTML = ''
        document.querySelectorAll('.sheet').forEach(node => node.remove())
        vi.restoreAllMocks()
    })

    it('the computer draws «Build series» in the row of filters, and it is all that is taken out', async () => {
        const scenario = SCENARIOS.find(s => s.name === 'grid, values off, three statuses')!
        const page = (await play(scenario, true))['the cards']!
        expect(page.match(/id="buildSeriesBtn"/g)).toHaveLength(1)
        expect(withoutF111(withoutF110(page))).toBe(captured[keyOf(scenario)]['the cards'])
    })

    it('the phone draws «Build series» first in the sheet of actions, with its words', async () => {
        const scenario = SCENARIOS.find(s => s.name.startsWith('the actions sheet'))!
        const page = (await play(scenario, true))['the sheet']!
        expect(page).toMatch(/id="buildSeriesBtn"[^>]*>.*Build series<\/span><\/button><p class="inv-sheet__note">Pick albums of your inventory/)
        expect(withoutF111(withoutF110(page))).toBe(captured[keyOf(scenario)]['the sheet'])
    })
})

describe('what F111 added is the only thing taken out (F111)', () => {
    afterEach(() => {
        document.body.innerHTML = ''
        document.querySelectorAll('.sheet').forEach(node => node.remove())
        vi.restoreAllMocks()
    })

    it('the computer draws the genre filter, «By genre» and the offer to read the genres, and they are all that is taken out', async () => {
        const scenario = SCENARIOS.find(s => s.name === 'grid, values off, three statuses')!
        const page = (await play(scenario, true))['the cards']!
        expect(page.match(/id="genreFilter"/g)).toHaveLength(1)
        expect(page.match(/id="toggleGenreView"/g)).toHaveLength(1)
        expect(page).toMatch(/data-role="genre-run"[^>]*><span[^>]*>5 albums have no genre yet\.<\/span>/)
        expect(withoutF111(withoutF110(page))).toBe(captured[keyOf(scenario)]['the cards'])
    })

    it('the phone offers «By genre» as a third view and the genres in the filters sheet', async () => {
        const scenario = SCENARIOS.find(s => s.name.startsWith('the filters sheet: view'))!
        const page = (await play(scenario, true))['the sheet']!
        expect(page).toMatch(/data-view="genre"[^>]*>.*?<span>By genre<\/span>/)
        expect(page).toContain('<p class="inv-sheet__heading">Genre</p>')
        expect(withoutF111(withoutF110(page))).toBe(captured[keyOf(scenario)]['the sheet'])
    })
})

describe('the proof catches a difference', () => {
    afterEach(() => {
        document.body.innerHTML = ''
        document.querySelectorAll('.sheet').forEach(node => node.remove())
        vi.useRealTimers()
        vi.restoreAllMocks()
    })

    it('a changed word in the page is a failed scenario (the test is not a rubber stamp)', async () => {
        const scenario = SCENARIOS.find(s => s.name === 'grid, values off, three statuses')!
        registerTexts('en', { 'inventory.title': 'My Collectionn' })
        try {
            const snaps = await play(scenario)
            expect(snaps['the cards']).not.toBe(captured[keyOf(scenario)]['the cards'])
            expect(snaps['the cards']).toContain('My Collectionn')
        } finally {
            registerTexts('en', { 'inventory.title': 'My Collection' })
        }
    })

    it('a changed class in the page is a failed scenario too', async () => {
        const scenario = SCENARIOS.find(s => s.name === 'grid, values off, three statuses')!
        const snaps = await play(scenario)
        expect(snaps['the cards']!.replace('inventory-card-wrapper', 'inventory-card-wrapperr')).not.toBe(captured[keyOf(scenario)]['the cards'])
    })

    it('a focus left on the wrong control is a failed scenario too', async () => {
        const scenario = SCENARIOS.find(s => s.name === 'the search typed, found and not found')!
        const snaps = await play(scenario)
        expect(snaps['focus · typing']!.replace('inventorySearch', 'inventorySort')).not.toBe(captured[keyOf(scenario)]['focus · typing'])
    })

    it('a call to the outside that changed is a failed scenario too', async () => {
        const scenario = SCENARIOS.find(s => s.name === 'delete: the question, yes; and a failure')!
        const snaps = await play(scenario)
        expect(snaps['calls · removed']!.replace('service.removeAlbum', 'service.removeAlbumm')).not.toBe(captured[keyOf(scenario)]['calls · removed'])
    })
})
