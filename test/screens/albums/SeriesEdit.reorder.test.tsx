/**
 * F109 (REQ-01) - «Edit Series»: each album of the series moves up and down. On the computer by its two arrows (a click or the keyboard)
 * and by a drag, on the phone by the arrows (F76, test/screens/albums/SeriesEdit.phone.test.tsx). The new order is the series' only after
 * «Save Changes», through the write the window always made (`updateSeries` with `{ name, albumQueries }`, once); «Cancel» writes nothing and
 * the window opens again with the order the series has. After an arrow the keyboard stays on the album that moved, and a screen reader hears
 * its new place.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'

const seriesService = vi.hoisted(() => ({ updateSeries: vi.fn() }))
const store = vi.hoisted(() => ({ series: [] as unknown[], db: {} }))
const toast = vi.hoisted(() => ({ warning: vi.fn(), error: vi.fn(), success: vi.fn(), info: vi.fn() }))

vi.mock('../../../public/js/services/album-search/AlbumSearchService.js', () => ({ albumSearchService: { scanArtist: vi.fn() } }))
vi.mock('../../../public/js/services/SeriesService.js', () => ({ getSeriesService: () => seriesService }))
vi.mock('../../../public/js/stores/albumSeries.js', () => ({
    albumSeriesStore: { getSeries: () => store.series, getDb: () => store.db, getUserId: () => 'user-1' }
}))
vi.mock('../../../public/js/stores/toasts.js', () => ({ default: toast, toast }))

import { act } from 'react'
import { mountWindows, press, settle, type MountedWindows } from '../../support/albumWindowsHost'

function screenIs(phone: boolean) {
    window.matchMedia = ((query: string) => ({
        matches: query.includes('max-width') ? phone : false,
        addEventListener: () => { },
        removeEventListener: () => { }
    })) as unknown as typeof window.matchMedia
}

/** A drag event as the browser sends it to a row: jsdom has no DragEvent, the row reads only `dataTransfer`. */
async function drag(type: string, row: Element): Promise<Event> {
    const event = new Event(type, { bubbles: true, cancelable: true })
    Object.assign(event, { dataTransfer: { effectAllowed: '', setData: () => { } } })
    await act(async () => { row.dispatchEvent(event) })
    return event
}

