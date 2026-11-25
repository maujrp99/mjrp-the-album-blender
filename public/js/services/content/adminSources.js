/**
 * adminSources - what the Painel's «own source» screen asks of the outside (F99, REQ-01, REQ-04): the repository of the published
 * sources and the ranking strategy of a definition, by the door of the strategies (the one interpreter, loaded late). A screen reaches
 * the data through a service (ADR-0016): this is the one that screen uses, and its file comes down only with the Painel.
 */
import { publishedSources } from '../../repositories/publishedSources.js'
import { createOwnRankingStrategy } from '../../ranking/index.js'

/** The repository of `published/sources` (it reads, and saves one source at a time). */
export const sourcesWriter = () => publishedSources()

/** The ranking strategy of a definition of the language; a definition that is not of the language is refused, never replaced. */
export const strategyOfSource = (definition) => createOwnRankingStrategy(definition)
