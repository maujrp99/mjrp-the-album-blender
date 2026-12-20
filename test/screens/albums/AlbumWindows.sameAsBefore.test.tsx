/**
 * F83 wave 5b (REQ-02, REQ-05; TASK-23b, TASK-30): the windows of the albums screen in React do what the hand-made ones did.
 *
 * The proof: for every scenario of test/support/albumWindowsScenarios.js (the window to edit a series with its album picker: the scan, the
 * results, the filters, a pick, a repeat, a removal, the albums moving on the phone, the save, its failure and its refusals, Cancel, Escape
 * and a click outside, a late answer; the question to delete a series; the window to rank the tracks: the order of the record and the saved
 * order, a drag, Reset, the save, a refused save, Back and Escape with and without a change, the phone window, its buttons, the sheet
 * of «Move to…», Undo, turning the phone) what stands over the page after each step equals what the old window drew at the same step, the
 * focus is where the old window left it, and every call made to what is outside is the same call: the same payload written to the
 * series service, the same ranking handed to `onSubmit` and to `onSave` at the same moments, the same catalog and drag-library calls, the
 * same notices. The old pages and calls are kept in test/fixtures/albumWindowsBeforeF83.json: written once by the hand-made windows
 * before they were deleted (reports/evidence/F83/wave-5b/capture-before.test.js).
 *
 * F109 (REQ-01) changes the window to edit a series on purpose: each album of its list moves up and down (the two arrows on the computer too,
 * with a grip to drag the row and its place in the list; the focus stays on the album that moved; a region a screen reader hears). The pages
 * that changed are in test/fixtures/albumWindowsAfterF109.json (reports/evidence/F109/album-windows-after.mjs) and are compared with THAT
 * file. A test below holds that, with what F109 added taken out, each of them is the page of before, and that nothing asked of the world
 * outside the window changed.
 *
 * F115 (REQ-03) adds «Artist | Album» above the field of the album picker on purpose: `withoutF115` takes that group out (only that), and
 * the rest is compared to the letter; a test below holds that the window does hold it.
 *
 * F131 adds, on purpose, the bar under the albums of the series (computer) and under the album cards (computer and phone) that makes each
 * box taller or shorter: `withoutF131` takes the bars out (only them; the boxes carry no style until the person drags), and a test below
 * holds that the window does hold them.
 */
import { describe, it, expect, vi, afterEach } from 'vitest'

vi.mock('../../../public/js/services/SeriesService.js', async () => (await import('../../support/albumWindowsScenarios.js')).seriesServiceModule)
vi.mock('../../../public/js/stores/albumSeries.js', async () => (await import('../../support/albumWindowsScenarios.js')).albumSeriesStoreModule)
vi.mock('../../../public/js/services/album-search/AlbumSearchService.js', async () => (await import('../../support/albumWindowsScenarios.js')).searchModule)
vi.mock('../../../public/js/stores/toasts.js', async () => (await import('../../support/albumWindowsScenarios.js')).toastModule)
vi.mock('../../../public/js/ui/dialogs/dialogs', async () => (await import('../../support/albumWindowsScenarios.js')).dialogModule)
vi.mock('../../../public/js/repositories/userRankings.js', async () => (await import('../../support/albumWindowsScenarios.js')).rankingRepositoryModule)
vi.mock('sortablejs', async () => (await import('../../support/albumWindowsScenarios.js')).sortableModule)

import { StrictMode, act, type MutableRefObject } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { useAlbumWindows, type AlbumWindows } from '../../../public/js/screens/albums/useAlbumWindows'
import type { RankAlbum } from '../../../public/js/screens/albums/rankSession'
import { SCENARIOS, keyOf, asPhone, prepare, harness, callbacks } from '../../support/albumWindowsScenarios.js'
import before from '../../fixtures/albumWindowsBeforeF83.json'
import afterF109 from '../../fixtures/albumWindowsAfterF109.json'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

/** The pages and the calls of the hand-made windows. */
const beforeF109 = before as Record<string, Record<string, string | null>>
/** What F109 changed on purpose in the window to edit a series, as the window draws it now. */
const changedByF109 = afterF109 as Record<string, Record<string, string | null>>
/** What each step is compared with: the page of F109 where F109 changed it, the one of before everywhere else. */
const captured: Record<string, Record<string, string | null>> = Object.fromEntries(Object.entries(beforeF109).map(([key, labels]) => [key, { ...labels, ...(changedByF109[key] ?? {}) }]))

