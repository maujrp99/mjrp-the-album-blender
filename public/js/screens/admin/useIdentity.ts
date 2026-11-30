/**
 * The identity of the app in the Painel (F100; UAT-335): what was read, what the owner changed (the order of the menu, the
 * titles of the tabs, the icon, the mark) and every state its save can be in. It lives above the shell, with the texts, the
 * crate and the recipes: moving between the sections loses nothing.
 *
 * A save that finds another one made in between does not overwrite it: the Painel takes what is live now and says so.
 */
import { useCallback, useEffect, useState } from 'react'
import { changedFields, codeIdentity } from '@shared/content/identity.js'
import type { IdentityStore, IdentityValue } from './identityStore'
import { failedState } from './usePanel'

export type IdentitySave =
    | { step: 'idle' }
    | { step: 'saving' }
    /** `fields` are the ones that went live (order, entryTitle, panelTitle, icon, mark). */
    | { step: 'saved'; fields: string[] }
    | { step: 'conflict' }
    | { step: 'failed'; reason: 'network' | 'rules' | 'session' | 'other'; detail: string }

export interface Identity {
    phase: 'reading' | 'failed' | 'ready'
    value: IdentityValue
    saved: IdentityValue
    /** The fields changed and not saved (order, entryTitle, panelTitle, icon, mark). */
    changed: string[]
    save: IdentitySave
    edit: (patch: Partial<IdentityValue>) => void
    discard: () => void
    /** Saves what changed; true when it is live. */
    publish: () => Promise<boolean>
    reread: () => void
}

export interface IdentityDeps { store: IdentityStore }

export function useIdentity(deps: IdentityDeps): Identity {
    const [phase, setPhase] = useState<Identity['phase']>('reading')
    const [rev, setRev] = useState(0)
    const [saved, setSaved] = useState<IdentityValue>(() => codeIdentity() as IdentityValue)
    const [value, setValue] = useState<IdentityValue>(saved)
    const [save, setSave] = useState<IdentitySave>({ step: 'idle' })
    const [turn] = useState(() => ({ count: 0 }))

    const read = useCallback(() => {
        const mine = ++turn.count
        setPhase('reading')
        deps.store.read().then((now) => {
            if (mine !== turn.count) return
            setRev(now.rev); setSaved(now.value); setValue(now.value); setSave({ step: 'idle' }); setPhase('ready')
        }, () => { if (mine === turn.count) setPhase('failed') })
    }, [deps.store, turn])
    useEffect(() => {
        read()
        return () => { turn.count++ }
    }, [read, turn])

    const publish = async (): Promise<boolean> => {
        const fields = changedFields(saved, value) as string[]
        setSave({ step: 'saving' })
        try {
            const answer = await deps.store.save({ loadedRev: rev, value })
            setRev(answer.rev)
            if (answer.status === 'conflict') {
                const live = answer.value ?? (codeIdentity() as IdentityValue)
                setSaved(live); setValue(live); setSave({ step: 'conflict' })
                return false
            }
            const now = answer.value ?? value
            setSaved(now); setValue(now); setSave({ step: 'saved', fields })
            return true
        } catch (error) {
            const failed = failedState(error)
            setSave(failed.step === 'failed' ? failed : { step: 'failed', reason: 'other', detail: '' })
            return false
        }
    }

    return {
        phase, value, saved, save,
        changed: changedFields(saved, value) as string[],
        edit: (patch) => { setValue((now) => ({ ...now, ...patch })); if (save.step !== 'saving') setSave({ step: 'idle' }) },
        discard: () => { setValue(saved); setSave({ step: 'idle' }) },
        publish,
        reread: read,
    }
}
