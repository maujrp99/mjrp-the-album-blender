/**
 * F83 wave 7a (REQ-02, REQ-05; TASK-27, TASK-30): the panel «Reconfigure your Music Playlist Blend» in React draws and does what the hand-made one did.
 *
 * For every scenario of test/support/regenerateScenarios.js (the panel shut and open, on the recipe of each of the four recipes and of playlists that do
 * not say theirs, each recipe chosen, each ingredient, the slider, what was changed kept through a new making of the panel, an option hidden by the next
 * recipe that still goes, «Regenerate Playlists», what follows a generation that came and one that failed, the screen opened again, the phone's
 * «Reconfigure and regenerate») the page of the panel after each step, the configuration handed to the controller, the focus and where the phone scrolled
 * equal what the hand-made panel gave at the same step. Those are kept in test/fixtures/regenerateBeforeF83.json: written once by the hand-made panel
 * before it was touched (reports/evidence/F83/wave-7a/capture-before.test.tsx), compared element by element, attribute by attribute.
 * The comparison is the proof's `normalize` (test/support/regenerateScenarios.js): it does not hide a changed word, a changed class or a text split in two nodes.
 *
 * F106 (REQ-04; MJRP, 2026-11-30: «Sim, levar») changes the PAGE on purpose: the questions of the panel are the owner's, in the two groups of the Blend
 * screen («Ingredients», «Seasonings»). The pages that changed are in test/fixtures/regenerateAfterF106.json, written once by the panel as REQ-04 leaves it
 * (reports/evidence/F106/capture-after-regenerate.test.tsx); they are compared with THAT file. Every other label - the focus after each step, the
 * configuration handed to the controller, where the phone scrolled - is still compared with the hand-made panel's file: the behaviour is the same, and
 * a test below holds that the F106 file has nothing but pages in it.
 *
 * F115 changes the seasonings on purpose (MJRP, 2026-12-19): «By Artist then By Rank» and «Balanced Interleave» left the menu, «By Album» says what
 * it does, «By Ranking» has «Espalhar artistas» and «Faixas por bloco»; playlists made with «By Artist then By Rank» open on «By Ranking». Each scenario
 * it touched is in test/fixtures/regenerateAfterF115.json WHOLE (written by reports/evidence/F115/capture-regenerate.test.tsx) and is compared with
 * THAT; a test below holds that, outside the pages, the only thing that changed is the grouping «artist_rank» handed over, now «flat_ranked», and the
 * labels of the presses that took the place of the two groupings.
 */
import { describe, it, expect, vi, afterEach } from 'vitest'

// the pictures were taken with the four recipes of then (F92 added two): see test/support/registryOfBefore.js
vi.mock('../../../public/js/algorithms/index.js', async (importOriginal) => (await import('../../support/registryOfBefore.js')).registryOfBefore(await importOriginal()))
vi.mock('../../../public/js/services/playlists/playlistsWiring.js', async () => (await import('../../support/playlistsScenarios.js')).wiring())
vi.mock('../../../public/js/ui/dialogs/dialogs', async () => ({ dialogService: { confirm: vi.fn(async () => true) } }))
vi.mock('../../../public/js/ui/SpotifyExportWindow.tsx', async () => ({ showSpotifyExportWindow: () => {} }))
vi.mock('../../../public/js/controllers/playlistExports.js', async () => ({ seriesNameOf: (given?: string) => given || 'MJRP Playlists', handleExportJson: () => {}, handleExportToAppleMusic: () => {} }))
vi.mock('../../../public/js/services/MusicKitService.js', async () => ({ musicKitService: (await import('../../support/exportStandIns.js')).musicKitService }))

import { play } from '../../support/regenerateHost'
import { SCENARIOS, keyOf } from '../../support/regenerateScenarios.js'
import { registerTexts } from '../../../public/js/i18n/t.js'
import before from '../../fixtures/regenerateBeforeF83.json'
import afterF106 from '../../fixtures/regenerateAfterF106.json'
import afterF115 from '../../fixtures/regenerateAfterF115.json'
import { WORDS_OF_BEFORE, asBefore } from '../../support/registryOfBefore.js'

