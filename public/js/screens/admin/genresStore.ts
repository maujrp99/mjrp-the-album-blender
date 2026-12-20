/**
 * The map of genres as the Painel works on it (F120, S-93): read from the published content and saved back, through the repository
 * given (shared/data/PublishedGenresRepository.js). Nothing published, or a document that does not pass the check, is the map of
 * the code, keeping the stored rev so the next save follows it.
 */
import { GENRE_MAP } from '@shared/content/genreMap.js'
import { readGenresDocument } from '@shared/content/genres.js'
import type { GenreMap } from './genresModel'

type Read = { exists: false } | { exists: true; data: unknown }
export type GenresSaveAnswer = { status: 'saved' | 'unchanged' | 'conflict'; rev: number; map: GenreMap | null }

export interface GenresRepository {
    readGenres: () => Promise<Read>
    saveGenres: (ask: { loadedRev: number; map: GenreMap; updatedBy: string }) => Promise<GenresSaveAnswer>
}

export interface GenresRead { map: GenreMap; rev: number; source: 'published' | 'code' | 'mend' }

export interface GenresStore {
    read: () => Promise<GenresRead>
    save: (ask: { loadedRev: number; map: GenreMap }) => Promise<GenresSaveAnswer>
}

export interface GenresStoreDeps {
    repository: () => Promise<GenresRepository>
    uid: () => string
    /** Told what is live after a save, so the inventory behind the Painel classifies by it at once. */
    published?: (map: GenreMap) => void
}

/** The map of the code, as a fresh copy (the Painel edits copies, never the module's object). */
export const codeGenreMap = (): GenreMap => JSON.parse(JSON.stringify(GENRE_MAP)) as GenreMap

const revOf = (data: unknown): number => Number((data as { rev?: unknown } | null)?.rev) || 0

export function genresOf(read: Read): GenresRead {
    if (!read.exists) return { map: codeGenreMap(), rev: 0, source: 'code' }
    const document = readGenresDocument(read.data)
    if (!document.ok) return { map: codeGenreMap(), rev: revOf(read.data), source: 'mend' }
    return { map: document.value as GenreMap, rev: document.rev, source: 'published' }
}

export function genresStore(deps: GenresStoreDeps): GenresStore {
    return {
        async read() {
            return genresOf(await (await deps.repository()).readGenres())
        },
        async save({ loadedRev, map }) {
            const answer = await (await deps.repository()).saveGenres({ loadedRev, map, updatedBy: deps.uid() })
            if (answer.status !== 'conflict' && answer.map) deps.published?.(answer.map)
            return answer
        },
    }
}
