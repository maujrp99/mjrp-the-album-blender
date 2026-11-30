/**
 * F106 REQ-04 - written once, on the panel to generate again as REQ-04 leaves it (the owner's questions, «Ingredientes» and «Temperos»):
 * it plays every scenario of test/support/regenerateScenarios.js and writes to test/fixtures/regenerateAfterF106.json ONLY what differs
 * from the pictures of the hand-made panel (test/fixtures/regenerateBeforeF83.json). REQ-04 changes the page on purpose, so those pages
 * are compared with this file from now on; every label this file does NOT hold - the focus after each step, the configuration the panel
 * hands to the controller, where the phone scrolled - is still compared with the hand-made panel's.
 *
 * The playlists screen holds the panel, so its pages changed too: `F83_DUMP=<folder>` on test/screens/playlists/Playlists.sameAsBefore.test.tsx
 * writes what each scenario draws, and reports/evidence/F106/playlists-after.mjs keeps what differs in test/fixtures/playlistsAfterF106.json.
 *
 * A RECORD, NOT A TEST THAT RUNS: it lives in reports/evidence/F106/ (the runner only reads test/); it ran from
 * test/screens/playlists/RegeneratePanel.captureF106.test.tsx. The paths below are those of the place it ran from. To take the pictures
 * again after a change made on purpose: copy it there, run it alone, and remove the copy.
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
import { WORDS_OF_BEFORE, asBefore } from '../../support/registryOfBefore.js'

registerTexts('en', WORDS_OF_BEFORE)

const OUT = 'test/fixtures/regenerateAfterF106.json'
const old = before as Record<string, Record<string, string | null>>
const changed: Record<string, Record<string, string | null>> = {}

describe('capture of the panel to generate again as F106 REQ-04 leaves it', () => {
    afterEach(() => { document.body.innerHTML = '' })

    for (const scenario of SCENARIOS) {
        it(keyOf(scenario), async () => {
            const key = keyOf(scenario)
            const snaps = await play(scenario)
            for (const [label, drawn] of Object.entries(snaps)) {
                const page = asBefore(drawn)
                if (page !== old[key][label]) (changed[key] ??= {})[label] = page
            }
        })
    }

    it('writes the file', () => {
        fs.writeFileSync(OUT, JSON.stringify(changed, null, 1) + '\n')
    })
})