describe('Edit Series: the albums change their order (F109)', () => {
    let mounted: MountedWindows
    const modal = () => document.getElementById('edit-series-modal')!
    const $$ = (selector: string) => [...modal().querySelectorAll<HTMLElement>(selector)]
    const rows = () => $$('[data-album-row]')
    const listed = () => $$('[data-album-row] > span').map(span => span.textContent)
    const said = () => modal().querySelector('[data-series-said]')!
    const ups = () => $$('[data-action="move-up"]') as HTMLButtonElement[]
    const downs = () => $$('[data-action="move-down"]') as HTMLButtonElement[]
    const open = () => act(async () => { mounted.windows().openEdit('s1') })
    /** A press as a person makes it: the button has the focus when it is pressed. */
    const pressOn = async (button: HTMLElement) => { button.focus(); await press(button) }

    beforeEach(async () => {
        store.series = [{ id: 's1', name: 'Rap', albumQueries: ['A - One', 'B - Two', 'C - Three'] }]
        seriesService.updateSeries.mockReset().mockResolvedValue(undefined)
        vi.spyOn(console, 'log').mockImplementation(() => { })
        screenIs(false)
        mounted = await mountWindows()
    })

    afterEach(async () => {
        await mounted.unmount()
        delete (window as { matchMedia?: unknown }).matchMedia
        document.body.innerHTML = ''
        vi.restoreAllMocks()
    })

    describe('on the computer', () => {
        it('each row has its two arrows, a grip to drag it and its place in the list', async () => {
            await open()

            expect(ups()).toHaveLength(3)
            expect(downs()).toHaveLength(3)
            expect(rows().map(row => row.getAttribute('draggable'))).toEqual(['true', 'true', 'true'])
            expect($$('[data-album-row] .series-grip')).toHaveLength(3)
            expect($$('[data-album-row] .series-pos').map(pos => pos.textContent)).toEqual(['1', '2', '3'])
            // what is only for the eye says nothing to a screen reader; every button has a name
            expect($$('.series-grip, .series-pos').every(mark => mark.getAttribute('aria-hidden') === 'true')).toBe(true)
            expect(ups()[1].getAttribute('aria-label')).toBe('Move up Two')
            expect(downs()[1].getAttribute('aria-label')).toBe('Move down Two')
            expect($$('[data-album-row] button').filter(button => !button.getAttribute('aria-label'))).toEqual([])
        })

        it('an arrow moves the album one place down, another one place up, and nothing is written', async () => {
            await open()

            await pressOn(downs()[0])
            expect(listed()).toEqual(['B - Two', 'A - One', 'C - Three'])
            await pressOn(ups()[2])
            expect(listed()).toEqual(['B - Two', 'C - Three', 'A - One'])
            expect($$('[data-album-row] .series-pos').map(pos => pos.textContent)).toEqual(['1', '2', '3'])
            expect(seriesService.updateSeries).not.toHaveBeenCalled()
        })

        it('the first cannot go up and the last cannot go down', async () => {
            await open()

            expect(ups().map(button => button.disabled)).toEqual([true, false, false])
            expect(downs().map(button => button.disabled)).toEqual([false, false, true])
        })

        it('a series of one album: both arrows are off', async () => {
            store.series = [{ id: 's1', name: 'Rap', albumQueries: ['A - One'] }]
            await open()

            expect(ups()[0].disabled).toBe(true)
            expect(downs()[0].disabled).toBe(true)
        })

        it('after an arrow the keyboard stays on the album that moved, on the button of the same direction', async () => {
            await open()

            await pressOn(downs()[0])

            expect(document.activeElement).toBe(downs()[1])
            expect(document.activeElement!.getAttribute('aria-label')).toBe('Move down One')
            expect(rows().map(row => row.getAttribute('data-moved'))).toEqual([null, 'true', null])
        })

        it('at an end the button of that direction is off: the keyboard goes to the other button of the same album', async () => {
            await open()

            await pressOn(downs()[1])
            expect(listed()).toEqual(['A - One', 'C - Three', 'B - Two'])
            expect(document.activeElement).toBe(ups()[2])
            expect(document.activeElement!.getAttribute('aria-label')).toBe('Move up Two')

            await pressOn(ups()[1])
            expect(listed()).toEqual(['C - Three', 'A - One', 'B - Two'])
            expect(document.activeElement).toBe(downs()[0])
            expect(document.activeElement!.getAttribute('aria-label')).toBe('Move down Three')
        })

        it('a screen reader hears the album and its new place, in a region that was on the page before the move', async () => {
            await open()
            const region = said()
            expect(region.getAttribute('aria-live')).toBe('polite')
            expect(region.textContent).toBe('')

            await pressOn(downs()[0])

            expect(said()).toBe(region)
            expect(region.textContent).toBe('One: position 2 of 3')
        })

        it('a drag puts the album where it was dropped, and the others keep their order', async () => {
            await open()

            const start = await drag('dragstart', rows()[0])
            expect((start as unknown as { dataTransfer: { effectAllowed: string } }).dataTransfer.effectAllowed).toBe('move')
            const over = await drag('dragover', rows()[2])
            expect(over.defaultPrevented).toBe(true) // the row takes the drop
            expect(rows().map(row => row.getAttribute('data-over'))).toEqual([null, null, 'true'])
            await drag('drop', rows()[2])

            expect(listed()).toEqual(['B - Two', 'C - Three', 'A - One'])
            expect(rows().map(row => row.getAttribute('data-over'))).toEqual([null, null, null])
            expect(said().textContent).toBe('One: position 3 of 3')
            expect(seriesService.updateSeries).not.toHaveBeenCalled()

            // and up: the last to the top
            await drag('dragstart', rows()[2])
            await drag('dragover', rows()[0])
            await drag('drop', rows()[0])
            expect(listed()).toEqual(['A - One', 'B - Two', 'C - Three'])
        })

        it('a drag let go outside the list, or on its own row, changes nothing', async () => {
            await open()

            await drag('dragstart', rows()[0])
            await drag('dragover', rows()[1])
            await drag('dragend', rows()[0])
            expect(rows().map(row => row.getAttribute('data-over'))).toEqual([null, null, null])
            expect(listed()).toEqual(['A - One', 'B - Two', 'C - Three'])

            await drag('dragstart', rows()[1])
            await drag('dragover', rows()[1])
            await drag('drop', rows()[1])
            expect(listed()).toEqual(['A - One', 'B - Two', 'C - Three'])
            expect(said().textContent).toBe('')
        })

        it('something dragged from elsewhere is not taken by a row', async () => {
            await open()

            const over = await drag('dragover', rows()[1])
            await drag('drop', rows()[1])

            expect(over.defaultPrevented).toBe(false)
            expect(listed()).toEqual(['A - One', 'B - Two', 'C - Three'])
        })

        it('«Save Changes» writes the new order, once, by the write of always', async () => {
            await open()
            await pressOn(downs()[0])
            await drag('dragstart', rows()[2])
            await drag('dragover', rows()[0])
            await drag('drop', rows()[0])
            expect(listed()).toEqual(['C - Three', 'B - Two', 'A - One'])

            await press(modal().querySelector('[data-action="save-series"]'))
            await settle()

            expect(seriesService.updateSeries).toHaveBeenCalledTimes(1)
            expect(seriesService.updateSeries).toHaveBeenCalledWith('s1', { name: 'Rap', albumQueries: ['C - Three', 'B - Two', 'A - One'] })
            expect(mounted.onSeriesUpdated).toHaveBeenCalledWith('s1')
            expect(document.getElementById('edit-series-modal')).toBeNull()
        })

        it('«Cancel» writes nothing, and the window opens again with the order the series has', async () => {
            await open()
            await pressOn(downs()[0])
            expect(listed()).toEqual(['B - Two', 'A - One', 'C - Three'])

            await press(modal().querySelector('[data-action="close-modal"]'))

            expect(document.getElementById('edit-series-modal')).toBeNull()
            expect(seriesService.updateSeries).not.toHaveBeenCalled()
            expect((store.series[0] as { albumQueries: string[] }).albumQueries).toEqual(['A - One', 'B - Two', 'C - Three'])
            await open()
            expect(listed()).toEqual(['A - One', 'B - Two', 'C - Three'])
            expect(said().textContent).toBe('')
        })

        it('taking an album out after a move: no row is marked as moved and nothing more is said', async () => {
            await open()
            await pressOn(downs()[0])

            await pressOn($$('[data-action="remove-album"]')[2])

            expect(listed()).toEqual(['B - Two', 'A - One'])
            expect(rows().map(row => row.getAttribute('data-moved'))).toEqual([null, null])
            expect(said().textContent).toBe('')
            expect(document.activeElement).toBe(document.body) // as before: the pressed button is gone
        })
    })

    describe('on the phone', () => {
        it('the arrows and no drag: the row has no grip and cannot be dragged', async () => {
            screenIs(true)
            await open()

            expect(ups()).toHaveLength(3)
            expect(downs()).toHaveLength(3)
            expect(rows().map(row => row.getAttribute('draggable'))).toEqual([null, null, null])
            expect($$('.series-grip, .series-pos')).toEqual([])
        })

        it('after a tap the focus stays on the album that moved and its new place is said', async () => {
            screenIs(true)
            await open()

            await pressOn(ups()[2])

            expect(listed()).toEqual(['A - One', 'C - Three', 'B - Two'])
            expect(document.activeElement).toBe(ups()[1])
            expect(said().textContent).toBe('Three: position 2 of 3')
        })
    })
})
