/**
 * F137: while the export to Apple Music checks the tracks, the person sees it move: the button says «Exporting <name>... N of M tracks»
 * and a bar under it fills, from the first track to the last of the whole export. Before the count starts (connecting, authorizing,
 * the folder) the button says the step, and there is no bar.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { AppleMusicExportService } from '../../public/js/services/AppleMusicExportService.js'
import { appleProgressShare, appleProgressText } from '../../public/js/i18n/exportTexts.js'
import { AppleFolderStep } from '../../public/js/ui/AppleFolderStep'
import { exportLedger } from '../../public/js/services/export/exportLedger.js'

vi.mock('../../public/js/services/usage/track.js', () => ({ track: vi.fn() }))

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

describe('the export counts the tracks of the whole export (F137)', () => {
    beforeEach(() => {
        exportLedger.clear()
        vi.spyOn(AppleMusicExportService, 'pause').mockResolvedValue(undefined)
    })
    afterEach(() => { vi.restoreAllMocks() })

    it('0 of M before the first track, then one more after each track, across the playlists', async () => {
        const steps: unknown[] = []
        const musicKit = {
            init: async () => { }, authorize: async () => { }, createOrGetFolder: async () => 'f',
            findTrackFromAlbum: async (title: string) => ({ id: { A: '1', B: '2', C: '3' }[title] }),
            createPlaylistInFolder: async () => ({ id: 'p' })
        }
        const track = (title: string) => ({ title, artist: 'X', album: 'Y' })
        await AppleMusicExportService.exportPlaylists([{ name: 'P1', tracks: [track('A'), track('B')] }, { name: 'P2', tracks: [track('C')] }], { seriesName: 'S', batchName: 'B' }, { musicKit, onProgress: (step: unknown) => steps.push(step) })
        const counted = steps.filter((step) => (step as { step: string }).step === 'exporting') as { done: number; total: number }[]
        expect(counted.map(step => `${step.done}/${step.total}`)).toEqual(['0/3', '1/3', '2/3', '2/3', '3/3'])
    })

    it('the words and the share of the button', () => {
        expect(appleProgressText({ step: 'exporting', name: 'Mix', done: 37, total: 142 })).toMatch(/Mix.*37.*142/)
        expect(appleProgressShare({ step: 'exporting', name: 'Mix', done: 37, total: 142 })).toBeCloseTo(37 / 142)
        expect(appleProgressShare({ step: 'folder' })).toBeUndefined()
        expect(appleProgressText({ step: 'exporting', name: 'Mix' })).not.toMatch(/\d+ (of|de) \d+/)
    })
})

describe('the bar under the «Export» button (F137)', () => {
    const host = document.createElement('div')
    const root = createRoot(host)
    afterEach(async () => { await act(async () => { root.render(null) }) })

    it('appears with the count and fills with it; gone at the end', async () => {
        let report: (text: string | null, share?: number) => void = () => { }
        const storage = { getItem: () => null, setItem: () => { }, removeItem: () => { }, clear: () => { }, key: () => null, length: 0 } as unknown as Storage
        await act(async () => {
            root.render(<AppleFolderStep seriesName="S" loadFolders={async () => []} onExport={(_folder, say) => { report = say }} onBack={() => { }} storage={storage} />)
        })
        await act(async () => { await Promise.resolve() })
        await act(async () => { host.querySelector<HTMLElement>('[data-apple-export]')!.click() })
        await act(async () => { report('Connecting...') })
        expect(host.querySelector('[data-apple-export-bar]')).toBeNull()
        await act(async () => { report('Exporting Mix... 71 of 142 tracks', 0.5) })
        const bar = host.querySelector('[data-apple-export-bar]')!
        expect(bar.getAttribute('aria-valuenow')).toBe('50')
        expect(host.querySelector('[data-apple-export]')!.textContent).toContain('71 of 142')
        await act(async () => { report(null) })
        expect(host.querySelector('[data-apple-export-bar]')).toBeNull()
    })
})
