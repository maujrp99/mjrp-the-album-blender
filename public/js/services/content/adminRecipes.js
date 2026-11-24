/**
 * adminRecipes - what the Painel's «Receitas da Mistura» section asks of the outside (F92, REQ-02): the repository of the published recipes.
 * A screen reaches the data through a service (ADR-0016): this is the one the recipes section uses, and its file comes down only with the Painel.
 */
import { publishedRecipes } from '../../repositories/publishedRecipes.js'

/** The repository of `published/recipes` (it reads, and saves by the Painel's own save). */
export const recipesWriter = () => publishedRecipes()
