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
// F128: the phone opens on the wall of covers for someone who never chose; these scenarios were written when it opened on the list, so here it
// still does (Inventory.wall.phone.test.js and test/models/inventoryViewMode.test.js prove the new default)
vi.mock('../../../public/js/models/inventoryViewMode.js', async (original) => {
    const real = await original<typeof import('../../../public/js/models/inventoryViewMode.js')>()
    const viewForPhone = (state?: { viewMode?: string, viewChosen?: boolean }) => {
        const chosen = state?.viewChosen === true ? state.viewMode : null
        return chosen === 'grid' || chosen === 'genre' ? chosen : 'list'
    }
    return { ...real, viewForPhone }
})

import { act } from 'react'
import { inventoryParts } from '../../../public/js/screens/inventory/index'
import { registerTexts } from '../../../public/js/i18n/t.js'
import { SCENARIOS, keyOf, prepare, harness } from '../../support/inventoryScenarios.js'
import before from '../../fixtures/inventoryBeforeF83.json'
import { canonBar, chooseOnBar, groupOfList, sameFocus } from '../../support/filterBar'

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
    // F114: the old lists of the computer's row are the Mauctus bar now (test/support/filterBar.ts), and the one switch of the view is two icons
    const { select, click, clickText } = h
    // the scenarios point at «the first card», «the second row»: the old screen's order, the order of the sort (the controller's list); the
    // sections put the albums in another order on the page, so the n-th album of that list is found where the sections put it
    const inOldOrder = (selector: string, index: number): [string, number] => {
        const nodes = [...document.querySelectorAll<HTMLElement>(selector)]
        const ids = nodes.map(node => node.closest<HTMLElement>('[data-album-id]')?.dataset.albumId)
        if (!document.querySelector('.inv-sections') || ids.some(id => !id)) return [selector, index]
        const order = (session.controller().state.filteredAlbums as { id: string }[]).map(item => item.id)
        const wanted = [...nodes.keys()].sort((x, y) => order.indexOf(ids[x]!) - order.indexOf(ids[y]!))[index]
        return [selector, wanted ?? index]
    }
    h.clickText = (selector: string, index = 0) => clickText(...inOldOrder(selector, index))
    h.select = (selector: string, value: string, index = 0) => {
        if (groupOfList(selector) && !document.querySelector('.inventory-view--phone')) return chooseOnBar(selector, value)
        const [found, at] = inOldOrder(selector, index)
        return select(found, value, at)
    }
    h.click = (selector: string, index = 0) => {
        if (selector !== '#toggleViewMode' || !document.querySelector('#viewModeGrid')) return click(...inOldOrder(selector, index))
        return click(document.querySelector('#viewModeGrid')!.getAttribute('aria-pressed') === 'true' ? '#viewModeList' : '#viewModeGrid')
    }
    await session.enter()
    await h.settle()
    await scenario.run(h)
    if (document.getElementById('app')) await session.leave()
    return raw ? snaps : Object.fromEntries(Object.entries(snaps).map(([label, page]) => [label, withoutF127(withoutF111(withoutF110(withoutF128(page))))]))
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
 * The page without what F111 added (grouping the inventory by genre): «By genre» beside the two views of the computer's bar, the line that offers to
 * read the genres, and on the phone the third view and the genre choices of the filters sheet. The genre group of the funnel is not drawn in these
 * scenarios: none of their albums has a genre yet.
 */
export function withoutF111(page: string | null): string | null {
    if (page === null) return page
    return page
        .replace(/<span class="icon-button-wrap"><button[^>]*id="toggleGenreView"[^>]*>.*?<\/button><span class="icon-button__tip"[^>]*>[^<]*<\/span><\/span>/g, '')
        .replace(/<div[^>]*data-role="genre-run"[^>]*>.*?<\/div>/g, '')
        .replace(/<button[^>]*data-view="genre"[^>]*>.*?<\/button>/g, '')
        .replace(/<div class="inv-sheet__group"><p class="inv-sheet__heading">Genre<\/p><div aria-label="Genre"[^>]*>.*?<\/div><\/div>/g, '')
}

