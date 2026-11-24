/**
 * The preview of a recipe made of blocks on a sample SERIES (F92, REQ-09, REQ-14): the recipe runs on a series, never on one album, so the
 * preview shows each album of a sample series - which tracks go in, which are skipped, which are left out (no data, too short, too long) -
 * and the playlist that comes out of the whole series (how many tracks, how long). It runs the ONE engine: each album by
 * algorithms/selectByBlocks.js and the playlist by the recipe itself (BlockRecipeAlgorithm), as the Blend does. The albums and their tracks
 * are real; their popularity is an example number, made up (the approved prototype, design/proposals/f92-recipes/prototype-v1.html). The
 * samples hold only the Spotify popularity: with another source the preview orders by it all the same, and the screen says so. Pure.
 */
import { selectByBlocks } from '../../algorithms/selectByBlocks.js'
import { BlockRecipeAlgorithm } from '../../algorithms/BlockRecipeAlgorithm.js'
import { createRankingStrategy } from '../../ranking/index.js'
import type { Definition } from './recipesModel'

/** A track of a sample: its title, its length (m:ss) and its popularity (null: no data). */
type SampleTrack = readonly [title: string, length: string, popularity: number | null]

export interface SampleAlbum { id: string; name: string; tracks: readonly SampleTrack[] }

/** The sample series: three albums, one with a track with no data, one with very long tracks. */
export const SAMPLE_SERIES: readonly SampleAlbum[] = [
    {
        id: 'okc', name: 'OK Computer · Radiohead (1997)', tracks: [
            ['Airbag', '4:44', 62], ['Paranoid Android', '6:27', 74], ['Subterranean Homesick Alien', '4:27', 58], ['Exit Music (For a Film)', '4:24', 70],
            ['Let Down', '4:59', 76], ['Karma Police', '4:21', 82], ['Fitter Happier', '1:57', 45], ['Electioneering', '3:50', 50],
            ['Climbing Up the Walls', '4:45', 55], ['No Surprises', '3:48', 80], ['Lucky', '4:19', 56], ['The Tourist', '5:24', 54],
        ],
    },
    {
        id: 'vu', name: 'The Velvet Underground & Nico (1967)', tracks: [
            ['Sunday Morning', '2:56', 72], ["I'm Waiting for the Man", '4:39', 66], ['Femme Fatale', '2:38', 60], ['Venus in Furs', '5:12', 68],
            ['Run Run Run', '4:22', 45], ["All Tomorrow's Parties", '6:00', 50], ['Heroin', '7:12', 58], ['There She Goes Again', '2:41', 42],
            ["I'll Be Your Mirror", '2:14', 48], ["The Black Angel's Death Song", '3:11', 33], ['European Son', '7:46', null],
        ],
    },
    {
        id: 'wywh', name: 'Wish You Were Here · Pink Floyd (1975)', tracks: [
            ['Shine On You Crazy Diamond (Parts I–V)', '13:32', 71], ['Welcome to the Machine', '7:31', 64], ['Have a Cigar', '5:08', 60],
            ['Wish You Were Here', '5:34', 84], ['Shine On You Crazy Diamond (Parts VI–IX)', '12:22', 52],
        ],
    },
]

/** What happens to a track: goes in, is skipped, is left out after the take, has no data, is too short, is too long. */
export type Fate = 'in' | 'skip' | 'out' | 'nodata' | 'short' | 'long'
export const FATES: readonly Fate[] = ['in', 'skip', 'out', 'nodata', 'short', 'long']

export interface PreviewRow { title: string; length: string; popularity: number | null; fate: Fate; rank: number | null }

export interface AlbumPreview {
    album: SampleAlbum
    /** The tracks in the order the recipe reads them, then the ones it never reads. */
    rows: PreviewRow[]
    taken: string[]
    counts: Record<Fate, number>
}

export interface SeriesPreview {
    albums: AlbumPreview[]
    counts: Record<Fate, number>
    /** The playlist the recipe makes of the whole series: how many tracks and how many seconds. */
    playlist: { tracks: number; seconds: number }
}

