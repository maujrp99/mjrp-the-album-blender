/**
 * publishedRecipes - the site's side of the recipes of the blend, for the Painel (F92, REQ-02; ADR-0024): the core's
 * PublishedRecipesRepository on the store the Painel's save already has (publishedContentWriter.js). Asked for only by the Painel: no visitor
 * downloads this file.
 */
import { PublishedRecipesRepository } from '@shared/data/PublishedRecipesRepository.js'
import { publishedContentWriter } from './publishedContent.js'

/** @returns {Promise<PublishedRecipesRepository>} the repository that reads and saves `published/recipes` */
export async function publishedRecipes() {
    const writer = await publishedContentWriter()
    return new PublishedRecipesRepository(writer.store)
}
