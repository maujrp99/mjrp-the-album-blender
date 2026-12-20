/**
 * F115 - written once, on the panel to generate again as F115 leaves it: it plays every scenario of test/support/regenerateScenarios.js and
 * writes to test/fixtures/regenerateAfterF115.json, WHOLE (every label, in order), each scenario where a label differs from the pages of
 * before F115 (the hand-made panel's, with F106's over them) or where the list of labels changed. F115 changes the seasonings on purpose:
 * «By Artist then By Rank» and «Balanced Interleave» left the menu, «By Album» says what it does, «By Ranking» has «Espalhar artistas» and
 * «Faixas por bloco»; playlists made with «By Artist then By Rank» open on «By Ranking». RegeneratePanel.sameAsBefore.test.tsx holds what
 * may differ in the labels that are not pages.
 *
 * A RECORD, NOT A TEST THAT RUNS: it lives in reports/evidence/F117/ (F117 is F115 renumbered by the train) (the runner only reads test/); it ran from
 * test/screens/playlists/RegeneratePanel.captureF115.test.tsx. To take the pictures again after a change made on purpose: copy it there,
 * run it alone, and remove the copy.
 */
import { describe, it, afterEach, vi } from 'vitest'
import fs from 'node:fs'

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
import { WORDS_OF_BEFORE, asBefore } from '../../support/registryOfBefore.js'

registerTexts('en', WORDS_OF_BEFORE)

const OUT = 'test/fixtures/regenerateAfterF115.json'
const handMade = before as Record<string, Record<string, string | null>>
const f106 = afterF106 as Record<string, Record<string, string | null>>
const beforeF115 = Object.fromEntries(Object.entries(handMade).map(([key, labels]) => [key, { ...labels, ...(f106[key] ?? {}) }]))
const changed: Record<string, Record<string, string | null>> = {}

describe('capture of the panel to generate again as F115 leaves it', () => {
    afterEach(() => { document.body.innerHTML = '' })

    for (const scenario of SCENARIOS) {
        it(keyOf(scenario), async () => {
            const key = keyOf(scenario)
            const snaps = await play(scenario)
            const pages = Object.fromEntries(Object.entries(snaps).map(([label, page]) => [label, asBefore(page)]))
            const old = beforeF115[key]
            const sameLabels = JSON.stringify(Object.keys(pages)) === JSON.stringify(Object.keys(old))
            if (!sameLabels || Object.entries(pages).some(([label, page]) => page !== old[label])) changed[key] = pages
        })
    }

    it('writes the file', () => {
        fs.writeFileSync(OUT, JSON.stringify(changed, null, 1) + '\n')
    })
})
