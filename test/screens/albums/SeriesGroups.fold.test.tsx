/**
 * The series of the «all series» panel fold and open: the chevron in the header of each one hides its albums and keeps the header; the
 * screen says which series are folded (isFolded), in the grid and in the list.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { SeriesGroups, type GridProps } from '../../../public/js/screens/albums/SeriesGroups'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const albumsOf = (seriesId: string, count: number) => Array.from({ length: count }, (_, index) => ({
    id: `${seriesId}-a${index + 1}`, title: `Album ${index + 1}`, artist: 'Artist', seriesIds: [seriesId], tracks: [], getTracks: () => []
}))
const SERIES = [
    { id: 'one', name: 'One', albumQueries: [] },
    { id: 'two', name: 'Two', albumQueries: [] }
]

describe('SeriesGroups - folding a series', () => {
    let container: HTMLElement
    let root: Root
    const group = (seriesId: string) => container.querySelector(`.series-group[data-series-id="${seriesId}"]`)!
    const fold = (seriesId: string) => group(seriesId).querySelector<HTMLButtonElement>('[data-action="fold-series"]')!
    const cardCount = (seriesId: string) => new Set([...group(seriesId).querySelectorAll<HTMLElement>('[data-id]')].map(card => card.dataset.id)).size
    const propsOf = (extra: Partial<GridProps> = {}): GridProps => ({
        albums: [...albumsOf('one', 3), ...albumsOf('two', 2)] as never, seriesList: SERIES, scope: 'ALL', layout: 'grid',
        context: { searchQuery: '', filters: {} }, isLoading: false, seriesStates: null, expandedSeriesIds: [], phone: false,
        act: vi.fn(), actions: { retry: vi.fn(), loadMore: vi.fn(), edit: vi.fn(), remove: vi.fn(), more: vi.fn(), fold: vi.fn() }, ...extra
    })
    const draw = async (extra: Partial<GridProps> = {}) => { await act(async () => { root.render(<SeriesGroups {...propsOf(extra)} />) }) }

    beforeEach(() => {
        container = document.body.appendChild(document.createElement('div'))
        root = createRoot(container)
    })
    afterEach(async () => { await act(async () => { root.unmount() }); document.body.innerHTML = '' })

    it('each header has a fold button, open at first', async () => {
        await draw()

        expect(fold('one').tagName).toBe('BUTTON')
        expect(fold('one').getAttribute('aria-expanded')).toBe('true')
        expect(fold('one').getAttribute('aria-label')).toBe('Collapse One')
        expect(cardCount('one')).toBe(3)
    })

    it('tells the screen which series to fold when pressed', async () => {
        const actions = { retry: vi.fn(), loadMore: vi.fn(), edit: vi.fn(), remove: vi.fn(), more: vi.fn(), fold: vi.fn() }
        await draw({ actions })

        await act(async () => { fold('two').click() })

        expect(actions.fold).toHaveBeenCalledWith('two')
    })

    for (const layout of ['grid', 'list'] as const) {
        it(`a folded series keeps its header and hides its albums (${layout})`, async () => {
            await draw({ layout, isFolded: (seriesId) => seriesId === 'one' })

            expect(group('one').querySelector('.series-group-header__name')!.textContent).toBe('One')
            expect(cardCount('one')).toBe(0)
            expect(fold('one').getAttribute('aria-expanded')).toBe('false')
            expect(fold('one').getAttribute('aria-label')).toBe('Expand One')
            expect(cardCount('two')).toBe(2)
        })
    }

    it('F130: each header has «Blend this series» (the blender), which tells the screen the series', async () => {
        const actions = { retry: vi.fn(), loadMore: vi.fn(), edit: vi.fn(), remove: vi.fn(), more: vi.fn(), fold: vi.fn(), blend: vi.fn() }
        await draw({ actions })
        const blend = group('two').querySelector<HTMLButtonElement>('[data-action="blend-series"]')!

        expect(blend.getAttribute('aria-label')).toBe('Blend this series')
        expect(blend.querySelector('svg path')!.getAttribute('d')).toContain('M8 14a2 2 0 0 0-1.963')
        expect(group('two').querySelector('.series-actions button')).toBe(blend)
        await act(async () => { blend.click() })

        expect(actions.blend).toHaveBeenCalledWith('two')
    })

    it('F130: with no blend action there is no blender', async () => {
        await draw()

        expect(container.querySelector('[data-action="blend-series"]')).toBeNull()
    })
})
