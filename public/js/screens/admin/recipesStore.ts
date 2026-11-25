/**
 * The Painel's storage of the recipes of the blend (F92, REQ-01, REQ-02, REQ-07), on the content repository: the catalog as the Blend
 * screen would draw it - the published list, or the recipes of the code when nothing is published, when the published list does not pass
 * the check, or when it could not be read - with its revision, and the save. THE SEAM of where the recipes live: the path, the shape of
 * the document, the transaction with `rev` and the earlier value kept in the Painel's work area are the repository's
 * (shared/data/PublishedRecipesRepository: `published/recipes`); this only asks.
 */
import { catalogOf, codeCatalog, codeRecipesShape } from '../../algorithms/recipeCatalog.js'
import type { Catalog } from './recipesModel'

type Read = { exists: false } | { exists: true; data: unknown }

/** What the recipes section uses of the content repository. */
export interface RecipesRepository {
    readRecipes: () => Promise<Read>
    readAdmin: (uid: string) => Promise<{ role?: string } | null>
    saveRecipes: (ask: { loadedRev: number; recipes: object; code: object; updatedBy: string }) => Promise<{ status: 'saved' | 'unchanged' | 'conflict'; rev: number; stored: unknown }>
}

/**
 * Where the list on the screen came from: what is published here, the code (nothing published), the code because the published list does
 * not pass the check (`bad`), or the code because the read failed (`failed`).
 */
export type RecipesSource = 'published' | 'code' | 'bad' | 'failed'

export interface RecipesRead {
    catalog: Catalog
    rev: number
    source: RecipesSource
    /** The account still has its administrator record. */
    allowed: boolean
}

export interface RecipesSaveAnswer {
    status: 'saved' | 'unchanged' | 'conflict'
    rev: number
    catalog: Catalog
}

/** The storage the recipes section is given (the content repository behind it; a test hands its own). */
export interface RecipesStore {
    read: () => Promise<RecipesRead>
    save: (ask: { loadedRev: number; recipes: object }) => Promise<RecipesSaveAnswer>
}

export interface RecipesStoreDeps {
    repository: () => Promise<RecipesRepository>
    uid: () => string
}

const revOf = (data: unknown): number => Number((data as { rev?: unknown } | null)?.rev) || 0
const asCatalog = (catalog: unknown): Catalog => catalog as Catalog

/** What was read, as the list to work on: checked WHOLE, as the save will check it (a recipe refused alone would be dropped by the next save). A document that does not pass keeps its revision, so the next save follows it. */
export function recipesOf(read: Read): Omit<RecipesRead, 'allowed'> {
    if (!read.exists) return { catalog: asCatalog(codeCatalog('not_found')), rev: 0, source: 'code' }
    const catalog = asCatalog(catalogOf(read.data as object, 'not_found', { whole: true }))
    return { catalog, rev: revOf(read.data), source: catalog.source === 'published' ? 'published' : 'bad' }
}

/** The catalog after a save: what the repository stored. */
const storedCatalog = (stored: unknown): Catalog => asCatalog(stored ? catalogOf(stored as object, 'not_found', { whole: true }) : codeCatalog('not_found'))

export function recipesStore(deps: RecipesStoreDeps): RecipesStore {
    return {
        async read() {
            const repository = await deps.repository()
            const record = await repository.readAdmin(deps.uid())
            const allowed = record?.role === 'super'
            try {
                return { ...recipesOf(await repository.readRecipes()), allowed }
            } catch {
                // the list could not be read: the recipes of the code, the fallback the Blend screen shows too (said on the screen)
                return { catalog: asCatalog(codeCatalog('failed')), rev: 0, source: 'failed', allowed }
            }
        },
        async save(ask) {
            const answer = await (await deps.repository()).saveRecipes({ ...ask, code: codeRecipesShape(), updatedBy: deps.uid() })
            return { status: answer.status, rev: answer.rev, catalog: storedCatalog(answer.stored) }
        },
    }
}
