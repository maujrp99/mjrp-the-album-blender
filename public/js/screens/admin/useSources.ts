/**
 * The state of the «own source» screen of the Painel (F99, REQ-01, REQ-02, REQ-04), kept above the shell so that going back to the
 * builder and returning loses nothing: the sources that are published, whether the screen is open, and the conversation - one message
 * at a time; each answer is a proposed rule (a version, which the preview follows), a refusal, or a failure that keeps the message to
 * be sent again. Nothing is saved until the owner saves; a save writes ONE source (`published/sources`), and saving again in the same
 * conversation writes the same source again, its version one up.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { getLocale } from '../../i18n/t.js'
import type { DraftAnswer, DraftAsk, FailedReason, Fault, RefusedFrom, RefusedWhy } from './sourceDraft'
import type { SourceDefinition, SourceStrategy } from './sourceModel'
import type { OwnSource, SourcesRead, SourcesStore } from './sourcesStore'

export interface SourcesDeps {
    store: SourcesStore
    /** One message to the draft route (sourceDraft.ts). */
    draft: (ask: DraftAsk) => Promise<DraftAnswer>
    /** The ranking strategy of a definition, by the door of the strategies (the one interpreter, loaded late). */
    strategy: (definition: SourceDefinition) => Promise<SourceStrategy>
    /** The moment, for «saved today, 15:40» (a test hands its own). */
    now?: () => number
}

/** A failure of the chat: the route's, or the preview could not be made here (`preview`). */
export type ChatFailure = FailedReason | 'preview'

export type ChatItem =
    | { k: 'me'; text: string }
    | { k: 'rule'; v: number; definition: SourceDefinition; explanation: string; name: string }
    | { k: 'refused'; why: RefusedWhy; from: RefusedFrom; errors: Fault[]; unmet: string[]; explanation: string }
    | { k: 'failed'; reason: ChatFailure; message: string }
    | { k: 'saved'; name: string; v: number; at: number }

export interface Version { v: number; definition: SourceDefinition; strategy: SourceStrategy }

/** `refused`: the database's rules refused the save (the rules with `published/sources` are not published yet, or the session ended). */
export type SaveStep = 'idle' | 'saving' | 'failed' | 'refused'

export interface Chat {
    items: ChatItem[]
    versions: Version[]
    busy: boolean
    /** The version the preview shows, and the one before it. */
    current: Version | null
    before: Version | null
    take: number
    name: { pt: string; en: string }
    /** The name the AI last suggested, which the name field still holds if the owner did not touch it. */
    suggested: string
    save: SaveStep
    /** The source this conversation saved, and at which version of the conversation. */
    saved: { source: OwnSource; v: number } | null
    askingRestart: boolean
}

export interface OwnSources {
    read: SourcesRead | null
    /** The ranking strategy of a definition (the recipe builder's preview orders by the source chosen). */
    strategy: (definition: SourceDefinition) => Promise<SourceStrategy>
    open: boolean
    chat: Chat
    show: () => void
    hide: () => void
    send: (text: string) => void
    retry: () => void
    reuse: (v: number) => void
    setTake: (take: number) => void
    setName: (name: { pt: string; en: string }) => void
    saveSource: () => void
    askRestart: (asking: boolean) => void
    restart: () => void
}

const EMPTY: Chat = { items: [], versions: [], busy: false, current: null, before: null, take: 3, name: { pt: '', en: '' }, suggested: '', save: 'idle', saved: null, askingRestart: false }

const isRefusedByRules = (error: unknown): boolean => /permission|insufficient/i.test(String((error as { code?: unknown } | null)?.code ?? (error as Error | null)?.message ?? ''))

/** The chat with one more version: the new one is the current, the one that was is the one before. */
const withVersion = (chat: Chat, version: Version, items: ChatItem[]): Chat => ({ ...chat, items, versions: [...chat.versions, version], current: version, before: chat.current, busy: false, save: 'idle' })

/**
 * The name field the AI's suggestion goes to: the one of the language the site speaks (he wrote in it), only while it is empty or
 * still holds the earlier suggestion - what he typed is never overwritten. The other field is his.
 */
function prefilled(chat: Chat, suggestion: string): Pick<Chat, 'name' | 'suggested'> {
    if (!suggestion) return { name: chat.name, suggested: chat.suggested }
    const field = getLocale() === 'en' ? 'en' : 'pt'
    const held = chat.name[field].trim()
    if (held !== '' && held !== chat.suggested) return { name: chat.name, suggested: chat.suggested }
    return { name: { ...chat.name, [field]: suggestion }, suggested: suggestion }
}