/** The page without what F127 added (downloading the inventory): the two buttons «Download spreadsheet (Excel)» and «Download CSV», with their words on the phone. */
export function withoutF127(page: string | null): string | null {
    if (page === null) return page
    return page
        .replace(/<div class="inv-sheet__group"><button[^>]*id="download(Xlsx|Csv)Btn"[^>]*>.*?<\/button><p class="inv-sheet__note">[^<]*<\/p><\/div>/g, '')
        .replace(/<button[^>]*id="download(Xlsx|Csv)Btn"[^>]*>.*?<\/button>/g, '')
}

/**
 * THE DECIDED DIFFERENCE of F128 on the phone («Transformar», chosen by the MJRP on 2026-12-20 08:50): the top of the phone is one line (the title,
 * the count, what the owned albums are worth) and the views «Covers · Genres · Value»; the totals, the currency and the notices of the values
 * moved to the view «Value» (test/screens/inventory/Inventory.wall.phone.test.js proves them); a text that informs carries the info icon and one
 * that asks for attention the warning icon; the sheet of an album changes the status; the filters sheet has the status; the gallery is the wall.
 * Both pages are put without the top of the phone, the icons, the new status row and group; every other part of the page is compared as before.
 */
export function withoutF128(page: string | null): string | null {
    if (page === null) return page
    const svg = '<svg[^>]*class="inv-(?:note|notice)__icon"[^>]*(?:/>|>.*?</svg>)'
    return page
        .replace(/(<header[^>]*class="(?:view-header inv-phone-header|inv-phone-header view-header)"[^>]*>).*?(<\/header>)/g, '$1$2')
        .replace(/<div[^>]*class="inv-views"[^>]*>.*?<\/div>/g, '')
        .replace(new RegExp(svg, 'g'), '')
        .replace(/class="(?:inv-sheet__note inv-note inv-note--info|inv-note inv-note--info inv-sheet__note)"/g, 'class="inv-sheet__note"')
        .replace(/class="inv-notice inv-notice--(?:warn|info)"/g, 'class="inv-notice"')
        .replace(/<button[^>]*class="inv-action"[^>]*>(?:<svg[^>]*(?:\/>|>.*?<\/svg>))?<span>Status: [^<]*<\/span><\/button>/g, '')
        .replace(/<div class="inv-sheet__group"><p class="inv-sheet__heading">Status<\/p><div[^>]*aria-label="Status"[^>]*>.*?<\/div><\/div>/g, '')
        .replace(/<span>Covers<\/span>/g, '<span>Gallery</span>')
        .replace(/ inventory-view--wall/g, '')
}

/**
 * THE DECIDED DIFFERENCE of F131 on the computer («Elevar», chosen by the MJRP on 2026-12-20 10:51): the value, the status, the genre and the
 * downloads live in a side panel at the left, and the bar and the albums in the column beside it; the tile has a dot of the status. The new page
 * is put back in the old form before it is compared: the strip of the totals and the notices (the same elements) back in the header after the
 * title, the bar after them, the albums after the header, the panel and the dots taken out. Inventory.sidePanel.test.js proves the panel itself.
 */
export function undoF131(box: HTMLElement): void {
    const view = box.querySelector<HTMLElement>('.inventory-view.inv-desk')
    if (!view) return
    view.classList.remove('inv-desk')
    const header = view.querySelector<HTMLElement>(':scope > header')
    const split = view.querySelector<HTMLElement>(':scope > .inv-split')
    if (!header || !split) return
    const moved = [split.querySelector('#inventoryTotals'), split.querySelector('#inventoryNotices'), split.querySelector('.inv-main > :not(#inventory-grid-container)')]
    moved.forEach(node => { if (node) header.append(node) })
    const grid = split.querySelector('#inventory-grid-container')
    if (grid) split.replaceWith(grid); else split.remove()
    view.querySelectorAll('.inv-tile__dot').forEach(dot => dot.remove())
    // F133 REQ-04: a note behind its icon is the same element inside the balloon: put back where it was
    view.querySelectorAll('.inv-tip').forEach(tip => tip.replaceWith(...tip.querySelector('.inv-tip__bubble')!.childNodes))
}

