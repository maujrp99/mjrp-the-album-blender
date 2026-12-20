/**
 * What the albums screen gives its pieces for each state: the title of the header, the «Blend your Albums» button (UAT-217), the lists of
 * the filter bar (their label, options and value) and the layout of the grid. Carried over in F83 wave 5a from the test of the hand-made
 * factory of the pieces (views/helpers/SeriesComponentFactory.js), which read the props it handed them; the screen is now mounted whole
 * (through `albumsView()` with the stand-ins of test/support/albumsScenarios.js) and the same facts are read from what it draws.
 * One change of words: the list of series said «All Albums Series» on the first draw of the old factory and the old screen redrew it at
 * once to «All Series»; there is only the second now.
 */
import { describe, it, expect, vi, afterEach } from 'vitest'

vi.mock('../../../public/js/firebase-init.js', () => ({ app: {}, auth: { currentUser: null }, db: {} }))
vi.mock('../../../public/js/services/albums/albumLoading.js', async () => (await import('../../support/albumsScenarios.js')).loadModule)
vi.mock('../../../public/js/services/ranking/ownRanking.js', async () => (await import('../../support/albumsScenarios.js')).rankingModule)
vi.mock('../../../public/js/services/SeriesService.js', async () => (await import('../../support/albumsScenarios.js')).seriesServiceModule)
vi.mock('../../../public/js/ui/dialogs/dialogs', async () => (await import('../../support/albumsScenarios.js')).dialogModule)
vi.mock('../../../public/js/stores/toasts.js', async () => (await import('../../support/albumsScenarios.js')).toastModule)
vi.mock('../../../public/js/ui/albumWindow/openAlbumWindow', async () => (await import('../../support/albumsScenarios.js')).albumWindowModule)
vi.mock('../../../public/js/ui/inventoryItem/AddWindow', async () => (await import('../../support/albumsScenarios.js')).inventoryModule)
vi.mock('../../../public/js/screens/albums/useAlbumWindows', async () => (await import('../../support/albumsScenarios.js')).windowsModule)

import { act } from 'react'
import SeriesController from '../../../public/js/controllers/SeriesController.js'
import { albumsView } from '../../../public/js/screens/albums/index'
import { asPhone, quiet, outside, prepare } from '../../support/albumsScenarios.js'

const tick = () => new Promise(resolve => setImmediate(resolve))
const DAY = (n: number) => new Date(2026, 0, n)
// The artists offered come from what the series ask for, not from the albums loaded
const ONE_SERIES = () => [{ id: 's1', name: 'My Series', createdAt: DAY(1), albumQueries: [{ artist: 'Artist A', title: 'Album One' }] }]

