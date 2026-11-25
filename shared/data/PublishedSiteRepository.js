/**
 * The switches of the features in the published content, as the Painel saves them (F93, REQ-01; ADR-0024).
 *
 *   published/site     { _schemaVersion, rev, switches: { id: true|false }, previous } - everybody reads it (the site, the server)
 *   cmsWork/save_site  { _schemaVersion, doc, rev, keys, updatedBy, updatedAt } - who saved, when and which keys; the administrator only
 *
 * A save is one transaction over the live document: a key that already has the value asked changes nothing, another rev
 * than the one loaded is a conflict (the caller shows the live one), anything else is written with the next rev. The one
 * check is shared/content/switches.js; the rules of the database check the same closed list (firestore.rules, validSite).
 */
import { SITE_ID, SITE_SCHEMA_VERSION, buildSwitchesSave, validateSwitches } from '../content/switches.js'
import { PublishedContentRepository, PUBLISHED, CMS_WORK } from './PublishedContentRepository.js'

const switchesOf = (live) => validateSwitches(live?.switches ?? {}).values

export class PublishedSiteRepository extends PublishedContentRepository {
    /**
     * @param {{ loadedRev: number, switches: Object<string, boolean>, updatedBy: string }} save - only the keys to set
     * @returns {Promise<{ status: 'saved'|'unchanged'|'conflict', rev: number, switches: Object<string, boolean> }>} `switches` is what is live after it
     */
    async saveSwitches({ loadedRev, switches, updatedBy }) {
        if (typeof updatedBy !== 'string' || updatedBy === '') throw new Error('PublishedSiteRepository.saveSwitches: updatedBy (who saves) is missing')
        this.need('runTransaction', 'serverTimestamp')
        const { store } = this
        const ref = store.doc(store.db, PUBLISHED, SITE_ID)
        const workRef = store.doc(store.db, CMS_WORK, `save_${SITE_ID}`)
        return store.runTransaction(store.db, async (transaction) => {
            const snapshot = await transaction.get(ref)
            const live = snapshot.exists() ? snapshot.data() : null
            const liveRev = Number.isInteger(live?.rev) ? live.rev : 0
            const { data, changed } = buildSwitchesSave(live, switches)
            if (changed.length === 0) return { status: 'unchanged', rev: liveRev, switches: switchesOf(live) }
            if (liveRev !== loadedRev) return { status: 'conflict', rev: liveRev, switches: switchesOf(live) }
            transaction.set(ref, data)
            transaction.set(workRef, { _schemaVersion: SITE_SCHEMA_VERSION, doc: SITE_ID, rev: data.rev, keys: changed, updatedBy, updatedAt: store.serverTimestamp() })
            return { status: 'saved', rev: data.rev, switches: data.switches }
        })
    }
}