type Scenario = (typeof SCENARIOS)[number]

const KIND_GROUP = /<div aria-label="[^"]*" class="[^"]*" role="radiogroup"><button [^>]*data-search-kind="artist".*?<\/div>/
/** A page with what F115 added taken out: the group «Artist | Album» above the field of the album picker. */
const withoutF115only = (page: string | null): string | null => (page?.startsWith('<') ? page.replace(KIND_GROUP, '') : page)

const RESIZE_BAR = /<div aria-label="[^"]*" aria-orientation="horizontal" aria-valuemax="\d+" aria-valuemin="\d+" class="resize-handle" data-resize-handle="[a-z-]+" role="separator" tabindex="0" title="[^"]*"><span aria-hidden="true" class="resize-handle__bar"><\/span><\/div>/g
/** A page with what F131 added taken out: the bars that make a box taller or shorter. */
const withoutF131 = (page: string | null): string | null => (page?.startsWith('<') ? page.replace(RESIZE_BAR, '') : page)
/** What this file compares: the page without F115's group and F131's bars. */
const withoutF115 = (page: string | null): string | null => withoutF131(withoutF115only(page))

/** What the albums screen is to the windows: it holds them and draws their layer. */
function Host({ api }: { api: MutableRefObject<AlbumWindows | null> }) {
    const windows = useAlbumWindows({ onSeriesUpdated: callbacks.onUpdated, onSeriesDeleted: callbacks.onDeleted })
    api.current = windows
    return <>{windows.layer}</>
}

/**
 * The strict mode of React runs the effect that makes a list's drag library twice (made, let go, made again) while it is developed: a pair
 * the production build does not make. Played in the strict mode, the notes are compared without it.
 */
const isMade = (entry: unknown[] | undefined, list: unknown): boolean => entry?.[0] === 'sortable' && entry[1] === list
const sameNote = (text: string | null): string | null => {
    if (!text?.startsWith('[[')) return text
    const asked = JSON.parse(text) as unknown[][]
    // made, let go, made again with the same options: the pair the strict mode adds (the first made and the let go are dropped; the made again stays)
    const strictPair = (i: number): boolean => isMade(asked[i], asked[i][1]) && asked[i + 1]?.[0] === 'sortable.destroy' && isMade(asked[i + 2], asked[i][1]) && asked[i + 2][2] === asked[i][2]
    const dropped = new Set<number>()
    asked.forEach((_, i) => { if (strictPair(i)) { dropped.add(i); dropped.add(i + 1) } })
    return JSON.stringify(asked.filter((_, i) => !dropped.has(i)))
}

/** Plays a scenario on the new windows and gives what it wrote down. With `strict`, the way the screen is developed (the strict mode). */
export async function play(scenario: Scenario, strict = false): Promise<Record<string, string | null>> {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(console, 'log').mockImplementation(() => {})
    const phone = asPhone(Boolean((scenario as { phone?: boolean }).phone))
    prepare(scenario)
    const app = document.createElement('div')
    app.id = 'app'
    document.body.appendChild(app)
    const api: MutableRefObject<AlbumWindows | null> = { current: null }
    const root: Root = createRoot(app)
    await act(async () => { root.render(strict ? <StrictMode><Host api={api} /></StrictMode> : <Host api={api} />) })
    const h = harness({
        act: (work: () => Promise<void>) => act(work),
        phone,
        open: {
            edit: (id: string) => { api.current!.openEdit(id) },
            delete: (id: string) => api.current!.openDelete(id),
            rank: (album: RankAlbum) => { api.current!.openRank({ album, onSubmit: callbacks.onSubmit, onSave: callbacks.onSave, onClose: callbacks.onClose }) }
        }
    })
    await h.settle()
    await (scenario as { run: (h: unknown) => Promise<void> }).run(h)
    await act(async () => { root.unmount() })
    return h.snaps as Record<string, string | null>
}

describe('the windows of the albums screen in React do what the hand-made ones did', () => {
    afterEach(() => { document.body.innerHTML = ''; vi.useRealTimers(); vi.restoreAllMocks() })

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
                expect(withoutF115(page), `${key} · ${label}`).toBe(captured[key][label])
            }
        })
    }
})

