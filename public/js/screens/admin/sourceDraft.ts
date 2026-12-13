/**
 * The «draft a source» port of the Painel (F99, REQ-01, REQ-03): one message of the owner, with the definition he has now, to the
 * server's route `POST /api/admin/ranking-sources/draft` (administrator only; 40 an hour, 50 a day; the contract is in the plan of F99).
 * The answer is one of three things, never mixed:
 *
 *   drafted  a definition, JUDGED AGAIN HERE by the one validator before it reaches the preview, with the AI's explanation (plain text)
 *   refused  no definition: what was asked is out of the language (`out_of_language`, with what is missing), the definition is not of
 *            the language (`not_in_language`, with the validator's reasons), or it is of a later version (`unknown_version`: reload)
 *   failed   the AI could not be asked: a failure with its name, never a refusal and never a definition
 *
 * The route takes `{ message, draft? }` and answers `200 { data: { status, … } }` or `{ error: { reason } }`.
 */
import { validateRankingSource, REASON_UNKNOWN_VERSION } from '@shared/content/rankingSource.js'
import type { SourceDefinition } from './sourceModel'

export type RefusedWhy = 'out_of_language' | 'not_in_language' | 'unknown_version'
export type RefusedFrom = 'request' | 'answer' | 'draft'
export type FailedReason = 'session' | 'notAdmin' | 'notConfigured' | 'credit' | 'service' | 'unusable' | 'tooMany' | 'dailyLimit' | 'tooLong' | 'invalid'

export interface Fault { field: string; reason: string; message: string }

export type DraftAnswer =
    | { kind: 'drafted'; definition: SourceDefinition; explanation: string; name: string }
    | { kind: 'refused'; why: RefusedWhy; from: RefusedFrom; errors: Fault[]; unmet: string[]; explanation: string }
    | { kind: 'failed'; reason: FailedReason }

export interface DraftAsk { message: string; draft?: SourceDefinition | null }

export interface DraftDeps {
    /** The request to the server, with the administrator's session (api/serverFetch.js). */
    post: (path: string, body: { message: string; draft?: SourceDefinition }) => Promise<{ status: number; body: unknown }>
}

/** The longest message the route takes (server/lib/services/rankingSourceDraftService.js). */
export const MAX_MESSAGE = 2000

const BY_REASON: Record<string, FailedReason> = {
    'session-expired': 'session', 'not-an-administrator': 'notAdmin', 'draft-not-configured': 'notConfigured',
    'credit-exhausted': 'credit', 'service-unavailable': 'service', 'draft-unusable': 'unusable',
    'too-many-requests': 'tooMany', 'daily-draft-limit-reached': 'dailyLimit', 'message-too-long': 'tooLong', 'invalid-request': 'invalid',
}
const BY_STATUS: Record<number, FailedReason> = { 400: 'invalid', 401: 'session', 403: 'notAdmin', 413: 'tooLong', 429: 'tooMany' }
const WHYS: readonly RefusedWhy[] = ['out_of_language', 'not_in_language', 'unknown_version']
const FROMS: readonly RefusedFrom[] = ['request', 'answer', 'draft']

const record = (value: unknown): Record<string, unknown> => (value && typeof value === 'object' ? (value as Record<string, unknown>) : {})
const text = (value: unknown): string => (typeof value === 'string' ? value : '')
const texts = (value: unknown): string[] => (Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string' && item.trim() !== '') : [])
const faults = (value: unknown): Fault[] => (Array.isArray(value) ? value.map(record).map((item) => ({ field: text(item.field), reason: text(item.reason), message: text(item.message) })) : [])

/** The name of a failed answer: the server's name for it first, its status after, «the service did not answer» last. */
export function failureOf(status: number, body: unknown): FailedReason {
    return BY_REASON[text(record(record(body).error).reason)] ?? BY_STATUS[status] ?? 'service'
}

/** A definition the route sent, judged here by the one validator: it reaches the preview only if it passes. */
function drafted(data: Record<string, unknown>): DraftAnswer {
    const checked = validateRankingSource(data.definition) as { ok: boolean; definition?: SourceDefinition; errors?: Fault[] }
    if (checked.ok && checked.definition) return { kind: 'drafted', definition: checked.definition, explanation: text(data.explanation), name: text(data.suggestedName) }
    const errors = checked.errors ?? []
    const later = errors.some((error) => error.reason === REASON_UNKNOWN_VERSION)
    return { kind: 'refused', why: later ? 'unknown_version' : 'not_in_language', from: 'answer', errors, unmet: [], explanation: '' }
}

function refused(data: Record<string, unknown>): DraftAnswer {
    const why = WHYS.find((name) => name === data.why)
    const from = FROMS.find((name) => name === data.from)
    if (!why || !from) return { kind: 'failed', reason: 'unusable' }
    return { kind: 'refused', why, from, errors: faults(data.errors), unmet: texts(data.unmet), explanation: text(data.explanation) }
}

/** What a 200 of the route says; an answer out of its shape is a failure (`unusable`), never a guess. */
export function answerOf(body: unknown): DraftAnswer {
    const data = record(record(body).data)
    if (data.status === 'drafted') return drafted(data)
    if (data.status === 'refused') return refused(data)
    return { kind: 'failed', reason: 'unusable' }
}

export async function draftSource(deps: DraftDeps, ask: DraftAsk): Promise<DraftAnswer> {
    try {
        const answer = await deps.post('/api/admin/ranking-sources/draft', { message: ask.message, ...(ask.draft ? { draft: ask.draft } : {}) })
        if (answer.status < 200 || answer.status >= 300) return { kind: 'failed', reason: failureOf(answer.status, answer.body) }
        return answerOf(answer.body)
    } catch {
        return { kind: 'failed', reason: 'service' }
    }
}
