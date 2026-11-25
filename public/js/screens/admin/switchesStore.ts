/**
 * The switches of the features as the Painel works on them (F93, REQ-01): read from `published/site` and saved back, one
 * key at a time, through the repository given (shared/data/PublishedSiteRepository.js). The one check is the core's
 * (shared/content/switches.js): a key the validator refuses is «could not be read», never «off».
 */
import { SWITCHES, SWITCH_IDS, validateSwitches } from '@shared/content/switches.js'

export type SwitchId = 'discogsValues' | 'usageMeasurement' | 'portugueseForAll'
/** What a switch is in production: `unknown` is a key the stored document holds in a shape the validator refuses. */
export type SwitchState = 'on' | 'off' | 'unknown'
/** What the server answers of a feature it holds a second lock of; `no_answer` when it did not answer. */
export type ServerLock = 'on' | 'off' | 'unknown' | 'no_answer'

type Read = { exists: false } | { exists: true; data: unknown }
export type SwitchesSaveAnswer = { status: 'saved' | 'unchanged' | 'conflict'; rev: number; switches: Record<string, boolean> }

export interface SwitchesRepository {
    readSite: () => Promise<Read>
    saveSwitches: (ask: { loadedRev: number; switches: Record<string, boolean>; updatedBy: string }) => Promise<SwitchesSaveAnswer>
}

export interface SwitchesRead { states: Record<SwitchId, SwitchState>; rev: number }

export interface SwitchesStore {
    read: () => Promise<SwitchesRead>
    save: (ask: { loadedRev: number; id: SwitchId; on: boolean }) => Promise<SwitchesSaveAnswer>
    /** The second lock of the Discogs values: what the server answers now to who is on the Painel. */
    serverLock: () => Promise<ServerLock>
}

export interface SwitchesStoreDeps {
    repository: () => Promise<SwitchesRepository>
    uid: () => string
    serverLock: () => Promise<ServerLock>
}

export const SWITCH_LIST = SWITCH_IDS as readonly SwitchId[]

/** Each key of the list as it is in production: what was stored, else its default; refused by the validator, unknown. */
export function statesOf(switches: unknown): Record<SwitchId, SwitchState> {
    const { values, rejected } = validateSwitches(switches ?? {})
    const refused = new Set(rejected.map((entry: { key: string | null }) => entry.key))
    const whole = refused.has(null)
    return Object.fromEntries(SWITCH_LIST.map((id) => {
        if (whole || refused.has(id)) return [id, 'unknown']
        const on = typeof values[id] === 'boolean' ? values[id] : SWITCHES[id].default
        return [id, on ? 'on' : 'off']
    })) as Record<SwitchId, SwitchState>
}

export function switchesOf(read: Read): SwitchesRead {
    if (!read.exists) return { states: statesOf({}), rev: 0 }
    const data = read.data as { rev?: unknown; switches?: unknown } | null
    return { states: statesOf(data?.switches), rev: Number.isInteger(data?.rev) ? data?.rev as number : 0 }
}

export function switchesStore(deps: SwitchesStoreDeps): SwitchesStore {
    return {
        async read() {
            return switchesOf(await (await deps.repository()).readSite())
        },
        async save({ loadedRev, id, on }) {
            return (await deps.repository()).saveSwitches({ loadedRev, switches: { [id]: on }, updatedBy: deps.uid() })
        },
        serverLock: () => deps.serverLock().catch((): ServerLock => 'no_answer'),
    }
}