describe('the windows in the strict mode of React do the same (the notes without the pair the strict mode adds to the drag library)', () => {
    afterEach(() => { document.body.innerHTML = ''; vi.useRealTimers(); vi.restoreAllMocks() })

    for (const scenario of SCENARIOS) {
        const key = keyOf(scenario)
        it(key, async () => {
            const snaps = await play(scenario, true)
            expect(Object.keys(snaps)).toEqual(Object.keys(captured[key]))
            for (const [label, page] of Object.entries(snaps)) {
                expect(sameNote(withoutF115(page)), `${key} · ${label}`).toBe(sameNote(captured[key][label]))
            }
        })
    }
})

describe('what F109 changed on purpose is the way the albums of a series move in the window to edit it, and nothing else', () => {
    const entries = Object.entries(changedByF109).flatMap(([key, labels]) => Object.entries(labels).map(([label, page]) => ({ key, label, page })))
    const SAID = /<p aria-live="polite" class="sr-only" data-series-said="true">[^<]*<\/p>/g
    const GRIP = /<i aria-hidden="true" class="series-grip" title="Drag to change the order"><svg class="w-4 h-4" shape="[^"]*"\/><\/i><i aria-hidden="true" class="series-pos">\d+<\/i>/g
    const ARROWS = /<button aria-label="Move (?:up|down) [^"]*" class="series-move-btn(?: series-move-btn--down)?" data-action="move-(?:up|down)"(?: disabled="")? type="button"><svg class="w-5 h-5 pointer-events-none" shape="[^"]*"\/><\/button>/g
    /**
     * A page with what F109 added taken out: the region a screen reader hears and the mark of the album that moved, everywhere; on the
     * computer the grip, the place, the two arrows and the row that can be dragged (the phone had its arrows since F76).
     */
    const withoutF109 = (key: string, page: string | null): string => {
        const everywhere = String(page).replace(SAID, '').replaceAll(' data-album-row="true" data-moved="true"', ' data-album-row="true"')
        if (key.startsWith('phone')) return everywhere
        return everywhere.replace(GRIP, '').replace(ARROWS, '').replaceAll(' data-album-row="true" draggable="true"', ' data-album-row="true"')
    }
    /** What is not a page and changed: where the focus is after an arrow on the phone, and how many arrows the computer has. */
    const NOT_PAGES: Record<string, [string | null, string | null]> = {
        'phone · edit: the albums move up and down · focus · after a move': ['the page', 'button.series-move-btn.series-move-btn--down[action=move-down]'],
        'computer · edit: the computer has no move buttons · count · move buttons': ['0', '6'] // the name of the scenario is the one of the file of before; three albums, two arrows each
    }

    it('every entry of the F109 file is a page of the window to edit a series, but the focus after an arrow and the count of the arrows', () => {
        expect(entries.length).toBeGreaterThan(0)
        const others: string[] = []
        for (const { key, label, page } of entries) {
            expect(key, `${key} is a scenario of the window to edit a series`).toMatch(/^(computer|phone) · edit: /)
            expect(page, `${key} · ${label} did change`).not.toBe(beforeF109[key][label])
            if (String(page).startsWith('<')) {
                expect(String(beforeF109[key][label]).startsWith('<'), `${key} · ${label} is a page in the file of before`).toBe(true)
                continue
            }
            others.push(`${key} · ${label}`)
            expect([beforeF109[key][label], page], `${key} · ${label}`).toEqual(NOT_PAGES[`${key} · ${label}`])
        }
        expect(others.sort()).toEqual(Object.keys(NOT_PAGES).sort())
    })

    it('with what F109 added taken out, each of those pages is the page of before', () => {
        for (const { key, label, page } of entries.filter(entry => String(entry.page).startsWith('<'))) {
            expect(String(page), `${key} · ${label} holds the region a screen reader hears`).toMatch(new RegExp(SAID.source))
            expect(withoutF109(key, page) === beforeF109[key][label], `${key} · ${label}`).toBe(true)
        }
    })

    it('taking out what F109 added leaves a page of before as it was (the tool that takes out changes nothing else)', () => {
        for (const [key, labels] of Object.entries(beforeF109)) {
            for (const [label, page] of Object.entries(labels)) {
                if (String(page).startsWith('<')) expect(withoutF109(key, page) === page, `${key} · ${label}`).toBe(true)
            }
        }
    })

    it('every page that shows the window to edit a series is in the F109 file (none was left as it was)', () => {
        for (const [key, labels] of Object.entries(captured)) {
            for (const [label, page] of Object.entries(labels)) {
                if (!String(page).includes('data-series-albums="true"')) continue
                expect(changedByF109[key]?.[label], `${key} · ${label}`).toBe(page)
                if (key.startsWith('computer')) expect((String(page).match(GRIP) ?? []).length * 2, `${key} · ${label}: two arrows by each grip`).toBe((String(page).match(ARROWS) ?? []).length)
                else expect(String(page), `${key} · ${label}: the phone has no grip`).not.toMatch(/series-grip|draggable/)
            }
        }
    })

    it('nothing asked of the world outside changed: the write of the save is the one of before', () => {
        const save = SCENARIOS.find(s => s.name === 'edit: the albums move up and down')!
        expect(changedByF109[keyOf(save)]['saved in the new order']).toBeUndefined()
        expect(captured[keyOf(save)]['saved in the new order']).toContain('updateSeries')
    })
})

