/**
 * The repository of the identity of the app for the Painel (F100; UAT-335): the same store as the published content, with the
 * save in one transaction. Asked for only by the Painel (services/content/adminIdentity.js), never by a visitor.
 */
import { PublishedIdentityRepository } from '@shared/data/PublishedIdentityRepository.js'
import { publishedContentWriter } from './publishedContent.js'

export async function publishedIdentityWriter() {
    const writer = await publishedContentWriter()
    return new PublishedIdentityRepository(writer.store)
}
