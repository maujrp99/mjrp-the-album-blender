/**
 * What the playlists screen says of a playlist, in words (F83 wave 2): pure, data in and text out; every word is a key of the
 * dictionary (area `playlists`). The names of the old helpers (components/playlists/PhonePlaylists.js) are kept, with the same
 * results in English.
 */
import { t, tPlural } from '../../i18n/t.js'
import { minutes } from '../saved-playlists/listText'
import type { RowTrack } from '../../ui/TrackRow'
import type { Playlist } from './types'
import { titleWithoutEditionNotes } from '../../models/askedAlbum.js'

/** The name a playlist is shown by. */
export const playlistNameOf = (playlist: Playlist | undefined, index: number): string => playlist?.title || playlist?.name || `Playlist ${index + 1}`

const secondsOf = (tracks: Playlist['tracks'] = []): number => tracks.reduce((sum, track) => sum + (track?.duration || 0), 0)

/** «14 tracks · 58 min» */
export function playlistSummary(playlist: Playlist | undefined): string {
    const tracks = playlist?.tracks || []
    return t('playlists.summary.line', { tracks: tPlural('playlists.summary.tracks', tracks.length, { count: tracks.length }), duration: minutes(secondsOf(tracks)) })
}

/** The open playlist on the phone: the one asked for, kept inside the set. */
export const activeIndexOf = (count: number, asked: number): number => Math.min(Math.max(Number(asked) || 0, 0), Math.max(count - 1, 0))

/** The recipe the playlists on screen were generated with: each generated playlist carries it (and it is saved with the batch). */
export function generatedWithOf(playlists: Playlist[]): Playlist['_meta'] | null {
    const meta = playlists.find(playlist => playlist?._meta?.algorithmId)?._meta
    return meta ? { ...meta } : null
}

/** What the screen reads of an album of the series to say where a track came from (F107). */
export interface TrackAlbum { id?: string; title?: string; year?: number | string | null }

const sameText = (a: unknown, b: unknown): boolean => typeof a === 'string' && typeof b === 'string' && a.trim().toLowerCase() === b.trim().toLowerCase()

/** The album a track names when it knows none («Unknown Album», models/Track.js): not a name to show. */
const nameOf = (value: unknown): string => (typeof value === 'string' && value.trim() && value.trim() !== 'Unknown Album' ? value.trim() : '')

/** The title without its edition notes: «Lovehunter (Bonus Track Version)» and «Lovehunter» are the same album here (F135). */
const plainTitle = (value: unknown): string => (typeof value === 'string' ? titleWithoutEditionNotes(value) : '')

/**
 * The album of the series a track came from: by the id the blend marked the track with, else by the title, else by the title
 * without its edition notes (the series may store «Lovehunter» and the track carry the edition Apple Music gave, F135).
 */
function albumOf(track: RowTrack, albums: readonly TrackAlbum[]): TrackAlbum | undefined {
    const origin = track.originAlbumId ?? track._originAlbumId
    const marked = origin ? albums.find(one => one?.id === origin) : undefined
    return marked
        ?? albums.find(one => sameText(one?.title, track.album))
        ?? albums.find(one => sameText(plainTitle(one?.title), plainTitle(track.album)))
}

/** The year of an album, when it is known (a number above zero). */
function yearOf(album: TrackAlbum | undefined): number {
    const year = Number(album?.year)
    return Number.isFinite(year) && year > 0 ? year : 0
}

/**
 * «Jailbreak · 1976»: the album a track came from and its year (F107, REQ-01). The album is the one the track carries, the year the
 * one of that album among the albums already loaded for the series (by the id the blend marked the track with, else by the title);
 * without a known year only the album, without a known album nothing.
 */
export function albumLineOf(track: RowTrack | undefined, albums: readonly TrackAlbum[] = []): string {
    const album = albumOf(track ?? {}, albums)
    const title = nameOf(track?.album) || nameOf(album?.title)
    const year = yearOf(album)
    return title && year ? `${title} · ${year}` : title
}
