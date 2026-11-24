/**
 * recipeCatalog - the site reads the recipes the owner published in the Painel (F92, REQ-02, REQ-03; the plan: «lido sob demanda, ao abrir o
 * Blend (prazo de 3 s, sem nova tentativa; falhou, valem as receitas do código)»).
 *
 * `open()` is asked by the routes of the Blend screen and of the playlists screen (the panel to generate again), never by an effect of a
 * screen: ONE read of `published/recipes`, with a deadline of 3 seconds and no second try. What it answers becomes the catalog
 * (algorithms/recipeCatalog.js): the published one, or the code when there is none, when it is out of shape, late or failed. Until the
 * answer the screens draw the last catalog of this visit to the site (the code, at first). The screens listen (`subscribe`, `get`).
 * The repository comes from outside (`read`); the default one is the site's, loaded only when a route asks.
 */
import { catalogOf, codeCatalog } from '../../algorithms/recipeCatalog.js'

export const RECIPES_DEADLINE_MS = 3000

/**
 * @param {{ read: () => Promise<{ exists: boolean, data?: Object }>, deadlineMs?: number }} pieces
 */
export function createRecipeCatalog({ read, deadlineMs = RECIPES_DEADLINE_MS }) {
    let catalog = codeCatalog('not_read')
    const listeners = new Set()
    const set = (next) => { catalog = next; listeners.forEach(listener => listener()) }

    /** One read, within the deadline; the answer (or why there is none) becomes the catalog. */
    async function open() {
        let timer
        const late = new Promise(resolve => { timer = setTimeout(() => resolve({ why: 'timeout' }), deadlineMs) })
        const asked = Promise.resolve().then(read).then(answer => ({ answer }), () => ({ why: 'failed' }))
        const outcome = await Promise.race([asked, late])
        clearTimeout(timer)
        if (outcome.why) { set(codeCatalog(outcome.why)); return }
        set(outcome.answer?.exists ? catalogOf(outcome.answer.data) : codeCatalog('not_found'))
    }

    return {
        open,
        get: () => catalog,
        subscribe: (listener) => { listeners.add(listener); return () => { listeners.delete(listener) } }
    }
}

/** The site's catalog: the repository of the published content, loaded only when a route asks for the recipes. */
export const recipeCatalog = createRecipeCatalog({
    read: async () => (await import('../../repositories/publishedContent.js')).publishedContent.readRecipes()
})
