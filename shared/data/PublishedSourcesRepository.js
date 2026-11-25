/**
 * PublishedSourcesRepository - the owner's ranking sources in the published content (F99, REQ-03, REQ-04; ADR-0025): how the
 * Painel saves them. THE ONE PLACE that knows how they are saved:
 *
 *   published/sources      { _schemaVersion, rev, sources: { id: { name, version, definition } } }
 *                          (the shape and the reading: shared/content/rankingSources.js)
 *   cmsWork/save_sources   { _schemaVersion, doc, rev, keys, updatedBy, updatedAt } - who saved, when, and which source
 *
 * A file of its own, because only the Painel saves; the site READS the document with `readSources`, asked for only when a
 * recipe on the screen uses an own source (ADR-0025, the quota). The database's rules list the document `sources`
 * (firestore.rules, validSources); the owner publishes the rules by hand: until the published rules have those lines a save
 * is refused, and the Painel says so.
 */
import { buildSourceSave, SOURCES_SCHEMA_VERSION } from '../content/rankingSources.js'
import { PublishedContentRepository, PUBLISHED, CMS_WORK } from './PublishedContentRepository.js'

/** The document of the owner's ranking sources. */
export const SOURCES_ID = 'sources'

export class PublishedSourcesRepository extends PublishedContentRepository {
    /** @returns {Promise<{ exists: false } | { exists: true, data: Object }>} */
    async readSources() {
        return this.read(PUBLISHED, SOURCES_ID)
    }

    /**
     * The Painel's save of ONE source, in one transaction: the document with that source added (no `id`) or written again
     * (its version plus one), `rev` = the stored one + 1; and in cmsWork who saved and when. Every other stored source
     * stays as it is. A source the validator refuses throws before anything is written.
     * @param {{ id?: string|null, name: { pt?: string, en?: string }, definition: unknown, updatedBy: string }} save
     * @returns {Promise<{ status: 'saved', rev: number, id: string, version: number, stored: Object }>}
     */
    async saveSource({ id = null, name, definition, updatedBy }) {
        if (typeof updatedBy !== 'string' || updatedBy === '') throw new Error('PublishedSourcesRepository.saveSource: updatedBy (who saves) is missing')
        // checked before the database is asked: a refused source never opens a transaction
        buildSourceSave(null, { name, definition })
        this.need('runTransaction', 'serverTimestamp')
        const { store } = this
        const ref = store.doc(store.db, PUBLISHED, SOURCES_ID)
        const workRef = store.doc(store.db, CMS_WORK, `save_${SOURCES_ID}`)
        return store.runTransaction(store.db, async (transaction) => {
            const snapshot = await transaction.get(ref)
            const live = snapshot.exists() ? snapshot.data() : null
            const built = buildSourceSave(live, { id, name, definition })
            transaction.set(ref, built.data)
            transaction.set(workRef, {
                _schemaVersion: SOURCES_SCHEMA_VERSION, doc: SOURCES_ID, rev: built.data.rev, keys: [built.id], updatedBy, updatedAt: store.serverTimestamp()
            })
            return { status: 'saved', rev: built.data.rev, id: built.id, version: built.version, stored: built.data }
        })
    }
}