export function useSources(deps: SourcesDeps): OwnSources {
    const [read, setRead] = useState<SourcesRead | null>(null)
    const [open, setOpen] = useState(false)
    const [chat, setChat] = useState<Chat>(EMPTY)
    // the latest chat, for the calls that end later (an answer arrives after the screen drew again)
    const live = useRef(chat)
    live.current = chat
    // a restart while an answer is on its way: that answer belongs to a conversation that is gone
    const talk = useRef(0)
    const { store, draft, strategy } = deps
    const now = deps.now ?? Date.now

    useEffect(() => {
        let alive = true
        store.read().then((answer) => { if (alive) setRead(answer) }, () => { if (alive) setRead({ state: 'failed', sources: [], rejected: [] }) })
        return () => { alive = false }
    }, [store])

    const ask = useCallback(async (message: string) => {
        const turn = talk.current
        const answer = await draft({ message, draft: live.current.current?.definition ?? null })
        if (turn !== talk.current) return
        if (answer.kind === 'failed') { setChat((was) => ({ ...was, busy: false, items: [...was.items, { k: 'failed', reason: answer.reason, message }] })); return }
        if (answer.kind === 'refused') { setChat((was) => ({ ...was, busy: false, items: [...was.items, { k: 'refused', why: answer.why, from: answer.from, errors: answer.errors, unmet: answer.unmet, explanation: answer.explanation }] })); return }
        try {
            const made = await strategy(answer.definition)
            if (turn !== talk.current) return
            const v = live.current.versions.length + 1
            setChat((was) => ({ ...withVersion(was, { v, definition: answer.definition, strategy: made }, [...was.items, { k: 'rule', v, definition: answer.definition, explanation: answer.explanation, name: answer.name }]), ...prefilled(was, answer.name) }))
        } catch {
            if (turn === talk.current) setChat((was) => ({ ...was, busy: false, items: [...was.items, { k: 'failed', reason: 'preview', message }] }))
        }
    }, [draft, strategy])

    const send = useCallback((text: string) => {
        const message = text.trim()
        if (!message || live.current.busy) return
        setChat((was) => ({ ...was, busy: true, askingRestart: false, items: [...was.items, { k: 'me', text: message }] }))
        live.current = { ...live.current, busy: true, items: [...live.current.items, { k: 'me', text: message }] }
        void ask(message)
    }, [ask])

    /** «Tentar de novo»: the message of the last failure, sent again; the failure leaves the conversation. */
    const retry = useCallback(() => {
        const last = live.current.items[live.current.items.length - 1]
        if (!last || last.k !== 'failed' || live.current.busy) return
        const items = live.current.items.slice(0, -1)
        setChat((was) => ({ ...was, busy: true, items }))
        live.current = { ...live.current, busy: true, items }
        void ask(last.message)
    }, [ask])

    /** «Voltar a esta»: an earlier version becomes a new version, the current one. */
    const reuse = useCallback((v: number) => {
        const earlier = live.current.versions.find((version) => version.v === v)
        if (!earlier || live.current.busy) return
        const next = live.current.versions.length + 1
        const before = live.current.items.find((item) => item.k === 'rule' && item.v === v) as { explanation?: string; name?: string } | undefined
        setChat((was) => withVersion(was, { ...earlier, v: next }, [...was.items, { k: 'rule', v: next, definition: earlier.definition, explanation: before?.explanation ?? '', name: before?.name ?? '' }]))
    }, [])

    const saveSource = useCallback(() => {
        const { current, name, saved, save } = live.current
        if (!current || save === 'saving' || !(name.pt.trim() || name.en.trim())) return
        setChat((was) => ({ ...was, save: 'saving' }))
        const turn = talk.current
        store.save({ id: saved?.source.id ?? null, name: { pt: name.pt.trim(), en: name.en.trim() }, definition: current.definition }).then((answer) => {
            setRead(answer.all)
            if (turn !== talk.current) return
            const shown = answer.saved.name.pt || answer.saved.name.en
            setChat((was) => ({ ...was, save: 'idle', saved: { source: answer.saved, v: current.v }, items: [...was.items, { k: 'saved', name: shown, v: current.v, at: now() }] }))
        }, (error: unknown) => {
            if (turn === talk.current) setChat((was) => ({ ...was, save: isRefusedByRules(error) ? 'refused' : 'failed' }))
        })
    }, [store, now])

    const restart = useCallback(() => { talk.current += 1; setChat((was) => ({ ...EMPTY, take: was.take })) }, [])

    return {
        read, strategy, open, chat,
        show: useCallback(() => setOpen(true), []),
        hide: useCallback(() => setOpen(false), []),
        send, retry, reuse, saveSource, restart,
        setTake: useCallback((take: number) => setChat((was) => ({ ...was, take })), []),
        setName: useCallback((name: { pt: string; en: string }) => setChat((was) => ({ ...was, name, save: was.save === 'saving' ? was.save : 'idle' })), []),
        askRestart: useCallback((asking: boolean) => setChat((was) => ({ ...was, askingRestart: asking })), []),
    }
}
