/**
 * ownSources - the site reads the ranking sources the owner made (F99, REQ-04; ADR-0025, the quota): ONE read of `published/sources`,
 * asked for only when a recipe of the catalog uses an own source. Each source is read by itself by the one reader
 * (shared/content/rankingSources.js): one this site refuses - a later version of the language, a definition out of it - is left out
 * alone and named; the others become ranking strategies by the door of the strategies (the one interpreter, loaded here, late).
 *
 * This file, the reader and the validator come down only then: a visit with no own source downloads none of them.
 */
import { readSourcesDocument } from '@shared/content/rankingSources.js'
import { enrichmentSourcesOf } from '@shared/content/rankingSource.js'
import { createOwnRankingStrategy } from '../../ranking/index.js'

/**
 * @param {() => Promise<{ exists: boolean, data?: Object }>} read - the read of `published/sources`
 * @returns {Promise<{ state: 'read'|'none'|'bad'|'failed', sources: Array<{ id: string, version: number, definition: object, strategy: object, waitsFor: string[] }>, rejected: Array<{ id: string, reason: string }> }>}
 */
export async function readOwnSources(read) {
    let answer
    try {
        answer = await read()
    } catch {
        return { state: 'failed', sources: [], rejected: [] }
    }
    if (!answer?.exists) return { state: 'none', sources: [], rejected: [] }
    const document = readSourcesDocument(answer.data)
    if (!document.ok) return { state: 'bad', sources: [], rejected: [] }
    const sources = []
    const rejected = document.rejected.map(({ id, reason }) => ({ id, reason }))
    for (const source of Object.values(document.sources)) {
        try {
            const strategy = await createOwnRankingStrategy(source.definition)
            sources.push({ id: source.id, version: source.version, definition: source.definition, strategy, waitsFor: enrichmentSourcesOf(source.definition) })
        } catch {
            rejected.push({ id: source.id, reason: 'definition' })
        }
    }
    return { state: 'read', sources, rejected }
}
