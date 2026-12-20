/** F110 - a series from albums of the inventory: the album of the dock an item becomes, the pick in its order, and the hand-off to /start. */
import { describe, it, expect } from 'vitest'
import { seriesAlbumOfItem, seriesAlbumsOfPick, togglePick } from '../../public/js/models/inventorySeries.js'
import { handSeriesAlbums, takeSeriesAlbums } from '../../public/js/stores/seriesHandoff.js'

const fromSeries = { id: 'inv-ten', title: 'Ten', artist: 'Pearl Jam', year: 1991, albumData: { id: 'pearl-jam_ten', appleMusicId: '1053135953', coverUrl: 'https://example.com/ten.jpg' } }
const loaded = { id: 'inv-core', title: 'Core', artist: 'Stone Temple Pilots', albumData: { metadata: { source: 'Apple Music', sourceId: '777' }, year: 1992 } }
const byHand = { id: 'inv-x', title: 'Page &amp; Plant', artist: 'Jimmy Page', albumData: {} }

describe('seriesAlbumOfItem (F110)', () => {
    it('an item with an Apple Music id stored by a series goes with it, its year and cover', () => {
        expect(seriesAlbumOfItem(fromSeries)).toEqual({
            id: '1053135953', title: 'Ten', artist: 'Pearl Jam', year: 1991, coverUrl: 'https://example.com/ten.jpg',
            query: { artist: 'Pearl Jam', title: 'Ten', appleMusicId: '1053135953', year: 1991, coverUrl: 'https://example.com/ten.jpg' }
        })
    })

    it('an album the catalog loaded gives the id it was loaded by, and the year it holds', () => {
        const album = seriesAlbumOfItem(loaded)
        expect(album.id).toBe('777')
        expect(album.query).toMatchObject({ appleMusicId: '777', year: 1992 })
    })

    it('an item with no Apple Music id is asked for by name: never an id that is not Apple\'s, and plain text', () => {
        const album = seriesAlbumOfItem(byHand)
        expect(album.id).toBe('inventory:inv-x')
        expect(album.query).toEqual({ artist: 'Jimmy Page', title: 'Page & Plant', appleMusicId: null, year: null, coverUrl: null })
    })
})

describe('the pick (F110)', () => {
    it('a tap puts an album at the end; a second tap takes it out', () => {
        let ids = togglePick([], 'b')
        ids = togglePick(ids, 'a')
        expect(ids).toEqual(['b', 'a'])
        expect(togglePick(ids, 'b')).toEqual(['a'])
    })

    it('the albums go in the order they were picked; one no longer in the inventory is left out; one album is a series', () => {
        expect(seriesAlbumsOfPick(['inv-core', 'gone', 'inv-ten'], [fromSeries, loaded]).map(album => album.title)).toEqual(['Core', 'Ten'])
        expect(seriesAlbumsOfPick(['inv-ten'], [fromSeries, loaded])).toHaveLength(1)
    })

    it('the hand-off is taken once', () => {
        handSeriesAlbums([seriesAlbumOfItem(fromSeries)])
        expect(takeSeriesAlbums()).toHaveLength(1)
        expect(takeSeriesAlbums()).toEqual([])
    })
})
