/**
 * MusicKitCatalog.js
 * Handles catalog search and album details fetching.
 */

import { musicKitAuth } from './MusicKitAuth.js';
import { namedError } from './musicKitErrors.js';

/** The stores a song id kept by a series may have come from, other than the account's: the browser's, the US one (F136). */
const otherStores = (storefront) => [...new Set([musicKitAuth.getBrowserStorefront(), 'us'])].filter(other => other && other !== storefront);

/** A 404 of the catalog: that store has no such song. */
const isAbsent = (error) => /404/.test(String(error?.status ?? error?.response?.status ?? error?.message ?? ''));

/** The ISRC of a song id in one store; null when that store does not have it. */
async function isrcIn(music, storefront, id) {
    try {
        const result = await music.api.music(`/v1/catalog/${storefront}/songs`, { ids: id });
        return result.data?.data?.[0]?.attributes?.isrc || null;
    } catch (error) {
        if (isAbsent(error)) return null;
        throw error;
    }
}

/** How many songs one catalog ask may name (Apple Music takes up to 300 ids). */
const SONGS_PER_ASK = 300;

class MusicKitCatalog {
    /**
     * Search for albums in Apple Music catalog
     * @param {string} artist - Artist name
     * @param {string} album - Album title
     * @param {number} limit - Max results
     * @returns {Promise<Array>} Album results
     */
    async searchAlbums(artist, album, limit = 10) {
        const music = await musicKitAuth.init();
        const query = album ? `${artist} ${album}` : artist;
        const storefront = musicKitAuth.getStorefront();

        try {
            const result = await music.api.music(`/v1/catalog/${storefront}/search`, {
                term: query,
                types: 'albums',
                limit: limit
            });

            let albums = result.data?.results?.albums?.data || [];
            return this._rankAndFilterAlbums(albums, album || query);
        } catch (error) {
            console.error('[MusicKit] Search failed:', error);
            throw error;
        }
    }

    _rankAndFilterAlbums(albums, query) {
        const targetName = query.toLowerCase().trim();
        const wantsDeluxe = targetName.includes('deluxe') || targetName.includes('edition') || targetName.includes('expanded');
        const wantsLive = targetName.includes('live') || targetName.includes('concert');

        // Score each album
        return albums.map(a => {
            const name = a.attributes?.name?.toLowerCase() || '';
            let score = 0;

            // Exact match (ignoring case)
            if (name === targetName) score += 100;

            // Penalties for unwanted editions
            if (!wantsDeluxe) {
                if (name.includes('deluxe')) score -= 50;
                if (name.includes('expanded')) score -= 30;
                if (name.includes('edition') && !name.includes('standard')) score -= 20;
                if (name.includes('remaster')) score -= 10;
            }

            if (!wantsLive && (name.includes('live') || name.includes(' in concert'))) {
                score -= 100;
            }

            return { album: a, score };
        })
            .sort((a, b) => b.score - a.score)
            .map(wrapper => wrapper.album);
    }

    /**
     * Get full album details including tracks
     * @param {string} appleAlbumId - Apple Music Album ID
     * @returns {Promise<Object>} Full album object with tracks
     */
    async getAlbumDetails(appleAlbumId) {
        const music = await musicKitAuth.init();
        const storefront = musicKitAuth.getStorefront();

        try {
            const result = await music.api.music(
                `/v1/catalog/${storefront}/albums/${appleAlbumId}`,
                {
                    include: 'tracks'
                }
            );

            const album = result.data?.data?.[0];
            if (!album) return null;

            // Map tracks to a clean format
            const rawTracks = album.relationships?.tracks?.data || [];
            const tracks = rawTracks.map((t, idx) => ({
                title: t.attributes?.name,
                duration: Math.round((t.attributes?.durationInMillis || 0) / 1000),
                isrc: t.attributes?.isrc,
                trackNumber: t.attributes?.trackNumber || (idx + 1),
                discNumber: t.attributes?.discNumber || 1,
                previewUrl: t.attributes?.previews?.[0]?.url,
                artist: t.attributes?.artistName,
                id: t.id,
                appleMusicId: t.id
            }));

            return {
                id: album.id,
                title: album.attributes?.name,
                artist: album.attributes?.artistName,
                artworkTemplate: this.extractArtworkTemplate(album.attributes?.artwork),
                releaseDate: album.attributes?.releaseDate,
                year: album.attributes?.releaseDate?.split('-')[0],
                tracks: tracks,
                url: album.attributes?.url,
                isLive: album.attributes?.name?.toLowerCase().includes('live') ||
                    album.attributes?.name?.toLowerCase().includes(' in concert'),
                recordLabel: album.attributes?.recordLabel
            };

        } catch (error) {
            console.error(`[MusicKit] Get Album Details failed for ${appleAlbumId}:`, error);
            throw error;
        }
    }


