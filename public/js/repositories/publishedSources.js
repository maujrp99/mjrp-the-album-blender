/**
 * publishedSources - the site's side of the owner's ranking sources, for the Painel (F99, REQ-03, REQ-04; ADR-0025): the core's
 * PublishedSourcesRepository on the store the Painel's save already has (publishedContentWriter.js). Asked for only by the Painel: no
 * visitor downloads this file (a visitor READS the document through services/content/ownSources.js, only when a recipe uses a source).
 */
import { PublishedSourcesRepository } from '@shared/data/PublishedSourcesRepository.js'
import { publishedContentWriter } from './publishedContent.js'

/** @returns {Promise<PublishedSourcesRepository>} the repository that reads and saves `published/sources` */
export async function publishedSources() {
    const writer = await publishedContentWriter()
    return new PublishedSourcesRepository(writer.store)
}
