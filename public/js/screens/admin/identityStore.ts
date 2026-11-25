/**
 * The identity of the app as the Painel works on it (F100; UAT-335): read from the published content and saved back, through
 * the repository given (shared/data/PublishedIdentityRepository.js). Nothing published, or a document that does not pass the
 * check, is the identity of the code, keeping the stored rev so the next save follows it.
 */
import { codeIdentity, readIdentityDocument } from '@shared/content/identity.js'
import type { Locale } from './model'

export interface IdentityValue {
    /** The stops of the menu (home, albums, blend, playlists, inventory), in the order the bars show them. */
    order: string[]
    entryTitle: Record<Locale, string>
    panelTitle: Record<Locale, string>
    /** '' or a data: address of a PNG. */
    icon: string
    /** '' or a data: address of a PNG, JPEG or WebP. */
    mark: string
}

type Read = { exists: false } | { exists: true; data: unknown }
export type IdentitySaveAnswer = { status: 'saved' | 'unchanged' | 'conflict'; rev: number; value: IdentityValue | null }

export interface IdentityRepository {
    readIdentity: () => Promise<Read>
    saveIdentity: (ask: { loadedRev: number; value: IdentityValue; updatedBy: string }) => Promise<IdentitySaveAnswer>
}

export interface IdentityRead { value: IdentityValue; rev: number; source: 'published' | 'code' | 'mend' }

export interface IdentityStore {
    read: () => Promise<IdentityRead>
    save: (ask: { loadedRev: number; value: IdentityValue }) => Promise<IdentitySaveAnswer>
}

export interface IdentityStoreDeps {
    repository: () => Promise<IdentityRepository>
    uid: () => string
    /** Told what is live after a save, so the app behind the Painel shows it at once. */
    published?: (value: IdentityValue) => void
}

const revOf = (data: unknown): number => Number((data as { rev?: unknown } | null)?.rev) || 0

export function identityOf(read: Read): IdentityRead {
    if (!read.exists) return { value: codeIdentity() as IdentityValue, rev: 0, source: 'code' }
    const document = readIdentityDocument(read.data)
    if (!document.ok) return { value: codeIdentity() as IdentityValue, rev: revOf(read.data), source: 'mend' }
    return { value: document.value as IdentityValue, rev: document.rev, source: 'published' }
}

export function identityStore(deps: IdentityStoreDeps): IdentityStore {
    return {
        async read() {
            return identityOf(await (await deps.repository()).readIdentity())
        },
        async save({ loadedRev, value }) {
            const answer = await (await deps.repository()).saveIdentity({ loadedRev, value, updatedBy: deps.uid() })
            if (answer.status !== 'conflict' && answer.value) deps.published?.(answer.value)
            return answer
        },
    }
}