describe('the albums screen gives its pieces what the state says', () => {
    let controller: InstanceType<typeof SeriesController>
    let view: ReturnType<typeof albumsView>

    const open = async (state: { address?: string; params?: Record<string, string>; storage?: Record<string, string>; series?: () => unknown[] } = {}) => {
        asPhone(false)
        quiet()
        vi.spyOn(console, 'warn').mockImplementation(() => {})
        vi.spyOn(console, 'error').mockImplementation(() => {})
        vi.spyOn(console, 'log').mockImplementation(() => {})
        prepare({ series: ONE_SERIES, ...state })
        controller = new SeriesController()
        const app = document.createElement('div')
        app.id = 'app'
        document.body.appendChild(app)
        view = albumsView(controller as never)
        const params = state.params ?? {}
        await act(async () => {
            await view.render(params)
            view.mount(params)
        })
        await act(async () => { for (let i = 0; i < 5; i++) await tick() })
    }
    const change = async (element: Element, value: string) => {
        await act(async () => {
            const proto = element instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype
            Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(element, value)
            element.dispatchEvent(new Event(element instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }))
            for (let i = 0; i < 5; i++) await tick()
        })
    }

    afterEach(async () => {
        await act(async () => { view.destroy() })
        document.body.innerHTML = ''
        vi.useRealTimers()
        vi.restoreAllMocks()
        vi.unstubAllGlobals()
    })

    describe('the header', () => {
        it('names the series on the page of one', async () => {
            await open({ address: '/albums/s1', params: { seriesId: 's1' } })
            expect(document.querySelector('.series-page-header--single h1')!.textContent).toContain('My Series')
        })

        // MJRP, 2026-12-19 21:18: «qdo vc filtrar uma series, vc nao consegue editar, excluir nada, o titulo da serie nao aparece»
        it('on the page of one series, by the address or by the filter, the series keeps its head: name, count, edit and delete', async () => {
            await open({ address: '/albums/s1', params: { seriesId: 's1' } })
            const head = () => document.querySelector('[data-single-series] .series-group-header')
            expect(head()!.textContent).toContain('My Series')
            expect(document.querySelector('[data-single-series] [data-action="edit-series"][data-series-id="s1"]')).not.toBeNull()
            expect(document.querySelector('[data-single-series] [data-action="delete-series"][data-series-id="s1"]')).not.toBeNull()
            expect(document.querySelector('[data-single-series] [data-action="fold-series"]')).toBeNull()
        })

        it('uses the default title for all the series', async () => {
            await open()
            expect(document.querySelector('.series-page-header--all h1')!.textContent).toContain('All Albums Series')
        })

        // UAT-217: «Blend your Albums» opens the Blend with the series of the page chosen
        describe('«Blend your Albums»', () => {
            const blend = async () => {
                outside.length = 0
                await act(async () => { document.querySelector<HTMLElement>('#generatePlaylistsBtn')!.click() })
                return outside.find(entry => entry[0] === 'navigate')?.[1]
            }

            it('carries the series the page is at (its id written for an address)', async () => {
                const series = () => [{ id: 'abc 1', name: 'Odd id', createdAt: DAY(1), albumQueries: [{ artist: 'Artist A', title: 'Album One' }] }]
                await open({ series, address: '/albums/abc%201', params: { seriesId: 'abc 1' } })
                expect(await blend()).toBe('/blend?seriesId=abc%201')
            })

            it('carries the series of the page when the address names it', async () => {
                await open({ address: '/albums/s1', params: { seriesId: 's1' } })
                expect(await blend()).toBe('/blend?seriesId=s1')
            })

            it('on the page of every series, opens the Blend with none chosen', async () => {
                await open()
                expect(await blend()).toBe('/blend')
            })
        })
    })

    // F114: the bar is the Mauctus bar: the search folded in an icon, the funnel opening the order and one group of buttons per filter
    describe('the filter bar', () => {
        const funnel = async () => { await act(async () => { document.querySelector<HTMLButtonElement>('#filtersButton')!.click(); for (let i = 0; i < 5; i++) await tick() }) }
        const choices = (group: string) => [...document.querySelectorAll<HTMLButtonElement>(`#filtersPanel [data-filter-group="${group}"]`)]
            .map(button => ({ value: button.dataset.value, label: button.textContent!.trim(), on: button.getAttribute('aria-pressed') === 'true' }))
        const press = async (selector: string) => { await act(async () => { document.querySelector<HTMLButtonElement>(`#filtersPanel ${selector}`)!.click(); for (let i = 0; i < 5; i++) await tick() }) }

        it('offers the artists the series ask for and the series of the library, with their labels, none chosen', async () => {
            await open()
            await funnel()

            expect(choices('artist')).toEqual([{ value: 'Artist A', label: 'Artist A', on: false }])
            expect(choices('series')).toEqual([{ value: 's1', label: 'My Series', on: false }])
            expect(document.querySelector('#filtersButton .icon-button__count')).toBeNull()
        })

        it('lists the series in alphabetical order, whatever order the screen shows them in', async () => {
            await open({ series: () => [
                { id: 's1', name: 'rock nacional', createdAt: DAY(1), albumQueries: [{ artist: 'Artist A', title: 'Album One' }] },
                { id: 's2', name: 'Zeppelin', createdAt: DAY(2), albumQueries: [{ artist: 'Artist B', title: 'Album Two' }] },
                { id: 's3', name: 'Álbuns de 1970', createdAt: DAY(3), albumQueries: [{ artist: 'Artist C', title: 'Album Three' }] },
                { id: 's4', name: 'Best of', createdAt: DAY(4), albumQueries: [{ artist: 'Artist D', title: 'Album Four' }] }
            ] })
            await funnel()

            expect(choices('series').map(option => option.label)).toEqual(['Álbuns de 1970', 'Best of', 'rock nacional', 'Zeppelin'])
        })

        it('offers the decades, the sources and the orders, none chosen at first', async () => {
            await open()
            await funnel()

            expect(choices('year').map(option => option.label)).toEqual(expect.arrayContaining(['1970s', '2000s+']))
            expect(choices('source').map(option => option.value)).toEqual(['user', 'pending', 'acclaim', 'popularity', 'ai'])
            expect([...choices('year'), ...choices('source')].some(option => option.on)).toBe(false)
            expect([...document.querySelectorAll('#filtersPanel [data-sort]')].map(button => button.textContent!.trim())).toEqual(['# of Albums (↑)', '# of Albums (↓)', 'Name (A-Z)', 'Name (Z-A)', 'Newest', 'Oldest'])
        })

        // F114 (MJRP, 2026-12-19 20:08): several series at once: one is the page of that series, as before; two are every series with
        // only those shown; letting one go is the page of the other again
        it('two series marked show both on the page of every series; letting one go is the page of the other', async () => {
            await open({ series: () => [
                { id: 's1', name: 'One', createdAt: DAY(1), albumQueries: [{ artist: 'Artist A', title: 'Album One' }] },
                { id: 's2', name: 'Two', createdAt: DAY(2), albumQueries: [{ artist: 'Artist B', title: 'Album Two' }] },
                { id: 's3', name: 'Three', createdAt: DAY(3), albumQueries: [{ artist: 'Artist C', title: 'Album Three' }] }
            ] })
            await funnel()
            await press('[data-filter-group="series"][data-value="s1"]')
            expect(controller.getState().currentScope).toBe('SINGLE')
            await press('[data-filter-group="series"][data-value="s3"]')
            expect(controller.getState().currentScope).toBe('ALL')
            expect(controller.getPageView().groups.map((group: { series: { id: string } }) => group.series.id).sort()).toEqual(['s1', 's3'])
            expect(choices('series').filter(option => option.on).map(option => option.value).sort()).toEqual(['s1', 's3'])
            await press('[data-filter-group="series"][data-value="s1"]')
            expect(controller.getState().currentScope).toBe('SINGLE')
            expect(controller.getState().targetSeriesId).toBe('s3')
        })

        it('on the page of one series, the group of series stands on that series', async () => {
            await open({ address: '/albums/s1', params: { seriesId: 's1' } })
            await funnel()
            expect(choices('series')).toEqual([{ value: 's1', label: 'My Series', on: true }])
        })

        it('tells the controller what the person types, filters and sorts', async () => {
            await open()
            const search = vi.spyOn(controller, 'handleSearch')
            const filter = vi.spyOn(controller, 'handleFilterChange')
            const sort = vi.spyOn(controller, 'handleSort')

            await change(document.querySelector('#genericSearch')!, 'one')
            await funnel()
            await press('[data-filter-group="artist"][data-value="Artist A"]')
            await press('[data-sort="alpha"]')

            expect(search).toHaveBeenCalledWith('one')
            expect(filter).toHaveBeenCalledWith('artist', 'Artist A')
            expect(sort).toHaveBeenCalledWith('alpha')
        })

        it('pressing a series moves the scope; pressing it again goes back to all', async () => {
            await open()
            const scope = vi.spyOn(controller, 'loadScope')
            await funnel()

            await press('[data-filter-group="series"][data-value="s1"]')
            expect(scope).toHaveBeenLastCalledWith('SINGLE', 's1', false)
            await press('[data-filter-group="series"][data-value="s1"]')
            expect(scope).toHaveBeenLastCalledWith('ALL', null, false)
        })
    })

    describe('the grid', () => {
        it('is the grid for the compact view of all the series, in a group each', async () => {
            await open()
            expect(document.querySelector('#series-grid-mount .all-series-container .series-group[data-series-id="s1"] .albums-grid')).not.toBeNull()
            expect(document.querySelector('.expanded-album-card')).toBeNull()
        })

        it('folds and opens all the series at once, and one series by its own chevron', async () => {
            await open()
            const all = () => document.querySelector<HTMLButtonElement>('#seriesFoldAll')!
            const grid = () => document.querySelector('.series-group[data-series-id="s1"] .albums-grid')
            const click = async (element: HTMLElement) => { await act(async () => { element.click(); for (let i = 0; i < 5; i++) await tick() }) }

            // F114: an icon on the filter bar; its name (and tip) says what it does
            expect(all().getAttribute('aria-label')).toBe('Collapse all')
            expect(all().closest('.fbar')).not.toBeNull()
            expect(grid()).not.toBeNull()

            await click(all())
            expect(grid()).toBeNull()
            expect(document.querySelector('.series-group[data-series-id="s1"] .series-group-header__name')!.textContent).toBe('My Series')
            expect(all().getAttribute('aria-label')).toBe('Expand all')

            await click(document.querySelector<HTMLElement>('[data-action="fold-series"][data-series-id="s1"]')!)
            expect(grid()).not.toBeNull()
            expect(all().getAttribute('aria-label')).toBe('Collapse all')

            await click(document.querySelector<HTMLElement>('[data-action="fold-series"][data-series-id="s1"]')!)
            expect(all().getAttribute('aria-label')).toBe('Expand all')
            await click(all())
            expect(grid()).not.toBeNull()
        })

        it('has no «Collapse all» on the page of one series', async () => {
            await open({ address: '/albums/s1', params: { seriesId: 's1' } })
            expect(document.querySelector('#seriesFoldAll')).toBeNull()
        })

        it('is the list for the expanded view', async () => {
            await open({ storage: { albumsViewMode: 'expanded' } })
            expect(document.querySelector('.expanded-album-card')).not.toBeNull()
            expect(document.querySelector('.albums-grid')).toBeNull()
        })
    })
})
