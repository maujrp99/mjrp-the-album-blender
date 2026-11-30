/**
 * The state of the Painel's «Receitas da Mistura» section (F92, REQ-01, REQ-02, REQ-07, REQ-09): the list read (published, or the code),
 * what the owner changed - the order, show and hide, the ONE recommended, the look, the ingredients, the texts -, the builder of a recipe
 * made of blocks, and every state a save can be in (F105: with no step that confirms): saving, saved, failed with the reason, and the
 * conflict when the list changed on another device.
 *
 * The storage is given (`RecipesStore`); the document, its `rev` and the earlier value are the repository's.
 */
import { useCallback, useEffect, useState } from 'react'
import {
    addRecipe, blankRecipe, blocksToCopy, builderProblem, changesOf, copyOf, documentOf, draftOf, duplicateRecipe, invalidRecipes, moveRecipe, recommend, removeCopy, setVisible, skipsFromTheTop, withRecipe,
    type Catalog, type CodeBlocks, type Dictionary, type Draft, type Locale, type RecipeDraft,
} from './recipesModel'
import type { RecipesRead, RecipesStore } from './recipesStore'
import { failedState, type Phase } from './usePanel'
import { getLocale } from '../../i18n/t.js'

export type RecipesSave =
    | { step: 'idle' }
    | { step: 'saving' }
    | { step: 'saved' }
    | { step: 'failed'; reason: 'network' | 'rules' | 'session' | 'other'; detail: string }
    | { step: 'conflict'; rev: number; theirs: Draft }

/** What a line under the list says of the last thing done (it is read aloud): a key of the dictionary and its name. */
export interface Said { key: string; name: string; place?: number }

/** The builder of a recipe made of blocks: a new one (blank or a copy) or the blocks of one on the list. */
export interface Builder {
    recipe: RecipeDraft
    /** The id of the recipe whose blocks change, or null for a new one. */
    editing: string | null
    /** What a new one started from: `blank`, or the id of the recipe copied. */
    from: string
    /** «Put on the list» was pressed once: a missing name is said from then on. */
    tried: boolean
}

export interface RecipesDeps {
    store: RecipesStore
    /** The site's dictionary of a recipe of the code, by its id. */
    dictionary: Dictionary
    /** The words that mark a copy, in each language: « (cópia)», « (copy)». */
    copyMark: Record<Locale, string>
    /** The blocks a recipe of the code is written in, or null (F104: what a copy of a «Top N» starts from). */
    codeBlocks: CodeBlocks
}

export interface Recipes {
    phase: Phase
    read: RecipesRead | null
    saved: Draft
    draft: Draft
    unsaved: number
    /** Saving is on although nothing changed: nothing is published yet, or the list could not be read (the prototype, UAT-321). */
    publishable: boolean
    /** The recipes with a text past its limit (F103): while there is one, nothing is saved. */
    invalid: string[]
    save: RecipesSave
    said: Said | null
    guard: boolean
    moved: string | null
    builder: Builder | null
    reread: () => void
    move: (id: string, to: number) => void
    show: (id: string, visible: boolean) => void
    recommend: (id: string) => void
    change: (id: string, change: Partial<RecipeDraft>) => void
    /** F104: whether a recipe has blocks to copy (the balanced playlists have none). */
    duplicable: (id: string) => boolean
    /** F104: the copy of a recipe, right below it, hidden, not saved. */
    duplicate: (id: string) => void
    /** F104: an unsaved copy leaves the list by itself; the other changes stay. */
    removeCopy: (id: string) => void
    discard: () => void
    askSave: () => void
    confirm: () => void
    resolve: (choice: 'mine' | 'theirs') => void
    build: (start: { from: 'blank' } | { from: 'copy'; id: string } | { from: 'edit'; id: string }) => void
    shape: (change: Partial<Builder>) => void
    closeBuilder: () => void
    /** Keeps what the builder holds: the id of the recipe kept (the one edited, or the new one), or null when it is refused. */
    keepBuilder: () => string | null
}

const EMPTY: Draft = { order: [], recommended: '', recipes: {} }

function failedSave(error: unknown): RecipesSave {
    const state = failedState(error)
    return state.step === 'failed' ? state : { step: 'failed', reason: 'other', detail: '' }
}

/** The name of a recipe as the list says it: in the language of the Painel first, else in the other. */
export function nameOf(recipe: RecipeDraft | undefined): string {
    const [first, other]: Locale[] = getLocale() === 'pt' ? ['pt', 'en'] : ['en', 'pt']
    return recipe?.texts[first].name.trim() || recipe?.texts[other].name.trim() || ''
}

/** A new recipe that skips from the top is born with the slider of its skip shown on the Blend screen, as «Deep cuts» is (REQ-10); any other keeps what it shows (F102: the owner may turn the skip on in Configurar). */
const withSkipSlider = (recipe: RecipeDraft): RecipeDraft => (skipsFromTheTop(recipe) && !recipe.shown.includes('skip') ? { ...recipe, shown: [...recipe.shown, 'skip'] } : recipe)

/** A save has something to publish: a change, or a list that is the code's (nothing published yet, or the read failed); a text past its limit holds it (F103). */
const canPublish = (unsaved: number, invalid: string[], read: RecipesRead | null): boolean => invalid.length === 0 && (unsaved > 0 || read?.source === 'code' || read?.source === 'failed')

