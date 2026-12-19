/**
 * F114 (REQ-03) - «Artist | Album» above the field of the album picker in the window to edit a series: the Album side asks for the albums
 * with the name, draws no type filters, and each card says whose album it is; a card picked goes to the window as on the Artist side.
 */
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { AlbumPickerPanel } from '../../../public/js/ui/albumPicker/AlbumPickerPanel'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const album = (title: string, artist: string) => ({ id: `${artist}-${title}`, title, artist, year: '1971', type: 'Album', releaseDate: '1971-01-01' })

describe('«Artist | Album» in the window to edit a series (F114)', () => {
    let root: Root
    let host: HTMLDivElement
    const service = {
        scanArtist: vi.fn(async () => ({ albums: [album('Blue', 'Joni Mitchell')], reclassified: null })),
        scanAlbumTitle: vi.fn(async () => ({ albums: [album('Blue', 'Joni Mitchell'), album('Kind of Blue', 'Miles Davis')], reclassified: null }))
    }
    const onPick = vi.fn()
    const $ = <T extends Element = HTMLElement>(selector: string) => host.querySelector<T>(selector)!
    const press = async (element: Element) => { await act(async () => { (element as HTMLElement).click(); await Promise.resolve() }) }

    beforeEach(async () => {
        localStorage.clear()
        host = document.body.appendChild(document.createElement('div'))
        root = createRoot(host)
        await act(async () => { root.render(<AlbumPickerPanel service={service} onPick={onPick} warn={vi.fn()} />) })
    })
    afterEach(async () => {
        await act(async () => { root.unmount() })
        document.body.innerHTML = ''
        vi.clearAllMocks()
    })

    it('opens on Artist with the type filters, as before', () => {
        expect($('[data-search-kind="artist"]').getAttribute('aria-checked')).toBe('true')
        expect(host.querySelectorAll('[data-filter]').length).toBe(6)
    })

    it('on Album searches the albums with the name, without the type filters, each card with its artist', async () => {
        await press($('[data-search-kind="album"]'))
        const field = $<HTMLInputElement>('input')
        expect(field.placeholder).toBe('Enter album name (e.g., Blue, Abbey Road)')
        field.value = 'Blue'
        await press($('[data-action="scan-artist"]'))
        expect(service.scanAlbumTitle).toHaveBeenCalledWith('Blue')
        expect(host.querySelectorAll('[data-filter]').length).toBe(0)
        expect([...host.querySelectorAll('[data-action="pick-album"] p.text-gray-300')].map(p => p.textContent)).toEqual(['Joni Mitchell', 'Miles Davis'])
        expect($('[role="status"]').textContent).toBe('→ 2 albums named «Blue»')
        await press($('[data-id="Miles Davis-Kind of Blue"]'))
        expect(onPick).toHaveBeenCalledWith(expect.objectContaining({ title: 'Kind of Blue', artist: 'Miles Davis' }))
    })
})
