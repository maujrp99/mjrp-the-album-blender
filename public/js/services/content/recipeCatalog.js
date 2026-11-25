/**
 * recipeCatalog - the site reads the recipes the owner published in the Painel (F92, REQ-02, REQ-03; the plan: «lido sob demanda, ao abrir o
 * Blend (prazo de 3 s, sem nova tentativa; falhou, valem as receitas do código)»).
 *
 * `open()` is asked by the routes of the Blend screen and of the playlists screen (the panel to generate again), never by an effect of a
 * screen: ONE read of `published/recipes`, with a deadline of 3 seconds and no second try. What it answers becomes the catalog
 * (algorithms/recipeCatalog.js): the published one, or the code when there is none, when it is out of shape, late or failed. Until the
 * answer the screens draw the last catalog of this visit to the site (the code, at first). The screens listen (`subscribe`, `get`).
 * The repository comes from outside (`read`); the default one is the site's, loaded only when a route asks.
 *
 * F99 (ADR-0025, the quota): when a recipe of the document uses a ranking source the owner made, and only then, the sources are read too
 * (`readOwn`: one more read, `published/sources`, inside the same deadline) and handed to the generation (models/ownSources.js). A recipe
 * whose source is not among them is in the catalog as `unavailable`, with why: it is shown, and never generated with another order.
 */
import { catalogOf, codeCatalog, usesOwnSource } from '../../algorithms/recipeCatalog.js'
import { setOwnSources } from '../../models/ownSources.js'

export const RECIPES_DEADLINE_MS = 3000

/**
 * @param {{ read: () => Promise<{ exists: boolean, data?: Object }>, readOwn?: () => Promise<Object>, deadlineMs?: number }} pieces
 */
export function createRecipeCatalog({ read, readOwn = async () => ({ state: 'failed', sources: [], rejected: [] }), deadlineMs = RECIPES_DEADLINE_MS }) {
    let catalog = codeCatalog('not_read')
    const listeners = new Set()
    const set = (next) => { catalog = next; listeners.forEach(listener => listener()) }

    /** One read, within the deadline; the answer (or why there is none) becomes the catalog. */
    async function open() {
        let timer
        const late = new Promise(resolve => { timer = setTimeout(() => resolve({ why: 'timeout' }), deadlineMs) })
        /** The owner's sources, read only when a recipe of the document points to one; a read that fails leaves those recipes unavailable. */
        const ownOf = async (answer) => (answer?.exists && usesOwnSource(answer.data) ? readOwn().catch(() => ({ state: 'failed', sources: [], rejected: [] })) : null)
        const asked = Promise.resolve().then(read).then(async answer => ({ answer, own: await ownOf(answer) }), () => ({ why: 'failed' }))
        const outcome = await Promise.race([asked, late])
        clearTimeout(timer)
        if (outcome.why) { set(codeCatalog(outcome.why)); return }
        setOwnSources(outcome.own?.sources ?? [])
        set(outcome.answer?.exists ? catalogOf(outcome.answer.data, 'not_found', { sources: outcome.own }) : codeCatalog('not_found'))
    }

    return {
        open,
        get: () => catalog,
        subscribe: (listener) => { listeners.add(listener); return () => { listeners.delete(listener) } }
    }
}

/** The site's catalog: the repository of the published content, loaded only when a route asks for the recipes. */
export const recipeCatalog = createRecipeCatalog({
    read: async () => (await import('../../repositories/publishedContent.js')).publishedContent.readRecipes(),
    readOwn: async () => {
        const [{ readOwnSources }, { publishedContent }] = await Promise.all([import('./ownSources.js'), import('../../repositories/publishedContent.js')])
        return readOwnSources(() => publishedContent.read('published', 'sources'))
    }
})