describe('the proof catches a difference', () => {
    afterEach(() => { document.body.innerHTML = ''; vi.useRealTimers(); vi.restoreAllMocks() })

    it('a changed word in the window is a failed scenario (the test is not a rubber stamp)', async () => {
        const { registerTexts } = await import('../../../public/js/i18n/t.js')
        const scenario = SCENARIOS.find(s => s.name === 'edit: opens with the series')!
        registerTexts('en', { 'albums.edit.save': 'Store Changes' })
        try {
            const snaps = await play(scenario)
            expect(snaps['the window']).not.toBe(captured[keyOf(scenario)]['the window'])
            expect(snaps['the window']).toContain('Store Changes')
        } finally {
            registerTexts('en', { 'albums.edit.save': 'Save Changes' })
        }
    })

    it('a changed class in the window is a failed scenario too', async () => {
        const scenario = SCENARIOS.find(s => s.name === 'rank: opens in the order of the record')!
        const snaps = await play(scenario)
        expect(snaps['the window']!.replace('rank-window', 'rank-window-changed')).not.toBe(captured[keyOf(scenario)]['the window'])
    })

    it('a changed call (a rank off by one) is a failed scenario too', async () => {
        const scenario = SCENARIOS.find(s => s.name === 'rank: save')!
        const snaps = await play(scenario)
        expect(snaps['what was asked at once']).toBe(captured[keyOf(scenario)]['what was asked at once'])
        expect(snaps['what was asked at once']!.replace('\\"userRank\\":1', '\\"userRank\\":0')).not.toBe(captured[keyOf(scenario)]['what was asked at once'])
    })

    it('a focus left on the wrong control is a failed scenario too', async () => {
        const scenario = SCENARIOS.find(s => s.name === 'edit: save, with a pick and a new name')!
        const snaps = await play(scenario)
        expect(snaps['focus · on the Save button']).toBe(captured[keyOf(scenario)]['focus · on the Save button'])
        expect('button.btn.btn-ghost[action=close-modal]').not.toBe(captured[keyOf(scenario)]['focus · on the Save button'])
    })
})

describe('what F115 changed on purpose is «Artist | Album» above the field of the album picker', () => {
    afterEach(() => { document.body.innerHTML = ''; vi.useRealTimers(); vi.restoreAllMocks() })

    it('the window to edit a series holds the group of the two sides, Artist chosen', async () => {
        const scenario = SCENARIOS.find(s => keyOf(s) === 'computer · edit: opens with the series')!
        const pages = Object.values(await play(scenario)).filter(page => String(page).startsWith('<'))
        expect(pages.some(page => KIND_GROUP.test(String(page)))).toBe(true)
        expect(pages.join('')).toContain('aria-checked="true"')
    })
})

describe('what F131 changed on purpose is a bar under each box that makes it taller or shorter', () => {
    afterEach(() => { document.body.innerHTML = ''; vi.useRealTimers(); vi.restoreAllMocks() })

    it('on the computer the window holds the bar of the albums of the series and the bar of the album cards', async () => {
        const scenario = SCENARIOS.find(s => keyOf(s) === 'computer · edit: opens with the series')!
        const pages = Object.values(await play(scenario)).filter(page => String(page).startsWith('<')).join('')
        expect(pages).toContain('data-resize-handle="series-albums"')
        expect(pages).toContain('data-resize-handle="picker-grid"')
    })
})
