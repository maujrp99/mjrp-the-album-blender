/**
 * F114 (MJRP, 2026-12-19 20:08: «deixar marcar e desmarcar vários») - a group of the filter bar holds several values: a press marks a
 * value or lets it go and the others stay; the group hands its screen one value as a text, two or more as a list, and 'all' when none is
 * left; every value marked is a chip of its own, whose ✕ lets go only that value.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { FilterToolbar, valuesOf, type FilterToolbarProps } from '../../public/js/ui/FilterToolbar'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const OPTIONS = ['Rush', 'Yes', 'Genesis'].map(name => ({ value: name, label: name }))

describe('FilterToolbar · several values per group', () => {
    let container: HTMLElement
    let root: Root
    let value: string | string[]
    const onChange = vi.fn((next: string | string[]) => { value = next })
    const draw = async () => {
        const props: FilterToolbarProps = {
            searchQuery: '', onSearch: vi.fn(), sortOptions: [], currentSort: '', onSort: vi.fn(),
            filterGroups: [{ id: 'artist', title: 'Artist', label: 'All artists', value, onChange: (next) => { onChange(next); void draw() }, options: OPTIONS }]
        }
        await act(async () => { root.render(<FilterToolbar {...props} />) })
    }
    const option = (name: string) => document.querySelector<HTMLButtonElement>(`[data-filter-group="artist"][data-value="${name}"]`)!
    const click = async (element: Element | null) => { await act(async () => { (element as HTMLElement).click() }); await draw() }
    const chips = () => [...container.querySelectorAll<HTMLButtonElement>('.filters-chip')].map(chip => chip.dataset.chipValue)

    beforeEach(async () => {
        window.matchMedia = ((query: string) => ({ media: query, matches: false, addEventListener: () => {}, removeEventListener: () => {} })) as never
        value = 'all'
        onChange.mockClear()
        container = document.body.appendChild(document.createElement('div'))
        root = createRoot(container)
        await draw()
        await click(container.querySelector('#filtersButton'))
    })
    afterEach(() => { act(() => root.unmount()); container.remove() })

    it('marks one, then a second: one value as a text, two as a list; both pressed', async () => {
        await click(option('Rush'))
        expect(onChange).toHaveBeenLastCalledWith('Rush')
        await click(option('Yes'))
        expect(onChange).toHaveBeenLastCalledWith(['Rush', 'Yes'])
        expect(option('Rush').getAttribute('aria-pressed')).toBe('true')
        expect(option('Yes').getAttribute('aria-pressed')).toBe('true')
        expect(option('Genesis').getAttribute('aria-pressed')).toBe('false')
    })

    it('a second press lets go only that value; the last one let go turns the group off', async () => {
        value = ['Rush', 'Yes', 'Genesis']
        await draw()
        await click(option('Yes'))
        expect(onChange).toHaveBeenLastCalledWith(['Rush', 'Genesis'])
        await click(option('Rush'))
        expect(onChange).toHaveBeenLastCalledWith('Genesis')
        await click(option('Genesis'))
        expect(onChange).toHaveBeenLastCalledWith('all')
    })

    it('every value is a chip; its ✕ lets go only that value; the funnel counts the values', async () => {
        value = ['Rush', 'Yes']
        await draw()
        expect(chips()).toEqual(['Rush', 'Yes'])
        expect(container.querySelector('#filtersButton')!.textContent).toContain('2')
        await click(container.querySelector('[data-chip-value="Rush"]'))
        expect(onChange).toHaveBeenLastCalledWith('Yes')
    })

    it('valuesOf: none for all and empty, one for a text, the list for a list', () => {
        expect(valuesOf('all')).toEqual([])
        expect(valuesOf('')).toEqual([])
        expect(valuesOf('Rush')).toEqual(['Rush'])
        expect(valuesOf(['Rush', 'all', 'Yes'])).toEqual(['Rush', 'Yes'])
    })
})