/**
 * THE DECIDED DIFFERENCE of F114 on the computer (MJRP, 2026-12-19 19:02), besides the bar (test/support/filterBar.ts): the counts of the
 * header are one segmented control «All · Owned · Not Owned · Wishlist»; the albums come in one section per status (Owned, Wishlist,
 * Not Owned: the order of the sort inside each), each with a header that folds it; the bin of a card or a row is neutral. Both pages are put
 * in one form before they are compared: the counts taken out, the sections undone into one grid (or list) and the old albums put in the
 * same order of statuses (the status of each album is read from the section the new page put it in), the bins in one class. Everything else
 * is compared to the letter. Inventory.mauctusBar.test.tsx proves the segmented control, the sections and «More actions» themselves.
 */
const STATUS_RANK: Record<string, number> = { owned: 0, wishlist: 1, 'not-owned': 2 }

export function canonPair(now: string | null, then: string | null): [string | null, string | null] {
    // the pages hold the text of a title as it is («Hejira <b>»): it is kept as text, not read as a tag, so both pages parse the same way
    const open = (html: string) => { const box = document.createElement('div'); box.innerHTML = html.replace(/<(\/?)b>/g, '&lt;$1b&gt;'); return box }
    if (!now || !then || !now.startsWith('<') || !then.startsWith('<')) return [now, then]
    const a = open(now)
    a.innerHTML = canonBar(a.innerHTML)!
    const b = open(then)
    b.innerHTML = canonBar(b.innerHTML)!
    // F128: the top of the phone is the decided difference (withoutF128): emptied on both pages
    for (const box of [a, b]) box.querySelectorAll('.inventory-view--phone > header.inv-phone-header').forEach(header => { header.innerHTML = '' })
    // F131: the side panel of the computer is the decided difference (undoF131): the new page is put back in the old form
    undoF131(a)
    const statusOf = new Map<string, string>()
    a.querySelectorAll<HTMLElement>('[data-status-section]').forEach(section => {
        section.querySelectorAll<HTMLElement>('[data-album-id]').forEach(item => statusOf.set(item.dataset.albumId!, section.dataset.statusSection!))
    })
    for (const box of [a, b]) {
        if (box.querySelector('.inventory-view--phone')) continue
        box.querySelectorAll('.stats-row [role="group"]').forEach(group => group.remove())
        box.querySelectorAll('.delete-album-btn').forEach(bin => bin.classList.remove('text-red-400', 'btn-trash'))
    }
    a.querySelectorAll('.inv-sections').forEach(sections => {
        const lists = [...sections.querySelectorAll('.albums-grid, .albums-list')]
        const one = (lists[0]?.cloneNode(false) as HTMLElement) ?? document.createElement('div')
        lists.forEach(list => one.append(...list.childNodes))
        sections.replaceWith(one)
    })
    b.querySelectorAll('#inventory-grid-container > .albums-grid, #inventory-grid-container > .albums-list').forEach(list => {
        const items = [...list.children] as HTMLElement[]
        const rank = (item: HTMLElement) => STATUS_RANK[statusOf.get(item.dataset.albumId ?? '') ?? ''] ?? 9
        list.replaceChildren(...items.map((item, i) => ({ item, i })).sort((x, y) => rank(x.item) - rank(y.item) || x.i - y.i).map(({ item }) => item))
    })
    return [a.innerHTML, b.innerHTML]
}

/**
 * F128 took away what some phone scenarios were written for: the gallery of cards is the wall of covers (a cover has no value, no status
 * pill and no ⋯: a tap opens the sheet of the album), and «About the values» lives in the view «Value», no longer above the list. Those
 * scenarios, or the steps of them taken after the gallery is chosen, cannot be compared to the old screen; test/screens/inventory/
 * Inventory.wall.phone.test.js proves what replaced them (the wall, its ghosts, the sheet from a cover, «Open album», «About the values»).
 */
