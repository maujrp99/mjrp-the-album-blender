/**
 * The switches of the features in the Painel (F93, REQ-01; F105): what is in production now and every state the save can
 * be in. Turning a switch saves it at once, with no question before (F105): a save is one key, live at once, and there is
 * no «not saved» here. It lives above the shell with the other sections.
 *
 * A save that finds another one made in between does not overwrite it: the Painel takes what is live now and says so.
 */
import { useCallback, useEffect, useState } from 'react'
import { statesOf, type ServerLock, type SwitchId, type SwitchState, type SwitchesStore } from './switchesStore'

export type SwitchesSave =
    | { step: 'idle' }
    | { step: 'saving'; id: SwitchId }
    | { step: 'saved'; id: SwitchId; on: boolean }
    | { step: 'conflict'; id: SwitchId }
    | { step: 'failed'; id: SwitchId }

export interface Switches {
    phase: 'reading' | 'failed' | 'ready'
    states: Record<SwitchId, SwitchState>
    save: SwitchesSave
    /** The second lock of the Discogs values, as the server answers; null while it is being asked. */
    lock: ServerLock | null
    /** Turns the switch the other way and saves it at once; true when it is live. */
    flip: (id: SwitchId) => Promise<boolean>
    reread: () => void
}

export interface SwitchesDeps { store: SwitchesStore }

export function useSwitches(deps: SwitchesDeps): Switches {
    const [phase, setPhase] = useState<Switches['phase']>('reading')
    const [rev, setRev] = useState(0)
    const [states, setStates] = useState(() => statesOf({}))
    const [save, setSave] = useState<SwitchesSave>({ step: 'idle' })
    const [lock, setLock] = useState<ServerLock | null>(null)
    const [turn] = useState(() => ({ count: 0 }))

    const askServer = useCallback(() => {
        const mine = turn.count
        setLock(null)
        deps.store.serverLock().then((said) => { if (mine === turn.count) setLock(said) })
    }, [deps.store, turn])

    const read = useCallback(() => {
        const mine = ++turn.count
        setPhase('reading')
        deps.store.read().then((now) => {
            if (mine !== turn.count) return
            setRev(now.rev); setStates(now.states); setSave({ step: 'idle' }); setPhase('ready')
            askServer()
        }, () => { if (mine === turn.count) setPhase('failed') })
    }, [deps.store, turn, askServer])
    useEffect(() => {
        read()
        return () => { turn.count++ }
    }, [read, turn])

    const flip = async (id: SwitchId): Promise<boolean> => {
        if (save.step === 'saving') return false
        const on = states[id] !== 'on'
        setSave({ step: 'saving', id })
        try {
            const answer = await deps.store.save({ loadedRev: rev, id, on })
            setRev(answer.rev)
            setStates((now) => ({ ...now, ...statesOf(answer.switches) }))
            if (answer.status === 'conflict') { setSave({ step: 'conflict', id }); return false }
            setSave({ step: 'saved', id, on })
            askServer()
            return true
        } catch {
            setSave({ step: 'failed', id })
            return false
        }
    }

    return {
        phase, states, save, lock,
        flip,
        reread: read,
    }
}
