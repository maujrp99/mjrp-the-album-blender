/**
 * MusicKitService (Facade)
 * 
 * Facade for Apple MusicKit integration.
 * Delegates to modular services (Sprint 17 Refactor).
 * Internal Logic moved to /musickit/ modules.
 * 
 * @see https://developer.apple.com/documentation/musickitjs
 */

import { musicKitAuth } from './musickit/MusicKitAuth.js';
import { musicKitCatalog } from './musickit/MusicKitCatalog.js';
import { musicKitLibrary } from './musickit/MusicKitLibrary.js';

class MusicKitService {
    // =========================================
    // AUTHENTICATION & INITIALIZATION
    // =========================================

    async init() {
        return musicKitAuth.init();
    }

    getBrowserStorefront() {
        return musicKitAuth.getBrowserStorefront();
    }

    _getStorefront() {
        return musicKitAuth.getStorefront();
    }

    async authorize() {
        return musicKitAuth.authorize();
    }

    async authorizeAndValidate() {
        return musicKitAuth.authorizeAndValidate();
    }

    /** Whether the person has authorized Apple Music (the menu shows it, F88). */
    isAuthorized() {
        return musicKitAuth.isConnected();
    }

    /** Whether the person authorized Apple Music on an earlier visit too; starts MusicKit (the menu asks when it opens). */
    async checkAuthorization() {
        return musicKitAuth.checkConnection();
    }

    async unauthorize() {
        return musicKitAuth.unauthorize();
    }

    isReady() {
        return musicKitAuth.isReady();
    }

    // =========================================
    // CATALOG SEARCH & DETAILS
    // =========================================

    async searchAlbums(artist, album, limit) {
        return musicKitCatalog.searchAlbums(artist, album, limit);
    }

    async getAlbumDetails(appleAlbumId) {
        return musicKitCatalog.getAlbumDetails(appleAlbumId);
    }

    async getArtistAlbums(artistName) {
        return musicKitCatalog.getArtistAlbums(artistName);
    }

    async searchAlbumsByTitle(title, limit) {
        return musicKitCatalog.searchAlbumsByTitle(title, limit);
    }

    async findTrack(title, artist) {
        return musicKitCatalog.findTrack(title, artist);
    }

    async findTrackFromAlbum(title, artist, albumName, isLiveAlbum) {
        return musicKitCatalog.findTrackFromAlbum(title, artist, albumName, isLiveAlbum);
    }

    /** The ids of these songs that the person's store sells (F136). */
    async availableSongs(ids) {
        return musicKitCatalog.availableSongs(ids);
    }

    /** The same recording in the person's store, by its ISRC (F136). */
    async sameRecordingInStore(track) {
        return musicKitCatalog.sameRecordingInStore(track);
    }

    /** The region every catalog call uses: the account's once authorized (F136). */
    getStorefront() {
        return musicKitAuth.getStorefront();
    }

    extractArtworkTemplate(artwork) {
        return musicKitCatalog.extractArtworkTemplate(artwork);
    }

    getArtworkUrl(template, size) {
        return musicKitCatalog.getArtworkUrl(template, size);
    }

    // =========================================
    // LIBRARY MANAGEMENT
    // =========================================

    async createPlaylist(name, trackIds) {
        return musicKitLibrary.createPlaylist(name, trackIds);
    }

    async listFolders() {
        return musicKitLibrary.listFolders();
    }

    async createOrGetFolder(folderName) {
        return musicKitLibrary.createOrGetFolder(folderName);
    }

    async createPlaylistInFolder(name, trackIds, folderId) {
        return musicKitLibrary.createPlaylistInFolder(name, trackIds, folderId);
    }
}

// Singleton instance
export const musicKitService = new MusicKitService();
