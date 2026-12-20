/**
 * F122 - the discs of an album: the order disc by disc (the track number restarts on each disc), the
 * album of one disc, and the queries that take the place of the whole album when the person splits it.
 */
import { describe, it, expect } from 'vitest'
import {
    canSplitByDisc, catalogTitleOf, discCountOf, discCountOfTracks, discOf, discOfQuery, discOrder, discQueriesOf, discTitle, titleOfQuery, tracksOfDisc
} from '../../public/js/models/albumDiscs.js'
import { askedAlbum, indexOfQueryFor, keptAlbum } from '../../public/js/models/askedAlbum.js'
import { queryKey } from '../../public/js/models/albumLoadState.js'

const track = (discNumber, position) => ({ title: `${discNumber}-${position}`, discNumber, position })
const MISFITS = { artist: 'Misfits', title: 'The Misfits', year: '1996', coverUrl: 'c', metadata: { sourceId: '123', discCount: 4 } }
const discAlbum = (number) => ({ artist: 'Misfits', title: `The Misfits Disc ${number}`, metadata: { sourceId: '123', discCount: 4, disc: { number, of: 4, title: 'The Misfits' } } })

describe('the discs of the tracks', () => {
    it('orders disc by disc, then by the track number, which restarts on each disc', () => {
        const tracks = [track(2, 1), track(1, 2), track(2, 2), track(1, 1)]
        expect([...tracks].sort(discOrder).map(item => item.title)).toEqual(['1-1', '1-2', '2-1', '2-2'])
    })

    it('a track that does not say its disc is on disc 1', () => {
        expect(discCountOfTracks([{ position: 1 }, { position: 2 }])).toBe(1)
        expect(discCountOfTracks([track(1, 1), track(4, 1)])).toBe(4)
        expect(tracksOfDisc([track(1, 1), track(2, 1), { position: 2 }], 1).map(item => item.position)).toEqual([1, 2])
    })
})

describe('the album of one disc', () => {
    it('is titled «<album> Disc N» and keeps the whole album\'s title for the catalogs', () => {
        expect(discTitle('The Misfits', 2)).toBe('The Misfits Disc 2')
        expect(discOf(discAlbum(2))).toEqual({ number: 2, of: 4, title: 'The Misfits' })
        expect(catalogTitleOf(discAlbum(2))).toBe('The Misfits')
        expect(catalogTitleOf(MISFITS)).toBe('The Misfits')
    })

    it('is read by the identity rule as the whole album, which is what its query asks for', () => {
        const query = { artist: 'Misfits', title: 'The Misfits', appleMusicId: '123', disc: 2 }
        expect(keptAlbum(discAlbum(2)).title).toBe(askedAlbum(query).title)
    })
})

describe('splitting an album by disc', () => {
    it('only the whole album of two or more discs from Apple Music can be split', () => {
        expect(canSplitByDisc(MISFITS)).toBe(true)
        expect(canSplitByDisc({ ...MISFITS, metadata: { sourceId: '1' } })).toBe(false)
        expect(canSplitByDisc({ ...MISFITS, metadata: { discCount: 2 } })).toBe(false)
        expect(canSplitByDisc(discAlbum(1))).toBe(false)
        expect(discCountOf({ metadata: {} })).toBe(1)
    })

    it('gives one query per disc, the query of the whole album with the id it was loaded by and its disc', () => {
        const query = { artist: 'Misfits', title: 'The Misfits', appleMusicId: 'old', year: '1996', coverUrl: 'c' }
        expect(discQueriesOf(query, MISFITS)).toEqual([1, 2, 3, 4].map(disc => ({ ...query, appleMusicId: '123', disc })))
    })

    it('a query kept as text becomes the object query of each disc', () => {
        expect(discQueriesOf('Misfits - The Misfits', MISFITS)[3]).toEqual({ artist: 'Misfits', title: 'The Misfits', appleMusicId: '123', year: '1996', coverUrl: 'c', disc: 4 })
    })

    it('each disc is a query of its own, with its own key and its own line in the series', () => {
        const [one, two] = discQueriesOf('Misfits - The Misfits', MISFITS)
        expect(queryKey(one)).not.toBe(queryKey(two))
        expect(queryKey({ artist: 'Misfits', title: 'The Misfits' })).toBe('misfits - the misfits')
        expect(discOfQuery(two)).toBe(2)
        expect(discOfQuery('Misfits - The Misfits')).toBeNull()
        expect(titleOfQuery('The Misfits', two)).toBe('The Misfits Disc 2')
        expect(titleOfQuery('The Misfits', 'Misfits - The Misfits')).toBe('The Misfits')
    })

    it('the album of a disc is found by the query of its own disc, never by another disc\'s', () => {
        const queries = ['Pearl Jam - Ten', ...discQueriesOf('Misfits - The Misfits', MISFITS)]
        expect(indexOfQueryFor(queries, discAlbum(3))).toBe(3)
        expect(indexOfQueryFor(queries, MISFITS)).toBe(-1)
        expect(indexOfQueryFor(['Misfits - The Misfits'], MISFITS)).toBe(0)
    })
})
