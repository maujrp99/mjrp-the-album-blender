/**
 * F115 (S-88) - «By Ranking» and its two seasonings, «faixas por bloco» and «espalhar artistas», through PlaylistGenerationService (the
 * path the Blend screen and «generate again» use). The two examples MJRP checked (2026-12-19): two artists, top 10, blocks of 3 and of 5.
 */
import { describe, it, expect } from 'vitest'
import { playlistGenerationService } from '../../public/js/services/PlaylistGenerationService.js'
import { orderByRank } from '../../public/js/algorithms/rankGrouping.js'

/** An album of `count` tracks whose popularity falls with the position: its rank is its position. */
function album(id, artist, count = 10) {
    const tracks = Array.from({ length: count }, (_, i) => ({ id: `${id}${i + 1}`, title: `${id}${i + 1}`, duration: 200, spotifyPopularity: 100 - i, position: i + 1 }))
    return { id, title: `Album ${id}`, artist, tracks }
}

const order = (albums, config) => playlistGenerationService.generate(albums, { algorithmId: 'top-n-popular', outputMode: 'single', groupingStrategy: 'flat_ranked', ...config })
    .playlists[0].tracks.map(track => track.title)

const A = album('A', 'Artist one')
const B = album('B', 'Artist two')

describe('«By Ranking» in blocks (faixas por bloco)', () => {
    it('example 1: top 10 in blocks of 3 - 1-3 of each album, then 4-6, then 7-10 (the leftover joins the last block)', () => {
        expect(order([A, B], { trackCount: 10, blockSize: 3 })).toEqual([
            'A1', 'A2', 'A3', 'B1', 'B2', 'B3',
            'A4', 'A5', 'A6', 'B4', 'B5', 'B6',
            'A7', 'A8', 'A9', 'A10', 'B7', 'B8', 'B9', 'B10'
        ])
    })

    it('example 2: top 10 in blocks of 5 - a top 5 inside the top 10', () => {
        expect(order([A, B], { trackCount: 10, blockSize: 5 })).toEqual([
            'A1', 'A2', 'A3', 'A4', 'A5', 'B1', 'B2', 'B3', 'B4', 'B5',
            'A6', 'A7', 'A8', 'A9', 'A10', 'B6', 'B7', 'B8', 'B9', 'B10'
        ])
    })

    it('a block of 1 (or none asked) is every #1, then every #2, as before', () => {
        const before = order([A, B], { trackCount: 3 })
        expect(before).toEqual(['A1', 'B1', 'A2', 'B2', 'A3', 'B3'])
        expect(order([A, B], { trackCount: 3, blockSize: 1 })).toEqual(before)
    })

    it('a block as big as the top is «By Album»; a bigger one is held to the top', () => {
        const byAlbum = ['A1', 'A2', 'A3', 'B1', 'B2', 'B3']
        expect(order([A, B], { trackCount: 3, blockSize: 3 })).toEqual(byAlbum)
        expect(order([A, B], { trackCount: 3, blockSize: 9 })).toEqual(byAlbum)
    })

    it('an album with fewer tracks comes in with what it has', () => {
        expect(order([album('S', 'Short', 4), B], { trackCount: 10, blockSize: 3 })).toEqual([
            'S1', 'S2', 'S3', 'B1', 'B2', 'B3', 'S4', 'B4', 'B5', 'B6', 'B7', 'B8', 'B9', 'B10'
        ])
    })
})

describe('the name of the playlist says the block (F129, S-98)', () => {
    const titleOf = (config, algorithmId = 'top-n-popular') => playlistGenerationService.generate([A, B], { algorithmId, outputMode: 'single', groupingStrategy: 'flat_ranked', ...config }).playlists[0].title

    it('«By Rank» in blocks of 3 says «(group by 3)»', () => {
        expect(titleOf({ trackCount: 10, blockSize: 3 })).toBe('SPFY Top 10 By Rank (group by 3)')
    })

    it('a block of 1, «By Album» and a block past the top say nothing more; a block is said as it is held (to the top, to 10)', () => {
        expect(titleOf({ trackCount: 10, blockSize: 1 })).toBe('SPFY Top 10 By Rank')
        expect(titleOf({ trackCount: 10 })).toBe('SPFY Top 10 By Rank')
        expect(titleOf({ trackCount: 10, blockSize: 3, groupingStrategy: 'by_album' })).toBe('SPFY Top 10 By Album')
        expect(titleOf({ trackCount: 4, blockSize: 9 })).toBe('SPFY Top 4 By Rank (group by 4)')
    })
})

describe('«Espalhar artistas»', () => {
    const A2 = album('C', 'Artist one')

    it('with blocks of 1 it is the old «Balanced Interleave»: no artist twice in a row while another has a track in the round', () => {
        expect(order([A, A2, B], { trackCount: 2, spreadArtists: true })).toEqual(['A1', 'B1', 'C1', 'A2', 'B2', 'C2'])
        expect(order([A, A2, B], { trackCount: 2 })).toEqual(['A1', 'C1', 'B1', 'A2', 'C2', 'B2'])
    })

    it('«Balanced Interleave», saved before it left the menu, runs as «By Ranking» spreading the artists', () => {
        expect(order([A, A2, B], { trackCount: 2, groupingStrategy: 'ranked_interleave' })).toEqual(['A1', 'B1', 'C1', 'A2', 'B2', 'C2'])
    })

    it('with blocks, the blocks take turns by artist inside each round', () => {
        expect(order([A, A2, B], { trackCount: 4, blockSize: 2, spreadArtists: true })).toEqual([
            'A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'A3', 'A4', 'B3', 'B4', 'C3', 'C4'
        ])
    })

    it('goes only with «By Ranking»: «By Album» keeps the order of the series', () => {
        expect(order([A, A2, B], { trackCount: 1, groupingStrategy: 'by_album', spreadArtists: true, blockSize: 1 })).toEqual(['A1', 'C1', 'B1'])
    })
})

describe('orderByRank', () => {
    it('keeps every track once', () => {
        const tracks = ['x', 'y'].flatMap(album => [1, 2, 3, 4, 5].map(rank => ({ album, artist: 'z', _rank: rank })))
        const ordered = orderByRank(tracks, { take: 5, blockSize: 2, spreadArtists: true, albumOf: t => t.album, artistOf: t => t.artist })
        expect(new Set(ordered).size).toBe(10)
        expect(ordered.map(t => `${t.album}${t._rank}`)).toEqual(['x1', 'x2', 'y1', 'y2', 'x3', 'x4', 'x5', 'y3', 'y4', 'y5'])
    })
})
