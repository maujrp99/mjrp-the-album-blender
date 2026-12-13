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
import { SAMPLE_ALBUMS } from './sourceSample'
import type { SourceStrategy } from './sourceModel'

/** A track of a sample: its title, its length (m:ss) and its popularity (null: no data). */
type SampleTrack = readonly [title: string, length: string, popularity: number | null]

/** `source` is the same album as the «own source» screen reads it (its signals), kept for a recipe made over an own source. */
export interface SampleAlbum { id: string; name: string; tracks: readonly SampleTrack[]; source?: object }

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

/**
 * F99 (UAT-343): the series a recipe over an own source is previewed on - the three albums of the «own source» screen, whose tracks carry the
 * signals a source reads (the owner's places, the BestEverAlbums ones, the popularity), as the recipe's own ones do not.
 */
export const OWN_SERIES: readonly SampleAlbum[] = SAMPLE_ALBUMS.map((album) => ({
    id: album.id, name: `${album.title} · ${album.artist} (${album.year})`, source: album,
    tracks: album.tracks.map((track) => [track.title, track.length, track.spotifyPopularity ?? null] as SampleTrack),
}))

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
const tracksOf = (album: SampleAlbum, own?: SourceStrategy) => {
    const tracks = plainTracksOf(album)
    if (!own || !album.source) return tracks
    // the order of the own source, and whether a track has data of it, as the Blend's engine is handed them (selectByBlocks, `own:`)
    const byId = new Map(tracks.map((track) => [track.id, track]))
    return own.rank(album.source).map((ranked) => ({ ...byId.get(String(ranked.id))!, _hasSourceData: (ranked as { _hasSourceData?: boolean })._hasSourceData === true }))
}
const plainTracksOf = (album: SampleAlbum) => album.tracks.map(([title, length, popularity], index) => ({
    id: `${album.id}-${index + 1}`, title, length, popularity, spotifyPopularity: popularity, duration: secondsOf(length), position: index + 1,
}))

/** Why the engine never read a track: no data, or a length out of the bounds. */
const unreadFate = (track: { popularity: number | null; duration: number; _hasSourceData?: boolean }, definition: Definition): Fate => {
    if (track._hasSourceData === false || (track._hasSourceData === undefined && track.popularity === null)) return 'nodata'
    return definition.minSeconds > 0 && track.duration < definition.minSeconds ? 'short' : 'long'
}

/** The whole order the engine gives for one album (a take as long as the album): what the blocks skip, take and leave. */
export function previewOfAlbum(definition: Definition, album: SampleAlbum, own?: SourceStrategy): AlbumPreview {
    const tracks = tracksOf(album, own)
    const blocks = { source: own ? 'own:preview' : 'spotify', direction: definition.direction, skip: 0, take: tracks.length, minSeconds: definition.minSeconds, maxSeconds: definition.maxSeconds, countsTracksWithoutData: false }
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
function playlistOf(definition: Definition, series: readonly SampleAlbum[], taken?: Array<{ duration: number }>): { tracks: number; seconds: number } {
    // over an own source the engine's registry is not in the Painel: the playlist is what the albums take (the order inside it does not change the count)
    if (taken) return { tracks: taken.length, seconds: taken.reduce((sum, track) => sum + track.duration, 0) }
    const recipe = new BlockRecipeAlgorithm({ definition: { ...definition, source: 'spotify' } })
    const albums = series.map((album) => ({ id: album.id, title: album.name, artist: album.name, tracks: tracksOf(album) }))
    type Made = { playlists: Array<{ tracks: Array<{ duration?: number }> }> }
    const made = recipe.generate(albums, { rankingStrategy: createRankingStrategy('spotify'), outputMode: 'single', groupingStrategy: definition.grouping }) as Made
    const tracks = made.playlists.flatMap((playlist) => playlist.tracks)
    return { tracks: tracks.length, seconds: tracks.reduce((sum, track) => sum + Number(track.duration || 0), 0) }
}

/** The recipe on the sample series: each album, the counts of the series, and the playlist that comes out. */
export function previewOf(definition: Definition, series: readonly SampleAlbum[] = SAMPLE_SERIES, own?: SourceStrategy): SeriesPreview {
    const albums = series.map((album) => previewOfAlbum(definition, album, own))
    const counts = noCounts()
    for (const album of albums) for (const fate of FATES) counts[fate] += album.counts[fate]
    const taken = own ? albums.flatMap((preview) => preview.rows.filter((row) => row.fate === 'in').map((row) => ({ duration: secondsOf(row.length) }))) : undefined
    return { albums, counts, playlist: playlistOf(definition, series, taken) }
}

/** m:ss of a number of seconds. */
export const clockOf = (seconds: number): string => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`

/** h:mm:ss, or m:ss under an hour: the length of a playlist. */
export const lengthOf = (seconds: number): string => (seconds >= 3600
    ? `${Math.floor(seconds / 3600)}:${String(Math.floor((seconds % 3600) / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
    : clockOf(seconds))
