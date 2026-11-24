/**
 * recipeTexts - the words of a recipe the owner published in the Painel (F92, REQ-02): its name, description and badge in Portuguese and
 * English. A recipe of the code that the owner did not reword says the dictionary's (`blend.recipes.<id>.*`): null here, and the screen asks
 * `t()`. A recipe the owner made has no dictionary: a text missing in one language is the other language's. Pure.
 */
const LANGUAGES = Object.freeze(['pt', 'en'])
const filled = (text) => typeof text === 'string' && text.trim() !== ''

/**
 * @param {{ texts?: Object, fromCode?: boolean }} recipe
 * @param {'name'|'description'|'badge'} field
 * @param {string} locale
 * @returns {string|null} the owner's text, or null when the dictionary speaks
 */
export function recipeTextOf(recipe, field, locale) {
    const own = recipe?.texts?.[locale]?.[field]
    if (filled(own)) return own
    if (recipe?.fromCode !== false) return null
    const other = LANGUAGES.map(language => recipe?.texts?.[language]?.[field]).find(filled)
    return other ?? ''
}