export function useRecipes(deps: RecipesDeps): Recipes {
    const [phase, setPhase] = useState<Phase>('reading')
    const [read, setRead] = useState<RecipesRead | null>(null)
    const [saved, setSaved] = useState<Draft>(EMPTY)
    const [draft, setDraft] = useState<Draft>(EMPTY)
    const [save, setSave] = useState<RecipesSave>({ step: 'idle' })
    const [said, setSaid] = useState<Said | null>(null)
    const [guard, setGuard] = useState(false)
    const [moved, setMoved] = useState<string | null>(null)
    const [builder, setBuilder] = useState<Builder | null>(null)
    const [turn] = useState(() => ({ read: 0 }))
    const toDraft = useCallback((catalog: Catalog) => draftOf(catalog, deps.dictionary), [deps.dictionary])

    const reread = useCallback(() => {
        const mine = ++turn.read
        setPhase('reading')
        deps.store.read().then((now) => {
            if (mine !== turn.read) return
            const start = toDraft(now.catalog)
            setRead(now); setSaved(start); setDraft(start); setSave({ step: 'idle' })
            setPhase(now.allowed ? 'ready' : 'denied')
        }, () => { if (mine === turn.read) setPhase('failed') })
    }, [deps.store, turn, toDraft])
    useEffect(() => {
        reread()
        return () => { turn.read++ }
    }, [reread, turn])

    // a list read from the code (nothing published, or a list to mend) is saved even untouched: it is how the owner publishes it
    const mend = read?.source === 'bad'
    const unsaved = phase === 'ready' ? changesOf(saved, draft) + (mend ? 1 : 0) : 0
    const invalid = phase === 'ready' ? invalidRecipes(draft) : []
    const publishable = phase === 'ready' && canPublish(unsaved, invalid, read)

    const edit = (next: Draft) => { setDraft(next); setGuard(false); if (save.step !== 'saving') setSave({ step: 'idle' }) }
    const name = (id: string) => nameOf(draft.recipes[id])

    const run = async (loadedRev: number) => {
        if (!read) return
        setSave({ step: 'saving' })
        try {
            const answer = await deps.store.save({ loadedRev, recipes: documentOf(draft, deps.dictionary) })
            if (answer.status === 'conflict') { setSave({ step: 'conflict', rev: answer.rev, theirs: toDraft(answer.catalog) }); return }
            const now = toDraft(answer.catalog)
            setRead({ ...read, catalog: answer.catalog, rev: answer.rev, source: 'published' })
            setSaved(now); setDraft(now); setMoved(null)
            setSave({ step: 'saved' })
        } catch (error) {
            setSave(failedSave(error))
        }
    }

    const startBuilder = (recipe: RecipeDraft, editing: string | null, from: string) => setBuilder({ recipe, editing, from, tried: false })

    return {
        phase, read, saved, draft, unsaved, publishable, invalid, save, said, guard, moved, builder, reread,
        move: (id, to) => {
            const from = draft.order.indexOf(id)
            if (from < 0 || to < 0 || to >= draft.order.length || from === to) return
            edit(moveRecipe(draft, from, to)); setMoved(id); setSaid({ key: 'moved', name: name(id), place: to + 1 })
        },
        show: (id, visible) => {
            const answer = setVisible(draft, id, visible)
            if (answer.refused) { setGuard(true); return }
            edit(answer.draft); setSaid({ key: visible ? 'shown' : 'hidden', name: name(id) })
        },
        recommend: (id) => {
            const answer = recommend(draft, id)
            if (answer.refused) return
            edit(answer.draft); setSaid({ key: 'recommended', name: name(id) })
        },
        change: (id, change) => edit(withRecipe(draft, id, change)),
        duplicable: (id) => blocksToCopy(draft, id, deps.codeBlocks) !== null,
        duplicate: (id) => {
            const answer = duplicateRecipe(draft, id, deps.copyMark, deps.codeBlocks)
            if (!answer) return
            edit(answer.draft); setMoved(answer.id); setSaid({ key: 'duplicated', name: name(id) })
        },
        removeCopy: (id) => {
            const next = removeCopy(draft, id)
            if (!next) return
            const gone = name(id)
            edit(next); setMoved(null); setSaid({ key: 'removed', name: gone })
        },
        discard: () => { setDraft(saved); setSave({ step: 'idle' }); setGuard(false); setMoved(null); setSaid({ key: 'discarded', name: '' }) },
        // F105 (REQ-01): «Salvar» publishes at once; a text past its limit (not publishable) and the conflict still stop it
        askSave: () => { if (publishable && read && save.step !== 'saving') void run(read.rev) },
        confirm: () => { if (read) void run(read.rev) },
        resolve: (choice) => {
            if (save.step !== 'conflict') return
            if (choice === 'mine') void run(save.rev)
            else reread()
        },
        build: (start) => {
            if (start.from === 'blank') startBuilder(blankRecipe(), null, 'blank')
            else if (start.from === 'copy') startBuilder(copyOf(draft.recipes[start.id], deps.copyMark), null, start.id)
            else startBuilder({ ...draft.recipes[start.id] }, start.id, start.id)
        },
        shape: (change) => setBuilder((now) => (now ? { ...now, ...change } : now)),
        closeBuilder: () => setBuilder(null),
        keepBuilder: () => {
            if (!builder) return null
            const problem = builderProblem(builder.recipe)
            if (problem) { setBuilder({ ...builder, tried: true }); return null }
            const { definition, texts, look } = builder.recipe
            let kept = builder.editing
            if (kept) {
                edit(withRecipe(draft, kept, { definition, texts, look }))
                setSaid({ key: 'blocks', name: nameOf(builder.recipe) })
            } else {
                const added = addRecipe(draft, withSkipSlider(builder.recipe))
                kept = added.id
                edit(added.draft)
                setSaid({ key: 'added', name: nameOf(builder.recipe) })
            }
            setBuilder(null)
            return kept
        },
    }
}
