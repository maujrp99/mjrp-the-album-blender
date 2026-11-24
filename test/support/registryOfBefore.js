/**
 * The registry of recipes as it was when the pictures of the hand-made screens were taken (test/fixtures/blendBeforeF83.json,
 * regenerateBeforeF83.json): the four recipes, without the two that F92 added («Deep cuts», «Least played»). The tests «same as before»
 * compare a page with those pictures, so they draw it with the recipes of then; the new cards are proven by their own tests
 * (test/algorithms/blockRecipes.test.js, test/ui/recipe/Ingredients.test.tsx) and in the browser (reports/evidence/F92/).
 *
 * Use: vi.mock('<path>/public/js/algorithms/index.js', async (importOriginal) => registryOfBefore(await importOriginal()))
 */
export const ADDED_BY_F92 = Object.freeze(['deep-cuts', 'least-played'])

export function registryOfBefore(real) {
    return { ...real, getAllAlgorithms: () => real.getAllAlgorithms().filter(recipe => !ADDED_BY_F92.includes(recipe.id)) }
}

/**
 * The words of then that F92 changed on purpose (REQ-03): the balanced recipe's own badge said «RECOMMENDED»; now «recommended» is the screen's
 * one badge and the recipe's own says «BALANCED». The tests «same as before» register the word of then, so the pictures still compare.
 */
export const WORDS_OF_BEFORE = Object.freeze({ 'blend.recipes.mjrpBalancedCascade.badge': 'RECOMMENDED' })

/**
 * The look of then that F92 changed on purpose (the approved prototype, design/proposals/f92-recipes/prototype-v1.html): the badge of a recipe
 * that is not of a source (SPOTIFY, BEA) takes the colour of its recipe at 20 % - «USER» is sky, it was gray. A page of now, put back in the
 * look of then, so the pictures still compare everything else.
 * @param {string|null} page
 */
export const asBefore = (page) => (typeof page === 'string'
    ? page.replaceAll('bg-sky-500/20 inline-block mb-2 px-2 py-0.5 rounded-full text-[10px] text-sky-400', 'bg-gray-500/20 inline-block mb-2 px-2 py-0.5 rounded-full text-[10px] text-gray-400')
    : page)
