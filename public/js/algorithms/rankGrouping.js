/**
 * rankGrouping - the order of «By Ranking» and its two seasonings (F115, S-88): «faixas por bloco» and «espalhar artistas».
 *
 * The ranking walks in rounds of N positions (`blockSize`). In each round every album comes in with its whole block (its positions of that
 * round, best first), in the order of the series; then the next round. The last round keeps what is left over (top 10 in blocks of 3:
 * 1-3, 4-6, 7-10). An album with fewer tracks comes in with what it has. N = 1 is the «every #1, then every #2» of before; N equal to the
 * top is «By Album».
 *
 * «Espalhar artistas» (`spreadArtists`): inside a round, the blocks take turns by artist (the artists in the order they first appear in the
 * round), so the same artist does not come twice in a row while another one still has a block in the round. With N = 1 it is the old
 * «Balanced Interleave».
 *
 * Pure: no store, no service. The tracks come album after album, each album's best first, with `_rank` (1, 2, 3... inside the album).
 *
 * @module algorithms/rankGrouping
 */

import { blockSizeFor } from '../models/rankRounds.js'

/** The round a position falls in: rounds of N, the leftover joins the last one. */
const roundOf = (rank, blockSize, rounds) => Math.min(rounds, Math.ceil(rank / blockSize))

/** The blocks of one round: the tracks of one album that come together, in the order they came. */
function blocksOf(tracks, albumOf) {
    const blocks = []
    for (const track of tracks) {
        const last = blocks[blocks.length - 1]
        if (last && albumOf(last[0]) === albumOf(track)) last.push(track)
        else blocks.push([track])
    }
    return blocks
}

/** One block of each artist in turn, the artists in the order they first appear. */
function turnsByArtist(blocks, artistOf) {
    const byArtist = new Map()
    for (const block of blocks) {
        const artist = artistOf(block[0])
        if (!byArtist.has(artist)) byArtist.set(artist, [])
        byArtist.get(artist).push(block)
    }
    const groups = [...byArtist.values()]
    const longest = Math.max(0, ...groups.map(group => group.length))
    const turns = []
    for (let turn = 0; turn < longest; turn++) groups.forEach(group => { if (group[turn]) turns.push(group[turn]) })
    return turns
}

/**
 * The tracks in the order of «By Ranking» with its seasonings.
 * @param {Array<{ _rank?: number }>} tracks - album after album, each album best first
 * @param {{ take: number, blockSize?: number, spreadArtists?: boolean, albumOf: (track: object) => unknown, artistOf: (track: object) => string }} how
 * @returns {Array} a new array
 */
export function orderByRank(tracks, { take, blockSize, spreadArtists = false, albumOf, artistOf }) {
    const top = Math.max(1, take || 1, ...tracks.map(track => track._rank || 1))
    const size = blockSizeFor(blockSize, top)
    const rounds = Math.max(1, Math.floor(top / size))
    const byRound = Array.from({ length: rounds }, () => [])
    for (const track of tracks) byRound[roundOf(track._rank || 1, size, rounds) - 1].push(track)
    return byRound.flatMap(round => {
        const blocks = blocksOf(round, albumOf)
        return (spreadArtists ? turnsByArtist(blocks, artistOf) : blocks).flat()
    })
}