    /**
     * Get artist's albums (official discography)
     */
    async getArtistAlbums(artistName) {
        const music = await musicKitAuth.init();
        const storefront = musicKitAuth.getStorefront();

        try {
            // First, find the artist
            const artistSearch = await music.api.music(`/v1/catalog/${storefront}/search`, {
                term: artistName,
                types: 'artists',
                limit: 1
            });

            const artists = artistSearch.data?.results?.artists?.data;
            if (!artists || artists.length === 0) {
                console.warn(`[MusicKit] Artist not found: ${artistName}`);
                return [];
            }

            const artistId = artists[0].id;

            // Then get their albums (paginate to get ALL)
            let allAlbums = [];
            let offset = 0;
            const limit = 100;
            let hasMore = true;

            console.log(`[MusicKit] Fetching full discography for ${artistName}...`);

            while (hasMore) {
                try {
                    const albumsResult = await music.api.music(
                        `/v1/catalog/${storefront}/artists/${artistId}/albums`,
                        { limit, offset }
                    );

                    const page = albumsResult.data?.data || [];
                    allAlbums = allAlbums.concat(page);

                    if (page.length < limit) {
                        hasMore = false;
                    } else {
                        offset += limit;
                        if (offset > 2000) hasMore = false; // Safety cap bumped to 2000 (Fix #157)
                    }
                } catch (err) {
                    // Apple Music API returns 404 when offset >= total count
                    if (err.response?.status === 404 || err.status === 404 || err.message?.includes('404')) {
                        console.log(`[MusicKit] Pagination reached end (404) at offset ${offset}`);
                        hasMore = false;
                    } else {
                        throw err; // Re-throw generic errors
                    }
                }
            }

            // Note: albumType removed - ARCH-18 AlbumSearchService._processDiscography handles classification
            return allAlbums.map(album => this._toCatalogAlbum(album));
        } catch (error) {
            console.error('[MusicKit] Get artist albums failed:', error);
            throw error;
        }
    }

    /**
     * The albums whose name matches a text, from any artist (F115): the catalog's own search, the closest first.
     * @param {string} title - the name of the album, as the person typed it
     * @param {number} [limit] - the catalog gives at most 25 albums per search
     * @returns {Promise<Array>} catalog albums in the shape of getArtistAlbums (may be empty)
     */
    async searchAlbumsByTitle(title, limit = 25) {
        const albums = await this.searchAlbums(title, '', limit);
        return albums.map(album => this._toCatalogAlbum(album));
    }

    /** One album of the catalog in the shape the album search classifies: the raw flags kept for the classifier. */
    _toCatalogAlbum(album) {
        const attributes = album.attributes || {};
        return {
            appleMusicId: album.id,
            title: attributes.name,
            artist: attributes.artistName,
            year: attributes.releaseDate ? attributes.releaseDate.split('-')[0] : null,
            artworkTemplate: this.extractArtworkTemplate(attributes.artwork),
            trackCount: attributes.trackCount,
            // Preserve raw flags for downstream classification
            isSingle: attributes.isSingle || false,
            isCompilation: attributes.isCompilation || false,
            resultUrl: attributes.url,
            releaseDate: attributes.releaseDate,
            raw: album
        };
    }

    /**
     * Search for a track by title and artist.
     * @returns {Promise<Object|null>} the track; null ONLY when Apple Music answered and has none
     * @throws when the search could not be made (F98): a failure is never answered as «none». A refusal of Apple Music
     *         (401, 403, no subscription) is thrown with its name (AppleMusicRefusedError).
     */
    async findTrack(title, artist) {
        const music = await musicKitAuth.init();
        const storefront = musicKitAuth.getStorefront();

        try {
            const result = await music.api.music(`/v1/catalog/${storefront}/search`, {
                term: `${title} ${artist}`,
                types: 'songs',
                limit: 5
            });

            const tracks = result.data?.results?.songs?.data || [];
            return tracks[0] || null;
        } catch (error) {
            console.error('[MusicKit] Track search failed:', error);
            throw namedError(error);
        }
    }

