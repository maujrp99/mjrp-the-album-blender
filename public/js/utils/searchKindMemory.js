/**
 * searchKindMemory - which side of the album picker the person used last, Artist or Album (F114): the picker opens on it the next time,
 * on the Start screen and in the window to edit a series. Kept in this browser only; a browser that keeps nothing opens on Artist.
 */
import { SearchKind } from '../models/scanState.js'

const KEY = 'mjrp.albumPicker.searchKind'

/** @returns {string} the side remembered (one of SearchKind), Artist when none is */
export function rememberedSearchKind() {
    try {
        return globalThis.localStorage?.getItem(KEY) === SearchKind.ALBUM ? SearchKind.ALBUM : SearchKind.ARTIST
    } catch {
        return SearchKind.ARTIST
    }
}

/** Remembers the side the person chose. A browser that refuses to keep it loses nothing else. */
export function rememberSearchKind(kind) {
    try {
        globalThis.localStorage?.setItem(KEY, kind === SearchKind.ALBUM ? SearchKind.ALBUM : SearchKind.ARTIST)
    } catch {
        // nothing kept: the next visit opens on Artist
    }
}
