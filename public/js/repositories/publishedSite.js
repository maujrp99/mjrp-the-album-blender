/**
 * The repository of the switches of the features for the Painel (F93, REQ-01): the same store as the published content,
 * with the save in one transaction. Asked for only by the Painel (services/content/adminSwitches.js), never by a visitor.
 */
import { PublishedSiteRepository } from '@shared/data/PublishedSiteRepository.js'
import { publishedContentWriter } from './publishedContent.js'

export async function publishedSiteWriter() {
    const writer = await publishedContentWriter()
    return new PublishedSiteRepository(writer.store)
}