const secondsOf = (length: string): number => {
    const [minutes, seconds] = length.split(':').map(Number)
    return minutes * 60 + seconds
}

const noCounts = (): Record<Fate, number> => ({ in: 0, skip: 0, out: 0, nodata: 0, short: 0, long: 0 })

/** The tracks of a sample album as the engine takes them. */
const tracksOf = (album: SampleAlbum) => album.tracks.map(([title, length, popularity], index) => ({
    id: `${album.id}-${index + 1}`, title, length, popularity, spotifyPopularity: popularity, duration: secondsOf(length), position: index + 1,
}))

/** Why the engine never read a track: no data, or a length out of the bounds. */
const unreadFate = (track: { popularity: number | null; duration: number }, definition: Definition): Fate => {
    if (track.popularity === null) return 'nodata'
    return definition.minSeconds > 0 && track.duration < definition.minSeconds ? 'short' : 'long'
}

/** The whole order the engine gives for one album (a take as long as the album): what the blocks skip, take and leave. */
export function previewOfAlbum(definition: Definition, album: SampleAlbum): AlbumPreview {
    const tracks = tracksOf(album)
    const blocks = { source: 'spotify', direction: definition.direction, skip: 0, take: tracks.length, minSeconds: definition.minSeconds, maxSeconds: definition.maxSeconds, countsTracksWithoutData: false }
    const ordered = selectByBlocks(tracks, { tracks }, blocks) as typeof tracks
    const fateAt = (rank: number): Fate => (rank < definition.skip ? 'skip' : rank < definition.skip + definition.take ? 'in' : 'out')
    const read: PreviewRow[] = ordered.map((track, rank) => ({ title: track.title, length: track.length, popularity: track.popularity, fate: fateAt(rank), rank: rank + 1 }))
    const unread: PreviewRow[] = tracks.filter((track) => !ordered.includes(track))
        .map((track) => ({ title: track.title, length: track.length, popularity: track.popularity, fate: unreadFate(track, definition), rank: null }))
    const rows = [...read, ...unread]
    const counts = noCounts()
    for (const row of rows) counts[row.fate] += 1
    return { album, rows, taken: read.filter((row) => row.fate === 'in').map((row) => row.title), counts }
}

/** The playlist the recipe makes of the series, by the recipe itself (one playlist, its grouping). */
function playlistOf(definition: Definition, series: readonly SampleAlbum[]): { tracks: number; seconds: number } {
    const recipe = new BlockRecipeAlgorithm({ definition: { ...definition, source: 'spotify' } })
    const albums = series.map((album) => ({ id: album.id, title: album.name, artist: album.name, tracks: tracksOf(album) }))
    type Made = { playlists: Array<{ tracks: Array<{ duration?: number }> }> }
    const made = recipe.generate(albums, { rankingStrategy: createRankingStrategy('spotify'), outputMode: 'single', groupingStrategy: definition.grouping }) as Made
    const tracks = made.playlists.flatMap((playlist) => playlist.tracks)
    return { tracks: tracks.length, seconds: tracks.reduce((sum, track) => sum + Number(track.duration || 0), 0) }
}

/** The recipe on the sample series: each album, the counts of the series, and the playlist that comes out. */
export function previewOf(definition: Definition, series: readonly SampleAlbum[] = SAMPLE_SERIES): SeriesPreview {
    const albums = series.map((album) => previewOfAlbum(definition, album))
    const counts = noCounts()
    for (const album of albums) for (const fate of FATES) counts[fate] += album.counts[fate]
    return { albums, counts, playlist: playlistOf(definition, series) }
}

/** m:ss of a number of seconds. */
export const clockOf = (seconds: number): string => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`

/** h:mm:ss, or m:ss under an hour: the length of a playlist. */
export const lengthOf = (seconds: number): string => (seconds >= 3600
    ? `${Math.floor(seconds / 3600)}:${String(Math.floor((seconds % 3600) / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
    : clockOf(seconds))
