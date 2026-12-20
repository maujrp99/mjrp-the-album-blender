/**
 * The repository of the map of genres for the Painel (F120, S-93): the same store as the published content, with the save in one
 * transaction. Asked for only by the Painel (services/content/adminGenres.js), never by a visitor.
 */
import { PublishedGenresRepository } from '@shared/data/PublishedGenresRepository.js'
import { publishedContentWriter } from './publishedContent.js'

export async function publishedGenresWriter() {
    const writer = await publishedContentWriter()
    return new PublishedGenresRepository(writer.store)
}
