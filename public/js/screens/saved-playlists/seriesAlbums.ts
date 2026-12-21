/**
 * The albums of a series as the saved playlists read them to say where each track came from (F135, as the playlists screen does
 * since F107): the albums already loaded for the series, then what the series itself stores of each album it asks for (title,
 * year, Apple Music id). Nothing is asked of the network: an album the list does not know leaves the line with the album alone.
 */
import { albumsStore } from '../../stores/albums.js'
import type { TrackAlbum } from '../playlists/text'

interface StoredQuery { title?: unknown; year?: unknown; appleMusicId?: unknown; id?: unknown }

/** One album the series stores, as the line reads it; a query stored as plain text («Artist - Title») has no year to give. */
function fromQuery(query: unknown): TrackAlbum | null {
    if (!query || typeof query !== 'object') return null
    const { title, year, appleMusicId, id } = query as StoredQuery
    if (typeof title !== 'string' || !title.trim()) return null
    const known = appleMusicId ?? id
    return { id: known == null ? undefined : String(known), title, year: typeof year === 'number' || typeof year === 'string' ? year : null }
}

/**
 * @param seriesId - the series of the saved playlists
 * @param albumQueries - what the series stores of its albums (series.albumQueries)
 */
export function seriesAlbumsOf(seriesId: string | undefined, albumQueries: readonly unknown[] = []): readonly TrackAlbum[] {
    const loaded = (seriesId ? albumsStore.getAlbumsForSeries(seriesId) : []) as TrackAlbum[]
    const stored = albumQueries.map(fromQuery).filter((album): album is TrackAlbum => album !== null)
    return [...loaded, ...stored]
}
