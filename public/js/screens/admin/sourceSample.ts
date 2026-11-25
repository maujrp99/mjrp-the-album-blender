/**
 * The sample series of the «own source» screen (F99, REQ-02; the approved prototype, design/proposals/f99-ai-source/prototype-v1.html):
 * three albums, fixed. The albums, their tracks and the lengths are real; the Spotify popularity, the places in BestEverAlbums and the
 * owner's ranking are EXAMPLE numbers, made up, and the screen says so. One album was never ranked by the owner and one track has no
 * popularity, so a source shows what it does with a track that has no data. Pure data.
 */

/** [title, length m:ss, Spotify popularity | null, the owner's place | null, the place in BestEverAlbums | null] */
type SampleTrack = readonly [string, string, number | null, number | null, number | null]

interface SampleDisc { id: string; name: string; year: number; tracks: readonly SampleTrack[] }

export const SAMPLE_NAME = 'Radiohead · 1995–2000'

const SERIES: readonly SampleDisc[] = [
    {
        id: 'bends', name: 'The Bends', year: 1995, tracks: [
            ['Planet Telex', '4:19', 52, null, 8], ['The Bends', '4:06', 55, null, 7], ['High and Dry', '4:17', 80, 3, 4], ['Fake Plastic Trees', '4:50', 79, 2, 2],
            ['Bones', '3:09', 48, null, 11], ['(Nice Dream)', '3:53', 50, null, 9], ['Just', '3:54', 72, 4, 3], ['My Iron Lung', '4:36', 56, null, 6],
            ['Bullet Proof..I Wish I Was', '3:28', 51, 5, 10], ['Black Star', '4:07', 58, null, 5], ['Sulk', '3:42', 46, null, 12], ['Street Spirit (Fade Out)', '4:12', 74, 1, 1],
        ],
    },
    {
        id: 'okc', name: 'OK Computer', year: 1997, tracks: [
            ['Airbag', '4:44', 62, 5, 5], ['Paranoid Android', '6:23', 74, 1, 1], ['Subterranean Homesick Alien', '4:27', 58, 9, 9], ['Exit Music (For a Film)', '4:24', 70, 3, 4],
            ['Let Down', '4:59', 76, 2, 3], ['Karma Police', '4:21', 82, 4, 2], ['Fitter Happier', '1:57', 45, 12, 12], ['Electioneering', '3:50', 50, 11, 11],
            ['Climbing Up the Walls', '4:45', 55, 7, 7], ['No Surprises', '3:48', 80, 6, 6], ['Lucky', '4:19', 56, 8, 8], ['The Tourist', '5:24', 54, 10, 10],
        ],
    },
    {
        id: 'kida', name: 'Kid A', year: 2000, tracks: [
            ['Everything in Its Right Place', '4:11', 75, null, 2], ['Kid A', '4:44', 55, null, 6], ['The National Anthem', '5:51', 62, null, 3], ['How to Disappear Completely', '5:56', 66, null, 1],
            ['Treefingers', '3:42', null, null, 10], ['Optimistic', '5:15', 53, null, 7], ['In Limbo', '3:31', 51, null, 8], ['Idioteque', '5:09', 68, null, 4],
            ['Morning Bell', '4:35', 50, null, 9], ['Motion Picture Soundtrack', '7:01', 52, null, 5],
        ],
    },
]

const secondsOf = (length: string): number => {
    const [minutes, seconds] = length.split(':').map(Number)
    return minutes * 60 + seconds
}

export interface SampleAlbumTrack {
    id: string; title: string; position: number; duration: number; length: string
    spotifyPopularity?: number; acclaimRank?: number; rating?: number; acclaimScore?: number
}

/** A sample album as the reading of the signals takes an album (public/js/ranking/trackSignals.js). */
export interface SampleAlbum {
    id: string; title: string; artist: string; year: number
    tracks: SampleAlbumTrack[]
    userRanking: Array<{ trackTitle: string; userRank: number }>
}

/** The example rating and score of a place in BestEverAlbums: 95 for the first, three less for each place after. */
const ratingOf = (place: number): number => 95 - 3 * (place - 1)

function albumOf(disc: SampleDisc): SampleAlbum {
    return {
        id: disc.id, title: disc.name, artist: 'Radiohead', year: disc.year,
        tracks: disc.tracks.map(([title, length, popularity, , acclaim], index) => ({
            id: `${disc.id}-${index + 1}`, title, position: index + 1, duration: secondsOf(length), length,
            ...(popularity === null ? {} : { spotifyPopularity: popularity }),
            ...(acclaim === null ? {} : { acclaimRank: acclaim, rating: ratingOf(acclaim), acclaimScore: ratingOf(acclaim) }),
        })),
        userRanking: disc.tracks.flatMap(([title, , , own]) => (own === null ? [] : [{ trackTitle: title, userRank: own }])),
    }
}

/** The sample series: three albums, in the order of their years. */
export const SAMPLE_ALBUMS: readonly SampleAlbum[] = SERIES.map(albumOf)
