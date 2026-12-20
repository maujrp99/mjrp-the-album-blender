/**
 * F115 - written once, on the Blend screen as F115 leaves it: it plays every scenario of test/support/blendScenarios.js and writes to
 * test/fixtures/blendAfterF115.json, WHOLE (every label, in order), each scenario where a label differs from the pages of before F115
 * (the hand-made screen's, with F106's over them) or where the list of labels changed. F115 changes step 4 on purpose: «By Artist then By
 * Rank» and «Balanced Interleave» left the menu, «By Album» says what it does, «By Ranking» has «Espalhar artistas» and «Faixas por bloco».
 * Blend.sameAsBefore.test.tsx holds what may differ in the labels that are not pages.
 *
 * A RECORD, NOT A TEST THAT RUNS: it lives in reports/evidence/F117/ (F117 is F115 renumbered by the train) (the runner only reads test/); it ran from
 * test/screens/blend/Blend.captureF115.test.tsx. To take the pictures again after a change made on purpose: copy it there, run it alone,
 * and remove the copy.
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
import afterF106 from '../../fixtures/blendAfterF106.json'
import { WORDS_OF_BEFORE, asBefore } from '../../support/registryOfBefore.js'

registerTexts('en', WORDS_OF_BEFORE)

const OUT = 'test/fixtures/blendAfterF115.json'
const handMade = before as Record<string, Record<string, string | null>>
const f106 = afterF106 as Record<string, Record<string, string | null>>
const beforeF115 = Object.fromEntries(Object.entries(handMade).map(([key, labels]) => [key, { ...labels, ...(f106[key] ?? {}) }]))
/** The two labels that differ from the hand-made screen on purpose since F83: they are not F115's (Blend.sameAsBefore.test.tsx). */
const NOT_F115 = ['focus after the covers came', 'sheet']
const changed: Record<string, Record<string, string | null>> = {}

describe('capture of the Blend screen as F115 leaves it', () => {
    afterEach(() => { document.body.innerHTML = '' })

    for (const scenario of SCENARIOS) {
        it(keyOf(scenario), async () => {
            const key = keyOf(scenario)
            const snaps = await play(scenario as never, () => blendView() as never)
            const pages = Object.fromEntries(Object.entries(snaps).map(([label, drawn]) => [label, asBefore(drawn)]))
            const old = beforeF115[key]
            const sameLabels = JSON.stringify(Object.keys(pages)) === JSON.stringify(Object.keys(old))
            const differs = Object.entries(pages).some(([label, page]) => !NOT_F115.includes(label) && page !== old[label])
            if (!sameLabels || differs) changed[key] = Object.fromEntries(Object.entries(pages).map(([label, page]) => [label, NOT_F115.includes(label) ? old[label] : page]))
        })
    }

    it('writes the file', () => {
        fs.writeFileSync(OUT, JSON.stringify(changed, null, 1) + '\n')
    })
})