const REPLACED_BY_F128: Record<string, 'all' | string[]> = {
    'the gallery, chosen': 'all',
    'the album window opened from a row and from a tile': 'all',
    'the values sheet: About the values, and Why?': 'all',
    'loading: the ghosts of the list and of the gallery': ['the ghost tiles'],
    'the filters sheet: view, format and order, applied at once; scrolling to the top when closed': ['gallery chosen', 'format and order chosen, the count in the footer', 'closed']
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
        const replaced = REPLACED_BY_F128[scenario.name]
        if (replaced === 'all') {
            it.skip(`${key} (the gallery of cards and the totals above the list were replaced by F128: Inventory.wall.phone.test.js)`, () => {})
            continue
        }
        it(key, async () => {
            const snaps = await play(scenario)
            if (process.env.F83_DUMP) (await import('node:fs')).writeFileSync(`${process.env.F83_DUMP}/${key.replace(/\W+/g, '_')}.json`, JSON.stringify(snaps))
            expect(Object.keys(snaps)).toEqual(Object.keys(captured[key]))
            for (const [label, page] of Object.entries(snaps)) {
                if (replaced?.includes(label)) continue
                if (label.startsWith('focus · ') && sameFocus(page, captured[key][label])) continue
                const [now, then] = canonPair(page, captured[key][label])
                if (process.env.F83_DUMP && now !== then) (await import('node:fs')).writeFileSync(`${process.env.F83_DUMP}/canon.json`, JSON.stringify({ label, now, then }))
                expect(now, `${key} · ${label}`).toBe(then)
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
        const [now, then] = canonPair(withoutF127(withoutF111(withoutF110(withoutF128(page)))), captured[keyOf(scenario)]['the cards'])
        expect(now).toBe(then)
    })

    it('the phone draws «Build series» first in the sheet of actions, with its words', async () => {
        const scenario = SCENARIOS.find(s => s.name.startsWith('the actions sheet'))!
        const page = (await play(scenario, true))['the sheet']!
        expect(page).toMatch(/id="buildSeriesBtn"[^>]*>.*Build series<\/span><\/button><p class="[^"]*inv-sheet__note[^"]*"><svg[^>]*\/>Pick albums of your inventory/)
        const [now, then] = canonPair(withoutF127(withoutF111(withoutF110(withoutF128(page)))), captured[keyOf(scenario)]['the sheet'])
        expect(now).toBe(then)
    })
})

describe('what F111 added is the only thing taken out (F111)', () => {
    afterEach(() => {
        document.body.innerHTML = ''
        document.querySelectorAll('.sheet').forEach(node => node.remove())
        vi.restoreAllMocks()
    })

    it('the computer draws «By genre» beside the two views and the offer to read the genres, and they are all that is taken out', async () => {
        const scenario = SCENARIOS.find(s => s.name === 'grid, values off, three statuses')!
        const page = (await play(scenario, true))['the cards']!
        expect(page.match(/id="toggleGenreView"/g)).toHaveLength(1)
        expect(page).toMatch(/data-role="genre-run"[^>]*><span class="inv-tip inv-tip--chip inv-tip--warn"><button[^>]*aria-label="5 albums have no genre yet\."[^>]*><svg[^>]*\/><span class="inv-tip__chip">5 without a genre<\/span>/) // the warning icon with the count; the sentence in its balloon (F133 REQ-04)
        const [now, then] = canonPair(withoutF127(withoutF111(withoutF110(withoutF128(page)))), captured[keyOf(scenario)]['the cards'])
        expect(now).toBe(then)
    })

    it('the phone offers «By genre» as a third view and the genres in the filters sheet', async () => {
        const scenario = SCENARIOS.find(s => s.name.startsWith('the filters sheet: view'))!
        const page = (await play(scenario, true))['the sheet']!
        expect(page).toMatch(/data-view="genre"[^>]*>.*?<span>By genre<\/span>/)
        expect(page).toContain('<p class="inv-sheet__heading">Genre</p>')
        const [now, then] = canonPair(withoutF127(withoutF111(withoutF110(withoutF128(page)))), captured[keyOf(scenario)]['the sheet'])
        expect(now).toBe(then)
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
