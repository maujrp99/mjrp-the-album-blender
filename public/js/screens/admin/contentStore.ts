/**
 * The Painel's storage on the content repository (F82, REQ-06 to REQ-08; TASK-01, the adapter): the published texts of the
 * two languages with their revisions, the approvals of the Portuguese (`cmsWork/approved_pt`) and the save. The paths, the
 * shape of the documents, the transaction with `rev` and `previous` and the conflict are the repository's
 * (shared/data/PublishedContentRepository); this only asks.
 */
import type { ContentStore, LastSave, SaveAnswer, Stored } from './kitPorts'
import type { Dict, Locale } from './model'

/** The work document that keeps the keys whose Portuguese the owner approved. */
export const APPROVED_ID = 'approved_pt'

type Read = { exists: false } | { exists: true; data: unknown }

/** What the Painel uses of the content repository. */
export interface ContentRepository {
    readTexts: (locale: Locale) => Promise<Read>
    readAdmin: (uid: string) => Promise<{ role?: string } | null>
    readWork: (id: string) => Promise<object | null>
    writeWork: (id: string, data: Record<string, unknown>) => Promise<void>
    saveTexts: (locale: Locale, ask: { loadedRev: number; loadedTexts: Dict; edits: Dict; updatedBy: string }) => Promise<RepositoryAnswer>
}

type Conflicts = Extract<SaveAnswer, { status: 'conflict' }>['conflicts']
/** The repository's answer to a save, as its JSDoc types it (the texts are a plain object there). */
export interface RepositoryAnswer {
    status: 'saved' | 'unchanged' | 'conflict'
    rev: number
    texts: object
    changed?: string[]
    conflicts?: Conflicts
}

function answerOf(raw: RepositoryAnswer): SaveAnswer {
    const texts: Dict = { ...raw.texts }
    if (raw.status === 'conflict') return { status: 'conflict', rev: raw.rev, texts, conflicts: raw.conflicts ?? [] }
    return { status: raw.status, rev: raw.rev, texts, changed: raw.changed }
}

export interface ContentStoreDeps {
    /** The repository that also saves (its file comes down only with the Painel). */
    repository: () => Promise<ContentRepository>
    /** The administrator's id, for `updatedBy` and for the read of his own record. */
    uid: () => string
    code: Record<Locale, Dict>
    /** Reads a stored texts document (shared/content: `readTextsDocument`). */
    readDocument: (data: unknown) => { ok: true; rev: number; texts: object } | { ok: false }
}

const NOTHING = { rev: 0, texts: {} as Dict }

function textsOf(read: Read, readDocument: ContentStoreDeps['readDocument']): { rev: number; texts: Dict } {
    if (!read.exists) return NOTHING
    const document = readDocument(read.data)
    // A document that cannot be read counts as none for the texts, but keeps its revision so the next save follows it.
    return document.ok ? { rev: document.rev, texts: { ...document.texts } } : { rev: Number((read.data as { rev?: unknown } | null)?.rev) || 0, texts: {} }
}

function keysOf(work: object | null): string[] {
    const keys: unknown = work && 'keys' in work ? work.keys : null
    return Array.isArray(keys) ? keys.filter((key): key is string => typeof key === 'string') : []
}

/** The documents the Painel publishes; the work area keeps the last save of each in `save_<doc>` (who and when: shared/data). */
export const PUBLISHED_DOCS = ['texts_en', 'texts_pt', 'crate', 'recipes', 'identity', 'site', 'genres'] as const

/** The moment a stored timestamp says, in milliseconds: Firestore's own (`toMillis`), or its seconds; null when there is none. */
export function millisOf(stamp: unknown): number | null {
    const given = stamp as { toMillis?: () => number; seconds?: number } | null
    if (typeof given?.toMillis === 'function') return given.toMillis()
    return typeof given?.seconds === 'number' ? given.seconds * 1000 : null
}

function lastSaveOf(doc: string, work: object | null, uid: string): LastSave | null {
    const saved = work as { updatedBy?: unknown; updatedAt?: unknown } | null
    if (!saved || typeof saved.updatedBy !== 'string') return null
    return { doc, at: millisOf(saved.updatedAt), mine: saved.updatedBy === uid, keys: keysOf(work).length }
}

export function contentStore(deps: ContentStoreDeps): ContentStore {
    return {
        async lastSaves() {
            const repository = await deps.repository()
            const works = await Promise.all(PUBLISHED_DOCS.map((doc) => repository.readWork(`save_${doc}`).catch(() => null)))
            return works.flatMap((work, index) => { const save = lastSaveOf(PUBLISHED_DOCS[index], work, deps.uid()); return save ? [save] : [] })
        },
        async read(): Promise<Stored> {
            const repository = await deps.repository()
            const [en, pt, record] = await Promise.all([repository.readTexts('en'), repository.readTexts('pt'), repository.readAdmin(deps.uid())])
            const allowed = record?.role === 'super'
            const approved = allowed ? keysOf(await repository.readWork(APPROVED_ID)) : []
            const texts = { en: textsOf(en, deps.readDocument), pt: textsOf(pt, deps.readDocument) }
            return {
                sources: { code: deps.code, published: { en: texts.en.texts, pt: texts.pt.texts }, approved },
                revs: { en: texts.en.rev, pt: texts.pt.rev },
                allowed,
            }
        },
        async saveTexts(locale, ask) {
            return answerOf(await (await deps.repository()).saveTexts(locale, { ...ask, updatedBy: deps.uid() }))
        },
        async saveApproved(keys) {
            await (await deps.repository()).writeWork(APPROVED_ID, { keys: [...keys].sort() })
        },
    }
}
