/**
 * F106 - written once, on the Blend screen as F106 leaves it: it plays every scenario of test/support/blendScenarios.js and writes to
 * test/fixtures/blendAfterF106.json ONLY what differs from the pictures of the hand-made screen (test/fixtures/blendBeforeF83.json).
 * F106 changes the page on purpose (five steps in the faixa, the base in step 3, «Season It!» as step 4, «Blend It!» as step 5, the
 * questions in the owner's words), so those pages are compared with this file from now on; every label this file does NOT hold - the
 * focus after each step, what the screen asks of the world (the read of the series, the covers, the generation with its whole
 * configuration, the toasts, the move), the sheet of the phone - is still compared with the hand-made screen's.
 *
 * A RECORD, NOT A TEST THAT RUNS: it lives in reports/evidence/F106/ (the runner only reads test/); it ran from
 * test/screens/blend/Blend.captureF106.test.tsx. The paths below are those of the place it ran from. To take the pictures again after a
 * change made on purpose: copy it there, run it alone, and remove the copy.
 */
import { describe, it, afterEach, vi } from 'vitest'
import fs from 'node:fs'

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
import { WORDS_OF_BEFORE, asBefore } from '../../support/registryOfBefore.js'

registerTexts('en', WORDS_OF_BEFORE)

const OUT = 'test/fixtures/blendAfterF106.json'
const old = before as Record<string, Record<string, string | null>>
const changed: Record<string, Record<string, string | null>> = {}
/** The two labels that differ from the hand-made screen on purpose since F83: they are not F106's (Blend.sameAsBefore.test.tsx). */
const NOT_F106 = ['focus after the covers came', 'sheet']

describe('capture of the Blend screen as F106 leaves it', () => {
    afterEach(() => { document.body.innerHTML = '' })

    for (const scenario of SCENARIOS) {
        it(keyOf(scenario), async () => {
            const key = keyOf(scenario)
            const snaps = await play(scenario as never, () => blendView() as never)
            for (const [label, drawn] of Object.entries(snaps)) {
                const page = asBefore(drawn)
                if (page !== old[key][label] && !NOT_F106.includes(label)) (changed[key] ??= {})[label] = page
            }
        })
    }

    it('writes the file', () => {
        fs.writeFileSync(OUT, JSON.stringify(changed, null, 1) + '\n')
    })
})
