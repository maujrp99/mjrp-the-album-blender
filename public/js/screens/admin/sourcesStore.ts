/**
 * The Painel's storage of the owner's ranking sources (F99, REQ-03, REQ-04), on the content repository: the sources that are published,
 * as the one reader takes them (shared/content/rankingSources.js: each source by itself, one it refuses left out alone and named), and
 * the save of ONE source. THE SEAM of where the sources live: the path, the shape of the document and the transaction are the
 * repository's (shared/data/PublishedSourcesRepository: `published/sources`); this only asks.
 */
import { readSourcesDocument } from '@shared/content/rankingSources.js'
import type { SourceDefinition } from './sourceModel'

type Read = { exists: false } | { exists: true; data: unknown }

/** What the screen uses of the content repository. */
export interface SourcesRepository {
    readSources: () => Promise<Read>
    saveSource: (ask: { id?: string | null; name: { pt: string; en: string }; definition: SourceDefinition; updatedBy: string }) => Promise<{ status: 'saved'; rev: number; id: string; version: number; stored: unknown }>
}

export interface OwnSource { id: string; name: { pt: string; en: string }; version: number; definition: SourceDefinition }
export interface RejectedSource { id: string; reason: string }

/** `read`: the published sources; `none`: nothing published yet; `bad`: the document does not pass; `failed`: it could not be read. */
export type SourcesState = 'read' | 'none' | 'bad' | 'failed'

export interface SourcesRead { state: SourcesState; sources: OwnSource[]; rejected: RejectedSource[] }

export interface SourcesStore {
    read: () => Promise<SourcesRead>
    save: (ask: { id?: string | null; name: { pt: string; en: string }; definition: SourceDefinition }) => Promise<{ saved: OwnSource; all: SourcesRead }>
}

export interface SourcesStoreDeps {
    repository: () => Promise<SourcesRepository>
    uid: () => string
}

/** The sources of a document, in the order of their numbers (`source-2` before `source-10`). */
export function sourcesOf(data: unknown): SourcesRead {
    const read = readSourcesDocument(data) as { ok: boolean; sources?: Record<string, OwnSource>; rejected?: RejectedSource[] }
    if (!read.ok) return { state: 'bad', sources: [], rejected: [] }
    const number = (id: string): number => Number(/(\d+)$/.exec(id)?.[1] ?? 0)
    const sources = Object.values(read.sources ?? {}).sort((a, b) => number(a.id) - number(b.id))
    return { state: 'read', sources, rejected: (read.rejected ?? []).map(({ id, reason }) => ({ id, reason })) }
}

export function sourcesStore(deps: SourcesStoreDeps): SourcesStore {
    return {
        async read() {
            try {
                const read = await (await deps.repository()).readSources()
                return read.exists ? sourcesOf(read.data) : { state: 'none', sources: [], rejected: [] }
            } catch {
                return { state: 'failed', sources: [], rejected: [] }
            }
        },
        async save(ask) {
            const answer = await (await deps.repository()).saveSource({ ...ask, updatedBy: deps.uid() })
            const all = sourcesOf(answer.stored)
            const saved = all.sources.find((source) => source.id === answer.id)
            if (!saved) throw new Error('sourcesStore: the source saved is not in what was stored')
            return { saved, all }
        },
    }
}