// the badge of the balanced recipe as the pictures have it, and the colour of the badge «USER» (F92 changed them on purpose: test/support/registryOfBefore.js)
registerTexts('en', WORDS_OF_BEFORE)

const handMade = before as Record<string, Record<string, string | null>>
/** The pages F106 changed on purpose, as the panel draws them now. */
const changedByF106 = afterF106 as Record<string, Record<string, string | null>>
/** What each step is compared with: the page of F106 where F106 changed it, the hand-made panel's everywhere else. */
const beforeF115: Record<string, Record<string, string | null>> = Object.fromEntries(Object.entries(handMade).map(([key, labels]) => [key, { ...labels, ...(changedByF106[key] ?? {}) }]))
/** The scenarios F115 changed on purpose, whole. */
const changedByF115 = afterF115 as Record<string, Record<string, string | null>>
const captured: Record<string, Record<string, string | null>> = Object.fromEntries(Object.entries(beforeF115).map(([key, labels]) => [key, changedByF115[key] ?? labels]))

describe('the panel to generate again in React does what the hand-made one did', () => {
    afterEach(() => { document.body.innerHTML = '' })

    it('the file of the old pages is the whole list of scenarios', () => {
        expect(Object.keys(captured).sort()).toEqual(SCENARIOS.map(keyOf).sort())
    })

    for (const scenario of SCENARIOS) {
        const key = keyOf(scenario)
        it(key, async () => {
            const snaps = await play(scenario)
            expect(Object.keys(snaps)).toEqual(Object.keys(captured[key]))
            for (const [label, page] of Object.entries(snaps)) {
                expect(asBefore(page), `${key} · ${label}`).toBe(captured[key][label])
            }
        })
    }
})

describe('what F106 changed on purpose is the page, and nothing else', () => {
    const entries = Object.entries(changedByF106).flatMap(([key, labels]) => Object.entries(labels).map(([label, page]) => ({ key, label, page })))

    it('every entry of the F106 file takes the place of a PAGE of the hand-made panel: no focus, no configuration, no scroll', () => {
        expect(entries.length).toBeGreaterThan(0)
        for (const { key, label, page } of entries) {
            expect(handMade[key], key).toBeDefined()
            expect(String(handMade[key][label]).startsWith('<'), `${key} · ${label} is a page in the old file`).toBe(true)
            expect(String(page).startsWith('<'), `${key} · ${label} is a page in the new file`).toBe(true)
            expect(page, `${key} · ${label} did change`).not.toBe(handMade[key][label])
        }
    })

    it('what the panel hands to the controller and where the focus is are still compared with the hand-made panel, in every scenario', () => {
        const kept = Object.entries(handMade).flatMap(([key, labels]) => Object.entries(labels).filter(([, value]) => !String(value).startsWith('<')).map(([label]) => `${key} · ${label}`))
        expect(kept.length).toBeGreaterThanOrEqual(40)
        for (const { key, label } of entries) expect(kept).not.toContain(`${key} · ${label}`)
        // the configuration of every press of «Regenerate Playlists» is among them
        expect(kept.filter((name) => name.includes('what a press of Regenerate hands over')).length).toBeGreaterThan(10)
    })

    it('a page F106 changed has the two groups and the owner\'s questions, and the same page of before had the labels of then', () => {
        const key = 'computer · opened on the recipe of the own ranking playlists'
        expect(handMade[key].open).toContain('Choose your Top #')
        expect(handMade[key].open).not.toContain('data-group=')
        expect(changedByF106[key].open).toContain('data-group="ingredients"')
        expect(changedByF106[key].open).toContain('data-group="seasonings"')
        expect(changedByF106[key].open).toContain('How many tracks to select?')
        expect(changedByF106[key].open).not.toContain('Choose your Top #')
    })
})

