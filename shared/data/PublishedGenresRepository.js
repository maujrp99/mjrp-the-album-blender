/**
 * The map of genres in the published content (F120, S-93): how the Painel reads and saves it.
 *
 *   published/genres     { _schemaVersion, rev, map } - everybody reads it (shared/content/genres.js)
 *   cmsWork/save_genres  { _schemaVersion, doc, rev, keys, updatedBy, updatedAt } - who saved, when and which parts; the administrator only
 *
 * A save is one transaction over the live document: the same map changes nothing, another rev than the one loaded is a conflict
 * (the caller shows the live one), anything else is written with the next rev. The database's rules list the document `genres`
 * (firestore.rules, validGenres); the owner publishes the rules by hand: until the published rules have those lines a save is
 * refused, and the Painel says so.
 */
import { GENRE_MAP } from '../content/genreMap.js'
import { GENRES_ID, GENRES_SCHEMA_VERSION, buildGenresSave, readGenresDocument, sameGenreMap, validateGenreMap } from '../content/genres.js'
import { PublishedContentRepository, PUBLISHED, CMS_WORK } from './PublishedContentRepository.js'

export class PublishedGenresRepository extends PublishedContentRepository {
    /** The published map. @returns {Promise<{ exists: false } | { exists: true, data: Object }>} */
    async readGenres() {
        return this.read(PUBLISHED, GENRES_ID)
    }

    /**
     * @param {{ loadedRev: number, map: Object, updatedBy: string }} save
     * @returns {Promise<{ status: 'saved'|'unchanged'|'conflict', rev: number, map: Object|null }>} on a conflict, `map` is the live one (null when it cannot be read)
     */
    async saveGenres({ loadedRev, map, updatedBy }) {
        if (typeof updatedBy !== 'string' || updatedBy === '') throw new Error('PublishedGenresRepository.saveGenres: updatedBy (who saves) is missing')
        const checked = validateGenreMap(map)
        if (!checked.ok) throw new Error(`PublishedGenresRepository.saveGenres: the map does not pass the check (${checked.reason} at ${checked.where})`)
        this.need('runTransaction', 'serverTimestamp')
        const { store } = this
        const ref = store.doc(store.db, PUBLISHED, GENRES_ID)
        const workRef = store.doc(store.db, CMS_WORK, `save_${GENRES_ID}`)
        return store.runTransaction(store.db, async (transaction) => {
            const snapshot = await transaction.get(ref)
            const live = snapshot.exists() ? snapshot.data() : null
            const read = readGenresDocument(live)
            const liveRev = Number.isInteger(live?.rev) ? live.rev : 0
            if (read.ok && sameGenreMap(read.value, checked.value)) return { status: 'unchanged', rev: liveRev, map: read.value }
            if (liveRev !== loadedRev) return { status: 'conflict', rev: liveRev, map: read.ok ? read.value : null }
            const { data, changed } = buildGenresSave(live, checked.value, GENRE_MAP)
            transaction.set(ref, data)
            transaction.set(workRef, { _schemaVersion: GENRES_SCHEMA_VERSION, doc: GENRES_ID, rev: data.rev, keys: changed, updatedBy, updatedAt: store.serverTimestamp() })
            return { status: 'saved', rev: data.rev, map: checked.value }
        })
    }
}
