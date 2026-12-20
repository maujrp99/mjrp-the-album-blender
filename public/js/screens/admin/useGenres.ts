/**
 * The map of genres in the Painel (F120, S-93): what was read, what the owner changed and every state its save can be in. It lives
 * above the shell with the other sections: moving between the sections loses nothing.
 *
 * «Publicar» checks the whole map first (shared/content/genres.js): a map that does not pass is not sent, and the Painel says where.
 * A save that finds another one made in between does not overwrite it: the Painel takes what is live now and says so.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { changedParts, validateGenreMap, withCodeAdditions } from '@shared/content/genres.js'
import { codeGenreMap, type GenresRead, type GenresStore } from './genresStore'
import type { GenreMap } from './genresModel'
import { failedState } from './usePanel'

export type GenresSave =
    | { step: 'idle' }
    | { step: 'saving' }
    /** `parts` are the ones that went live (mapped, brazil, others). */
    | { step: 'saved'; parts: string[] }
    | { step: 'unchanged' }
    | { step: 'conflict' }
    | { step: 'invalid'; reason: string; where: string }
    | { step: 'failed'; reason: 'network' | 'rules' | 'session' | 'other'; detail: string }

export interface Genres {
    phase: 'reading' | 'failed' | 'ready'
    source: GenresRead['source']
    value: GenreMap
    saved: GenreMap
    /** The parts changed and not saved (mapped, brazil, others). */
    changed: string[]
    save: GenresSave
    edit: (next: GenreMap) => void
    discard: () => void
    /** Puts the map of the code in the editor (published only with «Publicar»). */
    toCode: () => void
    /** What the map of the code has and the one in the editor does not (F130 put artists in the code after a map was published). */
    fromCode: { count: number; added: Record<'genres' | 'families' | 'subgenres' | 'names' | 'artists', number> }
    /** Adds to the editor what only the code has (nothing removed nor changed; published only with «Publicar»). */
    takeFromCode: () => void
    /** Checks and saves what changed; true when it is live. */
    publish: () => Promise<boolean>
    reread: () => void
}

export interface GenresDeps { store: GenresStore }

export function useGenres(deps: GenresDeps): Genres {
    const [phase, setPhase] = useState<Genres['phase']>('reading')
    const [source, setSource] = useState<GenresRead['source']>('code')
    const [rev, setRev] = useState(0)
    const [saved, setSaved] = useState<GenreMap>(codeGenreMap)
    const [value, setValue] = useState<GenreMap>(saved)
    const [save, setSave] = useState<GenresSave>({ step: 'idle' })
    const [turn] = useState(() => ({ count: 0 }))

    const read = useCallback(() => {
        const mine = ++turn.count
        setPhase('reading')
        deps.store.read().then((now) => {
            if (mine !== turn.count) return
            setRev(now.rev); setSource(now.source); setSaved(now.map); setValue(now.map); setSave({ step: 'idle' }); setPhase('ready')
        }, () => { if (mine === turn.count) setPhase('failed') })
    }, [deps.store, turn])
    useEffect(() => {
        read()
        return () => { turn.count++ }
    }, [read, turn])

    const publish = async (): Promise<boolean> => {
        const checked = validateGenreMap(value)
        if (!checked.ok) { setSave({ step: 'invalid', reason: checked.reason, where: checked.where }); return false }
        const map = checked.value as GenreMap
        const parts = changedParts(saved, map) as string[]
        setSave({ step: 'saving' })
        try {
            const answer = await deps.store.save({ loadedRev: rev, map })
            setRev(answer.rev)
            if (answer.status === 'conflict') {
                const live = answer.map ?? codeGenreMap()
                setSaved(live); setValue(live); setSave({ step: 'conflict' })
                return false
            }
            const now = answer.map ?? map
            setSaved(now); setValue(now); setSource('published')
            setSave(answer.status === 'unchanged' ? { step: 'unchanged' } : { step: 'saved', parts })
            return true
        } catch (error) {
            const failed = failedState(error)
            setSave(failed.step === 'failed' ? failed : { step: 'failed', reason: 'other', detail: '' })
            return false
        }
    }

    const edit = (next: GenreMap) => { setValue(next); if (save.step !== 'saving') setSave({ step: 'idle' }) }
    const merged = useMemo(() => withCodeAdditions(value, codeGenreMap()), [value])
    return {
        phase, source, value, saved, save,
        changed: changedParts(saved, value) as string[],
        edit,
        discard: () => { setValue(saved); setSave({ step: 'idle' }) },
        toCode: () => edit(codeGenreMap()),
        fromCode: { count: merged.count, added: merged.added },
        takeFromCode: () => edit(merged.map as GenreMap),
        publish,
        reread: read,
    }
}
