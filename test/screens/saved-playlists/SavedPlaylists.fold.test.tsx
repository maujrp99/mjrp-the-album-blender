/**
 * F114, REQ-05: on the computer each series of the saved playlists folds its batches away by its own chevron, and the icon on the filter
 * bar folds or opens all of them at once (the «Collapse all» the Album Series has since F113). The bins of «Delete all» and of a batch
 * are neutral (no red). On the phone the series open one by one as before (F76), so the bar has no fold-all there.
 */
import { describe, it, expect, vi, afterEach } from 'vitest'

vi.mock('../../../public/js/services/playlists/savedPlaylistsReading.js', () => ({ savedPlaylistsReader: {}, savedPlaylistsStore: {} }))
vi.mock('../../../public/js/ui/dialogs/dialogs', () => ({ dialogService: { confirm: vi.fn(() => Promise.resolve(false)) } }))

import { SavedPlaylists } from '../../../public/js/screens/saved-playlists/SavedPlaylists'
import { SavedPlaylistsController } from '../../../public/js/controllers/SavedPlaylistsController.js'
import { SavedPlaylistsStore } from '../../../public/js/stores/savedPlaylists.js'
import { SeriesPlaylistsStatus as Status } from '../../../public/js/models/savedPlaylists.js'
import { renderScreen } from '../../support/renderScreen'
import { entry, asPhone } from '../../support/savedPlaylistsScenarios.js'

afterEach(() => { document.body.innerHTML = '' })

async function open(phone = false) {
    asPhone(phone)
    const store = new SavedPlaylistsStore()
    const reader = { load: () => new Promise<void>(() => {}), refreshSeries: () => Promise.resolve(), removeBatch: () => Promise.resolve(1), removeAll: () => Promise.resolve(1) }
    const controller = new SavedPlaylistsController({ reader, store })
    const rendered = await renderScreen(SavedPlaylists, { controller }, { screen: 'saved_playlists' })
    await rendered.act(() => {
        store.begin(1, 'u1')
        store.setSeries([
            entry('sA', 'Plant', Status.READY, [{ id: 'p1', name: 'P1', batchName: 'Mix A', savedAt: '2026-11-01T10:00:00Z', tracks: [] }]),
            entry('sB', 'Floyd', Status.READY, [{ id: 'p2', name: 'P2', batchName: 'Mix B', savedAt: '2026-11-02T10:00:00Z', tracks: [] }])
        ])
        store.flush()
    })
    return rendered
}

describe('the saved playlists fold', () => {
    it('folds one series by its chevron and all of them by the icon on the bar', async () => {
        const rendered = await open()
        const batches = (id: string) => rendered.app.querySelector<HTMLElement>(`#savedSeriesBatches_${id}`)!
        const all = () => rendered.app.querySelector<HTMLButtonElement>('#playlistsFoldAll')!
        const chevron = (id: string) => rendered.app.querySelector<HTMLButtonElement>(`[data-action="fold-series"][data-series-id="${id}"]`)!

        expect(all().closest('.fbar')).not.toBeNull()
        expect(all().getAttribute('aria-label')).toBe('Collapse all')
        expect(batches('sA').hidden).toBe(false)

        await rendered.act(() => { chevron('sA').click() })
        expect(batches('sA').hidden).toBe(true)
        expect(batches('sB').hidden).toBe(false)
        expect(chevron('sA').getAttribute('aria-expanded')).toBe('false')
        expect(chevron('sA').getAttribute('aria-label')).toBe('Expand Plant')

        await rendered.act(() => { all().click() })
        expect(batches('sA').hidden && batches('sB').hidden).toBe(true)
        expect(all().getAttribute('aria-label')).toBe('Expand all')
        expect(rendered.app.querySelector('.series-group[data-series-id="sA"] h2')!.textContent!.trim()).toBe('Plant') // the header stays

        await rendered.act(() => { all().click() })
        expect(batches('sA').hidden || batches('sB').hidden).toBe(false)
        await rendered.leave()
    })

    it('the bins are neutral: no red on «Delete all» nor on a batch', async () => {
        const rendered = await open()
        const bins = [...rendered.app.querySelectorAll('[data-trash]')]
        expect(bins.map(bin => bin.getAttribute('data-trash'))).toEqual(['series', 'batch', 'series', 'batch'])
        expect(bins.some(bin => /red/.test(bin.className))).toBe(false)
        await rendered.leave()
    })

    it('on the phone the bar has no fold-all and the series have no chevron (they open one by one)', async () => {
        const rendered = await open(true)
        expect(rendered.app.querySelector('#playlistsFoldAll')).toBeNull()
        expect(rendered.app.querySelector('[data-action="fold-series"]')).toBeNull()
        await rendered.leave()
    })
})
