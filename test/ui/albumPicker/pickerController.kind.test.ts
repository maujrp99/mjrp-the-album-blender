/**
 * F114 (REQ-01, REQ-02) - the two sides of the one album picker. Album asks the catalog for the albums with the name and shows them all, in
 * the catalog's order (no type filter); Artist stays the scan of a discography through the filters. Turning the side searches the text
 * again, «Try again» keeps the side of the scan that failed, and the side is remembered in this browser.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { AlbumPickerController, type PickerAlbum, type Scan } from '../../../public/js/ui/albumPicker/pickerController'
import { ScanStatus, SearchKind } from '../../../public/js/models/scanState.js'
import { rememberedSearchKind } from '../../../public/js/utils/searchKindMemory.js'

const album = (title: string, artist: string, type = 'Album', releaseDate = '1990-01-01'): PickerAlbum => ({ id: `${artist}-${title}`, title, artist, type, releaseDate })

function make() {
    const service = {
        scanArtist: vi.fn(async () => ({ albums: [album('Old', 'Joni Mitchell', 'Album', '1970-01-01'), album('New', 'Joni Mitchell', 'Album', '1980-01-01'), album('Live one', 'Joni Mitchell', 'Live')], reclassified: null })),
        scanAlbumTitle: vi.fn(async () => ({ albums: [album('Blue', 'Joni Mitchell', 'Album', '1971-01-01'), album('Kind of Blue', 'Miles Davis', 'Album', '1959-01-01'), album('Blue (Live)', 'Someone', 'Live', '2001-01-01')], reclassified: null }))
    }
    const drawn: { scan: Scan | null; albums: PickerAlbum[] } = { scan: null, albums: [] }
    const warn = vi.fn()
    const picker = new AlbumPickerController({
        service, warn, kind: SearchKind.ARTIST,
        emptyQueryMessage: (kind) => `empty ${kind}`,
        view: { drawScan: (scan) => { drawn.scan = scan }, drawFilters: () => {}, drawAlbums: (albums) => { drawn.albums = albums } }
    })
    return { picker, service, drawn, warn }
}

describe('the sides of the album picker (F114)', () => {
    beforeEach(() => { localStorage.clear() })

    it('on the Album side shows every album with the name, of many artists, in the order of the catalog', async () => {
        const { picker, service, drawn } = make()
        picker.kind = SearchKind.ALBUM
        await picker.search('Blue')
        expect(service.scanAlbumTitle).toHaveBeenCalledWith('Blue')
        expect(service.scanArtist).not.toHaveBeenCalled()
        expect(drawn.scan?.kind).toBe(SearchKind.ALBUM)
        expect(drawn.albums.map(a => a.title)).toEqual(['Blue', 'Kind of Blue', 'Blue (Live)'])
    })

    it('on the Artist side stays the discography, newest first, through the filters', async () => {
        const { picker, service, drawn } = make()
        await picker.search('Joni Mitchell')
        expect(service.scanArtist).toHaveBeenCalledWith('Joni Mitchell')
        expect(drawn.scan?.kind).toBe(SearchKind.ARTIST)
        expect(drawn.albums.map(a => a.title)).toEqual(['New', 'Old'])
    })

    it('turning the side searches the text again on the new side, and remembers the side', async () => {
        const { picker, service, drawn } = make()
        await picker.search('Blue')
        await picker.setKind(SearchKind.ALBUM, 'Blue')
        expect(service.scanAlbumTitle).toHaveBeenCalledWith('Blue')
        expect(drawn.scan?.kind).toBe(SearchKind.ALBUM)
        expect(rememberedSearchKind()).toBe(SearchKind.ALBUM)
    })

    it('turning the side with an empty field asks nothing and says nothing', async () => {
        const { picker, service, warn } = make()
        expect(picker.setKind(SearchKind.ALBUM, '  ')).toBeUndefined()
        expect(picker.kind).toBe(SearchKind.ALBUM)
        expect(service.scanAlbumTitle).not.toHaveBeenCalled()
        expect(warn).not.toHaveBeenCalled()
    })

    it('says which name is missing for the side asked', async () => {
        const { picker, warn } = make()
        picker.kind = SearchKind.ALBUM
        await picker.search('')
        expect(warn).toHaveBeenCalledWith('empty album')
    })

    it('«Try again» asks again on the side of the scan that failed', async () => {
        const { picker, service, drawn } = make()
        service.scanAlbumTitle.mockRejectedValueOnce(new Error('down'))
        vi.spyOn(console, 'error').mockImplementation(() => {})
        picker.kind = SearchKind.ALBUM
        await picker.search('Blue')
        expect(drawn.scan?.status).toBe(ScanStatus.FAILED)
        picker.kind = SearchKind.ARTIST
        await picker.retry()
        expect(service.scanAlbumTitle).toHaveBeenCalledTimes(2)
        expect(drawn.scan?.status).toBe(ScanStatus.RESULTS)
    })

    it('opens on the side this browser remembers when the screen gives none', () => {
        localStorage.setItem('mjrp.albumPicker.searchKind', 'album')
        const picker = new AlbumPickerController({ service: { scanArtist: vi.fn() }, view: { drawScan: () => {}, drawFilters: () => {}, drawAlbums: () => {} } })
        expect(picker.kind).toBe(SearchKind.ALBUM)
    })
})
