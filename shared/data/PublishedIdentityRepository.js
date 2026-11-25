/**
 * The identity of the app in the published content (F100; UAT-335): the order of the menu, the titles of the tabs of the entry
 * page and of the Painel, the icon and the mark the owner sent.
 *
 *   published/identity     { _schemaVersion, rev, order, entryTitle, panelTitle, icon, mark } - everybody reads it
 *   cmsWork/save_identity  { _schemaVersion, doc, rev, keys, updatedBy, updatedAt } - who saved, when and which fields; the administrator only
 *
 * A save is one transaction over the live document: the same identity changes nothing, another rev than the one loaded is a
 * conflict (the caller shows the live one), anything else is written with the next rev. The check is shared/content/identity.js.
 */
import { IDENTITY_ID, IDENTITY_SCHEMA_VERSION, buildIdentitySave, readIdentityDocument, sameIdentity, validateIdentity } from '../content/identity.js'
import { PublishedContentRepository, PUBLISHED, CMS_WORK } from './PublishedContentRepository.js'

export class PublishedIdentityRepository extends PublishedContentRepository {
    /** The published identity. @returns {Promise<{ exists: false } | { exists: true, data: Object }>} */
    async readIdentity() {
        return this.read(PUBLISHED, IDENTITY_ID)
    }

    /**
     * @param {{ loadedRev: number, value: Object, updatedBy: string }} save
     * @returns {Promise<{ status: 'saved'|'unchanged'|'conflict', rev: number, value: Object|null }>} on a conflict, `value` is the live one (null when it cannot be read)
     */
    async saveIdentity({ loadedRev, value, updatedBy }) {
        if (typeof updatedBy !== 'string' || updatedBy === '') throw new Error('PublishedIdentityRepository.saveIdentity: updatedBy (who saves) is missing')
        const checked = validateIdentity(value)
        if (!checked.ok) throw new Error(`PublishedIdentityRepository.saveIdentity: the identity does not pass the check (${checked.reason})`)
        this.need('runTransaction', 'serverTimestamp')
        const { store } = this
        const ref = store.doc(store.db, PUBLISHED, IDENTITY_ID)
        const workRef = store.doc(store.db, CMS_WORK, `save_${IDENTITY_ID}`)
        return store.runTransaction(store.db, async (transaction) => {
            const snapshot = await transaction.get(ref)
            const live = snapshot.exists() ? snapshot.data() : null
            const read = readIdentityDocument(live)
            const liveRev = Number.isInteger(live?.rev) ? live.rev : 0
            if (read.ok && sameIdentity(read.value, checked.value)) return { status: 'unchanged', rev: liveRev, value: read.value }
            if (liveRev !== loadedRev) return { status: 'conflict', rev: liveRev, value: read.ok ? read.value : null }
            const { data, changed } = buildIdentitySave(live, checked.value)
            transaction.set(ref, data)
            transaction.set(workRef, { _schemaVersion: IDENTITY_SCHEMA_VERSION, doc: IDENTITY_ID, rev: data.rev, keys: changed, updatedBy, updatedAt: store.serverTimestamp() })
            return { status: 'saved', rev: data.rev, value: checked.value }
        })
    }
}