    /**
     * Find a track, searching with the name of its album first. Three answers (F98, UAT-307):
     *   the track   found
     *   null        the catalogue has none: Apple Music answered both searches and had nothing
     *   a throw     it could not be checked: a search failed (network, 5xx, 401/403...). Never answered as «none».
     */
    async findTrackFromAlbum(title, artist, albumName, isLiveAlbum = false) {
        const music = await musicKitAuth.init();
        const storefront = musicKitAuth.getStorefront();

        console.log(`[MusicKit] Searching: "${title}" by ${artist} from "${albumName}"`);

        let tracks;
        try {
            // Search with album name for better precision
            const result = await music.api.music(`/v1/catalog/${storefront}/search`, {
                term: `${title} ${artist} ${albumName}`,
                types: 'songs',
                limit: 20
            });
            tracks = result.data?.results?.songs?.data || [];
        } catch (error) {
            console.error('[MusicKit] findTrackFromAlbum failed:', error);
            throw namedError(error);
        }

        if (tracks.length === 0) {
            return this.findTrack(title, artist);
        }

        // The live takes are left out unless the album is live; the first of what is left, else the first found
        const ranked = tracks.filter(track => {
            const trackName = (track.attributes?.name || '').toLowerCase();
            if (!isLiveAlbum) {
                if (trackName.includes('(live)') || trackName.includes(' - live')) return false;
            }
            return true;
        });

        return ranked[0] || tracks[0];
    }

    /**
     * Which of these catalog songs the person's store sells (F136): the ids the storefront of the account answers with
     * something to play. An id of another store (the album was found in the US store, the account is Brazilian) is left out.
     * @param {string[]} ids - catalog song ids
     * @returns {Promise<Set<string>>}
     * @throws when the check could not be made; a refusal of Apple Music is thrown with its name
     */
    async availableSongs(ids) {
        const music = await musicKitAuth.init();
        const storefront = musicKitAuth.getStorefront();
        const available = new Set();
        const unique = [...new Set(ids.map(String))];
        try {
            for (let at = 0; at < unique.length; at += SONGS_PER_ASK) {
                const result = await music.api.music(`/v1/catalog/${storefront}/songs`, { ids: unique.slice(at, at + SONGS_PER_ASK).join(',') });
                for (const song of result.data?.data || []) {
                    if (song?.id && song.attributes?.playParams) available.add(String(song.id));
                }
            }
        } catch (error) {
            throw namedError(error);
        }
        return available;
    }

    /**
     * The song of the person's store that is the same recording (F136): by its ISRC, the code of the recording, which is the
     * same in every store. With no ISRC, it is read from the stores the id may have come from (the browser's, the US one).
     * @param {{ appleMusicId?: string|null, isrc?: string|null }} track
     * @returns {Promise<Object|null>} the song; null when the store has no such recording
     * @throws when the search could not be made; a refusal of Apple Music is thrown with its name
     */
    async sameRecordingInStore({ appleMusicId, isrc }) {
        const music = await musicKitAuth.init();
        const storefront = musicKitAuth.getStorefront();
        try {
            const code = isrc || (appleMusicId ? await this._isrcElsewhere(music, String(appleMusicId), storefront) : null);
            if (!code) return null;
            const result = await music.api.music(`/v1/catalog/${storefront}/songs`, { 'filter[isrc]': code });
            const songs = (result.data?.data || []).filter(song => song.attributes?.playParams);
            return songs[0] || null;
        } catch (error) {
            throw namedError(error);
        }
    }

    /** The ISRC of a song id as another store knows it; null when none of them has it. */
    async _isrcElsewhere(music, id, storefront) {
        for (const other of otherStores(storefront)) {
            const code = await isrcIn(music, other, id);
            if (code) return code;
        }
        return null;
    }

    // _classifyAlbumType() REMOVED - Sprint 17.75-B (ARCH-18)
    // Classification now handled by AlbumTypeClassifier in AlbumSearchService._processDiscography()

    extractArtworkTemplate(artwork) {
        if (!artwork || !artwork.url) return null;
        return artwork.url;
    }

    getArtworkUrl(template, size = 500) {
        if (!template) return null;
        return template.replace('{w}', size).replace('{h}', size);
    }
}

export const musicKitCatalog = new MusicKitCatalog();
