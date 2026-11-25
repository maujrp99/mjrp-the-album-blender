/**
 * PublishedRecipesRepository - the recipes of the blend in the published content (F92, REQ-01, REQ-02, REQ-07; F82 REQ-08; ADR-0024): how
 * the Painel saves them. THE ONE PLACE that knows how they are saved:
 *
 *   published/recipes      { _schemaVersion, rev, order, recommended, recipes } (the shape and the rules: shared/content/recipes.js)
 *   cmsWork/save_recipes   { _schemaVersion, doc, rev, keys, previous, updatedBy, updatedAt } - who saved, when, and the earlier value of
 *                          what the save changed (the last save only). Only the administrator reads it: the public document carries nothing
 *                          but the recipes
 *
 * A file of its own, beside the crate's, because only the Painel uses it; the site READS the document with the repository everybody has
 * (PublishedContentRepository.readRecipes). The database's rules list the document `recipes` (firestore.rules, validRecipes); the owner
 * publishes the rules by hand: until the published rules have those lines a save may be refused, and the Painel says so.
 */
import { buildRecipesSave, readRecipesDocument, sameRecipes, RECIPES_SCHEMA_VERSION } from '../content/recipes.js'
import { PublishedContentRepository, PUBLISHED, CMS_WORK } from './PublishedContentRepository.js'

/** The document of the recipes of the blend. */
export const RECIPES_ID = 'recipes'

export class PublishedRecipesRepository extends PublishedContentRepository {
    /**
     * The Painel's save of the recipes, in one transaction: the document with `rev` = the one read + 1, and in cmsWork who saved, when, and
     * the earlier value of what changed. When another device saved different recipes in between, nothing is written and what is live comes
     * back. A recipe stored is never dropped (REQ-07): such a save throws.
     * @param {{ loadedRev: number, recipes: { order: string[], recommended: string, recipes: Object }, code: Object, updatedBy: string }} save
     * @returns {Promise<{ status: 'saved'|'unchanged'|'conflict', rev: number, stored: Object|null }>}
     */
    async saveRecipes({ loadedRev, recipes, code, updatedBy }) {
        if (typeof updatedBy !== 'string' || updatedBy === '') throw new Error('PublishedRecipesRepository.saveRecipes: updatedBy (who saves) is missing')
        const checked = readRecipesDocument({ _schemaVersion: RECIPES_SCHEMA_VERSION, rev: 0, ...recipes }, { code, whole: true })
        if (!checked.ok) throw new Error(`PublishedRecipesRepository.saveRecipes: the recipes do not pass the check (${checked.reason}${checked.id ? ` ${checked.id}` : ''})`)
        this.need('runTransaction', 'serverTimestamp')
        const { store } = this
        const ref = store.doc(store.db, PUBLISHED, RECIPES_ID)
        const workRef = store.doc(store.db, CMS_WORK, `save_${RECIPES_ID}`)
        return store.runTransaction(store.db, async (transaction) => {
            const snapshot = await transaction.get(ref)
            const live = snapshot.exists() ? snapshot.data() : null
            const liveRev = Number.isInteger(live?.rev) ? live.rev : 0
            if (live && sameRecipes(live, checked)) return { status: 'unchanged', rev: liveRev, stored: live }
            if (liveRev !== loadedRev) return { status: 'conflict', rev: liveRev, stored: live }
            const { data, previous, changed } = buildRecipesSave(live, checked)
            transaction.set(ref, data)
            transaction.set(workRef, {
                _schemaVersion: RECIPES_SCHEMA_VERSION, doc: RECIPES_ID, rev: data.rev, keys: changed, previous, updatedBy, updatedAt: store.serverTimestamp()
            })
            return { status: 'saved', rev: data.rev, stored: data }
        })
    }
}
