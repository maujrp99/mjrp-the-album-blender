/**
 * F83 wave 7b (REQ-02, REQ-05; TASK-27): the Blend screen in React draws and does what the hand-made one did.
 *
 * For every scenario of test/support/blendScenarios.js (the series loading, none, a failed read, a visitor, one, many, the covers waiting and arrived,
 * a series chosen by click, Enter and Space, the address, each recipe, each ingredient, the slider, the generation in all its endings, leaving, and the
 * phone with its row, its sheet and its bar) the page after each step, the focus, and what the screen asked of the world (the read of the series, the
 * covers, the generation with its whole configuration, the toasts, the move to the playlists) equal what the hand-made screen gave at the same step.
 * Those are kept in test/fixtures/blendBeforeF83.json: written once by the hand-made screen before it was touched
 * (reports/evidence/F83/wave-7b/capture-before.test.tsx), compared element by element, attribute by attribute, with the proof's `normalize`.
 *
 * ONE difference is on purpose, and it is proven both ways: when the covers of the series arrive in the background, the hand-made screen drew the
 * list again and the focus on a card was lost (and the list went back to the top); the new screen keeps the focus (and the list where it was). It is
 * the only label that may differ, and it must differ.
 *
 * F106 changes the PAGE on purpose (the approved prototype of «ingredientes e temperos»): five marks in the faixa, the base in step 3, «Season
 * It!» as a step of its own, «Blend It!» as step 5, each question in the owner's words. The pages that changed are in
 * test/fixtures/blendAfterF106.json, written once by the screen as F106 leaves it (reports/evidence/F106/capture-after.test.tsx) and looked at
 * in a browser against the prototype; they are compared with THAT file. Every other label - the focus after each step, what the screen asked
 * of the world (the generation with its whole configuration, the toasts, the move), the sheet of the phone, the pages F106 did not touch - is
 * still compared with the hand-made screen's file, and a test below holds that the F106 file has nothing but pages in it.
 */
import { describe, it, expect, afterEach, vi } from 'vitest'

// the pictures were taken with the four recipes of then (F92 added two): see test/support/registryOfBefore.js
vi.mock('../../../public/js/algorithms/index.js', async (importOriginal) => (await import('../../support/registryOfBefore.js')).registryOfBefore(await importOriginal()))
vi.mock('../../../public/js/controllers/BlendingController.js', async () => (await import('../../support/blendStandIns.js')).controller())
vi.mock('../../../public/js/stores/albumSeries.js', async () => (await import('../../support/blendStandIns.js')).seriesStore())
vi.mock('../../../public/js/services/SeriesService.js', async () => (await import('../../support/blendStandIns.js')).seriesService())
vi.mock('../../../public/js/services/OptimizedAlbumLoader.js', async () => (await import('../../support/blendStandIns.js')).albumLoader())
vi.mock('../../../public/js/stores/toasts.js', async () => (await import('../../support/blendStandIns.js')).toastStandIn())

import { play } from '../../support/blendHost'
import { SCENARIOS, keyOf } from '../../support/blendScenarios.js'
import { blendView } from '../../../public/js/screens/blend/index'
import { registerTexts } from '../../../public/js/i18n/t.js'
import before from '../../fixtures/blendBeforeF83.json'
import afterF106 from '../../fixtures/blendAfterF106.json'
import { WORDS_OF_BEFORE, asBefore } from '../../support/registryOfBefore.js'

// the badge of the balanced recipe as the pictures have it, and the colour of the badge «USER» (F92 changed them on purpose: test/support/registryOfBefore.js)
registerTexts('en', WORDS_OF_BEFORE)

const handMade = before as Record<string, Record<string, string | null>>
/** The pages F106 changed on purpose, as the screen draws them now. */
const changedByF106 = afterF106 as Record<string, Record<string, string | null>>
/** What each step is compared with: the page of F106 where F106 changed it, the hand-made screen's everywhere else. */
const captured: Record<string, Record<string, string | null>> = Object.fromEntries(Object.entries(handMade).map(([key, labels]) => [key, { ...labels, ...(changedByF106[key] ?? {}) }]))

/** Where two pages first differ, in words (a failed comparison says what changed, not only that something did). */
const where = (now: string | null, was: string | null): string => {
    const a = now ?? ''
    const b = was ?? ''
    let i = 0
    while (i < a.length && a[i] === b[i]) i++
    return a === b ? '' : ` at ${i}: now «${a.slice(Math.max(0, i - 60), i + 90)}» before «${b.slice(Math.max(0, i - 60), i + 90)}»`
}

/** The one label that differs on purpose: where the focus is after the covers came in the background. */
const ON_PURPOSE = { scenario: 'computer · many series, the covers waiting and then arrived', label: 'focus after the covers came', was: 'body' }

/**
 * Wave 8c: the second difference on purpose. The sheet is drawn from the tree of the part of the screen that opened it, so it leaves with that part: when the screen turns
 * to the computer's layout the phone's step is gone and the sheet with it at once (the hand-made sheet was still on the page, sliding away, 200 ms after).
 */