describe('the proof catches a difference (it is not a rubber stamp)', () => {
    afterEach(() => { document.body.innerHTML = '' })

    const scenario = SCENARIOS.find(s => s.name === 'open and closed again')!

    it('a changed word in the panel is a failed scenario', async () => {
        registerTexts('en', { 'playlists.regenerate.button': 'Make them again' })
        try {
            const snaps = await play(scenario)
            expect(snaps.open).not.toBe(captured[keyOf(scenario)].open)
            expect(snaps.open).toContain('Make them again')
        } finally {
            registerTexts('en', { 'playlists.regenerate.button': 'Regenerate Playlists' })
        }
    })

    it('a changed badge, a changed description and a changed hint are each a failed scenario', async () => {
        for (const [key, was, now] of [
            ['blend.recipes.topNPopular.badge', 'SPOTIFY', 'SPOTIFAI'],
            ['blend.recipes.topNUser.description', 'Create playlists from your personal track rankings.', 'Create playlists from your own track rankings.'],
            ['ui.recipe.ask.duration', 'Total duration of each playlist (minutes)', 'Whole duration of each playlist (minutes)']
        ]) {
            registerTexts('en', { [key]: now })
            try {
                const snaps = await play(scenario)
                expect(snaps.open, key).not.toBe(captured[keyOf(scenario)].open)
                expect(snaps.open, key).toContain(now)
            } finally {
                registerTexts('en', { [key]: was })
            }
        }
    })

    it('a changed class in the panel is a failed scenario too', () => {
        const open = captured[keyOf(scenario)].open as string
        expect(open.replace('regenerate-chevron', 'regenerate-chevron-changed')).not.toBe(open)
        expect(open).toContain('rotate-180')
    })

    it('a text split in two nodes is seen (the old HTML had one: Chromium shapes each node apart)', async () => {
        const { normalize } = await import('../../support/regenerateScenarios.js')
        const box = document.createElement('div')
        box.innerHTML = '<p>Top 3</p>'
        const split = document.createElement('div')
        split.append(Object.assign(document.createElement('p'), {}))
        split.firstElementChild!.append('Top ', '3')
        expect(normalize(box)).not.toBe(normalize(split))
    })
})

describe('what F115 changed on purpose is the seasonings, and nothing handed over but the grouping that left', () => {
    /** The labels of the presses that took the place of «By Artist then By Rank» and «Balanced Interleave». */
    const PRESSES_OF_F115 = ['flat_ranked spreading the artists', 'flat_ranked in blocks of 5', 'focus after spreading the artists', 'focus after blocks of 5']
    const GONE = ['artist_rank', 'ranked_interleave', 'focus after artist_rank', 'focus after ranked_interleave']

    it('outside the pages, a label differs only where the grouping «artist_rank» was handed over: it is «flat_ranked» now', () => {
        for (const [key, labels] of Object.entries(changedByF115)) {
            for (const [label, value] of Object.entries(labels)) {
                const old = beforeF115[key][label]
                if (String(value).startsWith('<') || value === old || PRESSES_OF_F115.includes(label)) continue
                expect(String(old).replace(/"groupingStrategy":"artist_rank"/g, '"groupingStrategy":"flat_ranked"'), `${key} · ${label}`).toBe(value)
            }
            for (const label of Object.keys(beforeF115[key])) if (!(label in labels)) expect(GONE, `${key} · ${label} left`).toContain(label)
        }
    })

    it('playlists made with «By Artist then By Rank» open on «By Ranking»', () => {
        const page = String(changedByF115['computer · opened on the recipe of the own ranking playlists']['open'])
        expect(page).toMatch(/aria-pressed="true"[^>]*data-grouping="flat_ranked"/)
        expect(page).not.toContain('data-grouping="artist_rank"')
    })
})
