/**
 * F111 (S-85, REQ-04) - the «Genres» section of the album window of an inventory item: the genres, the styles and where they came from,
 * «Read again», the person's own genres and the way back to the read ones.
 */
import { describe, it, expect, vi, afterEach } from 'vitest'
import { act } from 'react'
import { GenreSection, type GenreHost, type GenreView } from '../../../public/js/ui/inventoryItem/GenreSection'
import { draw, press, undraw } from '../../support/windowHost'

afterEach(undraw)

const text = (box: HTMLElement) => box.textContent || ''
const button = (box: HTMLElement, action: string) => box.querySelector<HTMLButtonElement>(`[data-action="${action}"]`)!
async function type(box: HTMLElement, value: string) {
    const input = box.querySelector<HTMLInputElement>('#inventoryGenresInput')!
    await act(async () => {
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!
        setter.call(input, value)
        input.dispatchEvent(new Event('input', { bubbles: true }))
    })
}

const READ: GenreView = { genres: ['Rock'], styles: ['Prog Rock', 'Psychedelic Rock'], source: 'first', written: null, reading: false, busy: false }

function hostWith(view: GenreView): GenreHost & { current: GenreView } {
    const host = {
        current: view,
        view: () => host.current,
        onRead: vi.fn(async () => { host.current = { ...host.current, genres: ['Rock'], source: 'first' } }),
        onWrite: vi.fn(async (text: string) => { host.current = { ...host.current, genres: text.split(',').map(name => name.trim()), written: text.split(',').map(name => name.trim()), source: 'you' }; return true }),
        onForget: vi.fn(async () => { host.current = { ...READ } })
    }
    return host
}

describe('the «Genres» section', () => {
    it('shows the genres, the styles and that they came from Discogs, as text', async () => {
        const box = await draw(<GenreSection host={hostWith(READ)} />)
        expect(box.querySelector('h3')!.textContent).toBe('Genres')
        expect([...box.querySelectorAll('[data-role="genres"] li')].map(li => li.textContent)).toEqual(['Rock'])
        expect([...box.querySelectorAll('[data-role="styles"] li')].map(li => li.textContent)).toEqual(['Prog Rock', 'Psychedelic Rock'])
        expect(text(box)).toContain('From Discogs')
    })

    it('an album with no genre yet says so', async () => {
        const box = await draw(<GenreSection host={hostWith({ ...READ, genres: [], styles: [], source: null })} />)
        expect(text(box)).toContain('No genre yet.')
    })

    it('«Read again» asks the host and draws what it says', async () => {
        const host = hostWith({ ...READ, genres: [], styles: [], source: null })
        const box = await draw(<GenreSection host={host} />)
        await press(button(box, 'read-genres'))
        expect(host.onRead).toHaveBeenCalledTimes(1)
        expect(text(box)).toContain('From Discogs')
    })

    it('the person writes genres separated by commas; written ones say a reading never changes them, and can go back to the read ones', async () => {
        const host = hostWith(READ)
        const box = await draw(<GenreSection host={host} />)
        await type(box, 'Art Rock, Space Rock')
        await press(button(box, 'write-genres'))
        expect(host.onWrite).toHaveBeenCalledWith('Art Rock, Space Rock')
        expect(text(box)).toContain('Written by you. Reading genres never changes them.')
        expect(text(box)).toContain('Space Rock')
        await press(button(box, 'forget-genres'))
        expect(host.onForget).toHaveBeenCalledTimes(1)
        expect(text(box)).toContain('From Discogs')
    })

    it('«Read again» is off while a run of «Read genres» is under way', async () => {
        const box = await draw(<GenreSection host={hostWith({ ...READ, busy: true })} />)
        expect(button(box, 'read-genres').disabled).toBe(true)
    })

    it('folded on the computer (F133 REQ-06): one line with the genres; a press opens the whole section; what is written there shows on the line', async () => {
        const host = hostWith(READ)
        const box = await draw(<GenreSection host={host} folded />)
        const fold = box.querySelector<HTMLElement>('[data-role="genre-fold"]')!
        expect(fold.querySelector('[data-role="genre-names"]')!.textContent).toBe('Rock')
        const panel = fold.querySelector<HTMLElement>('.value-fold__panel')!
        expect(panel.hidden).toBe(true)
        await press(fold.querySelector<HTMLElement>('.value-fold__toggle')!)
        expect(panel.hidden).toBe(false)
        expect(fold.classList.contains('is-open')).toBe(true)
        await type(box, 'Rock, Jazz')
        await act(async () => { box.querySelector('form')!.requestSubmit() })
        await act(async () => {})
        expect(fold.querySelector('[data-role="genre-names"]')!.textContent).toBe('Rock · Jazz')
    })
})