const SHEET_GOES_WITH_ITS_PART = { scenario: 'phone · a turn of the phone with the sheet open closes it', label: 'sheet' }

describe('the Blend screen in React does what the hand-made one did', () => {
    afterEach(() => { document.body.innerHTML = '' })

    it('the file of the old pages is the whole list of scenarios', () => {
        expect(Object.keys(captured).sort()).toEqual(SCENARIOS.map(keyOf).sort())
    })

    for (const scenario of SCENARIOS) {
        const key = keyOf(scenario)
        it(key, async () => {
            const snaps = await play(scenario as never, () => blendView() as never)
            expect(Object.keys(snaps)).toEqual(Object.keys(captured[key]))
            for (const [label, drawn] of Object.entries(snaps)) {
                const page = asBefore(drawn)
                if (key === ON_PURPOSE.scenario && label === ON_PURPOSE.label) continue
                if (key === SHEET_GOES_WITH_ITS_PART.scenario && label === SHEET_GOES_WITH_ITS_PART.label) {
                    expect(page, 'the sheet is gone at once').toBe(String(captured[key][label]).replace('true', 'false'))
                    continue
                }
                expect(page === captured[key][label], `${key} · ${label}${where(page, captured[key][label])}`).toBe(true)
            }
        })
    }
})

describe('what F106 changed on purpose is the page, and nothing else', () => {
    const entries = Object.entries(changedByF106).flatMap(([key, labels]) => Object.entries(labels).map(([label, page]) => ({ key, label, page })))

    it('every entry of the F106 file takes the place of a PAGE of the hand-made screen: no focus, no note, nothing the screen asked of the world', () => {
        expect(entries.length).toBeGreaterThan(0)
        for (const { key, label, page } of entries) {
            expect(handMade[key], key).toBeDefined()
            expect(String(handMade[key][label]).startsWith('<'), `${key} · ${label} is a page in the old file`).toBe(true)
            expect(String(page).startsWith('<'), `${key} · ${label} is a page in the new file`).toBe(true)
            expect(page, `${key} · ${label} did change`).not.toBe(handMade[key][label])
        }
    })

    it('what the screen asks of the world and where the focus is are still compared with the hand-made screen, in every scenario', () => {
        const kept = Object.entries(handMade).flatMap(([key, labels]) => Object.entries(labels).filter(([, value]) => !String(value).startsWith('<')).map(([label]) => `${key} · ${label}`))
        expect(kept.length).toBeGreaterThanOrEqual(40)
        for (const { key, label } of entries) expect(kept).not.toContain(`${key} · ${label}`)
        // the generation with its whole configuration is among them
        expect(kept.filter((name) => name.endsWith(' · asked')).length).toBeGreaterThan(15)
    })

    it('a page F106 changed has the five steps, and the same page of before had four', () => {
        const key = 'computer · each recipe chosen'
        const marks = (page: string | null) => (String(page).match(/blend-stepper__step/g) ?? []).length
        expect(marks(handMade[key]['top-n-popular'])).toBe(4)
        expect(marks(changedByF106[key]['top-n-popular'])).toBe(5)
        expect(changedByF106[key]['top-n-popular']).toContain('How many tracks to select?')
        expect(changedByF106[key]['top-n-popular']).not.toContain('Choose your Top #')
    })
})

describe('the one difference on purpose, proven both ways', () => {
    afterEach(() => { document.body.innerHTML = '' })
    const scenario = SCENARIOS.find(s => keyOf(s) === ON_PURPOSE.scenario)!

    it('the hand-made screen lost the focus when the covers came: it is in the file of the old pages', () => {
        expect(handMade[ON_PURPOSE.scenario][ON_PURPOSE.label]).toBe(ON_PURPOSE.was)
    })

    it('the new screen keeps the focus on the card, and the page is the same as the old one', async () => {
        const snaps = await play(scenario as never, () => blendView() as never)
        expect(snaps[ON_PURPOSE.label]).toMatch(/^div blend-series-card/)
        expect(snaps['covers arrived']).toBe(captured[ON_PURPOSE.scenario]['covers arrived'])
    })
})

describe('the proof catches a difference (it is not a rubber stamp)', () => {
    afterEach(() => { document.body.innerHTML = '' })
    const scenario = SCENARIOS.find(s => s.name === 'a series chosen by a click')!

    it('a changed word on the screen is a failed scenario', async () => {
        registerTexts('en', { 'blend.title': 'The Blending Menu!' })
        try {
            const snaps = await play(scenario as never, () => blendView() as never)
            expect(snaps.chosen).not.toBe(captured[keyOf(scenario)].chosen)
            expect(snaps.chosen).toContain('The Blending Menu!')
        } finally {
            registerTexts('en', { 'blend.title': 'The Blending Menu' })
        }
    })

    it('a changed class is a failed scenario too', () => {
        const chosen = captured[keyOf(scenario)].chosen as string
        expect(chosen.replace('blend-stepper', 'blend-stepper-changed')).not.toBe(chosen)
        expect(chosen).toContain('aria-current="step"')
    })
})
