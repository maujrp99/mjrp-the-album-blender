/**
 * The preview of a recipe made of blocks on a sample album (F92, REQ-09): which tracks go in, which are skipped, which are left out, which
 * have no data and which are too short, before the recipe is turned on. It runs the ONE engine (algorithms/selectByBlocks.js), as the Blend
 * does, on the tracks of two real albums whose popularity is an example number, made up (the approved prototype,
 * design/proposals/f92-recipes/prototype-v1.html). The samples hold only the Spotify popularity: with another source the preview orders by
 * it all the same, and the screen says so. Pure.
 */
import { selectByBlocks } from '../../algorithms/selectByBlocks.js'
import type { Definition } from './recipesModel'

/** A track of a sample: its title, its length (m:ss) and its popularity (null: no data). */
type SampleTrack = readonly [title: string, length: string, popularity: number | null]

export interface SampleAlbum { id: string; name: string; tracks: readonly SampleTrack[] }

export const SAMPLE_ALBUMS: readonly SampleAlbum[] = [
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
]

/** What happens to a track: goes in, is skipped, is left out after the take, has no data, is too short. */
export type Fate = 'in' | 'skip' | 'out' | 'nodata' | 'short'

export interface PreviewRow { title: string; length: string; popularity: number | null; fate: Fate; rank: number | null }

export interface Preview {
    /** The tracks in the order the recipe reads them, then the ones it never reads. */
    rows: PreviewRow[]
    taken: string[]
    counts: Record<Fate, number>
}

const secondsOf = (length: string): number => {
    const [minutes, seconds] = length.split(':').map(Number)
    return minutes * 60 + seconds
}

/** The whole order the engine gives (a take as long as the album): what the blocks would skip, take and leave. */
export function previewOf(definition: Definition, album: SampleAlbum): Preview {
    const tracks = album.tracks.map(([title, length, popularity], index) => ({ title, length, popularity, spotifyPopularity: popularity, duration: secondsOf(length), position: index + 1 }))
    const ordered = selectByBlocks(tracks, { tracks }, { source: 'spotify', direction: definition.direction, skip: 0, take: tracks.length, minSeconds: definition.minSeconds, countsTracksWithoutData: false }) as typeof tracks
    const fateAt = (rank: number): Fate => (rank < definition.skip ? 'skip' : rank < definition.skip + definition.take ? 'in' : 'out')
    const read: PreviewRow[] = ordered.map((track, rank) => ({ title: track.title, length: track.length, popularity: track.popularity, fate: fateAt(rank), rank: rank + 1 }))
    const unread: PreviewRow[] = tracks.filter((track) => !ordered.includes(track))
        .map((track) => ({ title: track.title, length: track.length, popularity: track.popularity, fate: track.popularity === null ? 'nodata' : 'short', rank: null }))
    const rows = [...read, ...unread]
    const counts = { in: 0, skip: 0, out: 0, nodata: 0, short: 0 }
    for (const row of rows) counts[row.fate] += 1
    return { rows, taken: read.filter((row) => row.fate === 'in').map((row) => row.title), counts }
}

/** m:ss of a number of seconds. */
export const clockOf = (seconds: number): string => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
